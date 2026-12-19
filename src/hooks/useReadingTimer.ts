import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Cronómetro de lectura. La sesión en marcha se guarda en el navegador (sobrevive a recargar
 * la página o cambiar de pantalla); al pararla se guarda en la cuenta como sesión de lectura.
 */
export interface ActiveTimer {
  bookId: string;
  rereadId?: string;
  title: string;
  startedAt: number;
  startPage: number;
}

export interface SessionResult { minutes: number; pages: number }

const EVENT = "reading-timer-changed";
const key = (userId: string) => `bt-reading-timer:${userId}`;

function load(userId?: string): ActiveTimer | null {
  if (!userId) return null;
  try { return JSON.parse(localStorage.getItem(key(userId)) || "null"); } catch { return null; }
}

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}

/** «3 h 20 min», «45 min». */
export function formatDuration(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function useReadingTimer() {
  const { user } = useAuth();
  const [active, setActive] = useState<ActiveTimer | null>(() => load(user?.id));
  const [now, setNow] = useState(() => Date.now());
  const [pace, setPace] = useState<number | null>(null); // páginas por hora

  // Sincroniza entre pantallas y pestañas.
  useEffect(() => {
    setActive(load(user?.id));
    const sync = () => setActive(load(user?.id));
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, [user?.id]);

  // Reloj: solo late mientras hay una sesión en marcha.
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [active]);

  // Ritmo: páginas por hora de tus últimas sesiones (las de menos de 3 minutos no cuentan).
  const loadPace = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("reading_sessions" as never)
      .select("minutes, pages")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(40);
    if (error || !data) return;
    const rows = (data as { minutes: number; pages: number }[]).filter((r) => r.minutes >= 3 && r.pages > 0);
    const minutes = rows.reduce((s, r) => s + r.minutes, 0);
    const pages = rows.reduce((s, r) => s + r.pages, 0);
    setPace(minutes >= 10 ? (pages / minutes) * 60 : null);
  }, [user]);

  useEffect(() => { loadPace(); }, [loadPace]);

  const write = (value: ActiveTimer | null) => {
    if (!user) return;
    try {
      if (value) localStorage.setItem(key(user.id), JSON.stringify(value));
      else localStorage.removeItem(key(user.id));
    } catch { /* sin almacenamiento */ }
    setActive(value);
    window.dispatchEvent(new Event(EVENT));
  };

  const start = (timer: Omit<ActiveTimer, "startedAt">) => write({ ...timer, startedAt: Date.now() });
  const cancel = () => write(null);

  /** Para el cronómetro y guarda la sesión. Devuelve minutos y páginas leídas. */
  const finish = async (endPage: number): Promise<SessionResult | null> => {
    if (!active || !user) return null;
    const ended = Date.now();
    const minutes = Math.round((ended - active.startedAt) / 60000);
    const pages = Math.max(0, endPage - active.startPage);
    write(null);
    if (minutes >= 1) {
      await supabase.from("reading_sessions" as never).insert({
        user_id: user.id,
        book_id: active.bookId,
        started_at: new Date(active.startedAt).toISOString(),
        ended_at: new Date(ended).toISOString(),
        minutes,
        pages,
      } as never);
      loadPace();
    }
    return { minutes, pages };
  };

  return { active, elapsed: active ? now - active.startedAt : 0, pace, start, cancel, finish };
}
