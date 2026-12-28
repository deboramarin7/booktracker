import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

async function fetchCoverForBook(title: string, author: string): Promise<string | null> {
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/search-books`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ query: title, title, author }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.books?.[0]?.coverUrl || null;
  } catch {
    return null;
  }
}

export type WishStatus = "Comprado" | "Buscar" | "En biblioteca" | "En kindle";

export interface WishItem {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  hasSaga: boolean;
  saga?: string;
  sagaOrder?: string;
  genre: string;
  priority: number;
  synopsis?: string;
  status: WishStatus;
  totalPages: number;
  format?: string;
  source?: string;
  price?: string;
  tags?: string[];
  notes?: string;
  addedAt?: string;
}

interface DbWish {
  id: string;
  user_id: string | null;
  title: string;
  author: string;
  cover_url: string | null;
  has_saga: boolean | null;
  saga: string | null;
  saga_order: string | null;
  genre: string | null;
  priority: number | null;
  status: string | null;
  total_pages: number | null;
  notes: string;
  synopsis: string | null;
  format?: string | null;
  source?: string | null;
  price?: string | null;
  tags?: string[] | null;
  added_at: string | null;
}

/** Formato antiguo: los datos iban como JSON dentro de "notes". */
interface LegacyFields {
  hasSaga?: boolean;
  saga?: string;
  sagaOrder?: string;
  genre?: string;
  wishStatus?: WishStatus;
  format?: string;
  source?: string;
  price?: string;
  tags?: string[];
}

const WISH_STATUSES: WishStatus[] = ["Comprado", "Buscar", "En biblioteca", "En kindle"];

function readLegacy(notes: string): LegacyFields | null {
  if (!notes || !notes.trim().startsWith("{")) return null;
  try {
    const parsed = JSON.parse(notes);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function dbToWish(db: DbWish): WishItem {
  // Si aún queda una fila en el formato antiguo, se lee de ahí.
  const legacy = readLegacy(db.notes);
  const status = (legacy?.wishStatus ?? db.status ?? "Buscar") as WishStatus;
  return {
    id: db.id,
    title: db.title,
    author: db.author,
    coverUrl: db.cover_url || undefined,
    hasSaga: legacy ? !!legacy.hasSaga : !!db.has_saga,
    saga: (legacy ? legacy.saga : db.saga) || undefined,
    sagaOrder: (legacy ? legacy.sagaOrder : db.saga_order) || undefined,
    genre: (legacy ? legacy.genre : db.genre) || "",
    priority: db.priority ?? 3,
    status: WISH_STATUSES.includes(status) ? status : "Buscar",
    totalPages: db.total_pages || 0,
    synopsis: db.synopsis || undefined,
    format: (legacy ? legacy.format : db.format) || undefined,
    source: (legacy ? legacy.source : db.source) || undefined,
    price: (legacy ? legacy.price : db.price) || undefined,
    tags: (legacy ? legacy.tags : db.tags) || [],
    notes: legacy ? "" : db.notes || "",
    addedAt: db.added_at || undefined,
  };
}

function wishToDb(item: Omit<WishItem, "id">) {
  return {
    title: item.title,
    author: item.author,
    cover_url: item.coverUrl || null,
    has_saga: !!(item.hasSaga && item.saga),
    saga: item.hasSaga ? item.saga || null : null,
    saga_order: item.hasSaga ? item.sagaOrder || null : null,
    genre: item.genre || null,
    priority: item.priority,
    status: item.status,
    total_pages: item.totalPages || 0,
    format: item.format || null,
    source: item.source || null,
    price: item.price || null,
    tags: item.tags || [],
    notes: item.notes || "",
  };
}

export function useWishlist() {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);
  const { toast } = useToast();
  const [items, setItems] = useState<WishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const enrichingRef = useRef(false);

  // Busca portadas para los deseos que no tienen y las guarda en la cuenta.
  // (Antes no dependía de userId y guardaba con un usuario vacío, así que la
  // portada no llegaba a guardarse y se volvía a buscar en cada visita.)
  const enrichMissingCovers = useCallback(async (loadedItems: WishItem[]) => {
    if (enrichingRef.current || !userId) return;
    const missing = loadedItems.filter((i) => !i.coverUrl);
    if (!missing.length) return;
    enrichingRef.current = true;

    for (const item of missing) {
      const cover = await fetchCoverForBook(item.title, item.author);
      if (cover) {
        await supabase
          .from("wishlist")
          .update({ cover_url: cover })
          .eq("id", item.id)
          .eq("user_id", userId);
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, coverUrl: cover } : i))
        );
      }
    }

    enrichingRef.current = false;
  }, [userId]);

  const fetchItems = useCallback(async () => {
  if (!userId) {
    setItems([]);
    setLoading(false);
    return;
  }
  setLoading(true);
  const { data, error } = await supabase
      .from("wishlist")
      .select("*")
      .eq("user_id", userId)
      .order("added_at", { ascending: false });

    if (error) {
      toast({ title: "Error cargando wishlist", description: error.message, variant: "destructive" });
    } else {
      const loaded = (data as unknown as DbWish[]).map(dbToWish);
      setItems(loaded);
      enrichMissingCovers(loaded);
    }
    setLoading(false);
  }, [toast, enrichMissingCovers, userId]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  /** Devuelve true si se ha guardado. */
  const addItem = async (data: Omit<WishItem, "id">): Promise<boolean> => {
    if (!userId) return false;
    const { data: inserted, error } = await supabase.from("wishlist").insert({
      user_id: userId,
      ...wishToDb(data),
    }).select().single();

    if (error) {
      toast({ title: "Error añadiendo a wishlist", description: error.message, variant: "destructive" });
      return false;
    }
    if (inserted) setItems((prev) => [dbToWish(inserted as unknown as DbWish), ...prev]);
    return !!inserted;
  };

  const updateItem = async (id: string, data: Omit<WishItem, "id">) => {
    const { data: updated, error } = await supabase.from("wishlist").update(wishToDb(data)).eq("id", id).eq("user_id", userId).select().single();

    if (error) {
      toast({ title: "Error actualizando", description: error.message, variant: "destructive" });
    } else if (updated) {
      setItems((prev) => prev.map((i) => (i.id === id ? dbToWish(updated as unknown as DbWish) : i)));
    }
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) {
      toast({ title: "Error eliminando", description: error.message, variant: "destructive" });
    } else {
      setItems((prev) => prev.filter((i) => i.id !== id));
    }
  };

  return { items, loading, addItem, updateItem, deleteItem, refetch: fetchItems };
}

