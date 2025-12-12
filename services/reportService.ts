/**
 * 식비 리포트 생성 서비스
 * 주간/월간 식비 리포트를 생성하고 다운로드할 수 있는 기능을 제공합니다.
 */

import { WeeklyPlan } from '../types';
import { calculateWeeklyPlanCost } from './priceService';

export interface WeeklyReport {
  week: string; // 주차 정보
  totalCost: number;
  dailyCosts: { day: string; cost: number; meals: string[] }[];
  savings: number;
  budgetStatus?: {
    budget: number;
    used: number;
    remaining: number;
    percentage: number;
  };
  topExpensiveRecipes: { name: string; cost: number }[];
  topSavingsRecipes: { name: string; savings: number }[];
}

/**
 * 주간 리포트 생성
 */
export const generateWeeklyReport = (
  weeklyPlan: WeeklyPlan,
  fridge: string[],
  weeklyBudget?: number
): WeeklyReport => {
  const costInfo = calculateWeeklyPlanCost(weeklyPlan, fridge, weeklyBudget);
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  
  // 일별 비용 및 메뉴 추출
  const dailyCosts = weeklyPlan.dailyPlans.map((plan, index) => {
    const dayName = DAYS[index];
    const meals: string[] = [];
    
    if (plan.lunch.type === 'COOK' && plan.lunch.recipe) {
      meals.push(`점심: ${plan.lunch.recipe.name}`);
    } else if (plan.lunch.type === 'LEFTOVER') {
      meals.push('점심: 전날 저녁 남은 것');
    }
    
    if (plan.dinner.mainRecipe) {
      meals.push(`저녁: ${plan.dinner.mainRecipe.name}`);
    }
    
    return {
      day: dayName,
      cost: costInfo.dailyCosts[index] || 0,
      meals,
    };
  });
  
  // 비용이 높은 레시피 TOP 3
  const recipeCosts: { name: string; cost: number }[] = [];
  weeklyPlan.dailyPlans.forEach(plan => {
    if (plan.dinner.mainRecipe) {
      // 간단한 비용 추정 (실제로는 calculateRecipeCost 사용)
      const estimatedCost = plan.dinner.mainRecipe.ingredients.length * 2000; // 대략적 추정
      recipeCosts.push({
        name: plan.dinner.mainRecipe.name,
        cost: estimatedCost,
      });
    }
  });
  
  const topExpensiveRecipes = recipeCosts
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 3);
  
  // 절약 효과가 높은 레시피 (외식 대비)
  const recipeSavings = recipeCosts.map(rc => ({
    name: rc.name,
    savings: 15000 - rc.cost, // 외식 1끼 15,000원 대비
  }));
  
  const topSavingsRecipes = recipeSavings
    .filter(rs => rs.savings > 0)
    .sort((a, b) => b.savings - a.savings)
    .slice(0, 3);
  
  return {
    week: `이번 주 (${DAYS[0]}요일 ~ ${DAYS[6]}요일)`,
    totalCost: costInfo.totalCost,
    dailyCosts,
    savings: costInfo.savings,
    budgetStatus: costInfo.budgetStatus.budget > 0 ? costInfo.budgetStatus : undefined,
    topExpensiveRecipes,
    topSavingsRecipes,
  };
};

/**
 * 리포트를 텍스트 형식으로 변환
 */
export const formatReportAsText = (report: WeeklyReport): string => {
  let text = `📊 주간 식비 리포트\n`;
  text += `=${'='.repeat(30)}\n\n`;
  
  text += `📅 ${report.week}\n\n`;
  
  text += `💰 총 식비: ${report.totalCost.toLocaleString()}원\n`;
  text += `💵 절약액: ${report.savings.toLocaleString()}원 (외식 대비)\n\n`;
  
  if (report.budgetStatus) {
    text += `📊 예산 현황:\n`;
    text += `  - 예산: ${report.budgetStatus.budget.toLocaleString()}원\n`;
    text += `  - 사용: ${report.budgetStatus.used.toLocaleString()}원\n`;
    text += `  - 남은 금액: ${report.budgetStatus.remaining.toLocaleString()}원\n`;
    text += `  - 사용률: ${Math.round(report.budgetStatus.percentage)}%\n\n`;
  }
  
  text += `📅 일별 식단 및 비용:\n`;
  report.dailyCosts.forEach(daily => {
    text += `\n${daily.day}요일: ${daily.cost.toLocaleString()}원\n`;
    daily.meals.forEach(meal => {
      text += `  - ${meal}\n`;
    });
  });
  
  text += `\n\n🏆 비용이 높은 메뉴 TOP 3:\n`;
  report.topExpensiveRecipes.forEach((recipe, index) => {
    text += `  ${index + 1}. ${recipe.name}: ${recipe.cost.toLocaleString()}원\n`;
  });
  
  text += `\n💡 절약 효과가 높은 메뉴 TOP 3:\n`;
  report.topSavingsRecipes.forEach((recipe, index) => {
    text += `  ${index + 1}. ${recipe.name}: ${recipe.savings.toLocaleString()}원 절약\n`;
  });
  
  return text;
};

/**
 * 리포트를 JSON 형식으로 다운로드
 */
export const downloadReportAsJSON = (report: WeeklyReport, filename: string = 'weekly-report.json') => {
  const json = JSON.stringify(report, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * 리포트를 텍스트 파일로 다운로드
 */
export const downloadReportAsText = (report: WeeklyReport, filename: string = 'weekly-report.txt') => {
  const text = formatReportAsText(report);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

