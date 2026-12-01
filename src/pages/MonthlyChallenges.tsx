import { useState } from "react";
import { CalendarCheck, Check, Pencil, Target } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMonthlyProgress, type MonthProgress } from "@/hooks/useMonthlyProgress";
import { cn } from "@/lib/utils";
import { BookCoverImage } from "@/components/BookCoverImage";
import { useBookDetail } from "@/components/bookDetailContext";

export default function MonthlyChallenges() {
  const { toast } = useToast();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  const [year, setYear] = useState(currentYear);
  const { months, summary, setMonthGoal, setAllGoals } = useMonthlyProgress(year);
  const [allValue, setAllValue] = useState("");

  const current = months.find((m) => m.isCurrent);

  const applyToAll = async () => {
    const goal = Math.floor(Number(allValue));
    if (!Number.isFinite(goal) || goal < 0) return;
    const willOverwrite = months.some((m) => m.goal > 0 && m.goal !== goal);
    if (willOverwrite && !window.confirm(`Se pondrá una meta de ${goal} libros en los 12 meses de ${year}, sustituyendo las que ya tienes. ¿Seguir?`)) return;
    await setAllGoals(goal);
    setAllValue("");
    toast({ title: "Metas actualizadas", description: `${goal} libros al mes en ${year}.` });
  };

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        icon={CalendarCheck}
        eyebrow="Paso a paso"
        title="Retos Mensuales"
        description="Una meta pequeña cada mes. Toca un mes para cambiar su meta."
        actions={<>
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger aria-label="Seleccionar año" className="h-10 w-28 border-border/50 bg-background/50"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <div className="flex h-10 items-center gap-1 rounded-xl border border-border/50 bg-background/50 pl-3 pr-1">
            <label htmlFor="all-goal" className="whitespace-nowrap text-xs text-muted-foreground">Misma meta para todos:</label>
            <input id="all-goal" type="number" min={0} max={99} value={allValue} onChange={(e) => setAllValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") applyToAll(); }}
              placeholder="5" className="w-12 bg-transparent text-center text-sm outline-none" />
            <button type="button" onClick={applyToAll} disabled={allValue === ""}
              className="h-8 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-40">Aplicar</button>
          </div>
        </>}
      >
        <div className="grid grid-cols-1 gap-3 border-t border-border/40 pt-5 sm:grid-cols-3">
          <Stat label="Metas cumplidas" value={`${summary.monthsCompleted}`} suffix={`/ ${summary.monthsWithGoal} meses`} />
          <Stat
            label={current ? `${current.name} (este mes)` : "Este mes"}
            value={current ? `${current.read}` : "—"}
            suffix={current?.goal ? `/ ${current.goal} libros` : current ? "libros, sin meta" : ""}
          />
          <Stat label={`Lecturas en ${year}`} value={`${summary.totalRead}`} suffix="libros" />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {months.map((m) => <MonthCard key={m.key} month={m} onSave={(goal) => setMonthGoal(m.key, goal)} />)}
      </div>
    </div>
  );
}

function Stat({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-semibold">{value} <span className="text-sm font-normal text-muted-foreground">{suffix}</span></p>
    </div>
  );
}

/** Un color por mes, siguiendo las estaciones (invierno frío, primavera verde, verano cálido, otoño ocre). */
const MONTH_COLORS = [
  "#3B82F6", "#6366F1", "#22C55E", "#10B981", "#84CC16", "#EAB308",
  "#F97316", "#EF4444", "#D97706", "#EA580C", "#B45309", "#06B6D4",
];
const MAX_COVERS = 5;

