// Utilidades de valoración (0 a 5 con un decimal).

/** Redondea a un decimal y limita a 0–5. */
export function normalizeRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(5, Math.max(0, Math.round(value * 10) / 10));
}

/** "4" → "4", "4.3" → "4,3" (formato español). */
export function formatRating(rating: number): string {
  return normalizeRating(rating).toLocaleString("es-ES", { maximumFractionDigits: 1 });
}

/** Admite "4,3" y "4.3". Devuelve null si no es un número. */
export function parseRating(text: string): number | null {
  const cleaned = text.trim().replace(",", ".");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? normalizeRating(n) : null;
}
