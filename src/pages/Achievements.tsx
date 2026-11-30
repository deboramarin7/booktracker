import { useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useBooksContext } from "@/components/BooksContext";
import { useMonthlyGoals } from "@/hooks/useMonthlyGoals";
import { useReadingHabits } from "@/hooks/useReadingHabits";
import { getBookYear, getBookMonth, parseFlexibleDate } from "@/lib/dateUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Trophy, Target, BookOpen, Flame, Star, Crown, Zap,
  BookMarked, Library, Calendar, Medal, Sparkles, Check,
  Lock, Globe, Heart, Compass, TrendingUp, Cake, Sun, CalendarCheck, Rocket, Gem, Mountain,
  Users, Award, Layers, RotateCcw, Trash2,
} from "lucide-react";
import { CreateAchievementDialog } from "@/components/CreateAchievementDialog";
import { useCustomAchievements, bookMatchesRule, describeRule } from "@/hooks/useCustomAchievements";
import { useToast } from "@/hooks/use-toast";
import { useRereads } from "@/hooks/useRereads";
import { useReadingGoals } from "@/hooks/useReadingGoals";
import { useProfile } from "@/hooks/useProfile";

const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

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

const CATEGORY_META: Record<AchievementCategory, { label: string; icon: React.ReactNode; gradient: string }> = {
  constancia: { label: "Constancia", icon: <Flame className="h-5 w-5" />, gradient: "from-orange-500/15 via-amber-500/5 to-transparent" },
  volumen: { label: "Volumen", icon: <TrendingUp className="h-5 w-5" />, gradient: "from-blue-500/15 via-indigo-500/5 to-transparent" },
  exploración: { label: "Exploración", icon: <Compass className="h-5 w-5" />, gradient: "from-emerald-500/15 via-teal-500/5 to-transparent" },
  personal: { label: "Tus retos", icon: <Sparkles className="h-5 w-5" />, gradient: "from-primary/20 via-primary/5 to-transparent" },
};

