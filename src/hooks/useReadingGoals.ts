import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";


/**
 * Tabla `reading_goals` en Supabase: id, user_id, year, goal.
 * (Antes el código usaba columnas `target` y `updated_at`, que no existen,
 * así que el objetivo nunca llegaba a guardarse y sólo quedaba en el navegador.)
 */
type GoalRow = { year: number; goal: number };

/** La copia local debe incluir el usuario: antes se compartía entre perfiles. */
function localKey(userId: string) {
  return `book-tracker-reading-goals:${userId}`;
}

function readLocalGoals(userId: string): Record<number, number> {
  try {
    return JSON.parse(localStorage.getItem(localKey(userId)) || "{}");
  } catch {
    return {};
  }
}

function writeLocalGoals(userId: string, goals: Record<number, number>) {
  try {
    localStorage.setItem(localKey(userId), JSON.stringify(goals));
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Guarda un objetivo: actualiza la fila del año si existe y si no la crea. */
async function persistGoal(userId: string, year: number, goal: number) {
  const { data: existing, error: readError } = await supabase.from("reading_goals")
    .select("id")
    .eq("user_id", userId)
    .eq("year", year)
    .limit(1);
  if (readError) return readError;

  if (existing && existing.length > 0) {
    const { error } = await supabase.from("reading_goals").update({ goal }).eq("id", existing[0].id);
    return error;
  }
  const { error } = await supabase.from("reading_goals").insert({ user_id: userId, year, goal });
  return error;
}

export function useReadingGoals() {
  const { user } = useAuth();
  const defaultGoalRef = useRef(0);
  defaultGoalRef.current = Number((user?.user_metadata?.preferences as { defaultGoal?: number } | undefined)?.defaultGoal) || 0;
  const [goals, setGoals] = useState<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;

    // Al cerrar sesión o cambiar de perfil, no mostramos datos del anterior.
    if (!user) {
      setGoals({});
      return;
    }

    const userId = user.id;
    setGoals(readLocalGoals(userId));

    const loadGoals = async () => {
      const { data, error } = await supabase.from("reading_goals")
        .select("year, goal")
        .eq("user_id", userId);

      if (cancelled) return;
      if (error) {
        console.error("Error loading reading goals:", error);
        return;
      }

      // Supabase es la fuente de verdad.
      const remoteGoals = Object.fromEntries(
        ((data || []) as GoalRow[]).map((item) => [item.year, item.goal])
      ) as Record<number, number>;
      const localGoals = readLocalGoals(userId);
      const mergedGoals = { ...localGoals, ...remoteGoals };

      // Objetivo por defecto (Perfil → Lectura): si el año en curso no tiene
      // objetivo, se pone el que hayas elegido.
      const defaultGoal = Number(defaultGoalRef.current) || 0;
      const thisYear = new Date().getFullYear();
      if (defaultGoal > 0 && !(thisYear in mergedGoals)) {
        mergedGoals[thisYear] = defaultGoal;
        const saveError = await persistGoal(userId, thisYear, defaultGoal);
        if (saveError) console.error("Error saving default reading goal:", saveError);
        remoteGoals[thisYear] = defaultGoal;
      }

      setGoals(mergedGoals);
      writeLocalGoals(userId, mergedGoals);

      // Objetivos que sólo estaban en este navegador (de cuando no se guardaban
      // en Supabase): se suben una vez para que aparezcan en todos tus dispositivos.
      const pending = Object.entries(localGoals).filter(
        ([year, goal]) => !(Number(year) in remoteGoals) && Number(goal) > 0
      );
      for (const [year, goal] of pending) {
        if (cancelled) return;
        const saveError = await persistGoal(userId, Number(year), Number(goal));
        if (saveError) console.error("Error syncing reading goal:", saveError);
      }
    };

    loadGoals();
    return () => {
      cancelled = true;
    };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveGoal = useCallback(async (year: number, target: number) => {
    if (!user) return;

    const safeGoal = Math.max(0, Math.floor(target));
    const nextGoals = { ...goals, [year]: safeGoal };
    setGoals(nextGoals);
    writeLocalGoals(user.id, nextGoals);

    const error = await persistGoal(user.id, year, safeGoal);
    if (error) console.error("Error saving reading goal:", error);
  }, [goals, user]);

  return { goals, saveGoal };
}
