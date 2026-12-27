import { useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useBooksContext } from "@/components/BooksContext";
import { useMonthlyProgress } from "@/hooks/useMonthlyProgress";
import { useReadingHabits } from "@/hooks/useReadingHabits";
import { splitAuthors } from "@/lib/authors";
import { getBookYear, getBookMonth, parseFlexibleDate } from "@/lib/dateUtils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Trophy, Target, BookOpen, Flame, Star, Crown, Zap,
  BookMarked, Library, Calendar, Medal, Sparkles, Check,
  Lock, Globe, Heart, Compass, TrendingUp, Cake, Sun, CalendarCheck, Rocket, Gem, Mountain,
  Users, Award, Layers, RotateCcw, Trash2, TreePine,
} from "lucide-react";
import { isChristmasSeason } from "@/components/ChristmasDecor";
import { CreateAchievementDialog } from "@/components/CreateAchievementDialog";
import { useCustomAchievements, bookMatchesRule, describeRule } from "@/hooks/useCustomAchievements";
import { useToast } from "@/hooks/use-toast";
import { useRereads } from "@/hooks/useRereads";
import { useReadingGoals } from "@/hooks/useReadingGoals";
import { useProfile } from "@/hooks/useProfile";
import { computeBingo, type BingoReading } from "@/lib/bingo";
import { ReadingBingo } from "@/components/ReadingBingo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AchievementCategory = "constancia" | "volumen" | "exploración" | "personal";

interface Achievement {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  unlocked: boolean;
  progress: { current: number; target: number };
  color: string;
  category: AchievementCategory;
  /** Sólo en los logros personalizados: permite borrarlos. */
  onDelete?: () => void;
}

const CATEGORY_META: Record<AchievementCategory, { label: string; hint: string; icon: React.ReactNode; gradient: string; tint: string }> = {
  constancia: { label: "Constancia", hint: "Rachas y días de lectura", icon: <Flame className="h-5 w-5" />, gradient: "from-orange-500/15 via-amber-500/5 to-transparent", tint: "text-orange-400" },
  volumen: { label: "Volumen", hint: "Libros y páginas del año", icon: <TrendingUp className="h-5 w-5" />, gradient: "from-blue-500/15 via-indigo-500/5 to-transparent", tint: "text-blue-400" },
  exploración: { label: "Exploración", hint: "Géneros, autores y sagas", icon: <Compass className="h-5 w-5" />, gradient: "from-emerald-500/15 via-teal-500/5 to-transparent", tint: "text-emerald-400" },
  personal: { label: "Personales", hint: "Los logros que creas tú", icon: <Sparkles className="h-5 w-5" />, gradient: "from-primary/20 via-primary/5 to-transparent", tint: "text-primary" },
};

