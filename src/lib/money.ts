/** Fiyatlar kuruş (TRY * 100) olarak tutulur */

export function formatTry(kurus: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(kurus / 100);
}

export function toKurus(tryAmount: number): number {
  return Math.round(tryAmount * 100);
}
