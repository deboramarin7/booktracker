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

  // Toggle a day — add or remove
  const toggleDay = useCallback(async (dateStr: string) => {
    const year = dateStr.substring(0, 4);
    const current = habits[year] || [];
    const isMarked = current.includes(dateStr);
    const updated = { ...habits };

    if (isMarked) {
      updated[year] = current.filter(d => d !== dateStr);
      if (user) {
        await supabase.from("reading_habits")
          .delete()
          .eq("user_id", user.id)
          .eq("date", dateStr);
      }
    } else {
      updated[year] = [...current, dateStr];
      if (user) {
        await supabase.from("reading_habits")
          .upsert({ user_id: user.id, date: dateStr }, { onConflict: "user_id,date" });
      }
    }

    setHabits(updated);
    if (user) saveLocal(user.id, updated);
  }, [habits, user]);

  return { habits, toggleDay, loading };
}
