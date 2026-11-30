import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Book } from "@/hooks/useBooks";

/** Qué cuenta un logro personalizado. */
export type CustomRuleType = "books" | "genre" | "author" | "format" | "tag" | "saga" | "pages_over";

export interface CustomAchievement {
  id: string;
  title: string;
  emoji: string;
  ruleType: CustomRuleType;
  ruleValue: string;
  target: number;
  year: number;
}

export type NewCustomAchievement = Omit<CustomAchievement, "id">;

export const RULE_LABELS: Record<CustomRuleType, string> = {
  books: "Libros en total",
  genre: "Libros de un género",
  author: "Libros de una autora o autor",
  format: "Libros en un formato",
  tag: "Libros con una etiqueta",
  saga: "Libros de una saga",
  pages_over: "Libros de más de N páginas",
};

/** ¿Cuenta este libro para el logro? */
export function bookMatchesRule(book: Book, ruleType: CustomRuleType, ruleValue: string): boolean {
  switch (ruleType) {
    case "books": return true;
    case "genre": return book.genre === ruleValue;
    case "author": return book.author === ruleValue;
    case "format": return book.format === ruleValue;
    case "tag": return (book.tags ?? []).includes(ruleValue);
    case "saga": return Boolean(book.hasSaga) && book.saga === ruleValue;
    case "pages_over": return (book.totalPages || 0) > (Number(ruleValue) || 0);
  }
}

/** Frase que describe el logro, p. ej. «Lee 5 libros de Romantasy en 2026». */
export function describeRule(a: Pick<CustomAchievement, "ruleType" | "ruleValue" | "target" | "year">): string {
  const n = a.target;
  const libros = n === 1 ? "libro" : "libros";
  switch (a.ruleType) {
    case "books": return `Lee ${n} ${libros} en ${a.year}`;
    case "genre": return `Lee ${n} ${libros} de ${a.ruleValue} en ${a.year}`;
    case "author": return `Lee ${n} ${libros} de ${a.ruleValue} en ${a.year}`;
    case "format": return `Lee ${n} ${libros} en formato ${a.ruleValue.toLowerCase()} en ${a.year}`;
    case "tag": return `Lee ${n} ${libros} con la etiqueta «${a.ruleValue}» en ${a.year}`;
    case "saga": return `Lee ${n} ${libros} de la saga ${a.ruleValue} en ${a.year}`;
    case "pages_over": return `Lee ${n} ${libros} de más de ${a.ruleValue} páginas en ${a.year}`;
  }
}

export function useCustomAchievements() {
  const { user } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState<CustomAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!userId) { setItems([]); setLoading(false); return; }
    setLoading(true);
    supabase
      .from("custom_achievements")
      .select("id, title, emoji, rule_type, rule_value, target, year")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.warn("No se pudieron cargar los logros personalizados:", error.message);
        setItems((data ?? []).map((r) => ({
          id: r.id, title: r.title, emoji: r.emoji, ruleType: r.rule_type as CustomRuleType,
          ruleValue: r.rule_value, target: r.target, year: r.year,
        })));
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [userId]);

  const add = useCallback(async (item: NewCustomAchievement): Promise<string | null> => {
    if (!userId) return "No hay sesión iniciada";
    const { data, error } = await supabase
      .from("custom_achievements")
      .insert({ user_id: userId, title: item.title, emoji: item.emoji, rule_type: item.ruleType, rule_value: item.ruleValue, target: item.target, year: item.year })
      .select("id")
      .single();
    if (error) return error.message;
    setItems((prev) => [...prev, { ...item, id: data.id }]);
    return null;
  }, [userId]);

  const remove = useCallback(async (id: string): Promise<string | null> => {
    if (!userId) return "No hay sesión iniciada";
    const { error } = await supabase.from("custom_achievements").delete().eq("id", id).eq("user_id", userId);
    if (error) return error.message;
    setItems((prev) => prev.filter((a) => a.id !== id));
    return null;
  }, [userId]);

  return { items, loading, add, remove };
}
