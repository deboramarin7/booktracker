import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BookCoverImage } from "@/components/BookCoverImage";
import { ShareableStats } from "@/components/ShareableStats";
import { supabase } from "@/integrations/supabase/client";
import { parseFlexibleDate } from "@/lib/dateUtils";
import { splitAuthors } from "@/lib/authors";
import { cn } from "@/lib/utils";
import type { Book } from "@/hooks/useBooks";

type Entry = Book & { rereadFinishedAt?: string };

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const SLIDE_MS = 7000;

/** Fondos de cada pantalla (se repiten en orden). */
const BACKGROUNDS = [
  "radial-gradient(circle at 20% 20%, #6d28d9 0%, transparent 55%), radial-gradient(circle at 80% 90%, #db2777 0%, transparent 50%), #140a24",
  "radial-gradient(circle at 80% 10%, #0ea5e9 0%, transparent 50%), radial-gradient(circle at 10% 90%, #10b981 0%, transparent 55%), #071a1f",
  "radial-gradient(circle at 50% 0%, #f59e0b 0%, transparent 55%), radial-gradient(circle at 0% 100%, #dc2626 0%, transparent 50%), #1f0d06",
  "radial-gradient(circle at 90% 50%, #ec4899 0%, transparent 50%), radial-gradient(circle at 10% 10%, #8b5cf6 0%, transparent 50%), #1a0a1c",
  "radial-gradient(circle at 10% 30%, #22c55e 0%, transparent 50%), radial-gradient(circle at 90% 80%, #eab308 0%, transparent 50%), #0b1a0e",
  "radial-gradient(circle at 70% 20%, #3b82f6 0%, transparent 55%), radial-gradient(circle at 20% 90%, #a855f7 0%, transparent 50%), #0a0f24",
];

function entryDate(e: Entry): Date | null {
  return parseFlexibleDate(e.rereadFinishedAt || e.endDate);
}

