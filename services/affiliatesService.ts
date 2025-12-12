import { Recipe } from '../types';

export type AffiliatePlatform = 'coupang' | 'kurly' | 'ssg' | 'naver';

export interface AffiliateOffer {
  platform: AffiliatePlatform;
  price: number; // 원
  shipping: 'free' | 'paid';
  delivery: 'rocket' | 'dawn' | 'standard';
  url: string;
  label?: string; // 예: 최저가/빠른배송 등
}

/**
 * 멀티 제휴용 모킹 데이터
 * 실제 연동 시 각 플랫폼 API/검색 페이지로 교체
 */
export const getAffiliateOffers = (ingredientName: string): AffiliateOffer[] => {
  const base = ingredientName.length * 100; // 간단한 변동값
  return [
    {
      platform: 'coupang',
      price: 2900 + base,
      shipping: 'free',
      delivery: 'rocket',
      url: `https://www.coupang.com/np/search?q=${encodeURIComponent(ingredientName)}`,
      label: '편리·로켓배송',
    },
    {
      platform: 'ssg',
      price: 2700 + base,
      shipping: 'paid',
      delivery: 'standard',
      url: `https://www.ssg.com/search.ssg?query=${encodeURIComponent(ingredientName)}`,
      label: '오프라인 연계',
    },
    {
      platform: 'kurly',
      price: 3100 + base,
      shipping: 'paid',
      delivery: 'dawn',
      url: `https://www.kurly.com/search?sword=${encodeURIComponent(ingredientName)}`,
      label: '새벽배송',
    },
    {
      platform: 'naver',
      price: 2600 + base,
      shipping: 'paid',
      delivery: 'standard',
      url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(ingredientName)}`,
      label: '가격비교',
    },
  ];
};

export const pickBestOffer = (offers: AffiliateOffer[]): AffiliateOffer | null => {
  if (!offers.length) return null;
  return offers.reduce((best, offer) => (offer.price < best.price ? offer : best), offers[0]);
};

