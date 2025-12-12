import React, { useEffect, useState } from 'react';
import { useApp } from '../App';
import { generateShoppingList } from '../services/recipeService';
import { CheckCircle, Circle, ShoppingCart, ChevronDown, ChevronUp, ExternalLink, Crown } from 'lucide-react';
import { Recipe } from '../types';
import { getAffiliateOffers, pickBestOffer, AffiliateOffer, getPlatformInfo } from '../services/affiliatesService';

const ListPage: React.FC = () => {
  const { plannedRecipes, fridge, shoppingListChecks, toggleShoppingItem, isPremium } = useApp();
  const [items, setItems] = useState<{name: string, count: number, category: 'staple' | 'daily'}[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    // WeeklyPlan을 전달
    const rawList = generateShoppingList(plannedRecipes, fridge);
    setItems(rawList);
  }, [plannedRecipes, fridge]);

  const completedCount = items.filter(i => shoppingListChecks[i.name]).length;

  const handleBuyClick = (e: React.MouseEvent, url: string) => {
      e.stopPropagation(); // Prevent toggling the checkbox
      window.open(url, '_blank');
  };

  const togglePriceComparison = (itemName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemName)) {
        newSet.delete(itemName);
      } else {
        newSet.add(itemName);
      }
      return newSet;
    });
  };

  const renderPriceComparison = (itemName: string, offers: AffiliateOffer[], bestOffer: AffiliateOffer | null) => {
    if (!isPremium) return null;

    const isExpanded = expandedItems.has(itemName);
    const sortedOffers = [...offers].sort((a, b) => {
      const totalA = a.price + a.deliveryFee;
      const totalB = b.price + b.deliveryFee;
      return totalA - totalB;
    });

    return (
      <div className="mt-2 border-t border-gray-100 pt-2">
        <button
          onClick={(e) => togglePriceComparison(itemName, e)}
          className="w-full flex items-center justify-between text-xs text-gray-500 hover:text-gray-700 py-1"
        >
          <span className="flex items-center gap-1">
            <Crown size={12} className="text-orange-500" />
            플랫폼별 가격 비교 {isExpanded ? '접기' : '보기'}
          </span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        
        {isExpanded && (
          <div className="mt-2 space-y-2">
            {sortedOffers.map((offer, idx) => {
              const platformInfo = getPlatformInfo(offer.platform);
              const totalCost = offer.price + offer.deliveryFee;
              const isBest = bestOffer?.platform === offer.platform;
              
              return (
                <div
                  key={`${itemName}-${offer.platform}`}
                  className={`p-2 rounded-lg border ${
                    isBest 
                      ? 'bg-orange-50 border-orange-200' 
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">{platformInfo.icon} {platformInfo.name}</span>
                      {isBest && (
                        <span className="text-[10px] bg-orange-500 text-white px-1.5 py-0.5 rounded-full font-bold">
                          최저가
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-gray-900">
                        {totalCost.toLocaleString()}원
                      </div>
                      {offer.deliveryFee > 0 && (
                        <div className="text-[10px] text-gray-500">
                          (상품 {offer.price.toLocaleString()}원 + 배송 {offer.deliveryFee.toLocaleString()}원)
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {offer.discount && (
                    <div className="text-[10px] text-red-500 font-semibold mb-1">
                      {offer.discount}% 할인 중
                    </div>
                  )}
                  
                  {offer.rating && (
                    <div className="text-[10px] text-gray-500 mb-1">
                      ⭐ {offer.rating.toFixed(1)}
                    </div>
                  )}
                  
                  <button
                    onClick={(e) => handleBuyClick(e, offer.url)}
                    className="w-full mt-1 py-1.5 bg-white border border-gray-300 rounded text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1"
                  >
                    구매하기 <ExternalLink size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 pb-24">
       <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <ShoppingCart className="mr-2 text-orange-500"/>
            장보기 목록
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
            냉장고에 없는 재료만 추렸어요.
        </p>
      </header>

      <div className="bg-blue-50 border border-blue-100 text-blue-700 text-sm rounded-lg p-3 mb-4">
        💡 브랜드 제휴 최적가를 안내해요. 프리미엄 사용자는 플랫폼별 가격 비교가 가능합니다.
      </div>

      {/* 주간 구매 (Staples) */}
      {items.filter(i => i.category === 'staple').length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
          <div className="p-4 bg-blue-50 border-b border-blue-100 flex justify-between items-center">
            <div>
              <span className="font-bold text-blue-700 text-sm">일주일 구매 (Staples)</span>
              <p className="text-xs text-blue-600 mt-0.5">일요일에 사두세요</p>
            </div>
            <span className="text-sm text-blue-600 font-semibold">
              {items.filter(i => i.category === 'staple').length}개
            </span>
          </div>
          
          <div className="divide-y divide-gray-100">
            {items.filter(i => i.category === 'staple').map((item, idx) => {
              const isChecked = !!shoppingListChecks[item.name];
              const offers = getAffiliateOffers(item.name);
              const bestOffer = pickBestOffer(offers);
              return (
                <div key={`staple-${item.name}`}>
                  <div 
                    onClick={() => toggleShoppingItem(item.name)}
                    className={`p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition ${isChecked ? 'bg-gray-50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      {isChecked ? (
                        <CheckCircle className="text-green-500" size={20} />
                      ) : (
                        <Circle className="text-gray-300" size={20} />
                      )}
                      <div>
                        <span className={`font-medium ${isChecked ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                          {item.name}
                        </span>
                        {bestOffer && (
                          <span className="ml-2 text-[10px] font-semibold text-blue-600">
                            {(bestOffer.price + bestOffer.deliveryFee).toLocaleString()}원
                          </span>
                        )}
                        {item.count > 1 && (
                          <span className="ml-2 text-[10px] font-bold bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">
                            x{item.count}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {bestOffer && (
                        <button 
                          onClick={(e) => handleBuyClick(e, bestOffer.url)}
                          className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-full transition-colors flex items-center"
                          title={`${bestOffer.platform} 최저가 ${(bestOffer.price + bestOffer.deliveryFee).toLocaleString()}원`}
                        >
                          <ShoppingCart size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                  {renderPriceComparison(item.name, offers, bestOffer)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 당일 구매 (Daily) */}
      {items.filter(i => i.category === 'daily').length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-orange-50 border-b border-orange-100 flex justify-between items-center">
            <div>
              <span className="font-bold text-orange-700 text-sm">당일 구매 (Daily)</span>
              <p className="text-xs text-orange-600 mt-0.5">요리 당일 퇴근길에 사세요</p>
            </div>
            <span className="text-sm text-orange-600 font-semibold">
              {items.filter(i => i.category === 'daily').length}개
            </span>
          </div>
          
          {items.filter(i => i.category === 'daily').length === 0 ? (
            <div className="p-10 text-center text-gray-400">
              당일 구매할 재료가 없어요!
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {items.filter(i => i.category === 'daily').map((item, idx) => {
                const isChecked = !!shoppingListChecks[item.name];
                const offers = getAffiliateOffers(item.name);
                const bestOffer = pickBestOffer(offers);
                return (
                  <div key={`daily-${item.name}`}>
                    <div 
                      onClick={() => toggleShoppingItem(item.name)}
                      className={`p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition ${isChecked ? 'bg-gray-50' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        {isChecked ? (
                          <CheckCircle className="text-green-500" size={20} />
                        ) : (
                          <Circle className="text-gray-300" size={20} />
                        )}
                        <div>
                          <span className={`font-medium ${isChecked ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                            {item.name}
                          </span>
                          {bestOffer && (
                            <span className="ml-2 text-[10px] font-semibold text-blue-600">
                              {(bestOffer.price + bestOffer.deliveryFee).toLocaleString()}원
                            </span>
                          )}
                          {item.count > 1 && (
                            <span className="ml-2 text-[10px] font-bold bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">
                              x{item.count}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {bestOffer && (
                          <button 
                            onClick={(e) => handleBuyClick(e, bestOffer.url)}
                            className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-full transition-colors flex items-center"
                            title={`${bestOffer.platform} 최저가 ${(bestOffer.price + bestOffer.deliveryFee).toLocaleString()}원`}
                          >
                            <ShoppingCart size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                    {renderPriceComparison(item.name, offers, bestOffer)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 재료가 없는 경우 */}
      {items.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-10 text-center text-gray-400">
            살 재료가 없어요! <br/> 냉장고 파먹기 대성공 🎉
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-50 rounded-xl flex items-start gap-3">
        <div className="mt-1 bg-blue-100 p-1 rounded-full">
            <CheckCircle size={14} className="text-blue-600" />
        </div>
        <div>
            <h4 className="font-bold text-blue-800 text-sm">Chain Cooking 효과</h4>
            <p className="text-xs text-blue-600 mt-1">
                재료 연계 알고리즘 덕분에 약 15,000원의 식재료 낭비를 막았어요!
            </p>
        </div>
      </div>
    </div>
  );
};

export default ListPage;