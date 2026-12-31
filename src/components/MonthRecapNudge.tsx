import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarHeart, X } from "lucide-react";
import type { Book } from "@/hooks/useBooks";
import type { Reread } from "@/hooks/useRereads";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Mes anterior al de hoy y cuántas lecturas terminaste en él. */
export function previousMonthRecap(books: Book[], rereads: Reread[], today = new Date()) {
  const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const key = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
  const count = books.filter((b) => b.status === "finished" && b.endDate?.startsWith(key)).length
    + rereads.filter((r) => r.finishedAt?.startsWith(key)).length;
  return { key, year: prev.getFullYear(), month: prev.getMonth(), count };
}

/** Los primeros 7 días de cada mes: «Ya tienes el resumen de noviembre». Se puede cerrar. */
export function MonthRecapNudge({ books, rereads }: { books: Book[]; rereads: Reread[] }) {
  const today = new Date();
  const { key, month, count } = previousMonthRecap(books, rereads, today);
  const storageKey = `bt-month-recap-${key}`;
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(storageKey) === "1"; } catch { return false; } });
  if (today.getDate() > 7 || count === 0 || hidden) return null;
  const dismiss = () => { try { localStorage.setItem(storageKey, "1"); } catch { /* nada */ } setHidden(true); };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
      <CalendarHeart className="h-5 w-5 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 text-xs">
        <strong>Tu {MONTHS[month]} en libros ya está listo.</strong>{" "}
        <span className="text-muted-foreground">{count} {count === 1 ? "lectura" : "lecturas"}, listas para compartir.</span>
      </p>
      <Link to={`/dashboard?resumen=${key}`} onClick={dismiss} className="h-8 shrink-0 rounded-lg bg-primary px-3 text-xs font-semibold leading-8 text-primary-foreground hover:bg-primary/90">Verlo</Link>
      <button type="button" onClick={dismiss} aria-label="Cerrar el aviso del resumen del mes" className="rounded-lg p-1 text-muted-foreground hover:bg-muted/50 hover:text-foreground"><X className="h-4 w-4" /></button>
    </div>
  );
}