function top<T extends string>(values: T[]): { value: T; count: number }[] {
  const counts = new Map<T, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  return [...counts.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

/** Cuenta hacia arriba hasta el número final. */
function useCountUp(target: number, active: boolean, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) { setValue(0); return; }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setValue(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);
  return value;
}

function BigNumber({ value, active }: { value: number; active: boolean }) {
  const n = useCountUp(value, active);
  return <span className="tabular-nums">{n.toLocaleString("es-ES")}</span>;
}

function Covers({ books, max = 6 }: { books: Entry[]; max?: number }) {
  const list = books.slice(0, max);
  return (
    <div className="flex justify-center">
      {list.map((b, i) => (
        <div key={`${b.id}-${i}`} className="-mx-2 w-16 shrink-0 sm:w-20" style={{ transform: `rotate(${(i - (list.length - 1) / 2) * 5}deg)` }}>
          <div className="wrapped-in" style={{ animationDelay: `${0.35 + i * 0.12}s` }}>
            <BookCoverImage src={b.coverUrl} alt={b.title} title={b.title} className="aspect-[2/3] w-full rounded-lg object-cover shadow-2xl ring-1 ring-white/20" fallbackClassName="aspect-[2/3] w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface Slide {
  key: string;
  render: (active: boolean) => React.ReactNode;
}

export function YearWrapped({
  open, onOpenChange, year, entries, daysRead, bestStreak, name, userId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: number;
  entries: Entry[];
  daysRead: number;
  bestStreak: number;
  name: string;
  userId?: string;
}) {
  const [index, setIndex] = useState(0);
  const [winnerId, setWinnerId] = useState("");

  // El libro del año elegido en el Dashboard.
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    let local = "";
    try { local = JSON.parse(localStorage.getItem("book-tracker-book-of-year") || "{}")[String(year)]?.winnerId || ""; } catch { /* nada */ }
    setWinnerId(local);
    if (!userId) return;
    supabase.from("book_of_year_selections").select("winner_id").eq("user_id", userId).eq("year", year).maybeSingle()
      .then(({ data }) => { if (data?.winner_id) setWinnerId(data.winner_id); });
  }, [open, year, userId]);

  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [];
    const count = entries.length;
    const rereads = entries.filter((e) => e.rereadFinishedAt).length;
    const pages = entries.reduce((s, e) => s + (e.totalPages || 0), 0);
    const byMonth = Array.from({ length: 12 }, (_, m) => entries.filter((e) => entryDate(e)?.getMonth() === m));
    const bestMonth = byMonth.reduce((best, list, m) => (list.length > byMonth[best].length ? m : best), 0);
    const maxMonth = Math.max(1, ...byMonth.map((l) => l.length));
    const genres = top(entries.map((e) => e.genre).filter(Boolean) as string[]);
    const authors = top(entries.flatMap((e) => splitAuthors(e.author)));
    const sagas = top(entries.filter((e) => e.hasSaga && e.saga).map((e) => e.saga as string));
    const longest = [...entries].sort((a, b) => (b.totalPages || 0) - (a.totalPages || 0))[0];
    const fastest = entries
      .filter((e) => !e.rereadFinishedAt && e.startDate && e.endDate)
      .map((e) => {
        const s = parseFlexibleDate(e.startDate); const f = parseFlexibleDate(e.endDate);
        return { e, days: s && f ? Math.max(1, Math.round((f.getTime() - s.getTime()) / 86400000) + 1) : 0 };
      })
      .filter((x) => x.days > 0)
      .sort((a, b) => a.days - b.days)[0];
    const fiveStars = entries.filter((e) => e.rating >= 5);
    const winner = entries.find((e) => e.id === winnerId);

    list.push({
      key: "intro",
      render: () => (
        <div className="space-y-5 text-center">
          <Sparkles className="wrapped-in mx-auto h-10 w-10 text-[#ffd23f]" />
          <p className="wrapped-in font-display text-lg uppercase tracking-[0.3em] text-white/70" style={{ animationDelay: "0.15s" }}>Tu año lector</p>
          <p className="wrapped-in font-display text-7xl font-bold sm:text-8xl" style={{ animationDelay: "0.3s" }}>{year}</p>
          <p className="wrapped-in text-lg text-white/80" style={{ animationDelay: "0.5s" }}>{name ? `${name}, ` : ""}esto es lo que han dado de sí tus páginas.</p>
        </div>
      ),
    });

    list.push({
      key: "count",
      render: (active) => (
        <div className="space-y-4 text-center">
          <p className="wrapped-in text-lg text-white/75">Este año terminaste</p>
          <p className="wrapped-in font-display text-8xl font-bold sm:text-9xl" style={{ animationDelay: "0.2s" }}><BigNumber value={count} active={active} /></p>
          <p className="wrapped-in font-display text-2xl" style={{ animationDelay: "0.35s" }}>{count === 1 ? "libro" : "libros"}{rereads > 0 && <span className="text-white/60"> · {rereads} {rereads === 1 ? "relectura" : "relecturas"}</span>}</p>
          {pages > 0 && (
            <p className="wrapped-in mx-auto max-w-sm text-white/75" style={{ animationDelay: "0.6s" }}>
              Eso son <b className="text-white"><BigNumber value={pages} active={active} /></b> páginas: unas <b className="text-white">{Math.max(1, Math.round(pages / 365))}</b> cada día del año.
            </p>
          )}
        </div>
      ),
    });

    if (count > 1) {
      list.push({
        key: "months",
        render: () => (
          <div className="w-full max-w-md space-y-6 text-center">
            <div>
              <p className="wrapped-in text-lg text-white/75">Tu mes más lector fue</p>
              <p className="wrapped-in font-display text-5xl font-bold capitalize" style={{ animationDelay: "0.2s" }}>{MONTHS[bestMonth]}</p>
              <p className="wrapped-in mt-1 text-white/75" style={{ animationDelay: "0.35s" }}>con {byMonth[bestMonth].length} {byMonth[bestMonth].length === 1 ? "libro" : "libros"}</p>
            </div>
            <div className="flex h-40 items-end justify-between gap-1.5">
              {byMonth.map((l, m) => (
                <div key={m} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className={cn("wrapped-grow w-full rounded-t-md", m === bestMonth ? "bg-[#ffd23f]" : "bg-white/35")}
                    style={{ height: l.length ? Math.max(6, Math.round((l.length / maxMonth) * 130)) : 2, animationDelay: `${0.4 + m * 0.06}s` }}
                  />
                  <span className="text-[10px] uppercase text-white/60">{MONTHS[m][0]}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      });
    }

    if (genres.length) {
      list.push({
        key: "genre",
        render: () => (
          <div className="space-y-5 text-center">
            <p className="wrapped-in text-lg text-white/75">El género que más te acompañó</p>
            <p className="wrapped-in font-display text-5xl font-bold sm:text-6xl" style={{ animationDelay: "0.2s" }}>{genres[0].value}</p>
            <p className="wrapped-in text-white/75" style={{ animationDelay: "0.35s" }}>{genres[0].count} {genres[0].count === 1 ? "libro" : "libros"}</p>
            {genres.length > 1 && (
              <div className="wrapped-in flex flex-wrap justify-center gap-2 pt-2" style={{ animationDelay: "0.6s" }}>
                {genres.slice(1, 4).map((g) => <span key={g.value} className="rounded-full bg-white/15 px-3 py-1 text-sm">{g.value} · {g.count}</span>)}
              </div>
            )}
          </div>
        ),
      });
    }

    if (authors.length && authors[0].count > 1) {
      const fav = authors[0];
      const favBooks = entries.filter((e) => splitAuthors(e.author).includes(fav.value));
      list.push({
        key: "author",
        render: () => (
          <div className="space-y-6 text-center">
            <p className="wrapped-in text-lg text-white/75">La voz que más escuchaste</p>
            <p className="wrapped-in font-display text-5xl font-bold" style={{ animationDelay: "0.2s" }}>{fav.value}</p>
            <Covers books={favBooks} />
            <p className="wrapped-in text-white/75" style={{ animationDelay: "0.9s" }}>{fav.count} libros juntos este año</p>
          </div>
        ),
      });
    }

    if (sagas.length && sagas[0].count > 1) {
      const saga = sagas[0];
      list.push({
        key: "saga",
        render: () => (
          <div className="space-y-6 text-center">
            <p className="wrapped-in text-lg text-white/75">La saga que te atrapó</p>
            <p className="wrapped-in font-display text-5xl font-bold" style={{ animationDelay: "0.2s" }}>{saga.value}</p>
            <Covers books={entries.filter((e) => e.saga === saga.value).sort((a, b) => Number(a.sagaOrder) - Number(b.sagaOrder))} />
            <p className="wrapped-in text-white/75" style={{ animationDelay: "0.9s" }}>{saga.count} tomos leídos</p>
          </div>
        ),
      });
    }

    if (longest?.totalPages || fastest) {
      list.push({
        key: "records",
        render: () => (
          <div className="w-full max-w-md space-y-5">
            <p className="wrapped-in text-center text-lg text-white/75">Tus récords</p>
            {longest?.totalPages ? (
              <div className="wrapped-in flex items-center gap-4 rounded-2xl bg-white/10 p-4" style={{ animationDelay: "0.25s" }}>
                <BookCoverImage src={longest.coverUrl} alt={longest.title} title={longest.title} className="h-24 w-16 shrink-0 rounded-md object-cover shadow-xl" fallbackClassName="h-24 w-16 shrink-0 rounded-md" />
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/60">El más largo</p>
                  <p className="font-display text-xl font-semibold leading-tight">{longest.title}</p>
                  <p className="text-sm text-white/75">{longest.totalPages.toLocaleString("es-ES")} páginas</p>
                </div>
              </div>
            ) : null}
            {fastest && (
              <div className="wrapped-in flex items-center gap-4 rounded-2xl bg-white/10 p-4" style={{ animationDelay: "0.55s" }}>
                <BookCoverImage src={fastest.e.coverUrl} alt={fastest.e.title} title={fastest.e.title} className="h-24 w-16 shrink-0 rounded-md object-cover shadow-xl" fallbackClassName="h-24 w-16 shrink-0 rounded-md" />
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/60">El que no pudiste soltar</p>
                  <p className="font-display text-xl font-semibold leading-tight">{fastest.e.title}</p>
                  <p className="text-sm text-white/75">Leído en {fastest.days} {fastest.days === 1 ? "día" : "días"}</p>
                </div>
              </div>
            )}
          </div>
        ),
      });
    }

    if (fiveStars.length) {
      list.push({
        key: "stars",
        render: (active) => (
          <div className="space-y-6 text-center">
            <p className="wrapped-in text-lg text-white/75">Te enamoraron</p>
            <p className="wrapped-in font-display text-7xl font-bold" style={{ animationDelay: "0.2s" }}><BigNumber value={fiveStars.length} active={active} /> <span className="text-[#ffd23f]">★</span></p>
            <Covers books={fiveStars} max={7} />
            <p className="wrapped-in text-white/75" style={{ animationDelay: "1s" }}>{fiveStars.length === 1 ? "libro de 5 estrellas" : "libros de 5 estrellas"}</p>
          </div>
        ),
      });
    }

    if (daysRead > 0) {
      list.push({
        key: "habits",
        render: (active) => (
          <div className="space-y-6 text-center">
            <p className="wrapped-in text-lg text-white/75">Abriste un libro</p>
            <p className="wrapped-in font-display text-8xl font-bold" style={{ animationDelay: "0.2s" }}><BigNumber value={daysRead} active={active} /></p>
            <p className="wrapped-in font-display text-2xl" style={{ animationDelay: "0.35s" }}>días este año</p>
            {bestStreak > 1 && <p className="wrapped-in mx-auto max-w-sm text-white/75" style={{ animationDelay: "0.6s" }}>Tu mejor racha: <b className="text-white">{bestStreak} días seguidos</b> 🔥</p>}
          </div>
        ),
      });
    }

    if (winner) {
      list.push({
        key: "winner",
        render: () => (
          <div className="space-y-6 text-center">
            <p className="wrapped-in text-lg text-white/75">Y tu libro del año es…</p>
            <div className="wrapped-pop relative mx-auto w-40 sm:w-48" style={{ animationDelay: "0.6s" }}>
              <div className="absolute -inset-6 rounded-full bg-[#ffd23f]/30 blur-2xl" aria-hidden="true" />
              <BookCoverImage src={winner.coverUrl} alt={winner.title} title={winner.title} className="relative aspect-[2/3] w-full rounded-xl object-cover shadow-2xl ring-2 ring-[#ffd23f]" fallbackClassName="relative aspect-[2/3] w-full rounded-xl" />
            </div>
            <div className="wrapped-in" style={{ animationDelay: "1.1s" }}>
              <p className="font-display text-3xl font-bold">{winner.title}</p>
              <p className="text-white/75">{winner.author}</p>
            </div>
          </div>
        ),
      });
    }

    list.push({
      key: "end",
      render: () => (
        <div className="space-y-6 text-center">
          <p className="wrapped-in font-display text-4xl font-bold sm:text-5xl">Gracias por un año lleno de historias</p>
          <p className="wrapped-in mx-auto max-w-sm text-white/75" style={{ animationDelay: "0.25s" }}>Que el próximo venga cargado de libros que te cambien un poquito.</p>
          <div className="wrapped-in flex flex-wrap items-center justify-center gap-2" style={{ animationDelay: "0.5s" }} onClick={(e) => e.stopPropagation()}>
            <ShareableStats year={year} books={entries} />
            <button type="button" onClick={() => setIndex(0)} className="h-10 rounded-xl border border-white/30 px-4 text-sm font-semibold hover:bg-white/10">Volver a verlo</button>
          </div>
        </div>
      ),
    });

    return list;
  }, [entries, year, name, daysRead, bestStreak, winnerId]);

  const total = slides.length;
  const go = useCallback((delta: number) => {
    setIndex((i) => Math.max(0, Math.min(total - 1, i + delta)));
  }, [total]);

  // Pasa sola a la siguiente pantalla (menos en la última).
  useEffect(() => {
    if (!open || index >= total - 1) return;
    const t = window.setTimeout(() => go(1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [open, index, total, go]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  const slide = slides[index];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="left-0 top-0 flex h-[100dvh] max-w-none translate-x-0 translate-y-0 items-center justify-center border-0 p-0 text-white sm:rounded-none data-[state=open]:slide-in-from-left-0 data-[state=open]:slide-in-from-top-0 data-[state=closed]:slide-out-to-left-0 data-[state=closed]:slide-out-to-top-0 [&>button:last-child]:hidden"
        style={{ background: BACKGROUNDS[index % BACKGROUNDS.length], transition: "background 0.6s ease" }}
      >
        <DialogTitle className="sr-only">Tu año lector {year}</DialogTitle>
        <DialogDescription className="sr-only">Resumen de tus lecturas de {year}, pantalla {index + 1} de {total}.</DialogDescription>

        {/* Barras de progreso, como en las historias */}
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-4 pt-4">
          {slides.map((s, i) => (
            <div key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                key={i === index ? `${s.key}-${index}` : s.key}
                className={cn("h-full rounded-full bg-white", i === index && index < total - 1 && "wrapped-progress")}
                style={{ width: i < index || (i === index && index === total - 1) ? "100%" : i === index ? undefined : "0%", animationDuration: `${SLIDE_MS}ms` }}
              />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => onOpenChange(false)} aria-label="Cerrar" className="absolute right-4 top-7 z-30 rounded-full p-2 text-white/80 hover:bg-white/10">
          <X className="h-5 w-5" />
        </button>

        {/* Zonas para tocar: izquierda atrás, derecha adelante */}
        <button type="button" aria-label="Anterior" onClick={() => go(-1)} className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-w-resize focus:outline-none" />
        <button type="button" aria-label="Siguiente" onClick={() => go(1)} className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-e-resize focus:outline-none" />

        <div key={slide.key} className="relative z-[15] flex w-full max-w-xl flex-col items-center px-6 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {slide.render(true)}
        </div>

        <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-20 hidden items-center justify-center gap-6 text-xs text-white/50 sm:flex">
          <span className="flex items-center gap-1"><ChevronLeft className="h-3.5 w-3.5" />anterior</span>
          <span>{index + 1} / {total}</span>
          <span className="flex items-center gap-1">siguiente<ChevronRight className="h-3.5 w-3.5" /></span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
