import { useState, useMemo, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CalendarDays,
  CalendarHeart,
  Check,
  Flame,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BookCoverImage } from "@/components/BookCoverImage";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useBooksContext } from "@/components/BooksContext";
import { useRereads } from "@/hooks/useRereads";
import { useReadingHabits } from "@/hooks/useReadingHabits";
import { useToast } from "@/hooks/use-toast";

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const MONTH_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const DAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAY_PLURAL = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábados", "domingos"];
const DAY_MS = 86400000;

// Fechas siempre en hora local: "2026-03-01" interpretado como UTC puede caer en otro día.
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseKey = (value: string) => {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7; // lunes = 0

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

interface DayBooks {
  reading: { title: string; coverUrl?: string }[];
  started: { id: string; title: string }[];
  finished: { id: string; title: string }[];
}

function StreakBadge({
  value,
  label,
  icon: Icon,
  size = "lg",
}: {
  value: number;
  label: string;
  icon: React.ElementType;
  size?: "sm" | "lg";
}) {
  const isLarge = size === "lg";
  const active = value > 0;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full",
          isLarge ? "h-28 w-28" : "h-20 w-20",
          active
            ? "bg-gradient-to-br from-primary/50 to-primary/15 shadow-lg shadow-primary/10"
            : "border-2 border-dashed border-muted-foreground/20 bg-muted/30",
        )}
      >
        <div className={cn("flex flex-col items-center justify-center", active && "absolute inset-1 rounded-full bg-card")}>
          <Icon className={cn(isLarge ? "mb-0.5 h-5 w-5" : "mb-0.5 h-4 w-4", active ? "text-primary" : "text-muted-foreground/30")} />
          <span className={cn("font-display font-bold leading-none", isLarge ? "text-3xl" : "text-2xl", active ? "text-foreground" : "text-muted-foreground")}>
            {value}
          </span>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/** Año entero en cuadraditos (estilo GitHub). Cada columna es una semana de lunes a domingo. */
