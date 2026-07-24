/** Şehir bazlı kargo süresi ve ücreti (TRY kuruş) */

type ShippingRule = {
  daysMin: number;
  daysMax: number;
  feeTry: number;
};

const CITY_RULES: Record<string, ShippingRule> = {
  istanbul: { daysMin: 1, daysMax: 2, feeTry: 4900 },
  ankara: { daysMin: 2, daysMax: 3, feeTry: 6900 },
  izmir: { daysMin: 2, daysMax: 3, feeTry: 6900 },
  bursa: { daysMin: 2, daysMax: 3, feeTry: 5900 },
  antalya: { daysMin: 2, daysMax: 4, feeTry: 7900 },
};

const DEFAULT: ShippingRule = { daysMin: 3, daysMax: 5, feeTry: 8900 };
const FREE_SHIPPING_THRESHOLD = 150000; // 1500 TL

export function normalizeCity(city: string): string {
  return city
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function getShippingQuote(city: string, subtotalTry: number): ShippingRule & { free: boolean } {
  const key = normalizeCity(city);
  const rule = CITY_RULES[key] || DEFAULT;
  if (subtotalTry >= FREE_SHIPPING_THRESHOLD) {
    return { ...rule, feeTry: 0, free: true };
  }
  return { ...rule, free: false };
}

/** KDV dahil fiyat varsayımı: gösterilen fiyat KDV dahil, kırılımda %20 ayrıştırılır */
export function breakdownTaxInclusive(totalInclusive: number) {
  const taxTry = Math.round(totalInclusive - totalInclusive / 1.2);
  const netTry = totalInclusive - taxTry;
  return { netTry, taxTry };
}

export const CARRIER_TRACK_URLS: Record<string, (no: string) => string> = {
  Yurtiçi: (no) => `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${encodeURIComponent(no)}`,
  Aras: (no) => `https://www.araskargo.com.tr/tr/kargo-takip?code=${encodeURIComponent(no)}`,
  MNG: (no) => `https://www.mngkargo.com.tr/tr/gonderi-takip?kod=${encodeURIComponent(no)}`,
  PTT: (no) => `https://gonderitakip.ptt.gov.tr/Track/Verify?q=${encodeURIComponent(no)}`,
  Sürat: (no) => `https://www.suratkargo.com.tr/KargoTakip/?kargotakipno=${encodeURIComponent(no)}`,
};

export function buildTrackingUrl(carrier: string, trackingNumber: string): string {
  const fn = CARRIER_TRACK_URLS[carrier];
  return fn ? fn(trackingNumber) : `https://www.google.com/search?q=${encodeURIComponent(carrier + " " + trackingNumber)}`;
}
