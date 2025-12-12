/**
 * 가격 계산 서비스
 * 재료별 가격 정보를 기반으로 레시피 비용 및 절약액을 계산합니다.
 */

import { Recipe } from '../types';
import { INGREDIENT_PRICES, IngredientPrice } from '../constants';

// IngredientPrice는 constants.ts에서 import

/**
 * 레시피 비용 정보
 */
export interface RecipeCost {
  recipe: Recipe;
  totalCost: number;        // 총 비용 (원)
  costPerServing: number;   // 1인분 비용
  ingredientsCost: {         // 재료별 비용
    name: string;
    cost: number;
    needed: boolean;         // 구매 필요 여부
  }[];
}

/**
 * 주간 식단 비용 정보
 */
export interface WeeklyPlanCost {
  totalCost: number;         // 주간 총 비용
  dailyCosts: number[];     // 일별 비용
  savings: number;           // 절약액 (외식 대비)
  budgetStatus: {            // 예산 상태
    budget: number;
    used: number;
    remaining: number;
    percentage: number;
  };
}

/**
 * 재료 가격 조회
 */
export const getIngredientPrice = (ingredientName: string): IngredientPrice | null => {
  return INGREDIENT_PRICES.find(price => 
    price.name === ingredientName || 
    price.name.includes(ingredientName) ||
    ingredientName.includes(price.name)
  ) || null;
};

/**
 * 레시피 비용 계산
 * @param recipe 레시피
 * @param fridgeItems 냉장고에 있는 재료 목록
 * @returns 레시피 비용 정보
 */
export const calculateRecipeCost = (
  recipe: Recipe,
  fridgeItems: string[] = []
): RecipeCost => {
  const ingredientsCost: { name: string; cost: number; needed: boolean }[] = [];
  let totalCost = 0;

  recipe.ingredients.forEach(ingredient => {
    const priceInfo = getIngredientPrice(ingredient);
    const hasInFridge = fridgeItems.includes(ingredient);
    
    if (priceInfo) {
      const cost = priceInfo.averagePrice;
      ingredientsCost.push({
        name: ingredient,
        cost: hasInFridge ? 0 : cost,
        needed: !hasInFridge,
      });
      
      if (!hasInFridge) {
        totalCost += cost;
      }
    } else {
      // 가격 정보가 없는 재료는 기본값 사용 (양념류는 0원)
      const isStaple = ['소금', '설탕', '물', '파', '마늘', '간장', '고춧가루', '후추', '식용유', '참기름'].includes(ingredient);
      if (!isStaple && !hasInFridge) {
        // 가격 정보가 없는 재료는 평균 2000원으로 추정
        ingredientsCost.push({
          name: ingredient,
          cost: 2000,
          needed: true,
        });
        totalCost += 2000;
      }
    }
  });

  // 2인분 기준이므로 1인분 비용은 절반
  const costPerServing = totalCost / 2;

  return {
    recipe,
    totalCost,
    costPerServing,
    ingredientsCost,
  };
};

/**
 * 주간 식단 비용 계산
 * @param weeklyPlan 주간 식단 계획
 * @param fridgeItems 냉장고에 있는 재료 목록
 * @param weeklyBudget 주간 예산 (선택사항)
 * @returns 주간 식단 비용 정보
 */
export const calculateWeeklyPlanCost = (
  weeklyPlan: { stapleSideDishes: Recipe[]; dailyPlans: Array<{ dinner: { mainRecipe: Recipe } }> },
  fridgeItems: string[] = [],
  weeklyBudget?: number
): WeeklyPlanCost => {
  const dailyCosts: number[] = [];
  let totalCost = 0;

  // 고정 반찬 비용 (일주일 내내 사용하므로 1회만 계산)
  const stapleCost = weeklyPlan.stapleSideDishes.reduce((sum, side) => {
    const cost = calculateRecipeCost(side, fridgeItems);
    return sum + cost.totalCost;
  }, 0);

  // 일별 저녁 메인 비용 계산
  weeklyPlan.dailyPlans.forEach((dailyPlan, index) => {
    if (dailyPlan.dinner.mainRecipe) {
      const mainCost = calculateRecipeCost(dailyPlan.dinner.mainRecipe, fridgeItems);
      // 고정 반찬은 일주일 비용을 7로 나눔
      const dailyStapleCost = stapleCost / 7;
      const dailyTotal = mainCost.totalCost + dailyStapleCost;
      dailyCosts.push(dailyTotal);
      totalCost += dailyTotal;
    } else {
      dailyCosts.push(0);
    }
  });

  // 절약액 계산 (외식 대비)
  // 외식 1끼 평균: 15,000원, 자취 식사 1끼: 계산된 비용
  const eatOutCost = dailyCosts.length * 15000;
  const savings = eatOutCost - totalCost;

  // 예산 상태 계산
  const budgetStatus = weeklyBudget ? {
    budget: weeklyBudget,
    used: totalCost,
    remaining: Math.max(0, weeklyBudget - totalCost),
    percentage: Math.min(100, (totalCost / weeklyBudget) * 100),
  } : {
    budget: 0,
    used: totalCost,
    remaining: 0,
    percentage: 0,
  };

  return {
    totalCost,
    dailyCosts,
    savings,
    budgetStatus,
  };
};

/**
 * 예산 내 최적 레시피 필터링
 * @param recipes 레시피 목록
 * @param fridgeItems 냉장고 재료
 * @param maxCost 최대 비용
 * @returns 예산 내 레시피 목록
 */
export const filterRecipesByBudget = (
  recipes: Recipe[],
  fridgeItems: string[],
  maxCost: number
): Recipe[] => {
  return recipes.filter(recipe => {
    const cost = calculateRecipeCost(recipe, fridgeItems);
    return cost.totalCost <= maxCost;
  });
};

/**
 * 비용 효율성 점수 계산
 * @param recipe 레시피
 * @param fridgeItems 냉장고 재료
 * @param budget 예산
 * @returns 비용 효율성 점수 (0-100)
 */
export const calculateCostEfficiencyScore = (
  recipe: Recipe,
  fridgeItems: string[],
  budget: number
): number => {
  const cost = calculateRecipeCost(recipe, fridgeItems);
  if (budget === 0) return 50; // 예산이 없으면 중간 점수
  
  // 예산 대비 비용이 낮을수록 높은 점수
  const efficiency = ((budget - cost.totalCost) / budget) * 100;
  return Math.max(0, Math.min(100, efficiency));
};

