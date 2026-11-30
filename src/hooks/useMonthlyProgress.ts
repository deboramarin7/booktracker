import { useMemo } from "react";
import { useBooksContext } from "@/components/BooksContext";
import { useRereads } from "@/hooks/useRereads";
import { useMonthlyGoals } from "@/hooks/useMonthlyGoals";
import { getBookMonth, getBookYear, parseFlexibleDate } from "@/lib/dateUtils";

export const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export interface MonthProgress {
  index: number;
  name: string;
  /** Clave con la que se guarda la meta: "2026-01". */
  key: string;
  goal: number;
  /** Libros terminados + relecturas terminadas ese mes (igual que la Biblioteca y el Dashboard). */
  read: number;
  isPast: boolean;
  isCurrent: boolean;
  completed: boolean;
}

/** Lecturas y metas de cada mes del año elegido. */
export function useMonthlyProgress(year: number) {
  const { books } = useBooksContext();
  const { rereads } = useRereads();
  const { goals, setGoals, loading } = useMonthlyGoals();

  const months: MonthProgress[] = useMemo(() => {
    const now = new Date();
    const counts = Array(12).fill(0) as number[];
    books.forEach((b) => {
      if (b.status === "finished" && getBookYear(b) === year) counts[getBookMonth(b)]++;
    });
    rereads.forEach((r) => {
      const d = parseFlexibleDate(r.finishedAt);
      if (d && d.getFullYear() === year) counts[d.getMonth()]++;
    });
    return MONTH_NAMES.map((name, index) => {
      const key = `${year}-${String(index + 1).padStart(2, "0")}`;
      const goal = goals[key] || 0;
      const read = counts[index];
      return {
        index, name, key, goal, read,
        isPast: year < now.getFullYear() || (year === now.getFullYear() && index < now.getMonth()),
        isCurrent: year === now.getFullYear() && index === now.getMonth(),
        completed: goal > 0 && read >= goal,
      };
    });
  }, [books, rereads, goals, year]);

  /** Guarda la meta de un mes. */
  const setMonthGoal = (key: string, goal: number) => setGoals({ ...goals, [key]: Math.max(0, Math.floor(goal)) });

  /** Pone la misma meta a los 12 meses del año. */
  const setAllGoals = (goal: number) => {
    const updated = { ...goals };
    for (let i = 1; i <= 12; i++) updated[`${year}-${String(i).padStart(2, "0")}`] = Math.max(0, Math.floor(goal));
    return setGoals(updated);
  };

  const withGoal = months.filter((m) => m.goal > 0);
  const summary = {
    monthsWithGoal: withGoal.length,
    monthsCompleted: withGoal.filter((m) => m.completed).length,
    /** Meses ya cerrados (pasados) con meta, para saber cuántos se han fallado. */
    pastWithGoal: withGoal.filter((m) => m.isPast).length,
    pastCompleted: withGoal.filter((m) => m.isPast && m.completed).length,
    totalRead: months.reduce((s, m) => s + m.read, 0),
  };

  return { months, summary, loading, setMonthGoal, setAllGoals };
}
