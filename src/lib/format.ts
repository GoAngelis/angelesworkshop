// Μορφοποίηση τιμών: «12,50 €» στα ελληνικά, «€12.50» στα αγγλικά
export function formatPrice(value: number | null | undefined, locale: string): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "el-GR", { style: "currency", currency: "EUR" }).format(value);
}

export function formatRange(min: number | null, max: number | null, locale: string): string | null {
  if (min == null || max == null) return null;
  return min === max ? formatPrice(min, locale) : `${formatPrice(min, locale)} – ${formatPrice(max, locale)}`;
}