// --- Achievement Card ---
function AchievementCard({ a }: { a: Achievement }) {
  const pct = (a.progress.current / a.progress.target) * 100;
  const isInProgress = !a.unlocked && a.progress.current > 0;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 transition-all duration-300",
        a.unlocked
          ? "border-border/40 bg-card shadow-lg"
          : isInProgress
          ? "border-border/30 bg-card/80"
          : "border-border/15 bg-muted/20"
      )}
    >
      {a.unlocked && (
        <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-20 blur-xl" style={{ backgroundColor: a.color }} aria-hidden="true" />
      )}

      <div className="relative flex items-start gap-4">
        <div
          className={cn(
            "relative grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl transition-all",
            a.unlocked
              ? "text-white shadow-lg"
              : isInProgress
              ? "bg-muted/60 text-muted-foreground"
              : "bg-muted/30 text-muted-foreground/40"
          )}
          style={a.unlocked ? { backgroundColor: a.color, boxShadow: `0 4px 20px color-mix(in srgb, ${a.color} 25%, transparent)` } : undefined}
        >
          {a.unlocked || isInProgress ? a.icon : <Lock className="h-5 w-5" />}
          {a.unlocked && (
            <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-card" style={{ color: a.color, boxShadow: `0 0 0 2px ${a.color}` }} aria-label="Conseguido">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={cn(
            "font-display text-sm font-semibold",
            a.unlocked ? "text-foreground" : isInProgress ? "text-foreground/80" : "text-muted-foreground/60"
          )}>
            {a.title}
          </p>
          <p className={cn("mt-0.5 text-[11px]", a.unlocked ? "text-muted-foreground" : "text-muted-foreground/50")}>
            {a.description}
          </p>

          <div className="mt-2.5 space-y-1">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted/40">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  a.unlocked ? "" : isInProgress ? "bg-primary/55" : "bg-muted-foreground/10"
                )}
                style={{ width: `${Math.min(pct, 100)}%`, ...(a.unlocked ? { backgroundColor: a.color } : {}) }}
              />
            </div>
            <div className="flex min-h-[22px] items-center justify-between gap-2">
              <p className={cn("text-[10px] tabular-nums", a.unlocked ? "text-muted-foreground" : "text-muted-foreground/50")}>
                {a.progress.current.toLocaleString("es-ES")} / {a.progress.target.toLocaleString("es-ES")}
              </p>
              {a.onDelete && (
                <button type="button" onClick={a.onDelete} aria-label={`Borrar el logro ${a.title}`} title="Borrar logro"
                  className="rounded-lg p-1 text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Achievements() {
  const { books } = useBooksContext();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [categoryFilter, setCategoryFilter] = useState<AchievementCategory | "all">("all");

  const finishedBooks = useMemo(() => books.filter(b => b.status === "finished"), [books]);

  const yearFinished = useMemo(() => {
    return finishedBooks.filter(b => getBookYear(b) === selectedYear);
  }, [finishedBooks, selectedYear]);

  // Se usa el mismo hook que la página de Hábitos (Supabase) en vez de
  // leer una copia local en localStorage que nunca se refrescaba y podía
  // quedar vacía en una sesión/dispositivo nuevo.
  const { habits } = useReadingHabits();
  const yearDays = useMemo(() => habits[String(selectedYear)] || [], [habits, selectedYear]);

  const maxStreak = useMemo(() => {
    const allDays = [...yearDays].sort();
    if (allDays.length === 0) return 0;
    let max = 1, current = 1;
    for (let i = 1; i < allDays.length; i++) {
      const prev = new Date(allDays[i - 1]);
      const curr = new Date(allDays[i]);
      const diff = (curr.getTime() - prev.getTime()) / 86400000;
      if (diff === 1) { current++; max = Math.max(max, current); }
      else if (diff > 1) current = 1;
    }
    return Math.max(max, current);
  }, [yearDays]);

  const totalReadDays = yearDays.length;
  const uniqueAuthors = useMemo(() => new Set(yearFinished.flatMap(b => splitAuthors(b.author))).size, [yearFinished]);
  const uniqueGenres = useMemo(() => new Set(yearFinished.filter(b => b.genre).map(b => b.genre)).size, [yearFinished]);
  const fiveStarBooks = useMemo(() => yearFinished.filter(b => b.rating === 5).length, [yearFinished]);
  const uniqueSagas = useMemo(() => new Set(yearFinished.filter(b => b.hasSaga && b.saga).map(b => b.saga)).size, [yearFinished]);
  const formatsUsed = useMemo(() => new Set(yearFinished.filter(b => b.format).map(b => b.format)).size, [yearFinished]);

  // Logro de cumpleaños: haber leído (marcado en Hábitos) o terminado un libro ese día.
  const { profile } = useProfile();
  const birthdayMatch = profile.birthday.match(/^\d{4}-(\d{2})-(\d{2})/);
  const birthdayThisYear = birthdayMatch ? `${selectedYear}-${birthdayMatch[1]}-${birthdayMatch[2]}` : "";
  const readOnBirthday = useMemo(() => {
    if (!birthdayThisYear) return false;
    return yearDays.includes(birthdayThisYear) || yearFinished.some((b) => parseFlexibleDate(b.endDate)?.toLocaleDateString("en-CA") === birthdayThisYear);
  }, [birthdayThisYear, yearDays, yearFinished]);

  // Logro de temporada: terminar un libro entre el 24 de diciembre y el 6 de enero.
  const underTreeCount = useMemo(() => {
    const from = `${selectedYear}-12-24`;
    const to = `${selectedYear + 1}-01-06`;
    return finishedBooks.filter((b) => {
      const d = parseFlexibleDate(b.endDate)?.toLocaleDateString("en-CA");
      return !!d && d >= from && d <= to;
    }).length;
  }, [finishedBooks, selectedYear]);
  // Solo se ve en temporada navideña, o si ya lo conseguiste ese año.
  const showUnderTree = isChristmasSeason() || underTreeCount > 0;

  // —— Datos para los logros nuevos ——
  const monthly = useMonthlyProgress(selectedYear);
  const { rereads } = useRereads();
  const { goals: yearGoals } = useReadingGoals();
  const yearRereads = useMemo(
    () => rereads.filter((r) => parseFlexibleDate(r.finishedAt)?.getFullYear() === selectedYear),
    [rereads, selectedYear]
  );
  // Igual que la Biblioteca: el objetivo cuenta libros terminados + relecturas.
  const yearGoal = yearGoals[selectedYear] ?? 0;
  const yearReadings = yearFinished.length + yearRereads.length;
  // Bingo lector: lecturas del año (libros terminados y relecturas, cada una con sus fechas y su nota).
  const bingo = useMemo(() => {
    const rereadReadings: BingoReading[] = yearRereads.flatMap((r) => {
      const original = books.find((b) => b.id === r.bookId);
      return original ? [{ ...original, id: `reread-${r.id}`, startDate: r.startedAt, endDate: r.finishedAt, rating: r.rating, notes: r.notes, isReread: true }] : [];
    });
    return computeBingo([...yearFinished, ...rereadReadings], finishedBooks, selectedYear);
  }, [yearFinished, yearRereads, books, finishedBooks, selectedYear]);
  const totalPages = useMemo(() => yearFinished.reduce((s, b) => s + b.totalPages, 0) + yearRereads.reduce((s, r) => s + Math.max(r.pagesRead || 0, books.find((b) => b.id === r.bookId)?.totalPages || 0), 0), [yearFinished, yearRereads, books]);
  const daysInYear = (selectedYear % 4 === 0 && selectedYear % 100 !== 0) || selectedYear % 400 === 0 ? 366 : 365;
  const monthsWithReading = useMemo(() => {
    const months = new Set<number>(yearFinished.map((b) => getBookMonth(b)));
    yearRereads.forEach((r) => { const d = parseFlexibleDate(r.finishedAt); if (d) months.add(d.getMonth()); });
    return months.size;
  }, [yearFinished, yearRereads]);
  const longestBook = useMemo(() => yearFinished.reduce((max, b) => Math.max(max, b.totalPages || 0), 0), [yearFinished]);
  const topAuthor = useMemo(() => {
    const counts = new Map<string, number>();
    yearFinished.forEach((b) => splitAuthors(b.author).forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1)));
    let best = { name: "", count: 0 };
    counts.forEach((count, name) => { if (count > best.count) best = { name, count }; });
    return best;
  }, [yearFinished]);
  // Saga completa: todos los libros que tienes de esa saga (al menos 2) están
  // terminados y el último se terminó en el año elegido.
  const completedSagas = useMemo(() => {
    const bySaga = new Map<string, typeof books>();
    books.forEach((b) => { if (b.hasSaga && b.saga) bySaga.set(b.saga, [...(bySaga.get(b.saga) ?? []), b]); });
    let count = 0;
    bySaga.forEach((sagaBooks) => {
      if (sagaBooks.length < 2 || sagaBooks.some((b) => b.status !== "finished")) return;
      const lastYear = Math.max(...sagaBooks.map((b) => getBookYear(b)));
      if (lastYear === selectedYear) count++;
    });
    return count;
  }, [books, selectedYear]);

  // —— Logros personalizados del año elegido ——
  const { toast } = useToast();
  const { items: customItems, add: addCustom, remove: removeCustom } = useCustomAchievements();
  const customAchievements: Achievement[] = useMemo(() => customItems
    .filter((c) => c.year === selectedYear)
    .map((c) => {
      const current = yearFinished.filter((b) => bookMatchesRule(b, c.ruleType, c.ruleValue)).length;
      return {
        id: `custom-${c.id}`,
        icon: <span className="text-2xl leading-none">{c.emoji}</span>,
        title: c.title,
        description: describeRule(c),
        unlocked: current >= c.target,
        progress: { current: Math.min(current, c.target), target: c.target },
        color: "var(--primary)",
        category: "personal" as const,
        onDelete: async () => {
          if (!window.confirm(`¿Borrar el logro «${c.title}»?`)) return;
          const error = await removeCustom(c.id);
          if (error) toast({ title: "No se pudo borrar el logro", description: error, variant: "destructive" });
        },
      };
    }), [customItems, selectedYear, yearFinished, removeCustom, toast]);

  const builtInAchievements: Achievement[] = useMemo(() => [
    // —— CONSTANCIA ——
    { id: "streak_3", icon: <Flame className="h-6 w-6" />, title: "Chispa", description: "3 días seguidos leyendo", unlocked: maxStreak >= 3, progress: { current: Math.min(maxStreak, 3), target: 3 }, color: "hsl(25, 80%, 55%)", category: "constancia" as const },
    { id: "streak_7", icon: <Flame className="h-6 w-6" />, title: "Semana en Llamas", description: "7 días seguidos leyendo", unlocked: maxStreak >= 7, progress: { current: Math.min(maxStreak, 7), target: 7 }, color: "hsl(15, 85%, 50%)", category: "constancia" as const },
    { id: "streak_14", icon: <Zap className="h-6 w-6" />, title: "Quincena de Fuego", description: "14 días seguidos leyendo", unlocked: maxStreak >= 14, progress: { current: Math.min(maxStreak, 14), target: 14 }, color: "hsl(40, 90%, 50%)", category: "constancia" as const },
    { id: "streak_30", icon: <Crown className="h-6 w-6" />, title: "Imparable", description: "30 días seguidos leyendo", unlocked: maxStreak >= 30, progress: { current: Math.min(maxStreak, 30), target: 30 }, color: "hsl(50, 95%, 50%)", category: "constancia" as const },
    { id: "streak_60", icon: <Flame className="h-6 w-6" />, title: "Llama Eterna", description: "60 días seguidos leyendo", unlocked: maxStreak >= 60, progress: { current: Math.min(maxStreak, 60), target: 60 }, color: "hsl(5, 85%, 50%)", category: "constancia" as const },
    { id: "50_days", icon: <Calendar className="h-6 w-6" />, title: "Medio Centenar", description: `50 días de lectura en ${selectedYear}`, unlocked: totalReadDays >= 50, progress: { current: Math.min(totalReadDays, 50), target: 50 }, color: "hsl(30, 70%, 50%)", category: "constancia" as const },
    { id: "100_days", icon: <Calendar className="h-6 w-6" />, title: "Centenario", description: `100 días de lectura en ${selectedYear}`, unlocked: totalReadDays >= 100, progress: { current: Math.min(totalReadDays, 100), target: 100 }, color: "hsl(20, 75%, 45%)", category: "constancia" as const },
    { id: "200_days", icon: <Sparkles className="h-6 w-6" />, title: "Leyenda", description: `200 días de lectura en ${selectedYear}`, unlocked: totalReadDays >= 200, progress: { current: Math.min(totalReadDays, 200), target: 200 }, color: "hsl(10, 80%, 40%)", category: "constancia" as const },
    { id: "365_days", icon: <Sun className="h-6 w-6" />, title: "Año Lector", description: `Lee todos los días de ${selectedYear}`, unlocked: totalReadDays >= daysInYear, progress: { current: Math.min(totalReadDays, daysInYear), target: daysInYear }, color: "hsl(45, 90%, 50%)", category: "constancia" as const },
    { id: "all_months", icon: <CalendarCheck className="h-6 w-6" />, title: "Todo el Año", description: `Al menos un libro cada mes de ${selectedYear}`, unlocked: monthsWithReading >= 12, progress: { current: monthsWithReading, target: 12 }, color: "hsl(35, 80%, 50%)", category: "constancia" as const },
    { id: "month_by_month", icon: <CalendarCheck className="h-6 w-6" />, title: "Mes a Mes", description: monthly.summary.monthsWithGoal ? `Cumple la meta de todos los meses con reto en ${selectedYear}` : "Ponte metas en Retos Mensuales y cúmplelas todas", unlocked: monthly.summary.monthsWithGoal > 0 && monthly.summary.monthsCompleted === monthly.summary.monthsWithGoal, progress: { current: monthly.summary.monthsCompleted, target: Math.max(monthly.summary.monthsWithGoal, 1) }, color: "hsl(185, 65%, 42%)", category: "constancia" as const },
    ...(showUnderTree ? [{ id: "under_tree", icon: <TreePine className="h-6 w-6" />, title: "Lectura bajo el árbol", description: `Termina un libro entre el 24 de diciembre de ${selectedYear} y el 6 de enero`, unlocked: underTreeCount >= 1, progress: { current: Math.min(underTreeCount, 1), target: 1 }, color: "hsl(355, 72%, 50%)", category: "constancia" as const }] : []),
    { id: "birthday_read", icon: <Cake className="h-6 w-6" />, title: "Lectura de cumpleaños", description: birthdayThisYear ? `Lee el día de tu cumpleaños en ${selectedYear}` : "Pon tu fecha de nacimiento en el perfil y lee ese día", unlocked: readOnBirthday, progress: { current: readOnBirthday ? 1 : 0, target: 1 }, color: "hsl(330, 70%, 55%)", category: "constancia" as const },

    // —— VOLUMEN ——
    { id: "five_books", icon: <BookMarked className="h-6 w-6" />, title: "Lector Novato", description: `Termina 5 libros en ${selectedYear}`, unlocked: yearReadings >= 5, progress: { current: Math.min(yearReadings, 5), target: 5 }, color: "hsl(220, 65%, 50%)", category: "volumen" as const },
    { id: "ten_books", icon: <Library className="h-6 w-6" />, title: "Lector Dedicado", description: `Termina 10 libros en ${selectedYear}`, unlocked: yearReadings >= 10, progress: { current: Math.min(yearReadings, 10), target: 10 }, color: "hsl(240, 55%, 55%)", category: "volumen" as const },
    { id: "25_books", icon: <Trophy className="h-6 w-6" />, title: "Bibliófilo", description: `Termina 25 libros en ${selectedYear}`, unlocked: yearReadings >= 25, progress: { current: Math.min(yearReadings, 25), target: 25 }, color: "hsl(260, 50%, 55%)", category: "volumen" as const },
    { id: "50_books", icon: <Crown className="h-6 w-6" />, title: "Devoralibros", description: `Termina 50 libros en ${selectedYear}`, unlocked: yearReadings >= 50, progress: { current: Math.min(yearReadings, 50), target: 50 }, color: "hsl(280, 55%, 50%)", category: "volumen" as const },
    { id: "75_books", icon: <Trophy className="h-6 w-6" />, title: "Insaciable", description: `Termina 75 libros en ${selectedYear}`, unlocked: yearReadings >= 75, progress: { current: Math.min(yearReadings, 75), target: 75 }, color: "hsl(290, 55%, 50%)", category: "volumen" as const },
    { id: "100_books", icon: <Crown className="h-6 w-6" />, title: "Centenario de Libros", description: `Termina 100 libros en ${selectedYear}`, unlocked: yearReadings >= 100, progress: { current: Math.min(yearReadings, 100), target: 100 }, color: "hsl(300, 60%, 45%)", category: "volumen" as const },
    { id: "goal_reached", icon: <Target className="h-6 w-6" />, title: "Objetivo Cumplido", description: yearGoal > 0 ? `Llega a tu objetivo de ${yearGoal} libros en ${selectedYear}` : "Ponte un objetivo anual en tu perfil y cúmplelo", unlocked: yearGoal > 0 && yearReadings >= yearGoal, progress: { current: yearGoal > 0 ? Math.min(yearReadings, yearGoal) : 0, target: Math.max(yearGoal, 1) }, color: "hsl(195, 70%, 45%)", category: "volumen" as const },
    { id: "1000_pages", icon: <Target className="h-6 w-6" />, title: "Mil Páginas", description: `Lee 1.000 páginas en ${selectedYear}`, unlocked: totalPages >= 1000, progress: { current: Math.min(totalPages, 1000), target: 1000 }, color: "hsl(200, 60%, 50%)", category: "volumen" as const },
    { id: "5000_pages", icon: <Target className="h-6 w-6" />, title: "Maratonista", description: `Lee 5.000 páginas en ${selectedYear}`, unlocked: totalPages >= 5000, progress: { current: Math.min(totalPages, 5000), target: 5000 }, color: "hsl(230, 60%, 50%)", category: "volumen" as const },
    { id: "10000_pages", icon: <Sparkles className="h-6 w-6" />, title: "Ultra Lector", description: `Lee 10.000 páginas en ${selectedYear}`, unlocked: totalPages >= 10000, progress: { current: Math.min(totalPages, 10000), target: 10000 }, color: "hsl(270, 60%, 50%)", category: "volumen" as const },
    { id: "20000_pages", icon: <Rocket className="h-6 w-6" />, title: "Viajera de Mundos", description: `Lee 20.000 páginas en ${selectedYear}`, unlocked: totalPages >= 20000, progress: { current: Math.min(totalPages, 20000), target: 20000 }, color: "hsl(255, 60%, 52%)", category: "volumen" as const },
    { id: "30000_pages", icon: <Gem className="h-6 w-6" />, title: "Biblioteca Andante", description: `Lee 30.000 páginas en ${selectedYear}`, unlocked: totalPages >= 30000, progress: { current: Math.min(totalPages, 30000), target: 30000 }, color: "hsl(275, 65%, 48%)", category: "volumen" as const },
    { id: "big_book", icon: <Mountain className="h-6 w-6" />, title: "Tocho", description: `Termina un libro de más de 600 páginas en ${selectedYear}`, unlocked: longestBook > 600, progress: { current: longestBook > 600 ? 1 : 0, target: 1 }, color: "hsl(215, 60%, 48%)", category: "volumen" as const },

    // —— EXPLORACIÓN ——
    { id: "5_genres", icon: <Medal className="h-6 w-6" />, title: "Ecléctico", description: `Lee 5 géneros diferentes en ${selectedYear}`, unlocked: uniqueGenres >= 5, progress: { current: Math.min(uniqueGenres, 5), target: 5 }, color: "hsl(160, 50%, 42%)", category: "exploración" as const },
    { id: "10_genres", icon: <Globe className="h-6 w-6" />, title: "Trotamundos", description: `Lee 10 géneros diferentes en ${selectedYear}`, unlocked: uniqueGenres >= 10, progress: { current: Math.min(uniqueGenres, 10), target: 10 }, color: "hsl(165, 55%, 40%)", category: "exploración" as const },
    { id: "5_authors", icon: <Compass className="h-6 w-6" />, title: "Explorador", description: `Lee a 5 autores diferentes en ${selectedYear}`, unlocked: uniqueAuthors >= 5, progress: { current: Math.min(uniqueAuthors, 5), target: 5 }, color: "hsl(180, 50%, 38%)", category: "exploración" as const },
    { id: "10_authors", icon: <Sparkles className="h-6 w-6" />, title: "Coleccionista", description: `Lee a 10 autores diferentes en ${selectedYear}`, unlocked: uniqueAuthors >= 10, progress: { current: Math.min(uniqueAuthors, 10), target: 10 }, color: "hsl(140, 45%, 40%)", category: "exploración" as const },
    { id: "25_authors", icon: <Users className="h-6 w-6" />, title: "Gran Coleccionista", description: `Lee a 25 autores diferentes en ${selectedYear}`, unlocked: uniqueAuthors >= 25, progress: { current: Math.min(uniqueAuthors, 25), target: 25 }, color: "hsl(150, 50%, 38%)", category: "exploración" as const },
    { id: "fan_author", icon: <Award className="h-6 w-6" />, title: "Fan Número 1", description: topAuthor.name ? `5 libros de la misma autora o autor (tu favorito: ${topAuthor.name})` : "Lee 5 libros de la misma autora o autor", unlocked: topAuthor.count >= 5, progress: { current: Math.min(topAuthor.count, 5), target: 5 }, color: "hsl(330, 60%, 50%)", category: "exploración" as const },
    { id: "five_star", icon: <Star className="h-6 w-6" />, title: "Exigente", description: `Da 5 estrellas a 3 libros en ${selectedYear}`, unlocked: fiveStarBooks >= 3, progress: { current: Math.min(fiveStarBooks, 3), target: 3 }, color: "hsl(45, 100%, 50%)", category: "exploración" as const },
    { id: "saga_lover", icon: <Heart className="h-6 w-6" />, title: "Saga Lover", description: `Lee libros de 3 sagas diferentes en ${selectedYear}`, unlocked: uniqueSagas >= 3, progress: { current: Math.min(uniqueSagas, 3), target: 3 }, color: "hsl(340, 60%, 50%)", category: "exploración" as const },
    { id: "saga_complete", icon: <Layers className="h-6 w-6" />, title: "Saga Completa", description: "Termina todos los libros que tienes de una saga (mínimo 2)", unlocked: completedSagas >= 1, progress: { current: Math.min(completedSagas, 1), target: 1 }, color: "hsl(350, 60%, 50%)", category: "exploración" as const },
    { id: "reread", icon: <RotateCcw className="h-6 w-6" />, title: "Reencuentro", description: `Termina una relectura en ${selectedYear}`, unlocked: yearRereads.length >= 1, progress: { current: Math.min(yearRereads.length, 1), target: 1 }, color: "hsl(180, 55%, 40%)", category: "exploración" as const },
    { id: "bingo_line", icon: <Award className="h-6 w-6" />, title: "¡Línea!", description: `Completa una línea del bingo lector de ${selectedYear}`, unlocked: bingo.lines >= 1, progress: { current: Math.min(bingo.lines, 1), target: 1 }, color: "hsl(172, 60%, 40%)", category: "exploración" as const },
    { id: "bingo_full", icon: <Trophy className="h-6 w-6" />, title: "¡Bingo!", description: `Marca las 16 casillas del bingo lector de ${selectedYear}`, unlocked: bingo.full, progress: { current: bingo.marked, target: 16 }, color: "hsl(48, 90%, 48%)", category: "exploración" as const },
    { id: "multi_format", icon: <BookOpen className="h-6 w-6" />, title: "Multiformato", description: `Lee en físico y en digital en ${selectedYear}`, unlocked: formatsUsed >= 2, progress: { current: Math.min(formatsUsed, 2), target: 2 }, color: "hsl(190, 55%, 42%)", category: "exploración" as const },
  ], [yearFinished, maxStreak, fiveStarBooks, uniqueAuthors, uniqueGenres, totalReadDays, totalPages, uniqueSagas, formatsUsed, selectedYear, birthdayThisYear, readOnBirthday, daysInYear, monthsWithReading, yearGoal, yearReadings, longestBook, topAuthor, completedSagas, yearRereads, monthly.summary, showUnderTree, underTreeCount, bingo]);
  const achievements = useMemo(() => [...builtInAchievements, ...customAchievements], [builtInAchievements, customAchievements]);

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const nextAchievement = [...achievements]
    .filter(a => !a.unlocked)
    .sort((a, b) => (b.progress.current / b.progress.target) - (a.progress.current / a.progress.target))[0];
  const achievementProgress = Math.round((unlockedCount / achievements.length) * 100);

  const visibleCategories = (Object.keys(CATEGORY_META) as AchievementCategory[]).filter((c) => categoryFilter === "all" || c === categoryFilter);
  const filteredAchievements = achievements;

  // Sort: unlocked first, then by progress %
  const sortedAchievements = [...filteredAchievements].sort((a, b) => {
    if (a.unlocked && !b.unlocked) return -1;
    if (!a.unlocked && b.unlocked) return 1;
    const pctA = a.progress.current / a.progress.target;
    const pctB = b.progress.current / b.progress.target;
    return pctB - pctA;
  });

  // Category counts
  const categoryCounts = {
    constancia: achievements.filter(a => a.category === "constancia" && a.unlocked).length,
    volumen: achievements.filter(a => a.category === "volumen" && a.unlocked).length,
    exploración: achievements.filter(a => a.category === "exploración" && a.unlocked).length,
    personal: achievements.filter(a => a.category === "personal" && a.unlocked).length,
  };
  const categoryTotals = {
    constancia: achievements.filter(a => a.category === "constancia").length,
    volumen: achievements.filter(a => a.category === "volumen").length,
    exploración: achievements.filter(a => a.category === "exploración").length,
    personal: achievements.filter(a => a.category === "personal").length,
  };


  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={48}
        icon={Sparkles}
        eyebrow="Tu historia en progreso"
        title="Logros"
        description="Cada capítulo cuenta. Aquí quedan guardadas las pequeñas victorias que convierten leer en un ritual."
        actions={<><Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}><SelectTrigger aria-label="Seleccionar año" className="h-10 w-28 border-border/50 bg-background/50"><SelectValue /></SelectTrigger><SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select><CreateAchievementDialog books={books} defaultYear={selectedYear} years={years} onCreate={addCustom} /></>}
      >
        <div className="grid gap-3 border-t border-border/40 pt-4 sm:grid-cols-[0.7fr_1.3fr]">
          <div className="rounded-2xl border border-primary/25 bg-primary/10 px-5 py-4"><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Colección</p><p className="mt-1 font-display text-3xl font-semibold text-primary">{unlockedCount}<span className="ml-1 text-sm text-muted-foreground">/ {achievements.length}</span></p><div className="mt-3 h-2 overflow-hidden rounded-full bg-background/50"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${achievementProgress}%` }} /></div></div>
          {nextAchievement && <div className="flex items-center gap-4 rounded-2xl border border-border/45 bg-background/40 px-5 py-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white shadow-lg" style={{ backgroundColor: nextAchievement.color }}><span>{nextAchievement.icon}</span></div><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Tu próximo logro</p><p className="truncate font-display text-lg font-semibold">{nextAchievement.title}</p><p className="text-xs text-muted-foreground">{nextAchievement.progress.current.toLocaleString("es-ES")} de {nextAchievement.progress.target.toLocaleString("es-ES")} · {nextAchievement.description}</p></div></div>}
        </div>
      </PageHeader>

      <Tabs defaultValue="logros" className="w-full space-y-8">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-border/40 bg-card p-1">
          <TabsTrigger value="logros" className="rounded-xl">Logros</TabsTrigger>
          <TabsTrigger value="bingo" className="rounded-xl">Bingo lector · {bingo.marked}/16</TabsTrigger>
        </TabsList>
        <TabsContent value="bingo" className="mt-0">
          <ReadingBingo year={selectedYear} {...bingo} />
        </TabsContent>
        <TabsContent value="logros" className="mt-0 space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(Object.entries(CATEGORY_META) as [AchievementCategory, typeof CATEGORY_META["constancia"]][]).map(([cat, meta]) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(categoryFilter === cat ? "all" : cat)}
            aria-pressed={categoryFilter === cat}
            className={cn(
              "min-w-0 rounded-2xl border p-3 text-left transition-all sm:p-4",
              categoryFilter === cat
                ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
                : "border-border/30 bg-card hover:border-border/60"
            )}
          >
            <div className="mb-2 flex items-center gap-2">
              <div className={cn("shrink-0 rounded-lg bg-gradient-to-br p-1.5", meta.gradient, meta.tint)}>{meta.icon}</div>
              <span className="min-w-0 truncate font-display text-[13px] font-semibold sm:text-sm">{meta.label}</span>
            </div>
            <p className="font-display text-xl font-bold">
              {categoryCounts[cat]}<span className="text-sm font-normal text-muted-foreground">/{categoryTotals[cat]}</span>
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/40">
              <div
                className="h-full rounded-full bg-primary/70 transition-all duration-500"
                style={{ width: `${categoryTotals[cat] ? (categoryCounts[cat] / categoryTotals[cat]) * 100 : 0}%` }}
              />
            </div>
          </button>
        ))}
      </div>

      {/* Logros agrupados por categoría */}
      <div className="space-y-10">
        {categoryFilter !== "all" && (
          <div className="-mb-6 flex justify-end">
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setCategoryFilter("all")}>Ver todas las categorías</Button>
          </div>
        )}
        {visibleCategories.map((cat) => {
          const list = sortedAchievements.filter((a) => a.category === cat);
          const meta = CATEGORY_META[cat];
          return (
            <section key={cat} className="space-y-4">
              <div className="flex items-end justify-between gap-3 border-b border-border/40 pb-3">
                <div className="flex items-center gap-3">
                  <div className={cn("rounded-xl bg-gradient-to-br p-2", meta.gradient, meta.tint)}>{meta.icon}</div>
                  <div>
                    <h2 className="font-display text-xl font-semibold">{meta.label}</h2>
                    <p className="text-xs text-muted-foreground">{meta.hint}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{categoryCounts[cat]} de {categoryTotals[cat]}</span>
              </div>
              {cat === "personal" && list.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-primary/30 bg-card/50 px-6 py-8 text-center">
                  <p className="font-display text-lg font-semibold">Aún no tienes logros propios en {selectedYear}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Pulsa «Crear logro» arriba: por ejemplo, «Leer 5 libros de Romantasy».</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((a) => <AchievementCard key={a.id} a={a} />)}
                </div>
              )}
            </section>
          );
        })}
      </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
