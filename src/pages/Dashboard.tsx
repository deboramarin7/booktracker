import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { GENRE_COLORS } from "@/lib/constants";
import { useBooksContext } from "@/components/BooksContext";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Lock, BookOpen, TrendingUp, TrendingDown, User, Library, ChartBar as BarChart3, Star, BookMarked, Trophy, RotateCcw, Trash2, Heart, Layers, Tag, Clock, Zap, Hourglass, Wallet, SlidersHorizontal } from "lucide-react";
import { BookCoverImage } from "@/components/BookCoverImage";
import { ShareableStats } from "@/components/ShareableStats";
import { getBookYear, getBookMonth, parseFlexibleDate } from "@/lib/dateUtils";
import { parsePrice } from "@/lib/money";
import { useToast } from "@/hooks/use-toast";
import { useReadingHabits } from "@/hooks/useReadingHabits";
import { splitAuthors } from "@/lib/authors";
import type { Book } from "@/hooks/useBooks";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useRereads } from "@/hooks/useRereads";
import { formatRating } from "@/lib/rating";
import { summarizeAspects } from "@/lib/aspects";
import { YearWrapped } from "@/components/YearWrapped";
import { useProfile } from "@/hooks/useProfile";

const MONTH_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function rereadYear(date: string) {
  return new Date(`${date}T12:00:00`).getFullYear();
}

function rereadMonth(date: string) {
  return new Date(`${date}T12:00:00`).getMonth();
}

type ReadingEvent = Book & { rereadFinishedAt?: string };

// Una relectura tiene su propia fecha de lectura. Nunca se deben reutilizar
// startDate, addedAt ni otras fechas del libro original para colocarla en el mes.

function getReadingEventMonth(event: ReadingEvent): number {
  return event.rereadFinishedAt ? rereadMonth(event.rereadFinishedAt) : getBookMonth(event);
}

function makeRereadEvent(book: Book, reread: { id: string; finishedAt: string; pagesRead: number; rating: number; notes: string }): ReadingEvent {
  return {
    ...book,
    id: `reread-${reread.id}`,
    // Se dejan estas fechas coherentes también para los componentes que reciben
    // un Book normal, pero los cálculos del Dashboard usan rereadFinishedAt.
    startDate: reread.finishedAt,
    endDate: reread.finishedAt,
    addedAt: reread.finishedAt,
    rereadFinishedAt: reread.finishedAt,
    // Una relectura terminada cuenta el libro entero (antes se guardaba a veces la página en la que ibas).
    pagesRead: Math.max(reread.pagesRead || 0, book.totalPages || 0),
    totalPages: Math.max(reread.pagesRead || 0, book.totalPages || 0),
    rating: reread.rating || book.rating,
    notes: reread.notes,
  };
}

