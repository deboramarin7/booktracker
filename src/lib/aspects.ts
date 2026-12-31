// Valoración por aspectos: opcional, de 1 a 5 estrellas en cada uno.

export const ASPECTS = [
  { key: "trama", label: "Trama", hint: "La historia y sus giros" },
  { key: "personajes", label: "Personajes", hint: "Si te importaban y te los creías" },
  { key: "escritura", label: "Escritura", hint: "Cómo está escrito" },
  { key: "ritmo", label: "Ritmo", hint: "Si engancha o se hace lento" },
  { key: "ambientacion", label: "Ambientación", hint: "El mundo, la época, los lugares" },
] as const;

export type AspectKey = (typeof ASPECTS)[number]["key"];
export type AspectRatings = Partial<Record<AspectKey, number>>;

const KEYS = new Set<string>(ASPECTS.map((a) => a.key));

/** Deja solo aspectos conocidos con notas enteras de 1 a 5. */
export function cleanAspects(value: unknown): AspectRatings {
  if (!value || typeof value !== "object") return {};
  const out: AspectRatings = {};
  Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
    const n = Math.round(Number(v));
    if (KEYS.has(k) && n >= 1 && n <= 5) out[k as AspectKey] = n;
  });
  return out;
}

export function hasAspects(value: AspectRatings | undefined): boolean {
  return !!value && Object.keys(cleanAspects(value)).length > 0;
}

export function sameAspects(a: AspectRatings | undefined, b: AspectRatings | undefined): boolean {
  const x = cleanAspects(a), y = cleanAspects(b);
  return ASPECTS.every(({ key }) => (x[key] ?? 0) === (y[key] ?? 0));
}

/** "Trama 4, Personajes 5" (para el Excel). */
export function aspectsToText(value: AspectRatings | undefined): string {
  const clean = cleanAspects(value);
  return ASPECTS.filter((a) => clean[a.key]).map((a) => `${a.label} ${clean[a.key]}`).join(", ");
}

export interface AspectSummary {
  key: AspectKey;
  label: string;
  average: number;
  count: number;
  best: { title: string; score: number }[];
}

/** Media de cada aspecto y los libros que mejor lo puntúan (un libro cuenta una vez). */
export function summarizeAspects(books: { id: string; title: string; aspectRatings?: AspectRatings }[]): AspectSummary[] {
  const seen = new Set<string>();
  const unique = books.filter((b) => !seen.has(b.id) && seen.add(b.id) && hasAspects(b.aspectRatings));
  return ASPECTS.map(({ key, label }) => {
    const rated = unique.map((b) => ({ title: b.title, score: cleanAspects(b.aspectRatings)[key] ?? 0 })).filter((r) => r.score > 0);
    const average = rated.length ? rated.reduce((s, r) => s + r.score, 0) / rated.length : 0;
    const top = rated.length ? Math.max(...rated.map((r) => r.score)) : 0;
    return { key, label, average, count: rated.length, best: rated.filter((r) => r.score === top && top >= 4).slice(0, 3) };
  }).filter((s) => s.count > 0).sort((a, b) => b.average - a.average);
}
