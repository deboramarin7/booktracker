import type { Book } from "@/hooks/useBooks";
import { parseFlexibleDate } from "@/lib/dateUtils";
import { splitAuthors } from "@/lib/authors";

/** Una lectura del año: un libro terminado o una relectura (con su fecha propia). */
export type BingoReading = Book & { isReread?: boolean };

export type BingoSquareId =
  | "big" | "short" | "first" | "deep" | "standalone" | "reread" | "paper" | "digital"
  | "five" | "fast" | "newvoice" | "fantasy" | "romance" | "mystery" | "review" | "again"
  // Casillas extra que entran en el cartón de otros años
  | "brick" | "medium" | "second" | "slow" | "weekend" | "summer" | "winter" | "yearfirst"
  | "historical" | "nonfiction" | "contemporary" | "audio" | "free";

export interface BingoSquare {
  id: BingoSquareId;
  label: string;
  hint: string;
  /** Lectura del año que marca la casilla (cada libro marca una sola). */
  book: BingoReading | null;
}

const FANTASY = ["Fantasía", "Romantasy", "Ciencia ficción", "Distopía", "Realismo mágico"];
const ROMANCE = ["Romántica", "Romantasy", "Sport Romance", "Erótica"];
const MYSTERY = ["Thriller", "Misterio", "Novela negra", "Policíaca", "Crimen real", "Terror"];

const NONFICTION = ["Ensayo", "Divulgación", "Biografía", "Autobiografía y memorias", "Autoayuda", "Crimen real"];
const CONTEMPORARY = ["Contemporáneo", "Ficción", "Humor"];

/** Cartón original (el de 2026), en su orden. */
const DEFS: { id: BingoSquareId; label: string; hint: string }[] = [
  { id: "big", label: "Un tocho", hint: "Más de 500 páginas" },
  { id: "fantasy", label: "Fantasía", hint: "Fantasía, romantasy o ciencia ficción" },
  { id: "reread", label: "Una relectura", hint: "Vuelve a un libro que ya leíste" },
  { id: "short", label: "Cortito", hint: "Menos de 250 páginas" },
  { id: "newvoice", label: "Voz nueva", hint: "Un autor o autora que no habías leído" },
  { id: "five", label: "Cinco estrellas", hint: "Uno que te enamore" },
  { id: "first", label: "Primer tomo", hint: "El #1 de una saga" },
  { id: "paper", label: "En papel", hint: "Formato físico" },
  { id: "romance", label: "Romántica", hint: "Romántica, romantasy o sport romance" },
  { id: "standalone", label: "Autoconclusivo", hint: "Un libro que no es de saga" },
  { id: "fast", label: "De un tirón", hint: "Empezado y terminado en 3 días o menos" },
  { id: "digital", label: "En digital", hint: "En el e-reader o el móvil" },
  { id: "review", label: "Con reseña", hint: "Escribe tu reseña" },
  { id: "deep", label: "Saga avanzada", hint: "El tomo 3 o siguientes de una saga" },
  { id: "again", label: "Repite autor", hint: "Otro libro de alguien que ya habías leído" },
  { id: "mystery", label: "Intriga", hint: "Thriller, misterio, novela negra o terror" },
];

/** Casillas que pueden entrar en el cartón de otros años. */
const EXTRA_DEFS: { id: BingoSquareId; label: string; hint: string }[] = [
  { id: "brick", label: "Un ladrillo", hint: "Más de 700 páginas" },
  { id: "medium", label: "Ni corto ni largo", hint: "Entre 300 y 400 páginas" },
  { id: "second", label: "Segundo tomo", hint: "El #2 de una saga" },
  { id: "slow", label: "A fuego lento", hint: "Uno que te lleve más de un mes" },
  { id: "weekend", label: "Fin de semana", hint: "Terminado en sábado o domingo" },
  { id: "summer", label: "Lectura de verano", hint: "Terminado en junio, julio o agosto" },
  { id: "winter", label: "Lectura de invierno", hint: "Terminado en diciembre, enero o febrero" },
  { id: "yearfirst", label: "Estreno del año", hint: "Tu primera lectura terminada del año" },
  { id: "historical", label: "Viaje al pasado", hint: "Novela histórica" },
  { id: "nonfiction", label: "No ficción", hint: "Ensayo, divulgación, biografía o memorias" },
  { id: "contemporary", label: "Contemporánea", hint: "Contemporáneo, ficción o humor" },
  { id: "audio", label: "Para escuchar", hint: "Un audiolibro" },
  { id: "free", label: "Gratis", hint: "Uno que te salió gratis" },
];

