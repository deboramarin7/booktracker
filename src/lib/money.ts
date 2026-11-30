/** Convierte un precio guardado como texto ("12,50", "12.5 €", "9€") en número. */
export function parsePrice(price?: string | null): number {
  if (!price) return 0;
  const n = parseFloat(price.replace(/[^\d,.-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
