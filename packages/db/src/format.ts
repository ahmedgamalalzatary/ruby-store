// Safe for the browser: no database or Node imports here.
// Prices are whole Egyptian pounds, shown with Western digits as Egyptian shops do: "1,250 ج.م".

/** One flat delivery fee to any governorate. */
export const SHIPPING_FEE = 50;

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "جديد",
  confirmed: "تم التأكيد",
  shipped: "في الطريق",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};

export const STATUS_HINTS: Record<OrderStatus, string> = {
  new: "لسه ما اتكلمناش مع العميل",
  confirmed: "العميل أكد بالتليفون",
  shipped: "مع شركة الشحن",
  delivered: "اتسلم واتدفع",
  cancelled: "القطع رجعت للمخزون",
};

export function money(amount: number): string {
  return `${amount.toLocaleString("en-US")} ج.م`;
}

export function dateTime(sqlite: string): string {
  // SQLite's datetime('now') is UTC without a zone mark.
  const d = new Date(sqlite.replace(" ", "T") + "Z");
  return d.toLocaleString("ar-EG", {
    timeZone: "Africa/Cairo",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    numberingSystem: "latn",
  });
}

/** Percent saved against the old price, or null when there is no real discount. */
export function discountPercent(price: number, compare: number | null): number | null {
  if (!compare || compare <= price) return null;
  return Math.round(((compare - price) / compare) * 100);
}

export const GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الشرقية",
  "الدقهلية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "الوادي الجديد",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
];