// --- Achievement Card ---
function AchievementCard({ a }: { a: Achievement }) {
  const pct = (a.progress.current / a.progress.target) * 100;
  const isInProgress = !a.unlocked && a.progress.current > 0;

  return (
    <div
      className={cn(
        "relative rounded-2xl p-5 transition-all duration-300 border",
        a.unlocked
          ? "bg-card border-border/40 shadow-lg"
          : isInProgress
          ? "bg-card/80 border-border/30"
          : "bg-muted/20 border-border/15"
      )}
    >
      {/* Glow effect for unlocked */}
      {a.unlocked && (
        <div
          className="absolute inset-0 rounded-2xl opacity-20 blur-xl pointer-events-none"
          style={{ backgroundColor: a.color }}
        />
      )}

      {a.onDelete && (
        <button type="button" onClick={a.onDelete} aria-label={`Borrar el logro ${a.title}`} title="Borrar logro"
          className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
      <div className="relative flex items-start gap-4">
        {/* Icon */}
        <div
          className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all",
            a.unlocked
              ? "text-white shadow-lg"
              : isInProgress
              ? "bg-muted/60 text-muted-foreground"
              : "bg-muted/30 text-muted-foreground/40"
          )}
          style={a.unlocked ? { backgroundColor: a.color, boxShadow: `0 4px 20px ${a.color}40` } : undefined}
        >
          {a.unlocked ? a.icon : isInProgress ? a.icon : <Lock className="h-5 w-5" />}
          {a.unlocked && (
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center ring-2 ring-card">
              <Check className="h-3 w-3 text-white" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={cn(
            "font-display font-semibold text-sm",
            a.unlocked ? "text-foreground" : isInProgress ? "text-foreground/80" : "text-muted-foreground/60"
          )}>
            {a.title}
          </p>
          <p className={cn(
            "text-[11px] mt-0.5",
            a.unlocked ? "text-muted-foreground" : "text-muted-foreground/50"
          )}>
            {a.description}
          </p>

          {/* Progress bar */}
          <div className="mt-2.5 space-y-1">
            <div className="relative h-2 w-full rounded-full overflow-hidden bg-muted/40">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  a.unlocked ? "bg-emerald-500" : isInProgress ? "bg-primary/60" : "bg-muted-foreground/10"
                )}
                style={{
                  width: `${Math.min(pct, 100)}%`,
                  ...(a.unlocked ? { backgroundColor: a.color } : {}),
                }}
              />
            </div>
            <p className={cn(
              "text-[10px] tabular-nums",
              a.unlocked ? "text-muted-foreground" : "text-muted-foreground/50"
            )}>
              {a.progress.current.toLocaleString()} / {a.progress.target.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Achievements() {
  const { books } = useBooksContext();
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const { goals: monthlyGoals, setGoals: saveMonthlyGoals } = useMonthlyGoals();
  const [editingMonth, setEditingMonth] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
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
  const uniqueAuthors = useMemo(() => new Set(yearFinished.map(b => b.author)).size, [yearFinished]);
  const uniqueGenres = useMemo(() => new Set(yearFinished.filter(b => b.genre).map(b => b.genre)).size, [yearFinished]);
  const fiveStarBooks = useMemo(() => yearFinished.filter(b => b.rating === 5).length, [yearFinished]);
  const totalPages = useMemo(() => yearFinished.reduce((s, b) => s + b.totalPages, 0), [yearFinished]);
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

  // —— Datos para los logros nuevos ——
  const { rereads } = useRereads();
  const { goals: yearGoals } = useReadingGoals();
  const yearRereads = useMemo(
    () => rereads.filter((r) => parseFlexibleDate(r.finishedAt)?.getFullYear() === selectedYear),
    [rereads, selectedYear]
  );
  // Igual que la Biblioteca: el objetivo cuenta libros terminados + relecturas.
  const yearGoal = yearGoals[selectedYear] ?? 0;
  const yearReadings = yearFinished.length + yearRereads.length;
  const daysInYear = (selectedYear % 4 === 0 && selectedYear % 100 !== 0) || selectedYear % 400 === 0 ? 366 : 365;
  const monthsWithReading = useMemo(() => {
    const months = new Set<number>(yearFinished.map((b) => getBookMonth(b)));
    yearRereads.forEach((r) => { const d = parseFlexibleDate(r.finishedAt); if (d) months.add(d.getMonth()); });
    return months.size;
  }, [yearFinished, yearRereads]);
  const longestBook = useMemo(() => yearFinished.reduce((max, b) => Math.max(max, b.totalPages || 0), 0), [yearFinished]);
  const topAuthor = useMemo(() => {
    const counts = new Map<string, number>();
    yearFinished.forEach((b) => b.author && counts.set(b.author, (counts.get(b.author) ?? 0) + 1));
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
    { id: "birthday_read", icon: <Cake className="h-6 w-6" />, title: "Lectura de cumpleaños", description: birthdayThisYear ? `Lee el día de tu cumpleaños en ${selectedYear}` : "Pon tu fecha de nacimiento en el perfil y lee ese día", unlocked: readOnBirthday, progress: { current: readOnBirthday ? 1 : 0, target: 1 }, color: "hsl(330, 70%, 55%)", category: "constancia" as const },

    // —— VOLUMEN ——
    { id: "five_books", icon: <BookMarked className="h-6 w-6" />, title: "Lector Novato", description: `Termina 5 libros en ${selectedYear}`, unlocked: yearFinished.length >= 5, progress: { current: Math.min(yearFinished.length, 5), target: 5 }, color: "hsl(220, 65%, 50%)", category: "volumen" as const },
    { id: "ten_books", icon: <Library className="h-6 w-6" />, title: "Lector Dedicado", description: `Termina 10 libros en ${selectedYear}`, unlocked: yearFinished.length >= 10, progress: { current: Math.min(yearFinished.length, 10), target: 10 }, color: "hsl(240, 55%, 55%)", category: "volumen" as const },
    { id: "25_books", icon: <Trophy className="h-6 w-6" />, title: "Bibliófilo", description: `Termina 25 libros en ${selectedYear}`, unlocked: yearFinished.length >= 25, progress: { current: Math.min(yearFinished.length, 25), target: 25 }, color: "hsl(260, 50%, 55%)", category: "volumen" as const },
    { id: "50_books", icon: <Crown className="h-6 w-6" />, title: "Devoralibros", description: `Termina 50 libros en ${selectedYear}`, unlocked: yearFinished.length >= 50, progress: { current: Math.min(yearFinished.length, 50), target: 50 }, color: "hsl(280, 55%, 50%)", category: "volumen" as const },
    { id: "75_books", icon: <Trophy className="h-6 w-6" />, title: "Insaciable", description: `Termina 75 libros en ${selectedYear}`, unlocked: yearFinished.length >= 75, progress: { current: Math.min(yearFinished.length, 75), target: 75 }, color: "hsl(290, 55%, 50%)", category: "volumen" as const },
    { id: "100_books", icon: <Crown className="h-6 w-6" />, title: "Centenario de Libros", description: `Termina 100 libros en ${selectedYear}`, unlocked: yearFinished.length >= 100, progress: { current: Math.min(yearFinished.length, 100), target: 100 }, color: "hsl(300, 60%, 45%)", category: "volumen" as const },
    { id: "goal_reached", icon: <Target className="h-6 w-6" />, title: "Objetivo Cumplido", description: yearGoal > 0 ? `Llega a tu objetivo de ${yearGoal} libros en ${selectedYear}` : "Ponte un objetivo anual en la Biblioteca y cúmplelo", unlocked: yearGoal > 0 && yearReadings >= yearGoal, progress: { current: yearGoal > 0 ? Math.min(yearReadings, yearGoal) : 0, target: Math.max(yearGoal, 1) }, color: "hsl(195, 70%, 45%)", category: "volumen" as const },
    { id: "1000_pages", icon: <Target className="h-6 w-6" />, title: "Mil Páginas", description: `Lee 1.000 páginas en ${selectedYear}`, unlocked: totalPages >= 1000, progress: { current: Math.min(totalPages, 1000), target: 1000 }, color: "hsl(200, 60%, 50%)", category: "volumen" as const },
    { id: "5000_pages", icon: <Target className="h-6 w-6" />, title: "Maratonista", description: `Lee 5.000 páginas en ${selectedYear}`, unlocked: totalPages >= 5000, progress: { current: Math.min(totalPages, 5000), target: 5000 }, color: "hsl(230, 60%, 50%)", category: "volumen" as const },
    { id: "10000_pages", icon: <Sparkles className="h-6 w-6" />, title: "Ultra Lector", description: `Lee 10.000 páginas en ${selectedYear}`, unlocked: totalPages >= 10000, progress: { current: Math.min(totalPages, 10000), target: 10000 }, color: "hsl(270, 60%, 50%)", category: "volumen" as const },
    { id: "20000_pages", icon: <Rocket className="h-6 w-6" />, title: "Viajera de Mundos", description: `Lee 20.000 páginas en ${selectedYear}`, unlocked: totalPages >= 20000, progress: { current: Math.min(totalPages, 20000), target: 20000 }, color: "hsl(255, 60%, 52%)", category: "volumen" as const },
    { id: "30000_pages", icon: <Gem className="h-6 w-6" />, title: "Biblioteca Andante", description: `Lee 30.000 páginas en ${selectedYear}`, unlocked: totalPages >= 30000, progress: { current: Math.min(totalPages, 30000), target: 30000 }, color: "hsl(275, 65%, 48%)", category: "volumen" as const },
    { id: "big_book", icon: <Mountain className="h-6 w-6" />, title: "Tocho", description: "Termina un libro de más de 600 páginas", unlocked: longestBook > 600, progress: { current: longestBook > 600 ? 1 : 0, target: 1 }, color: "hsl(215, 60%, 48%)", category: "volumen" as const },

    // —— EXPLORACIÓN ——
    { id: "5_genres", icon: <Medal className="h-6 w-6" />, title: "Ecléctico", description: "Lee 5 géneros diferentes", unlocked: uniqueGenres >= 5, progress: { current: Math.min(uniqueGenres, 5), target: 5 }, color: "hsl(160, 50%, 42%)", category: "exploración" as const },
    { id: "10_genres", icon: <Globe className="h-6 w-6" />, title: "Trotamundos", description: "Lee 10 géneros diferentes", unlocked: uniqueGenres >= 10, progress: { current: Math.min(uniqueGenres, 10), target: 10 }, color: "hsl(165, 55%, 40%)", category: "exploración" as const },
    { id: "5_authors", icon: <Compass className="h-6 w-6" />, title: "Explorador", description: "Lee a 5 autores diferentes", unlocked: uniqueAuthors >= 5, progress: { current: Math.min(uniqueAuthors, 5), target: 5 }, color: "hsl(180, 50%, 38%)", category: "exploración" as const },
    { id: "10_authors", icon: <Sparkles className="h-6 w-6" />, title: "Coleccionista", description: "Lee a 10 autores diferentes", unlocked: uniqueAuthors >= 10, progress: { current: Math.min(uniqueAuthors, 10), target: 10 }, color: "hsl(140, 45%, 40%)", category: "exploración" as const },
    { id: "25_authors", icon: <Users className="h-6 w-6" />, title: "Gran Coleccionista", description: "Lee a 25 autores diferentes", unlocked: uniqueAuthors >= 25, progress: { current: Math.min(uniqueAuthors, 25), target: 25 }, color: "hsl(150, 50%, 38%)", category: "exploración" as const },
    { id: "fan_author", icon: <Award className="h-6 w-6" />, title: "Fan Número 1", description: topAuthor.name ? `5 libros de la misma autora o autor (tu favorito: ${topAuthor.name})` : "Lee 5 libros de la misma autora o autor", unlocked: topAuthor.count >= 5, progress: { current: Math.min(topAuthor.count, 5), target: 5 }, color: "hsl(330, 60%, 50%)", category: "exploración" as const },
    { id: "five_star", icon: <Star className="h-6 w-6" />, title: "Exigente", description: "Da 5 estrellas a 3 libros", unlocked: fiveStarBooks >= 3, progress: { current: Math.min(fiveStarBooks, 3), target: 3 }, color: "hsl(45, 100%, 50%)", category: "exploración" as const },
    { id: "saga_lover", icon: <Heart className="h-6 w-6" />, title: "Saga Lover", description: "Lee libros de 3 sagas diferentes", unlocked: uniqueSagas >= 3, progress: { current: Math.min(uniqueSagas, 3), target: 3 }, color: "hsl(340, 60%, 50%)", category: "exploración" as const },
    { id: "saga_complete", icon: <Layers className="h-6 w-6" />, title: "Saga Completa", description: "Termina todos los libros que tienes de una saga (mínimo 2)", unlocked: completedSagas >= 1, progress: { current: Math.min(completedSagas, 1), target: 1 }, color: "hsl(350, 60%, 50%)", category: "exploración" as const },
    { id: "reread", icon: <RotateCcw className="h-6 w-6" />, title: "Reencuentro", description: `Termina una relectura en ${selectedYear}`, unlocked: yearRereads.length >= 1, progress: { current: Math.min(yearRereads.length, 1), target: 1 }, color: "hsl(180, 55%, 40%)", category: "exploración" as const },
    { id: "multi_format", icon: <BookOpen className="h-6 w-6" />, title: "Multiformato", description: "Lee en 2 formatos (físico + digital)", unlocked: formatsUsed >= 2, progress: { current: Math.min(formatsUsed, 2), target: 2 }, color: "hsl(190, 55%, 42%)", category: "exploración" as const },
  ], [yearFinished, maxStreak, fiveStarBooks, uniqueAuthors, uniqueGenres, totalReadDays, totalPages, uniqueSagas, formatsUsed, selectedYear, birthdayThisYear, readOnBirthday, daysInYear, monthsWithReading, yearGoal, yearReadings, longestBook, topAuthor, completedSagas, yearRereads]);
  const achievements = useMemo(() => [...builtInAchievements, ...customAchievements], [builtInAchievements, customAchievements]);

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const nextAchievement = [...achievements]
    .filter(a => !a.unlocked)
    .sort((a, b) => (b.progress.current / b.progress.target) - (a.progress.current / a.progress.target))[0];
  const achievementProgress = Math.round((unlockedCount / achievements.length) * 100);

  const filteredAchievements = categoryFilter === "all"
    ? achievements
    : achievements.filter(a => a.category === categoryFilter);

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

  const monthlyData = useMemo(() => {
    return MONTH_NAMES.map((name, i) => {
      const key = `${selectedYear}-${String(i + 1).padStart(2, "0")}`;
      const goal = monthlyGoals[key] || 0;
      const read = finishedBooks.filter(b => getBookYear(b) === selectedYear && getBookMonth(b) === i).length;
      const isPast = selectedYear < currentYear || (selectedYear === currentYear && i < currentMonth);
      const isCurrent = selectedYear === currentYear && i === currentMonth;
      return { name, index: i, key, goal, read, isPast, isCurrent };
    });
  }, [selectedYear, finishedBooks, monthlyGoals, currentYear, currentMonth]);

  const handleSaveGoal = (monthKey: string) => {
    const val = parseInt(editValue);
    if (!isNaN(val) && val >= 0) {
      const updated = { ...monthlyGoals, [monthKey]: val };
      saveMonthlyGoals(updated);
    }
    setEditingMonth(null);
    setEditValue("");
  };

  const yearGoalTotal = monthlyData.reduce((s, m) => s + m.goal, 0);
  const yearReadTotal = monthlyData.reduce((s, m) => s + m.read, 0);

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        icon={Sparkles}
        eyebrow="Tu historia en progreso"
        title="Logros y Retos"
        description="Cada capítulo cuenta. Aquí quedan guardadas las pequeñas victorias que convierten leer en un ritual."
        actions={<><Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}><SelectTrigger aria-label="Seleccionar año" className="h-10 w-28 border-border/50 bg-background/50"><SelectValue /></SelectTrigger><SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select><CreateAchievementDialog books={books} defaultYear={selectedYear} years={years} onCreate={addCustom} /></>}
      >
        <div className="grid gap-3 border-t border-border/40 pt-5 sm:grid-cols-[0.7fr_1.3fr]">
          <div className="rounded-2xl border border-primary/25 bg-primary/10 px-5 py-4"><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Colección</p><p className="mt-1 font-display text-3xl font-semibold text-primary">{unlockedCount}<span className="ml-1 text-sm text-muted-foreground">/ {achievements.length}</span></p><div className="mt-3 h-2 overflow-hidden rounded-full bg-background/50"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${achievementProgress}%` }} /></div></div>
          {nextAchievement && <div className="flex items-center gap-4 rounded-2xl border border-border/45 bg-background/40 px-5 py-4"><div className="grid h-12 w-12 place-items-center rounded-xl text-white shadow-lg" style={{ backgroundColor: nextAchievement.color }}><span>{nextAchievement.icon}</span></div><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Tu próximo logro</p><p className="truncate font-display text-lg font-semibold">{nextAchievement.title}</p><p className="text-xs text-muted-foreground">{nextAchievement.progress.current} de {nextAchievement.progress.target} · {nextAchievement.description}</p></div></div>}
        </div>
      </PageHeader>

      {/* ——— SUMMARY + CATEGORY STATS ——— */}
      {/* ── AVISO LOCALSTORAGE ── */}
    
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(Object.entries(CATEGORY_META) as [AchievementCategory, typeof CATEGORY_META["constancia"]][]).map(([cat, meta]) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(categoryFilter === cat ? "all" : cat)}
            className={cn(
              "text-left rounded-lg border p-4 transition-all",
              categoryFilter === cat
                ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
                : "border-border/30 hover:border-border/60 bg-card"
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={cn("p-1.5 rounded-lg", `bg-gradient-to-br ${meta.gradient}`)}>
                {meta.icon}
              </div>
              <span className="text-sm font-display font-semibold">{meta.label}</span>
            </div>
            <p className="text-xl font-bold font-display">
              {categoryCounts[cat]}<span className="text-sm text-muted-foreground font-normal">/{categoryTotals[cat]}</span>
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-muted/40 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary/60 transition-all duration-500"
                style={{ width: `${categoryTotals[cat] ? (categoryCounts[cat] / categoryTotals[cat]) * 100 : 0}%` }}
              />
            </div>
          </button>
        ))}
      </div>

      {/* ——— ACHIEVEMENTS GRID ——— */}
      <div className="space-y-4">
        {categoryFilter !== "all" && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground font-body">
              Mostrando: <span className="font-semibold text-foreground">{CATEGORY_META[categoryFilter].label}</span>
            </p>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setCategoryFilter("all")}>
              Ver todos
            </Button>
          </div>
        )}

        {categoryFilter === "personal" && sortedAchievements.length === 0 && (
          <div className="rounded-2xl border border-dashed border-primary/30 bg-card/50 px-6 py-10 text-center">
            <p className="font-display text-lg font-semibold">Aún no tienes retos propios en {selectedYear}</p>
            <p className="mt-1 text-sm text-muted-foreground">Pulsa «Crear logro» arriba: por ejemplo, «Leer 5 libros de Romantasy».</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedAchievements.map(a => (
            <AchievementCard key={a.id} a={a} />
          ))}
        </div>
      </div>

      {/* ——— MONTHLY CHALLENGES ——— */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold font-display">📅Retos Mensuales {selectedYear}</h3>

        {yearGoalTotal > 0 && (
          <Card className="border-border/30">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold font-display">Progreso anual</span>
                <span className="text-sm text-muted-foreground font-body">{yearReadTotal}/{yearGoalTotal} libros</span>
              </div>
              <Progress value={yearGoalTotal > 0 ? (yearReadTotal / yearGoalTotal) * 100 : 0} className="h-2.5" />
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {monthlyData.map((m) => {
            const pct = m.goal > 0 ? Math.min((m.read / m.goal) * 100, 100) : 0;
            const completed = m.goal > 0 && m.read >= m.goal;
            return (
              <Card
                key={m.key}
                className={cn(
                  "transition-all border-border/30",
                  m.isCurrent && "ring-1 ring-primary/30",
                  completed && "bg-gradient-to-br from-emerald-500/5 to-emerald-400/5"
                )}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={cn("font-semibold text-sm font-display", m.isCurrent && "text-primary")}>
                      {m.name}
                      {m.isCurrent && <span className="ml-1.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-body">Actual</span>}
                    </span>
                    {completed && (
                      <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-sm font-body">
                    <span className="text-muted-foreground">Leídos:</span>
                    <span className="font-bold text-foreground">{m.read}</span>
                    {m.goal > 0 && (
                      <>
                        <span className="text-muted-foreground">/ Meta:</span>
                        <span className="font-bold text-primary">{m.goal}</span>
                      </>
                    )}
                  </div>

                  {m.goal > 0 && (
                    <Progress value={pct} className={cn("h-2", completed && "[&>div]:bg-emerald-500")} />
                  )}

                  {editingMonth === m.index ? (
                    <div className="flex gap-2 mt-1">
                      <Input
                        type="number"
                        min={0}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder="Meta"
                        className="h-8 text-sm"
                        onKeyDown={(e) => e.key === "Enter" && handleSaveGoal(m.key)}
                      />
                      <Button size="sm" className="h-8" onClick={() => handleSaveGoal(m.key)}>OK</Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground w-full hover:text-foreground"
                      onClick={() => { setEditingMonth(m.index); setEditValue(String(m.goal || "")); }}
                    >
                      {m.goal > 0 ? "Cambiar meta" : "Fijar meta"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
