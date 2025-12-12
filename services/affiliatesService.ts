/**
 * 멀티 제휴 서비스
 * 여러 플랫폼의 제휴 링크와 가격 정보를 관리합니다.
 */

export interface AffiliateOffer {
  platform: 'coupang' | 'kurly' | 'ssg' | 'naver';
  name: string;
  price: number;
  url: string;
  deliveryFee: number; // 배송비
  deliveryType: 'rocket' | 'dawn' | 'standard' | 'free'; // 배송 유형
  discount?: number; // 할인율 (%)
  rating?: number; // 평점 (1-5)
}

/**
 * 재료명으로 여러 플랫폼의 제휴 오퍼를 가져옵니다.
 * 실제 구현 시에는 각 플랫폼 API를 호출하거나 크롤링합니다.
 */
export const getAffiliateOffers = (ingredientName: string): AffiliateOffer[] => {
  // TODO: 실제 API 연동 시 여기에 구현
  // 현재는 모킹 데이터 반환
  
  // 기본 가격 시뮬레이션 (재료별로 다르게)
  const basePrice = getBasePrice(ingredientName);
  
  return [
    {
      platform: 'coupang',
      name: ingredientName,
      price: Math.round(basePrice * (0.95 + Math.random() * 0.1)), // 95-105% 범위
      url: `https://www.coupang.com/np/search?q=${encodeURIComponent(ingredientName)}`,
      deliveryFee: 0, // 로켓배송 무료배송
      deliveryType: 'rocket',
      discount: Math.random() > 0.7 ? Math.round(Math.random() * 20) : undefined,
      rating: 4.0 + Math.random() * 1.0,
    },
    {
      platform: 'kurly',
      name: ingredientName,
      price: Math.round(basePrice * (0.98 + Math.random() * 0.12)), // 98-110% 범위
      url: `https://www.kurly.com/search?sword=${encodeURIComponent(ingredientName)}`,
      deliveryFee: 0, // 새벽배송 무료배송 (일정 금액 이상)
      deliveryType: 'dawn',
      discount: Math.random() > 0.6 ? Math.round(Math.random() * 15) : undefined,
      rating: 4.2 + Math.random() * 0.8,
    },
    {
      platform: 'ssg',
      name: ingredientName,
      price: Math.round(basePrice * (0.92 + Math.random() * 0.15)), // 92-107% 범위
      url: `https://www.ssg.com/search.ssg?target=all&query=${encodeURIComponent(ingredientName)}`,
      deliveryFee: 3000, // 기본 배송비
      deliveryType: 'standard',
      discount: Math.random() > 0.5 ? Math.round(Math.random() * 25) : undefined,
      rating: 3.8 + Math.random() * 1.2,
    },
    {
      platform: 'naver',
      name: ingredientName,
      price: Math.round(basePrice * (0.90 + Math.random() * 0.18)), // 90-108% 범위
      url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(ingredientName)}`,
      deliveryFee: 0, // 무료배송 상품 우선
      deliveryType: 'free',
      discount: Math.random() > 0.4 ? Math.round(Math.random() * 30) : undefined,
      rating: 3.9 + Math.random() * 1.1,
    },
  ].filter(offer => offer.price > 0); // 유효한 가격만 반환
};

/**
 * 여러 오퍼 중 최적의 오퍼를 선택합니다.
 * 가격 + 배송비를 고려하여 총 비용이 가장 낮은 것을 선택합니다.
 */
export const pickBestOffer = (offers: AffiliateOffer[]): AffiliateOffer | null => {
  if (offers.length === 0) return null;
  
  // 총 비용 (가격 + 배송비) 기준으로 정렬
  const sorted = [...offers].sort((a, b) => {
    const totalA = a.price + a.deliveryFee;
    const totalB = b.price + b.deliveryFee;
    return totalA - totalB;
  });
  
  return sorted[0];
};

/**
 * 재료명으로 기본 가격을 추정합니다.
 * 실제로는 priceService의 INGREDIENT_PRICES를 참조합니다.
 */
const getBasePrice = (ingredientName: string): number => {
  // 간단한 가격 매핑 (실제로는 constants.ts의 INGREDIENT_PRICES 사용)
  const priceMap: Record<string, number> = {
    '양파': 1500,
    '당근': 2000,
    '파': 2000,
    '마늘': 3000,
    '버섯': 2500,
    '계란': 8000,
    '돼지고기': 12000,
    '소고기': 20000,
    '닭고기': 8000,
    '오징어': 8000,
    '새우': 10000,
    '김치': 8000,
    '라면': 1500,
    '두부': 2000,
  };
  
  return priceMap[ingredientName] || 3000; // 기본값 3000원
};

/**
 * 플랫폼별 아이콘/이름 매핑
 */
export const getPlatformInfo = (platform: AffiliateOffer['platform']) => {
  const info = {
    coupang: { name: '쿠팡', icon: '🚀', color: 'text-blue-600' },
    kurly: { name: '마켓컬리', icon: '🌙', color: 'text-purple-600' },
    ssg: { name: 'SSG', icon: '🛒', color: 'text-green-600' },
    naver: { name: '네이버', icon: '🔍', color: 'text-green-500' },
  };
  return info[platform];
};
