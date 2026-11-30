/** Convierte un precio guardado como texto ("12,50", "12.5 €", "9€") en número. */
export function parsePrice(price?: string | null): number {
  if (!price) return 0;
  const n = parseFloat(price.replace(/[^\d,.-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** "22.7" → "22,70 €" (formato español, sin repetir el símbolo). */
export function formatPrice(price?: string | null): string {
  const n = parsePrice(price);
  if (!n) return price?.trim() || "";
  return `${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}