// --- Section header component ---
function SectionHeader({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="p-2.5 rounded-xl bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <h3 className="font-display font-bold text-lg">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}

// --- KPI Card ---
function KpiCard({ value, label, icon: Icon, accent = false, hint }: {
  value: string | number;
  label: string;
  icon: React.ElementType;
  accent?: boolean;
  /** Línea pequeña bajo la cifra, p. ej. la comparación con el año anterior. */
  hint?: React.ReactNode;
}) {
  return (
    <Card className="border-border/30 hover:border-border/60 transition-colors">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 rounded-lg ${accent ? "bg-accent/10" : "bg-primary/8"}`}>
            <Icon className={`h-4 w-4 ${accent ? "text-accent" : "text-primary/70"}`} />
          </div>
        </div>
        <p className="text-3xl font-bold font-display text-foreground tracking-tight">{typeof value === "number" ? value.toLocaleString() : value}</p>
        <p className="text-xs text-muted-foreground mt-1 font-body">{label}</p>
        {hint && <div className="mt-2 text-xs">{hint}</div>}
      </CardContent>
    </Card>
  );
}

// --- Varios libros empatados con la mejor nota ---
function TopRatedHighlight({ books, rating }: { books: Book[]; rating: number }) {
  const shown = books.slice(0, 4);
  const names = books.slice(0, 2).map((b) => b.title);
  const rest = books.length - names.length;
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/30 bg-muted/30 p-4">
      <div className="relative h-20 shrink-0" style={{ width: 56 + (shown.length - 1) * 14 }}>
        {shown.map((b, i) => (
          <BookCoverImage
            key={b.id}
            src={b.coverUrl}
            alt=""
            title={b.title}
            className="absolute top-0 h-20 w-14 rounded-lg object-cover shadow-md ring-1 ring-black/30"
            fallbackClassName="absolute top-0 h-20 w-14 rounded-lg"
            style={{ left: i * 14, zIndex: shown.length - i, transform: `rotate(${(i - (shown.length - 1) / 2) * 4}deg)` }}
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-primary/60" />
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Mejor valorados</span>
        </div>
        <p className="font-display text-sm font-semibold">{books.length} libros con {formatRating(rating)} ★</p>
        <p className="truncate text-xs text-muted-foreground" title={books.map((b) => b.title).join(", ")}>
          {names.join(", ")}{rest > 0 ? ` y ${rest} más` : ""}
        </p>
      </div>
    </div>
  );
}

// --- Book highlight card ---
function BookHighlight({ book, label, metric, icon: Icon }: {
  book: { title: string; author: string; coverUrl?: string; totalPages: number; rating: number };
  label: string;
  metric: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/30">
      <BookCoverImage
        src={book.coverUrl}
        alt={book.title}
        title={book.title}
        className="w-14 h-20 object-cover rounded-lg shadow-md flex-shrink-0"
        fallbackClassName="w-14 h-20 rounded-lg flex-shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 mb-1">
          <Icon className="h-3.5 w-3.5 text-primary/60" />
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
        </div>
        <p className="font-display font-semibold text-sm truncate">{book.title}</p>
        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
        <p className="text-xs text-primary font-semibold mt-0.5">{metric}</p>
      </div>
    </div>
  );
}

const BOOK_OF_YEAR_KEY = "book-tracker-book-of-year";
/** Momento en que se arregló el guardado del libro del año en la cuenta. */
const SAVE_FIX_DATE = Date.parse("2026-11-30T21:00:00Z");

function BookOfYear({ year, books, monthBooksList, userId }: { year: number; books: Book[]; monthBooksList: Book[][]; userId?: string }) {
  const { toast } = useToast();
  const [monthlyPicks, setMonthlyPicks] = useState<Record<string, string>>({});
  const [semifinalists, setSemifinalists] = useState<string[]>([]);
  const [finalists, setFinalists] = useState<string[]>([]);
  const [winnerId, setWinnerId] = useState("");

  useEffect(() => {
    let cancelled = false;
    const apply = (sel: { monthlyPicks?: Record<string, string>; semifinalists?: string[]; finalists?: string[]; winnerId?: string }) => {
      setMonthlyPicks(sel.monthlyPicks || {});
      setSemifinalists(sel.semifinalists || []);
      setFinalists(sel.finalists || []);
      setWinnerId(sel.winnerId || "");
    };
    const load = async () => {
      let local: { monthlyPicks?: Record<string, string>; semifinalists?: string[]; finalists?: string[]; winnerId?: string; updatedAt?: string } | undefined;
      try { local = JSON.parse(localStorage.getItem(BOOK_OF_YEAR_KEY) || "{}")[String(year)]; } catch { local = undefined; }
      const hasLocal = Boolean(local && (Object.values(local.monthlyPicks || {}).some(Boolean) || (local.semifinalists || []).length || (local.finalists || []).length || local.winnerId));

      if (!userId) { apply(local || {}); return; }
      const { data, error } = await supabase.from("book_of_year_selections").select("*").eq("user_id", userId).eq("year", year).maybeSingle();
      if (cancelled) return;
      if (error) { console.error("Error loading book of year:", error); apply(local || {}); return; }

      // Manda la versión más reciente. Las copias del navegador anteriores a este
      // arreglo no tienen fecha: son más nuevas que la cuenta, porque hasta ahora
      // los cambios nunca llegaban a guardarse allí.
      const remoteTime = data?.updated_at ? new Date(data.updated_at).getTime() : 0;
      // Una copia sin fecha sólo gana si la cuenta no se ha guardado desde el arreglo
      // (así un móvil con una copia vieja no pisa lo que ya se subió desde otro sitio).
      const localTime = local?.updatedAt
        ? new Date(local.updatedAt).getTime()
        : remoteTime < SAVE_FIX_DATE ? Number.POSITIVE_INFINITY : 0;
      if (hasLocal && (!data || localTime > remoteTime)) {
        apply(local!);
        await saveSelection(local!.monthlyPicks || {}, local!.semifinalists || [], local!.finalists || [], local!.winnerId || "");
        return;
      }
      if (data) {
        apply({
          monthlyPicks: (data.monthly_picks as Record<string, string>) || {},
          semifinalists: (data.semifinalists as string[]) || [],
          finalists: (data.finalists as string[]) || [],
          winnerId: data.winner_id || "",
        });
        return;
      }
      apply({});
    };
    load();
    return () => { cancelled = true; };
    // saveSelection depende de year/userId, que ya están aquí.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, userId]);

  const saveSelection = async (nextPicks: Record<string, string>, nextSemifinalists: string[], nextFinalists: string[], nextWinner: string) => {
    try {
      const allSelections = JSON.parse(localStorage.getItem(BOOK_OF_YEAR_KEY) || "{}");
      allSelections[String(year)] = { monthlyPicks: nextPicks, semifinalists: nextSemifinalists, finalists: nextFinalists, winnerId: nextWinner, updatedAt: new Date().toISOString() };
      localStorage.setItem(BOOK_OF_YEAR_KEY, JSON.stringify(allSelections));
    } catch {
      // Si el navegador no permite guardar localmente, la selección sigue viva durante esta sesión.
    }
    // Ojo: una consulta de Supabase no se envía hasta que se espera (await/then).
    // Antes no se esperaba, así que nunca llegaba a guardarse en la cuenta y al
    // recargar se perdía la elección.
    if (!userId) return;
    const { error } = await supabase.from("book_of_year_selections").upsert(
      { user_id: userId, year, monthly_picks: nextPicks, semifinalists: nextSemifinalists, finalists: nextFinalists, winner_id: nextWinner, updated_at: new Date().toISOString() },
      { onConflict: "user_id,year" }
    );
    if (error) {
      console.error("Error saving book of year:", error);
      toast({ title: "No se pudo guardar tu elección", description: "Revisa la conexión e inténtalo de nuevo.", variant: "destructive" });
    }
  };

  const selectMonth = (month: number, bookId: string) => {
    const nextPicks = { ...monthlyPicks, [String(month)]: bookId };
    const nextNomineeIds = new Set(Object.values(nextPicks));
    const nextSemifinalists = semifinalists.filter((id) => nextNomineeIds.has(id));
    const nextFinalists = finalists.filter((id) => nextSemifinalists.includes(id));
    const nextWinner = nextFinalists.includes(winnerId) ? winnerId : "";
    setMonthlyPicks(nextPicks);
    setSemifinalists(nextSemifinalists);
    setFinalists(nextFinalists);
    setWinnerId(nextWinner);
    saveSelection(nextPicks, nextSemifinalists, nextFinalists, nextWinner);
  };

  const toggleSemifinalist = (id: string) => {
    const nextSemifinalists = semifinalists.includes(id)
      ? semifinalists.filter((item) => item !== id)
      : semifinalists.length < 4 ? [...semifinalists, id] : semifinalists;
    const nextFinalists = finalists.filter((item) => nextSemifinalists.includes(item));
    const nextWinner = nextFinalists.includes(winnerId) ? winnerId : "";
    setSemifinalists(nextSemifinalists); setFinalists(nextFinalists); setWinnerId(nextWinner);
    saveSelection(monthlyPicks, nextSemifinalists, nextFinalists, nextWinner);
  };

  const toggleFinalist = (id: string) => {
    const nextFinalists = finalists.includes(id)
      ? finalists.filter((item) => item !== id)
      : finalists.length < 2 ? [...finalists, id] : finalists;
    const nextWinner = nextFinalists.includes(winnerId) ? winnerId : "";
    setFinalists(nextFinalists); setWinnerId(nextWinner);
    saveSelection(monthlyPicks, semifinalists, nextFinalists, nextWinner);
  };

  const nominees = Array.from(new Set(Object.values(monthlyPicks)))
    .map((id) => books.find((book) => book.id === id))
    .filter((book): book is Book => Boolean(book));
  const semiBooks = semifinalists.map((id) => books.find((book) => book.id === id)).filter((book): book is Book => Boolean(book));
  const finalBooks = finalists.map((id) => books.find((book) => book.id === id)).filter((book): book is Book => Boolean(book));
  const winner = books.find((book) => book.id === winnerId);
  const pickedMonths = Object.values(monthlyPicks).filter(Boolean).length;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.10] via-card to-primary/[0.08] p-5 sm:p-7">
      <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Tu historia favorita</p>
              <h3 className="mt-1 font-display text-2xl font-semibold">El libro del año</h3>
              <p className="mt-1 text-sm text-muted-foreground">Elige una lectura de cada mes y deja que tus finalistas se encuentren aquí.</p>
            </div>
          </div>
          <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{pickedMonths}/12 meses</span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {MONTH_SHORT.map((month, index) => {
            const monthBooks = monthBooksList[index] ?? [];
            // Si el libro elegido ya no está en ese mes (cambió de fecha), el mes vuelve a "Elegir libro…".
            const pickedBook = monthBooks.find((book) => book.id === monthlyPicks[String(index)]);
            return (
              <div key={month} className={`min-h-[102px] rounded-2xl border p-2.5 ${pickedBook ? "border-primary/30 bg-background/45" : "border-border/30 bg-muted/15"}`}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{month}</p>
                {monthBooks.length > 0 ? (
                  <Select value={pickedBook ? pickedBook.id : "none"} onValueChange={(value) => selectMonth(index, value === "none" ? "" : value)}>
                    <SelectTrigger className="mt-2 h-8 w-full border-0 bg-transparent px-0 text-xs font-medium shadow-none focus:ring-0">
                      <SelectValue placeholder="Elegir libro…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Elegir libro…</SelectItem>
                      {monthBooks.map((book) => <SelectItem key={book.id} value={book.id}>{book.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : <p className="mt-3 text-xs text-muted-foreground/55">{year > new Date().getFullYear() || (year === new Date().getFullYear() && index > new Date().getMonth()) ? "Por llegar" : "Sin lecturas"}</p>}
                {pickedBook && <div className="mt-2 flex items-center gap-2"><BookCoverImage src={pickedBook.coverUrl} alt="" title={pickedBook.title} className="h-9 w-6 rounded object-cover shadow-sm" fallbackClassName="h-9 w-6 rounded" /><p className="line-clamp-2 text-[10px] leading-tight text-muted-foreground">{pickedBook.title}</p></div>}
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 border-t border-border/35 pt-4 lg:grid-cols-3">
          <div>
            <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">1 · Semifinales</p><span className="text-xs text-primary">{semifinalists.length}/4</span></div>
            <p className="mt-1 text-xs text-muted-foreground">Elige tus cuatro favoritos del mes.</p>
            <div className="mt-3 space-y-2">
              {nominees.map((book) => {
                const selected = semifinalists.includes(book.id);
                const blocked = !selected && semifinalists.length >= 4;
                return <button type="button" key={book.id} disabled={blocked} onClick={() => toggleSemifinalist(book.id)} className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left transition-all disabled:opacity-40 ${selected ? "border-primary bg-primary/10" : "border-border/35 bg-background/35 hover:border-primary/45"}`}><BookCoverImage src={book.coverUrl} alt="" title={book.title} className="h-10 w-7 shrink-0 rounded object-cover" fallbackClassName="h-10 w-7 shrink-0 rounded" /><span className="line-clamp-2 text-xs font-medium">{book.title}</span></button>;
              })}
              {nominees.length === 0 && <p className="rounded-xl bg-muted/20 p-3 text-xs text-muted-foreground">Tus elegidos mensuales aparecerán aquí.</p>}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">2 · La final</p><span className="text-xs text-primary">{finalists.length}/2</span></div>
            <p className="mt-1 text-xs text-muted-foreground">De los cuatro, escoge los dos finalistas.</p>
            <div className="mt-3 space-y-2">
              {semiBooks.map((book) => {
                const selected = finalists.includes(book.id);
                const blocked = !selected && finalists.length >= 2;
                return <button type="button" key={book.id} disabled={blocked} onClick={() => toggleFinalist(book.id)} className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left transition-all disabled:opacity-40 ${selected ? "border-primary bg-primary/10" : "border-border/35 bg-background/35 hover:border-violet-400/45"}`}><BookCoverImage src={book.coverUrl} alt="" title={book.title} className="h-10 w-7 shrink-0 rounded object-cover" fallbackClassName="h-10 w-7 shrink-0 rounded" /><span className="line-clamp-2 text-xs font-medium">{book.title}</span></button>;
              })}
              {semiBooks.length === 0 && <p className="rounded-xl bg-muted/20 p-3 text-xs text-muted-foreground">Primero necesitas cuatro semifinalistas.</p>}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">3 · Libro del año</p>{winner && <Trophy className="h-4 w-4 text-primary" />}</div>
            <p className="mt-1 text-xs text-muted-foreground">La elección definitiva entre tus dos finalistas.</p>
            <div className="mt-3 space-y-2">
              {finalBooks.map((book) => {
                const selected = winnerId === book.id;
                return <button type="button" key={book.id} onClick={() => { const nextWinner = selected ? "" : book.id; setWinnerId(nextWinner); saveSelection(monthlyPicks, semifinalists, finalists, nextWinner); }} className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left transition-all ${selected ? "border-primary bg-primary/15 shadow-md shadow-primary/10" : "border-border/35 bg-background/35 hover:border-primary/45"}`}><BookCoverImage src={book.coverUrl} alt="" title={book.title} className="h-12 w-8 shrink-0 rounded object-cover" fallbackClassName="h-12 w-8 shrink-0 rounded" /><span className="min-w-0"><span className="line-clamp-2 block text-xs font-semibold">{book.title}</span><span className={`mt-1 block text-[10px] ${selected ? "text-primary" : "text-muted-foreground"}`}>{selected ? "Tu libro del año" : "Elegir ganador"}</span></span></button>;
              })}
              {winner && (
                <div className="relative mt-4 overflow-hidden rounded-2xl border border-primary/35 bg-gradient-to-b from-primary/[0.13] to-background/20 p-4 text-center">
                  <div className="absolute -top-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-primary/20 blur-2xl" />
                  <p className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Ganador del año</p>
                  <BookCoverImage
                    src={winner.coverUrl}
                    alt={winner.title}
                    title={winner.title}
                    className="relative mx-auto mt-3 h-52 w-auto max-w-[75%] rounded-lg object-cover shadow-2xl shadow-black/45"
                    fallbackClassName="relative mx-auto mt-3 flex h-52 w-32 items-center justify-center rounded-lg shadow-2xl shadow-black/45"
                  />
                  <p className="relative mt-3 font-display text-base font-semibold leading-tight">{winner.title}</p>
                  <p className="relative mt-1 text-xs text-muted-foreground">{winner.author}</p>
                </div>
              )}
              {finalBooks.length === 0 && <p className="rounded-xl bg-muted/20 p-3 text-xs text-muted-foreground">Tus dos finalistas se enfrentarán aquí.</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Diferencia con el año anterior: verde si sube, rojo si baja. */
function Delta({ current, previous, previousYear, unit }: { current: number; previous: number; previousYear: number | string; unit: string }) {
  if (previous <= 0) return null;
  const diff = current - previous;
  if (diff === 0) return <span className="text-muted-foreground">Igual que en {previousYear}</span>;
  const up = diff > 0;
  return (
    <span className={up ? "text-emerald-500" : "text-red-500 dark:text-red-400"}>
      {up ? <TrendingUp className="mr-1 inline h-3 w-3" /> : <TrendingDown className="mr-1 inline h-3 w-3" />}
      {up ? "+" : "−"}{Math.abs(diff).toLocaleString("es-ES")} {unit} vs {previousYear}
    </span>
  );
}

export default function Dashboard() {
  const { books } = useBooksContext();
  const { user } = useAuth();
  const { habits } = useReadingHabits();
  const { rereads, deleteReread } = useRereads();

  const years = useMemo(() => {
    const yearSet = new Set<number>();
    yearSet.add(new Date().getFullYear());
    books.forEach((b) => yearSet.add(getBookYear(b)));
    rereads.forEach((reread) => yearSet.add(rereadYear(reread.finishedAt)));
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [books, rereads]);

  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  // Mes: "all" = todo el año; si no, 0-11. Filtra el resumen, los gustos, cómo lees y los destacados.
  const [selectedMonth, setSelectedMonth] = useState<"all" | number>("all");
  const monthName = selectedMonth === "all" ? "" : new Date(2000, selectedMonth, 1).toLocaleDateString("es-ES", { month: "long" });
  const periodLabel = selectedMonth === "all" ? String(selectedYear) : `${monthName} de ${selectedYear}`;
  const inPeriod = (e: ReadingEvent) => selectedMonth === "all" || getReadingEventMonth(e) === selectedMonth;

  /** Lecturas de un año: libros terminados + relecturas terminadas (igual que el resto de la web). */
  const readingsOf = useMemo(() => (year: number): ReadingEvent[] => {
    const finished = books.filter((b) => b.status === "finished" && getBookYear(b) === year);
    const rereadEvents = rereads
      .filter((r) => rereadYear(r.finishedAt) === year)
      .flatMap((r) => {
        const original = books.find((b) => b.id === r.bookId);
        return original ? [makeRereadEvent(original, r)] : [];
      });
    return [...finished, ...rereadEvents];
  }, [books, rereads]);

  // Todo el año (para el resumen del año, compartir y el libro del año) y el periodo elegido (año o mes).
  const fullYearEvents = useMemo(() => readingsOf(selectedYear), [readingsOf, selectedYear]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const yearReadingEvents = useMemo(() => fullYearEvents.filter(inPeriod), [fullYearEvents, selectedMonth]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const prevYearEvents = useMemo(() => readingsOf(selectedYear - 1).filter(inPeriod), [readingsOf, selectedYear, selectedMonth]);
  const yearRereads = useMemo(() => rereads.filter((r) => rereadYear(r.finishedAt) === selectedYear), [rereads, selectedYear]);

  const totalPages = useMemo(() => yearReadingEvents.reduce((s, b) => s + (b.totalPages || 0), 0), [yearReadingEvents]);
  const prevPages = useMemo(() => prevYearEvents.reduce((s, b) => s + (b.totalPages || 0), 0), [prevYearEvents]);
  const avgPagesPerBook = yearReadingEvents.length ? Math.round(totalPages / yearReadingEvents.length) : 0;
  const yearDaysRead = (habits[String(selectedYear)] || []).length;
  const daysRead = selectedMonth === "all" ? yearDaysRead
    : (habits[String(selectedYear)] || []).filter((d) => Number(String(d).slice(5, 7)) - 1 === selectedMonth).length;
  const physicalCount = yearReadingEvents.filter((b) => b.format === "Físico").length;
  const digitalCount = yearReadingEvents.filter((b) => b.format === "Digital").length;
  const bestStreak = useMemo(() => {
    const days = [...(habits[String(selectedYear)] || [])].sort();
    let best = days.length ? 1 : 0, run = 1;
    for (let i = 1; i < days.length; i++) {
      const diff = Math.round((new Date(days[i]).getTime() - new Date(days[i - 1]).getTime()) / 86400000);
      run = diff === 1 ? run + 1 : diff === 0 ? run : 1;
      best = Math.max(best, run);
    }
    return best;
  }, [habits, selectedYear]);
  // «Tu año lector»: el del año en curso se desbloquea el 26 de diciembre; los anteriores, siempre.
  const { profile } = useProfile();
  const { toast } = useToast();
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const nowDate = new Date();
  const wrappedUnlocked = selectedYear < nowDate.getFullYear() || (selectedYear === nowDate.getFullYear() && nowDate.getMonth() === 11 && nowDate.getDate() >= 26);

  const avgRating = useMemo(() => {
    const rated = yearReadingEvents.filter((b) => b.rating > 0);
    return rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0;
  }, [yearReadingEvents]);

  // —— Tus gustos ——
  const genreData = useMemo(() => {
    const map: Record<string, number> = {};
    yearReadingEvents.forEach((b) => { const g = b.genre || "Sin género"; map[g] = (map[g] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [yearReadingEvents]);

  const genreColorMap: Record<string, string> = Object.fromEntries(
    Object.entries(GENRE_COLORS).map(([genre, cls]) => {
      const match = cls.match(/bg-\[hsl\(([^)]+)\)\]/);
      return [genre, match ? `hsl(${match[1]})` : "hsl(28,56%,36%)"];
    })
  );
  const FALLBACK_COLORS = ["hsl(28,56%,36%)", "hsl(38,72%,50%)", "hsl(142,52%,36%)", "hsl(270,50%,50%)"];

  const topAuthors = useMemo(() => {
    const map = new Map<string, { count: number; ratingSum: number; rated: number }>();
    yearReadingEvents.forEach((b) => {
      splitAuthors(b.author).forEach((name) => {
        const a = map.get(name) ?? { count: 0, ratingSum: 0, rated: 0 };
        a.count++;
        if (b.rating > 0) { a.ratingSum += b.rating; a.rated++; }
        map.set(name, a);
      });
    });
    return [...map.entries()]
      .map(([author, a]) => ({ author, count: a.count, avg: a.rated ? a.ratingSum / a.rated : null }))
      .sort((a, b) => b.count - a.count || a.author.localeCompare(b.author))
      .slice(0, 5);
  }, [yearReadingEvents]);
  const authorCount = useMemo(() => new Set(yearReadingEvents.flatMap((b) => splitAuthors(b.author))).size, [yearReadingEvents]);

  // Etiquetas que pones a tus libros: cuántas lecturas y qué nota media les das.
  const topTags = useMemo(() => {
    const map = new Map<string, { name: string; count: number; sum: number; rated: number }>();
    yearReadingEvents.forEach((b) => {
      new Set((b.tags || []).map((t) => t.trim()).filter(Boolean)).forEach((tag) => {
        const key = tag.toLocaleLowerCase("es");
        const row = map.get(key) || { name: tag, count: 0, sum: 0, rated: 0 };
        row.count += 1;
        if (b.rating > 0) { row.sum += b.rating; row.rated += 1; }
        map.set(key, row);
      });
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")).slice(0, 12);
  }, [yearReadingEvents]);

  // Valoración por aspectos: qué es lo que mejor puntúas (cada libro cuenta una vez).
  const aspectSummary = useMemo(() => summarizeAspects(yearReadingEvents), [yearReadingEvents]);
  const aspectBooks = useMemo(() => new Set(yearReadingEvents.filter((b) => b.aspectRatings && Object.keys(b.aspectRatings).length).map((b) => b.id)).size, [yearReadingEvents]);

  const topSagas = useMemo(() => {
    const map = new Map<string, number>();
    yearReadingEvents.forEach((b) => { if (b.hasSaga && b.saga) map.set(b.saga, (map.get(b.saga) ?? 0) + 1); });
    return [...map.entries()].map(([saga, count]) => ({ saga, count })).sort((a, b) => b.count - a.count || a.saga.localeCompare(b.saga)).slice(0, 5);
  }, [yearReadingEvents]);
  const sagaCount = useMemo(() => new Set(yearReadingEvents.filter((b) => b.hasSaga && b.saga).map((b) => b.saga)).size, [yearReadingEvents]);

  // —— Cómo lees: ritmo (sólo libros con fecha de inicio y fin; las relecturas no la tienen fiable) ——
  const pace = useMemo(() => {
    const durations = yearReadingEvents
      .filter((b) => !b.rereadFinishedAt)
      .map((b) => {
        const start = parseFlexibleDate(b.startDate);
        const end = parseFlexibleDate(b.endDate);
        if (!start || !end || end < start) return null;
        const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
        return { book: b, days };
      })
      .filter((x): x is { book: ReadingEvent; days: number } => Boolean(x));
    if (!durations.length) return null;
    const totalDays = durations.reduce((s, d) => s + d.days, 0);
    const pages = durations.reduce((s, d) => s + (d.book.totalPages || 0), 0);
    const sorted = [...durations].sort((a, b) => a.days - b.days);
    return {
      count: durations.length,
      avgDays: totalDays / durations.length,
      pagesPerDay: pages / totalDays,
      fastest: sorted[0],
      slowest: sorted[sorted.length - 1],
    };
  }, [yearReadingEvents]);

  // —— Cómo puntúas: cada nota se redondea a la estrella más cercana ——
  const ratingBuckets = useMemo(() => {
    const buckets = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 }));
    let unrated = 0;
    yearReadingEvents.forEach((b) => {
      if (!b.rating) { unrated++; return; }
      const stars = Math.min(5, Math.max(1, Math.round(b.rating)));
      buckets[5 - stars].count++;
    });
    const top = [...buckets].sort((a, b) => b.count - a.count)[0];
    return { buckets, unrated, max: Math.max(1, ...buckets.map((b) => b.count)), mostCommon: top.count ? top.stars : 0 };
  }, [yearReadingEvents]);

  // —— Formatos y gasto (el gasto sólo cuenta libros, no relecturas) ——
  const formats = useMemo(() => {
    const map = new Map<string, number>();
    yearReadingEvents.forEach((b) => { const f = b.format || "Sin formato"; map.set(f, (map.get(f) ?? 0) + 1); });
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [yearReadingEvents]);
  // El gasto cuenta en la fecha de compra si la apuntaste; si no, cuando terminaste el libro.
  const purchasesIn = (year: number, events: ReadingEvent[]) => {
    const byReading = events.filter((b) => !b.rereadFinishedAt && !b.purchaseDate && parsePrice(b.price) > 0);
    const byPurchase = books.filter((b) => {
      if (!b.purchaseDate || parsePrice(b.price) <= 0) return false;
      const [y, m] = b.purchaseDate.split("-").map(Number);
      return y === year && (selectedMonth === "all" || m - 1 === selectedMonth);
    });
    return [...byReading, ...byPurchase];
  };
  const spentOf = (list: Book[]) => list.reduce((s, b) => s + parsePrice(b.price), 0);
  const purchases = useMemo(() => purchasesIn(selectedYear, yearReadingEvents), [books, selectedYear, selectedMonth, yearReadingEvents]); // eslint-disable-line react-hooks/exhaustive-deps
  const spent = spentOf(purchases);
  const prevSpent = useMemo(() => spentOf(purchasesIn(selectedYear - 1, prevYearEvents)), [books, selectedYear, selectedMonth, prevYearEvents]); // eslint-disable-line react-hooks/exhaustive-deps
  const paidBooks = purchases.length;

  // —— Destacados ——
  const withPages = yearReadingEvents.filter((b) => b.totalPages > 0);
  const mostPages = withPages.length ? withPages.reduce((max, b) => (b.totalPages > max.totalPages ? b : max)) : null;
  const leastPages = withPages.length ? withPages.reduce((min, b) => (b.totalPages < min.totalPages ? b : min)) : null;
  // Mejor valorado: si varios empatan con la nota más alta, se muestran todos (no solo el último).
  const topRating = yearReadingEvents.reduce((max, b) => Math.max(max, b.rating || 0), 0);
  const topRatedBooks = topRating > 0
    ? yearReadingEvents.filter((b) => b.rating === topRating).filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i)
    : [];

  // —— El libro del año: opciones de cada mes (las relecturas cuentan con su libro original) ——
  const bookOfYearMonths = useMemo(() => {
    const months: Book[][] = Array.from({ length: 12 }, () => []);
    fullYearEvents.forEach((event) => {
      const original = event.rereadFinishedAt
        ? books.find((b) => b.id === rereads.find((r) => `reread-${r.id}` === event.id)?.bookId)
        : event;
      if (!original) return;
      const list = months[getReadingEventMonth(event)];
      if (!list.some((b) => b.id === original.id)) list.push(original);
    });
    return months;
  }, [fullYearEvents, books, rereads]);
  const bookOfYearPool = useMemo(() => {
    const seen = new Map<string, Book>();
    bookOfYearMonths.flat().forEach((b) => seen.set(b.id, b));
    return [...seen.values()];
  }, [bookOfYearMonths]);

  const prevYear = selectedMonth === "all" ? selectedYear - 1 : `${monthName} de ${selectedYear - 1}`;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={240}
        icon={TrendingUp}
        eyebrow="Tu historia en cifras"
        title="Dashboard"
        description="Descubre el ritmo de tus lecturas y guarda los capítulos más especiales de tu año."
        actions={<>
          <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
            <SelectTrigger aria-label="Seleccionar año" className="h-10 w-28 border-border/50 bg-background/50"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(v === "all" ? "all" : Number(v))}>
            <SelectTrigger aria-label="Seleccionar mes" className="h-10 w-40 border-border/50 bg-background/50"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo el año</SelectItem>
              {Array.from({ length: 12 }, (_, m) => (
                <SelectItem key={m} value={String(m)}>{new Date(2000, m, 1).toLocaleDateString("es-ES", { month: "long" }).replace(/^./, (c) => c.toUpperCase())}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fullYearEvents.length > 0 && (
            <button
              type="button"
              onClick={() => wrappedUnlocked ? setWrappedOpen(true) : toast({ title: "Disponible el 26 de diciembre", description: `Tu resumen de ${selectedYear} se desbloquea después de Navidad. Mientras tanto, puedes ver el de años anteriores.` })}
              className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${wrappedUnlocked ? "bg-gradient-to-r from-[#7c3aed] to-[#db2777] text-white shadow-lg shadow-fuchsia-900/30" : "border border-border/50 bg-background/50 text-muted-foreground"}`}
            >
              {wrappedUnlocked ? <Sparkles className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              Tu año lector
            </button>
          )}
          {fullYearEvents.length > 0 && <ShareableStats year={selectedYear} books={fullYearEvents} />}
        </>}
      />

      <YearWrapped open={wrappedOpen} onOpenChange={setWrappedOpen} year={selectedYear} entries={fullYearEvents} daysRead={yearDaysRead} bestStreak={bestStreak} name={profile.displayName} userId={user?.id} />

      {yearReadingEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/50 py-24 text-center">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
            <BookOpen className="h-9 w-9 text-primary/40" />
          </div>
          <p className="font-display text-lg text-muted-foreground">No hay libros terminados en {periodLabel}</p>
          <p className="mt-1 text-sm text-muted-foreground/60">Añade libros y márcalos como terminados para ver tus estadísticas</p>
          {books.length === 0 && <Link to="/perfil" className="mt-5 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Empezar en mi perfil</Link>}
        </div>
      ) : (
        <>
          {/* ═══ RESUMEN ═══ */}
          <section>
            <SectionHeader icon={BarChart3} title={`Resumen de ${periodLabel}`} subtitle={selectedMonth === "all" ? "Tu año lector en cuatro cifras." : "Tu mes lector en cuatro cifras."} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <KpiCard value={yearReadingEvents.length} label="Libros leídos" icon={BookOpen}
                hint={<Delta current={yearReadingEvents.length} previous={prevYearEvents.length} previousYear={prevYear} unit="libros" />} />
              <KpiCard value={totalPages.toLocaleString("es-ES")} label="Páginas leídas" icon={BookMarked} accent
                hint={<Delta current={totalPages} previous={prevPages} previousYear={prevYear} unit="páginas" />} />
              <KpiCard value={avgPagesPerBook} label="Páginas por libro (media)" icon={Library} />
              <KpiCard value={avgRating > 0 ? `${avgRating.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★` : "—"} label="Valoración media" icon={Star} accent />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Físicos · digitales", value: `${physicalCount} · ${digitalCount}` },
                { label: "Autores", value: authorCount },
                { label: "Géneros", value: genreData.filter((g) => g.name !== "Sin género").length },
                { label: "Días leídos", value: daysRead },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-border/20 bg-muted/40 p-3 text-center">
                  <p className="font-display text-lg font-bold text-foreground">{stat.value}</p>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ═══ TUS GUSTOS ═══ */}
          <section>
            <SectionHeader icon={Heart} title="Tus gustos" subtitle="Los géneros, las voces y los universos que más te han acompañado." />
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 via-primary/5 to-card p-6">
                <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/20 blur-3xl" />
                <div className="relative">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Tu universo favorito</p>
                  <p className="mt-3 font-display text-3xl font-semibold leading-tight">{genreData[0]?.name || "Aún por descubrir"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{genreData[0] ? `${genreData[0].value} de ${yearReadingEvents.length} lecturas` : ""}</p>
                  {genreData[0] && <div className="mt-4 h-2 overflow-hidden rounded-full bg-background/50"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((genreData[0].value / yearReadingEvents.length) * 100)}%` }} /></div>}
                  <div className="mt-5 space-y-2">
                    {genreData.slice(0, 5).map((genre, index) => (
                      <div key={genre.name} className="flex items-center justify-between text-xs">
                        <span className="flex min-w-0 items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: genreColorMap[genre.name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length] }} /><span className="truncate">{genre.name}</span></span>
                        <span className="font-semibold text-foreground">{genre.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <TopList
                icon={User}
                title="Autores más leídos"
                total={`${authorCount} en total`}
                items={topAuthors.map((a) => ({ key: a.author, name: a.author, count: a.count, extra: a.avg ? `★ ${a.avg.toLocaleString("es-ES", { maximumFractionDigits: 1 })}` : undefined }))}
                empty="Aún no hay autores este año."
              />
              <TopList
                icon={Layers}
                title="Sagas más leídas"
                total={`${sagaCount} en total`}
                items={topSagas.map((s) => ({ key: s.saga, name: s.saga, count: s.count }))}
                empty="Ningún libro de saga este año."
              />
            </div>
            <Card className="mt-4 border-border/30">
              <CardContent className="p-6">
                <p className="flex items-center gap-2 font-display text-base font-semibold"><Tag className="h-4 w-4 text-primary" /> Tus etiquetas</p>
                {topTags.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {topTags.map((t) => (
                      <span key={t.name} className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs">
                        <span className="font-medium">{t.name}</span>
                        <span className="text-muted-foreground">· {t.count} {t.count === 1 ? "libro" : "libros"}</span>
                        {t.rated > 0 && <span className="text-amber-500">★ {(t.sum / t.rated).toLocaleString("es-ES", { maximumFractionDigits: 1 })}</span>}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Ponles etiquetas a tus libros al añadirlos o editarlos (por ejemplo «enemies to lovers», «club de lectura» o «lloré») y aquí verás cuáles lees más y qué nota les das.</p>
                )}
              </CardContent>
            </Card>
            <Card className="mt-4 border-border/30">
              <CardContent className="p-6">
                <p className="flex items-center gap-2 font-display text-base font-semibold"><SlidersHorizontal className="h-4 w-4 text-primary" /> Lo que más valoras</p>
                {aspectSummary.length ? (
                  <>
                    <p className="mt-1 text-xs text-muted-foreground">Media de {aspectBooks} {aspectBooks === 1 ? "libro valorado" : "libros valorados"} por aspectos, de lo que mejor a lo que peor puntúas.</p>
                    <div className="mt-4 space-y-3">
                      {aspectSummary.map((a, i) => (
                        <div key={a.key}>
                          <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className={i === 0 ? "font-semibold" : "font-medium"}>{a.label}</span>
                            <span className="shrink-0 font-semibold tabular-nums text-primary">★ {a.average.toLocaleString("es-ES", { maximumFractionDigits: 1 })}</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted/40">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${(a.average / 5) * 100}%` }} />
                          </div>
                          {a.best.length > 0 && <p className="mt-1 truncate text-[11px] text-muted-foreground">Mejor: {a.best.map((b) => `«${b.title}»`).join(", ")}</p>}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Al terminar o editar un libro, abre «Valorar por aspectos» y puntúa la trama, los personajes, la escritura, el ritmo y la ambientación. Aquí verás qué es lo que más te gusta de lo que lees.</p>
                )}
              </CardContent>
            </Card>
          </section>

          {/* ═══ CÓMO LEES ═══ */}
          <section>
            <SectionHeader icon={Clock} title="Cómo lees" subtitle="Tu ritmo, cómo puntúas y en qué formato te gusta leer." />
            <div className="grid gap-4 lg:grid-cols-3">
              {/* Ritmo */}
              <Card className="border-border/30">
                <CardContent className="flex h-full flex-col p-6">
                  <p className="flex items-center gap-2 font-display text-base font-semibold"><Clock className="h-4 w-4 text-primary" /> Tu ritmo</p>
                  {pace ? (
                    <>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div>
                          <p className="font-display text-3xl font-semibold">{pace.avgDays.toLocaleString("es-ES", { maximumFractionDigits: 1 })}</p>
                          <p className="text-xs text-muted-foreground">días por libro (media)</p>
                        </div>
                        <div>
                          <p className="font-display text-3xl font-semibold">{Math.round(pace.pagesPerDay)}</p>
                          <p className="text-xs text-muted-foreground">páginas al día</p>
                        </div>
                      </div>
                      <div className="mt-5 space-y-3 border-t border-border/40 pt-4">
                        <PaceRow label="El más rápido" book={pace.fastest.book} days={pace.fastest.days} icon={Zap} />
                        {pace.slowest.book.id !== pace.fastest.book.id && <PaceRow label="El más pausado" book={pace.slowest.book} days={pace.slowest.days} icon={Hourglass} />}
                      </div>
                      <p className="mt-auto pt-4 text-[11px] text-muted-foreground">Calculado con {pace.count} libros que tienen fecha de inicio y de fin.</p>
                    </>
                  ) : <p className="mt-4 text-sm text-muted-foreground">Pon fecha de inicio y de fin a tus libros para ver tu ritmo.</p>}
                </CardContent>
              </Card>

              {/* Cómo puntúas */}
              <Card className="border-border/30">
                <CardContent className="flex h-full flex-col p-6">
                  <p className="flex items-center gap-2 font-display text-base font-semibold"><Star className="h-4 w-4 text-primary" /> Cómo puntúas</p>
                  <p className="mt-1 text-xs text-muted-foreground">{ratingBuckets.mostCommon ? `Tu nota más habitual: ${ratingBuckets.mostCommon} ★` : "Aún no has valorado libros este año."}</p>
                  <div className="mt-4 space-y-2.5">
                    {ratingBuckets.buckets.map((b) => (
                      <div key={b.stars} className="flex items-center gap-3 text-xs">
                        <span className="w-8 shrink-0 text-amber-500">{b.stars} ★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted/40"><div className="h-full rounded-full bg-amber-500/80" style={{ width: `${(b.count / ratingBuckets.max) * 100}%` }} /></div>
                        <span className="w-6 shrink-0 text-right font-semibold">{b.count}</span>
                      </div>
                    ))}
                  </div>
                  {ratingBuckets.unrated > 0 && <p className="mt-auto pt-4 text-[11px] text-muted-foreground">{ratingBuckets.unrated} sin valorar · las notas con decimal cuentan en la estrella más cercana.</p>}
                </CardContent>
              </Card>

              {/* Formatos y gasto */}
              <Card className="border-border/30">
                <CardContent className="flex h-full flex-col p-6">
                  <p className="flex items-center gap-2 font-display text-base font-semibold"><Wallet className="h-4 w-4 text-primary" /> Formatos y gasto</p>
                  <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted/40">
                    {formats.map((f, i) => (
                      <div key={f.name} style={{ width: `${(f.count / yearReadingEvents.length) * 100}%`, opacity: 1 - i * 0.25 }} className="h-full bg-primary first:rounded-l-full last:rounded-r-full" title={`${f.name}: ${f.count}`} />
                    ))}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {formats.map((f, i) => (
                      <div key={f.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary" style={{ opacity: 1 - i * 0.25 }} />{f.name}</span>
                        <span><span className="font-semibold">{Math.round((f.count / yearReadingEvents.length) * 100)}%</span> <span className="text-muted-foreground">· {f.count}</span></span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto border-t border-border/40 pt-4">
                    <p className="font-display text-3xl font-semibold">{spent > 0 ? `${spent.toLocaleString("es-ES", { maximumFractionDigits: 0 })} €` : "—"}</p>
                    <p className="text-xs text-muted-foreground">invertidos en {periodLabel}{paidBooks ? ` · ${paidBooks} libros con precio` : ""}</p>
                    <div className="mt-1 text-xs"><Delta current={Math.round(spent)} previous={Math.round(prevSpent)} previousYear={prevYear} unit="€" /></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ═══ DESTACADOS ═══ */}
          <section>
            <SectionHeader icon={Star} title="Destacados" subtitle={selectedMonth === "all" ? "Los libros que marcaron tu año." : `Los libros que marcaron ${monthName}.`} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topRatedBooks.length === 1 && <BookHighlight book={topRatedBooks[0]} label="Mejor valorado" metric={`${formatRating(topRating)} ★`} icon={Star} />}
              {topRatedBooks.length > 1 && <TopRatedHighlight books={topRatedBooks} rating={topRating} />}
              {mostPages && <BookHighlight book={mostPages} label="Más páginas" metric={`${mostPages.totalPages.toLocaleString("es-ES")} páginas`} icon={TrendingUp} />}
              {leastPages && <BookHighlight book={leastPages} label="Menos páginas" metric={`${leastPages.totalPages.toLocaleString("es-ES")} páginas`} icon={TrendingDown} />}
            </div>

            {yearRereads.length > 0 && (
              <Card className="mt-4 border-primary/20 bg-primary/[0.035]">
                <CardContent className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="rounded-xl bg-primary/10 p-2"><RotateCcw className="h-4 w-4 text-primary" /></div>
                    <div>
                      <p className="font-display text-lg font-semibold">Releídos</p>
                      <p className="text-xs text-muted-foreground">Historias a las que has vuelto este año.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {yearRereads.map((reread) => {
                      const book = books.find((item) => item.id === reread.bookId);
                      if (!book) return null;
                      return (
                        <span key={reread.id} className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-background/60 py-1 pl-3 pr-1 text-sm font-medium">
                          <span>{book.title}</span>
                          <button
                            type="button"
                            aria-label={`Eliminar la relectura de ${book.title}`}
                            title="Eliminar esta relectura"
                            onClick={async () => {
                              if (!window.confirm(`¿Quitar “${book.title}” de tus relecturas? El libro original no se borrará.`)) return;
                              const removed = await deleteReread(reread.id);
                              if (!removed) window.alert("No se pudo eliminar la relectura. Inténtalo de nuevo.");
                            }}
                            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus:outline-none focus:ring-2 focus:ring-destructive/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </section>

          {/* ═══ EL LIBRO DEL AÑO ═══ */}
          {selectedMonth === "all" && <BookOfYear year={selectedYear} books={bookOfYearPool} monthBooksList={bookOfYearMonths} userId={user?.id} />}
        </>
      )}
    </div>
  );
}

/** Lista corta (top 5) con enlace a la página completa de Autores y Sagas. */
function TopList({ icon: Icon, title, total, items, empty }: {
  icon: React.ElementType;
  title: string;
  total: string;
  items: { key: string; name: string; count: number; extra?: string }[];
  empty: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Card className="border-border/30">
      <CardContent className="flex h-full flex-col p-6">
        <div className="mb-4">
          <p className="flex items-center gap-2 font-display text-base font-semibold"><Icon className="h-4 w-4 shrink-0 text-primary" /> {title}</p>
          <p className="ml-6 text-xs text-muted-foreground">{total}</p>
        </div>
        {items.length ? (
          <ol className="space-y-3">
            {items.map((item, i) => (
              <li key={item.key} className="flex gap-2">
                <span className="w-4 shrink-0 pt-0.5 text-xs text-muted-foreground">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={item.name}>{item.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted/40"><div className="h-full rounded-full bg-primary/70" style={{ width: `${(item.count / max) * 100}%` }} /></div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{item.count} {item.count === 1 ? "libro" : "libros"}{item.extra && <span className="ml-1.5 text-amber-500">{item.extra}</span>}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-muted-foreground">{empty}</p>}
        <Link to="/autores-sagas" className="mt-auto pt-4 text-xs font-medium text-primary hover:underline">Ver todos en Autores y Sagas →</Link>
      </CardContent>
    </Card>
  );
}

/** Fila con portada pequeña para el libro más rápido / más pausado. */
function PaceRow({ label, book, days, icon: Icon }: { label: string; book: Book; days: number; icon: React.ElementType }) {
  return (
    <div className="flex items-center gap-3">
      <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-12 w-8 shrink-0 rounded object-cover shadow-sm" fallbackClassName="h-12 w-8 shrink-0 rounded" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Icon className="h-3 w-3 text-primary" /> {label}</p>
        <p className="line-clamp-2 text-sm font-medium leading-tight" title={book.title}>{book.title}</p>
      </div>
      <span className="shrink-0 text-xs font-semibold">{days} {days === 1 ? "día" : "días"}</span>
    </div>
  );
}