/** Número pseudoaleatorio estable a partir de una semilla (mismo año → mismo cartón). */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Las 16 casillas de un año: 2026 (y antes) conserva el original; los demás años, un cartón distinto. */
export function bingoDefs(year: number) {
  if (year <= 2026) return DEFS;
  const rand = seeded(year * 7919);
  const pool = [...DEFS, ...EXTRA_DEFS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 16);
}

const order = (b: Book) => Number(String(b.sagaOrder ?? "").replace(",", ".")) || 0;
const endTime = (b: Book) => parseFlexibleDate(b.endDate)?.getTime() ?? 0;

/**
 * Cartón de bingo lector del año: 16 casillas (4×4) que se marcan solas con tus lecturas.
 * `allFinished` son todos tus libros terminados, para saber qué autoras ya habías leído antes.
 */
export function computeBingo(readings: BingoReading[], allFinished: Book[], year: number) {
  const defs = bingoDefs(year);
  // ¿Ya habías leído a esta autora o autor antes de terminar este libro?
  const readBefore = (b: BingoReading) => {
    const t = endTime(b);
    const names = splitAuthors(b.author);
    return allFinished.some((o) => o.id !== b.id && endTime(o) > 0 && endTime(o) < t && splitAuthors(o.author).some((n) => names.includes(n)));
  };
  const sorted = [...readings].sort((a, b) => endTime(a) - endTime(b));
  const firstId = sorted.find((b) => endTime(b) > 0)?.id;
  const month = (b: BingoReading) => parseFlexibleDate(b.endDate)?.getMonth() ?? -1;
  const days = (b: BingoReading) => {
    const st = parseFlexibleDate(b.startDate), e = parseFlexibleDate(b.endDate);
    return st && e && e >= st ? (e.getTime() - st.getTime()) / 86400000 : -1;
  };
  const tests: Record<BingoSquareId, (b: BingoReading) => boolean> = {
    big: (b) => b.totalPages > 500,
    short: (b) => b.totalPages > 0 && b.totalPages < 250,
    first: (b) => b.hasSaga && order(b) === 1,
    deep: (b) => b.hasSaga && order(b) >= 3,
    standalone: (b) => !b.hasSaga || !b.saga,
    reread: (b) => !!b.isReread,
    paper: (b) => b.format === "Físico",
    digital: (b) => b.format === "Digital",
    five: (b) => b.rating >= 5,
    fast: (b) => days(b) >= 0 && days(b) <= 3,
    newvoice: (b) => !b.isReread && !readBefore(b),
    fantasy: (b) => FANTASY.includes(b.genre),
    romance: (b) => ROMANCE.includes(b.genre),
    mystery: (b) => MYSTERY.includes(b.genre),
    review: (b) => !!(b.notes || "").replace(/<[^>]*>/g, "").trim(),
    again: (b) => !b.isReread && readBefore(b),
    brick: (b) => b.totalPages > 700,
    medium: (b) => b.totalPages >= 300 && b.totalPages <= 400,
    second: (b) => b.hasSaga && order(b) === 2,
    slow: (b) => days(b) > 31,
    weekend: (b) => { const d = parseFlexibleDate(b.endDate)?.getDay(); return d === 0 || d === 6; },
    summer: (b) => [5, 6, 7].includes(month(b)),
    winter: (b) => [11, 0, 1].includes(month(b)),
    yearfirst: (b) => b.id === firstId,
    historical: (b) => b.genre === "Histórica",
    nonfiction: (b) => NONFICTION.includes(b.genre),
    contemporary: (b) => CONTEMPORARY.includes(b.genre),
    audio: (b) => b.format === "Audiolibro",
    free: (b) => b.source === "Gratis",
  };
  // Como en un bingo de verdad, cada libro sirve para una sola casilla. Se reparten primero
  // las casillas más difíciles (las que menos libros cumplen) y, en cada una, el libro más antiguo libre.
  const used = new Set<string>();
  const assigned = new Map<BingoSquareId, BingoReading>();
  const candidates = defs.map((d) => ({ id: d.id, list: sorted.filter(tests[d.id]) }));
  [...candidates].sort((a, b) => a.list.length - b.list.length).forEach(({ id, list }) => {
    const pick = list.find((b) => !used.has(b.id));
    if (pick) { used.add(pick.id); assigned.set(id, pick); }
  });
  const squares: BingoSquare[] = defs.map((d) => ({ ...d, book: assigned.get(d.id) ?? null }));
  const done = squares.map((s) => !!s.book);
  const lines: number[][] = [
    ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)),
    ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)),
    [0, 5, 10, 15], [3, 6, 9, 12],
  ];
  const completeLines = lines.filter((line) => line.every((i) => done[i]));
  return {
    squares,
    marked: done.filter(Boolean).length,
    lines: completeLines.length,
    /** Casillas que forman parte de alguna línea completa (para resaltarlas). */
    inLine: new Set(completeLines.flat()),
    full: done.every(Boolean),
  };
}