function MonthCard({ month: m, onSave }: { month: MonthProgress; onSave: (goal: number) => void }) {
  const { openBook } = useBookDetail();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const color = MONTH_COLORS[m.index];
  const pct = m.goal > 0 ? Math.min(100, (m.read / m.goal) * 100) : 0;
  const missed = m.isPast && m.goal > 0 && !m.completed;
  const shown = m.books.slice(0, MAX_COVERS);
  const extra = m.books.length - shown.length;

  const start = () => { setValue(m.goal ? String(m.goal) : ""); setEditing(true); };
  const save = () => {
    const goal = Math.floor(Number(value));
    if (value !== "" && Number.isFinite(goal) && goal >= 0 && goal !== m.goal) onSave(goal);
    setEditing(false);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-300",
        m.completed ? "shadow-lg" : m.isCurrent ? "border-primary/50 ring-1 ring-primary/30" : "border-border/40",
      )}
      style={m.completed ? { borderColor: `${color}66` } : undefined}
    >
      {/* Brillo del mes cumplido, como en Logros */}
      {m.completed && (
        <>
          <div className="pointer-events-none absolute inset-0 opacity-[0.14]" style={{ background: `linear-gradient(135deg, ${color} 0%, transparent 70%)` }} aria-hidden="true" />
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-30 blur-2xl" style={{ backgroundColor: color }} aria-hidden="true" />
        </>
      )}

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-base font-semibold" style={m.completed ? { color } : undefined}>{m.name}</p>
          {m.completed ? (
            <span className="grid h-6 w-6 place-items-center rounded-full text-white shadow-md" style={{ backgroundColor: color, boxShadow: `0 4px 14px ${color}66` }} aria-label="Meta cumplida">
              <Check className="h-3.5 w-3.5" />
            </span>
          ) : m.isCurrent ? (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">Ahora</span>
          ) : null}
        </div>

        {/* Miniaturas de lo leído ese mes */}
        <div className="mt-3 flex h-[64px] items-end overflow-hidden">
          {shown.length ? (
            <>
              {shown.map((b, i) => (
                <button type="button" key={b.key} onClick={() => openBook(b.key)} className={cn("relative shrink-0 transition-transform hover:z-50 hover:-translate-y-1", i > 0 && "-ml-5")} style={{ zIndex: shown.length - i }} title={b.isReread ? `${b.title} (relectura)` : b.title}>
                  <BookCoverImage src={b.coverUrl} alt={b.title} title={b.title}
                    className="h-[62px] w-10 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.45)] ring-1 ring-black/20"
                    fallbackClassName="h-[62px] w-10 rounded-md" iconClassName="h-3 w-3" />
                  {b.isReread && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">↻</span>}
                </button>
              ))}
              {extra > 0 && (
                <span className="-ml-3 grid h-[62px] w-10 shrink-0 place-items-center rounded-md border border-border/50 bg-muted/60 text-xs font-semibold text-muted-foreground" style={{ zIndex: 0 }}>+{extra}</span>
              )}
            </>
          ) : (
            <div className="grid h-[62px] w-full place-items-center rounded-xl border border-dashed border-border/50 text-[11px] text-muted-foreground/70">
              {m.isPast || m.isCurrent ? "Sin lecturas" : "Por llegar"}
            </div>
          )}
        </div>

        {editing ? (
          <div className="mt-3 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-primary" />
            <input type="number" min={0} max={99} autoFocus value={value} aria-label={`Meta de ${m.name}`}
              onChange={(e) => setValue(e.target.value)} onBlur={save}
              onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
              className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
            <span className="text-xs text-muted-foreground">libros</span>
          </div>
        ) : (
          <button type="button" onClick={start} className="group mt-3 flex w-full items-baseline gap-1 text-left" aria-label={`Cambiar la meta de ${m.name}`}>
            <span className="font-display text-2xl font-semibold">{m.read}</span>
            <span className="text-sm text-muted-foreground">{m.goal > 0 ? `/ ${m.goal}` : "sin meta"}</span>
            <Pencil className="ml-auto h-3.5 w-3.5 text-muted-foreground/50 transition-colors group-hover:text-primary" />
          </button>
        )}

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/40">
          <div
            className={cn("h-full rounded-full transition-all duration-500", !m.completed && (missed ? "bg-muted-foreground opacity-50" : "bg-primary"))}
            style={{ width: `${pct}%`, ...(m.completed ? { backgroundColor: color, boxShadow: `0 0 10px ${color}99` } : {}) }}
          />
        </div>
      </div>
    </div>
  );
}
