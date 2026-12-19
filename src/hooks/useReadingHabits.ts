import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Supabase es la única fuente de verdad. Antes se mezclaba con una copia del
 * navegador que nunca se limpiaba, así que días desmarcados en Hábitos seguían
 * contando en el Dashboard y en Logros (179 frente a 173).
 * La copia local sólo se usa como caché por usuario mientras carga.
 */
const LEGACY_KEY = "book-tracker-reading-habits";
const localKey = (userId: string) => `book-tracker-reading-habits:${userId}`;

function loadLocal(userId?: string): Record<string, string[]> {
  if (!userId) return {};
  try { return JSON.parse(localStorage.getItem(localKey(userId)) || "{}"); } catch { return {}; }
}

function saveLocal(userId: string, data: Record<string, string[]>) {
  try {
    localStorage.setItem(localKey(userId), JSON.stringify(data));
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* sin almacenamiento local */
  }
}

export function useReadingHabits() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Record<string, string[]>>(() => loadLocal(user?.id));
  const [loading, setLoading] = useState(false);

  // Load from Supabase on mount
  const fetchHabits = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("reading_habits")
      .select("date")
      .eq("user_id", user.id);
    if (!error && data) {
      const remote: Record<string, string[]> = {};
      data.forEach((row) => {
        if (!row.date) return;
        const year = row.date.substring(0, 4);
        if (!remote[year]) remote[year] = [];
        remote[year].push(row.date);
      });
      setHabits(remote);
      saveLocal(user.id, remote);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchHabits(); }, [fetchHabits]);

  // Marca o desmarca un día. Se pinta al momento y, si Supabase falla,
  // se deshace y devuelve false para que la página pueda avisar.
  const toggleDay = useCallback(async (dateStr: string): Promise<boolean> => {
    if (!user) return false;
    const year = dateStr.substring(0, 4);
    const isMarked = (habits[year] || []).includes(dateStr);

    const apply = (mark: boolean) => setHabits((prev) => {
      const days = (prev[year] || []).filter((d) => d !== dateStr);
      const next = { ...prev, [year]: mark ? [...days, dateStr] : days };
      saveLocal(user.id, next);
      return next;
    });

    apply(!isMarked);
    const { error } = isMarked
      ? await supabase.from("reading_habits").delete().eq("user_id", user.id).eq("date", dateStr)
      : await supabase.from("reading_habits").upsert({ user_id: user.id, date: dateStr }, { onConflict: "user_id,date", ignoreDuplicates: true });

    if (error) {
      console.error("Error saving reading day:", error);
      apply(isMarked);
      return false;
    }
    return true;
  }, [habits, user]);

  // Marca un día como leído (si ya lo estaba, no hace nada). Lo usa el cronómetro de lectura.
  const markDay = useCallback(async (dateStr: string): Promise<boolean> => {
    if (!user) return false;
    const year = dateStr.substring(0, 4);
    if ((habits[year] || []).includes(dateStr)) return true;
    return toggleDay(dateStr);
  }, [habits, toggleDay, user]);

  return { habits, toggleDay, markDay, loading };
}