function YearHeatmap({
  year,
  marked,
  onToggle,
}: {
  year: number;
  marked: Set<string>;
  onToggle: (key: string) => void;
}) {
  const today = new Date();
  const todayKey = dayKey(today);

  const weeks = useMemo(() => {
    const jan1 = new Date(year, 0, 1);
    const start = new Date(year, 0, 1 - weekdayIndex(jan1));
    const result: (Date | null)[][] = [];
    const cursor = new Date(start);
    while (cursor.getFullYear() <= year) {
      const week: (Date | null)[] = [];
      for (let i = 0; i < 7; i++) {
        week.push(cursor.getFullYear() === year ? new Date(cursor) : null);
        cursor.setDate(cursor.getDate() + 1);
      }
      result.push(week);
    }
    return result;
  }, [year]);

  // En pantallas estrechas, que se vea primero el mes actual y no enero.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth || year !== today.getFullYear()) return;
    const progress = (today.getMonth() * 30.4 + today.getDate()) / 365;
    el.scrollLeft = Math.max(0, progress * el.scrollWidth - el.clientWidth * 0.8);
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nombre del mes encima de la semana en la que empieza.
  const monthLabels = weeks.map((week) => {
    const firstOfMonth = week.find((d) => d?.getDate() === 1);
    return firstOfMonth ? MONTH_SHORT[firstOfMonth.getMonth()] : "";
  });

  return (
    <div ref={scrollRef} className="overflow-x-auto">
      {/* Las columnas se reparten el ancho; en pantallas pequeñas se puede desplazar. */}
      <div className="flex min-w-[640px] gap-2">
        <div className="flex w-7 shrink-0 flex-col gap-[3px] text-[10px] text-muted-foreground">
          <span className="h-4" />
          {DAY_NAMES.map((name, i) => (
            <span key={name} className={cn("flex min-h-0 flex-1 items-center leading-none", i % 2 === 1 && "invisible")}>{name}</span>
          ))}
        </div>
        <div className="flex flex-1 gap-[3px]">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <span className="h-4 overflow-visible whitespace-nowrap text-[10px] leading-4 text-muted-foreground">{monthLabels[wi]}</span>
              {week.map((date, di) => {
                if (!date) return <span key={di} className="aspect-square w-full" />;
                const key = dayKey(date);
                const isMarked = marked.has(key);
                const isFuture = date > today && key !== todayKey;
                const label = `${format(date, "EEEE d 'de' MMMM", { locale: es })}${isMarked ? " · leído" : ""}`;
                return (
                  <button
                    key={di}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={isMarked}
                    disabled={isFuture}
                    onClick={() => onToggle(key)}
                    className={cn(
                      "aspect-square w-full rounded-[3px] transition-all",
                      isMarked
                        ? "bg-primary shadow-[0_0_6px] shadow-primary/40 hover:bg-primary/80"
                        : isFuture
                        ? "cursor-default bg-muted/20"
                        : "bg-muted/50 hover:bg-primary/40",
                      key === todayKey && "ring-1 ring-foreground/70 ring-offset-1 ring-offset-card",
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReadingHabits() {
  const { toast } = useToast();
  const { habits, toggleDay } = useReadingHabits();
  const { books } = useBooksContext();
  const { rereads } = useRereads();

  const today = new Date();
  const currentYear = today.getFullYear();
  const todayKey = dayKey(today);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const years = useMemo(() => {
    const set = new Set<number>([currentYear, selectedYear]);
    Object.entries(habits).forEach(([y, days]) => { if (days.length) set.add(Number(y)); });
    return [...set].sort((a, b) => b - a);
  }, [habits, currentYear, selectedYear]);

  const allDays = useMemo(() => new Set(Object.values(habits).flat()), [habits]);
  const readDays = useMemo(() => habits[String(selectedYear)] || [], [habits, selectedYear]);
  const readSet = useMemo(() => new Set(readDays), [readDays]);
  const readToday = allDays.has(todayKey);

  const handleToggle = async (key: string) => {
    if (parseKey(key) > today && key !== todayKey) return;
    const ok = await toggleDay(key);
    if (!ok) {
      toast({ title: "No se pudo guardar el día", description: "Revisa la conexión e inténtalo de nuevo.", variant: "destructive" });
    }
  };

  // ---- Rachas (de todos los años) ----
  const streak = useMemo(() => {
    const start = allDays.has(todayKey) ? new Date(today) : new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    let count = 0;
    const d = new Date(start);
    while (allDays.has(dayKey(d))) {
      count++;
      d.setDate(d.getDate() - 1);
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDays, todayKey]);

  const bestStreak = useMemo(() => {
    const sorted = [...allDays].sort();
    if (!sorted.length) return 0;
    let max = 1;
    let current = 1;
    for (let i = 1; i < sorted.length; i++) {
      // Math.round: con el cambio de hora un día puede durar 23 o 25 horas.
      const diff = Math.round((parseKey(sorted[i]).getTime() - parseKey(sorted[i - 1]).getTime()) / DAY_MS);
      current = diff === 1 ? current + 1 : 1;
      max = Math.max(max, current);
    }
    return max;
  }, [allDays]);

  const streakMessage =
    streak === 0
      ? readToday
        ? ""
        : "Marca el día de hoy como leído para empezar tu racha."
      : streak >= bestStreak
      ? streak === 1
        ? "¡Has empezado! Vuelve mañana para mantener la racha."
        : "¡Estás en tu mejor racha de siempre! Cada día que sumes es un récord nuevo."
      : `${streak >= 7 ? "¡Buen ritmo! " : ""}Te ${bestStreak - streak === 1 ? "falta 1 día" : `faltan ${bestStreak - streak} días`} para batir tu récord de ${bestStreak}.`;

  // ---- Datos del año elegido ----
  const chartData = useMemo(
    () => MONTH_SHORT.map((name, i) => ({ name, days: readDays.filter((d) => parseKey(d).getMonth() === i).length })),
    [readDays],
  );

  const totalDays = readDays.length;
  const isCurrentYear = selectedYear === currentYear;
  const monthsElapsed = isCurrentYear ? today.getMonth() + 1 : selectedYear < currentYear ? 12 : 0;
  const avgPerMonth = monthsElapsed > 0 ? (totalDays / monthsElapsed).toFixed(1).replace(".", ",") : "0";
  const bestMonth = chartData.reduce((best, m) => (m.days > best.days ? m : best), chartData[0]);

  const consistencyScore = useMemo(() => {
    let elapsed: number;
    if (selectedYear === currentYear) {
      elapsed = Math.round((parseKey(todayKey).getTime() - new Date(selectedYear, 0, 1).getTime()) / DAY_MS) + 1;
    } else if (selectedYear < currentYear) {
      elapsed = Math.round((new Date(selectedYear + 1, 0, 1).getTime() - new Date(selectedYear, 0, 1).getTime()) / DAY_MS);
    } else {
      elapsed = 0;
    }
    return elapsed > 0 ? Math.round((totalDays / elapsed) * 100) : 0;
  }, [totalDays, selectedYear, currentYear, todayKey]);

  const weekdayData = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    readDays.forEach((d) => { counts[weekdayIndex(parseKey(d))]++; });
    return counts;
  }, [readDays]);
  const weekdayMax = Math.max(...weekdayData);
  const favoriteDays = weekdayMax > 0 ? weekdayData.flatMap((c, i) => (c === weekdayMax ? [i] : [])) : [];
  const favoriteNames = favoriteDays.map((i) => DAY_PLURAL[i]);
  const favoriteText = favoriteNames.length > 1
    ? `${favoriteNames.slice(0, -1).join(", ")} y ${favoriteNames[favoriteNames.length - 1]}`
    : favoriteNames[0];
  const weekendShare = totalDays > 0 ? Math.round(((weekdayData[5] + weekdayData[6]) / totalDays) * 100) : 0;

  // Calendario pequeño para marcar días sueltos
  const [visibleMonth, setVisibleMonth] = useState(new Date(currentYear, today.getMonth()));
  const selectedDates = useMemo(() => readDays.map(parseKey), [readDays]);

  // ---- Calendario de libros ----
  const [calYear, setCalYear] = useState(currentYear);
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = weekdayIndex(new Date(calYear, calMonth, 1));

  const changeYear = (year: number) => {
    setSelectedYear(year);
    const month = year === currentYear ? today.getMonth() : 11;
    setVisibleMonth(new Date(year, month));
    setCalYear(year);
    setCalMonth(month);
  };

  const dayMap = useMemo(() => {
    const map = new Map<number, DayBooks>();
    for (let d = 1; d <= daysInMonth; d++) map.set(d, { reading: [], started: [], finished: [] });

    const monthStart = new Date(calYear, calMonth, 1);
    const monthEnd = new Date(calYear, calMonth, daysInMonth);
    const inMonth = (d: Date | null) => !!d && d.getFullYear() === calYear && d.getMonth() === calMonth;

    const addReading = (
      id: string,
      book: { title: string; coverUrl?: string },
      rawStart: Date | null,
      rawEnd: Date | null,
    ) => {
      // Fechas imposibles (un año mal escrito, como 0226) o un inicio después del fin
      // no deben pintar el libro en cientos de días: se usa solo la otra fecha.
      const ok = (d: Date | null) => (d && !Number.isNaN(d.getTime()) && d.getFullYear() >= 1900 ? d : null);
      let start = ok(rawStart);
      const end = ok(rawEnd);
      if (start && end && start > end) start = end;
      if (inMonth(start)) map.get(start!.getDate())?.started.push({ id, title: book.title });
      if (inMonth(end)) map.get(end!.getDate())?.finished.push({ id, title: book.title });

      const from = start || end;
      const to = end || start;
      if (!from || !to || from > monthEnd || to < monthStart) return;
      const first = from < monthStart ? 1 : from.getDate();
      const last = to > monthEnd ? daysInMonth : to.getDate();
      for (let d = first; d <= last; d++) map.get(d)?.reading.push({ title: book.title, coverUrl: book.coverUrl });
    };

    books.forEach((book) => {
      const start = book.startDate ? parseKey(book.startDate) : null;
      if (book.status === "reading") {
        // En curso: desde que empezó hasta hoy.
        if (start) addReading(`book-${book.id}`, book, start, parseKey(todayKey));
      } else if (book.status === "paused") {
        // En pausa: desde que empezó hasta el día que lo pausó.
        if (start) addReading(`book-${book.id}`, book, start, book.endDate ? parseKey(book.endDate) : start);
      } else if (book.status === "finished") {
        addReading(`book-${book.id}`, book, start, book.endDate ? parseKey(book.endDate) : null);
      }
      // "Quiero leer": aunque conserve una fecha antigua, no cuenta como lectura.
    });

    rereads.forEach((reread) => {
      const book = books.find((item) => item.id === reread.bookId);
      if (!book) return;
      addReading(
        `reread-${reread.id}`,
        book,
        reread.startedAt ? parseKey(reread.startedAt) : null,
        reread.finishedAt ? parseKey(reread.finishedAt) : null,
      );
    });

    return map;
  }, [books, rereads, calYear, calMonth, daysInMonth, todayKey]);

  const goToMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
    if (next.getFullYear() !== selectedYear) setSelectedYear(next.getFullYear());
  };

  const calKey = (d: number) => dayKey(new Date(calYear, calMonth, d));
  const isTodayCal = (d: number) => calKey(d) === todayKey;

  const booksStarted = new Set<string>();
  const booksFinished = new Set<string>();
  let markedInMonth = 0;
  dayMap.forEach((val, day) => {
    val.started.forEach((b) => booksStarted.add(b.id));
    val.finished.forEach((b) => booksFinished.add(b.id));
    if (allDays.has(calKey(day))) markedInMonth++;
  });

  const statBox = "rounded-2xl border border-border/20 bg-muted/30 p-4 text-center";

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={145}
        icon={Flame}
        eyebrow="Tu ritual lector"
        title="Hábitos y Calendario"
        description="Los pequeños días de lectura son los que acaban construyendo tu historia."
        actions={
          <>
            <Select value={String(selectedYear)} onValueChange={(v) => changeYear(Number(v))}>
              <SelectTrigger aria-label="Seleccionar año" className="h-10 w-28 border-border/50 bg-background/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
            <button
              type="button"
              onClick={() => handleToggle(todayKey)}
              className={cn(
                "h-10 rounded-xl px-4 text-sm font-semibold transition-transform hover:-translate-y-0.5",
                readToday
                  ? "border border-primary/30 bg-primary/15 text-primary"
                  : "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {readToday ? "✓ Hoy ya has leído" : "Marcar lectura de hoy"}
            </button>
          </>
        }
      />

      <Tabs defaultValue="habits" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-border/40 bg-card p-1">
          <TabsTrigger value="habits" className="rounded-xl">Ritmo de lectura</TabsTrigger>
          <TabsTrigger value="calendar" className="rounded-xl">Calendario de libros</TabsTrigger>
        </TabsList>

        <TabsContent value="habits" className="mt-6 space-y-6">
          <Card
            className={cn(
              "relative overflow-hidden border-none",
              streak > 0 ? "bg-gradient-to-br from-primary/15 via-primary/10 to-primary/5" : "bg-gradient-to-br from-muted/40 to-muted/20",
            )}
          >
            {streak > 0 && <div className="absolute right-0 top-0 h-48 w-48 -translate-y-1/2 translate-x-1/4 rounded-full bg-primary/10 blur-3xl" />}
            <CardContent className="relative p-8 sm:p-10">
              <div className="flex flex-col items-center justify-center gap-8 sm:flex-row sm:gap-16">
                <StreakBadge value={streak} label="Racha actual" icon={Flame} size="lg" />
                <StreakBadge value={bestStreak} label="Mejor racha" icon={Trophy} size="sm" />
              </div>
              {streakMessage && <p className="mt-6 text-center text-sm text-muted-foreground">{streakMessage}</p>}
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: `Días leídos en ${selectedYear}`, value: totalDays, icon: CalendarDays },
              { label: "Media al mes", value: avgPerMonth, icon: TrendingUp },
              { label: bestMonth.days > 0 ? `Mejor mes (${bestMonth.name})` : "Mejor mes", value: bestMonth.days > 0 ? bestMonth.days : "—", icon: Zap },
              { label: "Consistencia", value: `${consistencyScore}%`, icon: Trophy },
            ].map((stat) => (
              <div key={stat.label} className={statBox}>
                <stat.icon className="mx-auto mb-1 h-3.5 w-3.5 text-primary/60" />
                <p className="font-display text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>

          <Card className="border-border/30">
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Grid3x3 className="h-4 w-4 text-primary/70" />
                    Tu {selectedYear} de un vistazo
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Cada cuadradito es un día. Pulsa uno para marcarlo o desmarcarlo.</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] bg-muted/50" />Sin marcar</span>
                  <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] bg-primary" />Leído</span>
                </div>
              </div>
              <YearHeatmap year={selectedYear} marked={readSet} onToggle={handleToggle} />
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
            <Card className="border-border/30">
              <CardContent className="p-5">
                <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarDays className="h-4 w-4 text-primary/70" />
                  Marcar días sueltos
                </p>
                <p className="mb-2 text-xs text-muted-foreground">Pulsa un día para marcar o desmarcar que leíste.</p>
                <Calendar
                  mode="multiple"
                  selected={selectedDates}
                  onDayClick={(date) => handleToggle(dayKey(date))}
                  month={visibleMonth}
                  onMonthChange={setVisibleMonth}
                  fromDate={new Date(selectedYear, 0, 1)}
                  toDate={new Date(selectedYear, 11, 31)}
                  disabled={{ after: today }}
                  locale={es}
                  weekStartsOn={1}
                  className="pointer-events-auto p-0 [&_button]:text-sm"
                  classNames={{
                    day_selected: "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                    day_today: "ring-1 ring-primary text-foreground",
                  }}
                />
              </CardContent>
            </Card>

            <Card className="border-border/30">
              <CardContent className="flex h-full flex-col p-5">
                <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarHeart className="h-4 w-4 text-primary/70" />
                  ¿Qué día lees más?
                </p>
                <p className="mb-5 text-xs text-muted-foreground">
                  {favoriteDays.length > 0
                    ? <>Los <strong className="text-foreground">{favoriteText}</strong> {favoriteDays.length > 1 ? "empatan como tus días favoritos" : "son tu día"}: {weekdayMax} en {selectedYear}. El {weekendShare}% de tus lecturas cae en fin de semana.</>
                    : `Aún no hay días marcados en ${selectedYear}.`}
                </p>
                <div className="flex flex-col gap-3">
                  {weekdayData.map((count, i) => (
                    <div key={i} className="grid grid-cols-[2.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                      <span className={cn("text-xs", favoriteDays.includes(i) ? "font-semibold text-primary" : "text-muted-foreground")}>{DAY_NAMES[i]}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-muted/40">
                        <div
                          className={cn("h-full rounded-full transition-all", favoriteDays.includes(i) ? "bg-primary" : "bg-primary/45")}
                          style={{ width: weekdayMax ? `${(count / weekdayMax) * 100}%` : "0%" }}
                        />
                      </div>
                      <span className="text-right text-xs tabular-nums text-muted-foreground">{count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/30">
            <CardContent className="pb-4 pt-6">
              <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                <TrendingUp className="h-4 w-4 text-primary/70" />
                Días de lectura por mes
              </p>
              {/* Gráfica hecha a mano (antes era una librería entera solo para esto) */}
              {(() => {
                const max = Math.max(1, ...chartData.map((m) => m.days));
                const ticks = [max, Math.round(max / 2), 0];
                return (
                  <div className="flex h-[220px] gap-2">
                    <div className="flex flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-muted-foreground">
                      {ticks.map((t, i) => <span key={i}>{t}</span>)}
                    </div>
                    <div className="relative flex-1">
                      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between" aria-hidden="true">
                        {ticks.map((_, i) => <div key={i} className="border-t border-dashed border-border/40" />)}
                      </div>
                      <div className="absolute inset-0 flex items-end gap-1 sm:gap-2" role="list" aria-label="Días de lectura por mes">
                        {chartData.map((m) => {
                          const best = m.name === bestMonth.name && m.days > 0;
                          return (
                            <div key={m.name} role="listitem" className="group flex h-full flex-1 flex-col items-center justify-end" title={`${m.name}: ${m.days} ${m.days === 1 ? "día" : "días"}`}>
                              <span className="mb-1 text-[10px] font-semibold tabular-nums text-foreground opacity-0 transition-opacity group-hover:opacity-100">{m.days}</span>
                              <div
                                className={cn("w-full max-w-[28px] rounded-t-md transition-all duration-500", best ? "bg-primary" : "bg-primary/60 group-hover:bg-primary/80")}
                                style={{ height: `calc((100% - 2.5rem) * ${m.days / max})`, minHeight: m.days ? 3 : 0 }}
                              />
                              <span className="mt-1.5 h-[18px] text-[11px] text-muted-foreground">{m.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar" className="mt-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className={statBox}>
              <p className="font-display text-3xl font-bold text-foreground">{markedInMonth}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Días leídos</p>
            </div>
            <div className={statBox}>
              <p className="font-display text-3xl font-bold text-primary">{booksStarted.size}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Empezados</p>
            </div>
            <div className={statBox}>
              <p className="font-display text-3xl font-bold text-primary">{booksFinished.size}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Terminados</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => goToMonth(-1)} className="rounded-full" aria-label="Mes anterior">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h3 className="font-display text-lg font-semibold">{MONTH_NAMES[calMonth]} {calYear}</h3>
            <Button variant="ghost" size="icon" onClick={() => goToMonth(1)} className="rounded-full" aria-label="Mes siguiente">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/30 bg-card">
            <div className="grid grid-cols-7">
              {DAY_NAMES.map((name) => (
                <div key={name} className="border-b bg-muted/20 p-2 text-center text-xs font-medium text-muted-foreground">{name}</div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-border/20 bg-muted/5" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const data = dayMap.get(day)!;
                const marked = allDays.has(calKey(day));
                const isToday = isTodayCal(day);
                const empty = !marked && data.reading.length === 0;
                const readingOnly = data.reading.filter(
                  (b) => !data.started.some((s) => s.title === b.title) && !data.finished.some((f) => f.title === b.title),
                );

                return (
                  <Tooltip key={day}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "min-h-[100px] cursor-default border-b border-r border-border/20 p-1.5 transition-colors",
                          marked && "bg-primary/[0.08]",
                          isToday && "ring-1 ring-inset ring-primary",
                        )}
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <span className={cn("text-xs font-medium", isToday ? "font-bold text-primary" : "text-foreground")}>{day}</span>
                          {marked && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </div>

                        <div className="space-y-0.5">
                          {data.reading.length > 0 && (
                            <div className="mb-0.5 flex flex-wrap gap-1">
                              {data.reading.slice(0, 3).map((b, idx) => (
                                <BookCoverImage
                                  key={idx}
                                  src={b.coverUrl}
                                  alt={b.title}
                                  title={b.title}
                                  // Si ese día no está marcado como leído, la portada sale atenuada.
                                  className={cn("h-14 w-10 rounded-sm border border-background object-cover shadow-sm transition-opacity", !marked && "opacity-35 grayscale-[60%]")}
                                  fallbackClassName={cn("h-14 w-10 rounded-sm border border-background bg-primary/20", !marked && "opacity-35")}
                                  iconClassName="h-4 w-4"
                                />
                              ))}
                              {data.reading.length > 3 && (
                                <span className="self-end text-[9px] text-muted-foreground">+{data.reading.length - 3}</span>
                              )}
                            </div>
                          )}
                          {data.started.length > 0 && (
                            <Badge variant="outline" className="max-w-full truncate border-primary/40 bg-transparent px-1 py-0 text-[9px] text-primary">
                              Empezado
                            </Badge>
                          )}
                          {data.finished.length > 0 && (
                            <Badge className="max-w-full truncate border-transparent bg-primary px-1 py-0 text-[9px] text-primary-foreground hover:bg-primary">
                              Terminado
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TooltipTrigger>

                    <TooltipContent side="top" className="max-w-[220px]">
                      {empty ? (
                        <p className="text-xs">Sin actividad</p>
                      ) : (
                        <div className="space-y-1">
                          {marked && <p className="text-xs font-semibold text-primary">Marcaste este día como leído</p>}
                          {data.started.map((b, idx) => <p key={`s-${idx}`} className="text-xs">Empezaste: <strong>{b.title}</strong></p>)}
                          {data.finished.map((b, idx) => <p key={`f-${idx}`} className="text-xs">Terminaste: <strong>{b.title}</strong></p>)}
                          {readingOnly.map((b, idx) => <p key={`r-${idx}`} className="text-xs">Leyendo: <strong>{b.title}</strong></p>)}
                        </div>
                      )}
                    </TooltipContent>
                  </Tooltip>
                );
              })}

              {Array.from({ length: (7 - ((firstDay + daysInMonth) % 7)) % 7 }).map((_, i) => (
                <div key={`end-${i}`} className="min-h-[100px] border-b border-r border-border/20 bg-muted/5" />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>
              Día marcado como leído
            </span>
            <span className="flex items-center gap-1.5">
              <span className="rounded-md border border-primary/40 px-1 text-[9px] font-semibold text-primary">Empezado</span>
              Libro empezado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="rounded-md bg-primary px-1 text-[9px] font-semibold text-primary-foreground">Terminado</span>
              Libro terminado
            </span>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
