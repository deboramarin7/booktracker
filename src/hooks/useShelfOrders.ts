import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Orden de la estantería por pestaña ("all" o un año), guardado en Supabase
 * (tabla shelf_orders) para que sea el mismo en todos tus dispositivos.
 * También se guarda una copia en el navegador, que se usa si no hay conexión
 * o mientras carga.
 */
const LOCAL_KEY = "book-tracker-shelf-order";

function localKey(view: string) {
  return view === "all" ? LOCAL_KEY : `${LOCAL_KEY}-${view}`;
}

export function readLocalOrder(view: string): string[] | null {
  try {
    const raw = localStorage.getItem(localKey(view));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalOrder(view: string, ids: string[]) {
  try {
    localStorage.setItem(localKey(view), JSON.stringify(ids));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function useShelfOrders() {
  const { user } = useAuth();
  /** null mientras carga; después, los órdenes guardados en la cuenta. */
  const [remote, setRemote] = useState<Record<string, string[]> | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setRemote({});
      return;
    }
    setRemote(null);
    supabase
      .from("shelf_orders")
      .select("view, book_ids")
      .eq("user_id", user.id)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          // Si la tabla aún no existe o no hay conexión, seguimos con la copia local.
          console.warn("No se pudo cargar el orden de la estantería:", error.message);
          setRemote({});
          return;
        }
        setRemote(Object.fromEntries((data ?? []).map((row) => [row.view, row.book_ids])));
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Orden guardado para una pestaña: el de la cuenta y, si no hay, el del navegador. */
  const getOrder = useCallback(
    (view: string): string[] | null => remote?.[view] ?? readLocalOrder(view),
    [remote]
  );

  const saveOrder = useCallback(
    async (view: string, ids: string[]) => {
      writeLocalOrder(view, ids);
      setRemote((prev) => (prev ? { ...prev, [view]: ids } : prev));
      if (!user) return;
      const { error } = await supabase
        .from("shelf_orders")
        .upsert({ user_id: user.id, view, book_ids: ids, updated_at: new Date().toISOString() });
      if (error) console.warn("No se pudo guardar el orden de la estantería:", error.message);
    },
    [user]
  );

  return { loaded: remote !== null, remote, getOrder, saveOrder };
}
