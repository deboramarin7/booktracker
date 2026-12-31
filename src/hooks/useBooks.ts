import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { localToday } from "@/lib/formUtils";
import { cleanAspects, hasAspects, sameAspects, type AspectRatings } from "@/lib/aspects";

export type ReadingStatus = "want-to-read" | "reading" | "paused" | "finished" | "abandoned";

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  hasSaga: boolean;
  saga?: string;
  sagaOrder?: string;
  genre: string;
  format: string;
  source: string;
  price?: string;
  /** Cuándo lo compraste, si no fue cuando lo leíste (el gasto cuenta en esa fecha). */
  purchaseDate?: string;
  startDate?: string;
  endDate?: string;
  pagesRead: number;
  totalPages: number;
  rating: number;
  /** Notas opcionales por aspecto (trama, personajes…), de 1 a 5. */
  aspectRatings?: AspectRatings;
  notes: string;
  status: ReadingStatus;
  tags: string[];
  addedAt: string;
  /** La reseña no la ven las personas que te siguen. */
  reviewPrivate?: boolean;
}

interface DbBook {
  id: string;
  user_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  has_saga: boolean;
  saga: string | null;
  saga_order: string | null;
  genre: string;
  format: string;
  source: string;
  price: string | null;
  purchase_date?: string | null;
  start_date: string | null;
  end_date: string | null;
  pages_read: number;
  total_pages: number;
  rating: number;
  aspect_ratings?: unknown;
  notes: string;
  status: string;
  tags: string[] | null;
  added_at: string;
  review_private?: boolean | null;
}

function dbToBook(db: DbBook): Book {
  return {
    id: db.id,
    title: db.title,
    author: db.author,
    coverUrl: db.cover_url || undefined,
    hasSaga: db.has_saga,
    saga: db.saga || undefined,
    sagaOrder: db.saga_order || undefined,
    genre: db.genre,
    format: db.format,
    source: db.source,
    price: db.price || undefined,
    purchaseDate: db.purchase_date || undefined,
    startDate: db.start_date || undefined,
    endDate: db.end_date || undefined,
    pagesRead: db.pages_read,
    totalPages: db.total_pages,
    rating: Number(db.rating) || 0,
    aspectRatings: hasAspects(db.aspect_ratings as AspectRatings) ? cleanAspects(db.aspect_ratings) : undefined,
    notes: db.notes,
    status: db.status as ReadingStatus,
    tags: db.tags || [],
    addedAt: db.added_at,
    reviewPrivate: db.review_private === true,
  };
}

export function useBooks() {
  // La sesión viene de useAuth, que la mantiene también sin conexión.
  const userId = useAuth().user?.id ?? null;
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBooks = useCallback(async () => {
    if (!userId) {
      setBooks([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("books")
      .select("*")
      .eq("user_id", userId)
      .order("added_at", { ascending: false });

    if (error) {
      toast({
        title: "Error cargando libros",
        description: error.message,
        variant: "destructive",
      });
    } else {
      const loaded = (data as DbBook[]).map(dbToBook);
      setBooks(loaded);
    }

    setLoading(false);
  }, [toast, userId]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  // Al enviarse los cambios hechos sin conexión, se recarga la lista con lo que hay en el servidor.
  useEffect(() => {
    const reload = () => { fetchBooks(); };
    window.addEventListener("bt-synced", reload);
    return () => window.removeEventListener("bt-synced", reload);
  }, [fetchBooks]);

  // ─── SINCRONIZACIÓN EN TIEMPO REAL ───
  // Escucha cambios en la tabla "books" para el usuario actual.
  // Cuando añades/editas/borras un libro desde otro dispositivo,
  // se actualiza automáticamente sin recargar la página.
  useEffect(() => {
    if (!userId) return;

    // Nombre único por montaje para evitar conflictos con React StrictMode
    const channelName = `books-sync-${userId}-${Date.now()}`;

    const channel = supabase.channel(channelName);

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "books",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const { eventType } = payload;

        if (eventType === "INSERT") {
          const newBook = dbToBook(payload.new as DbBook);
          setBooks((prev) => {
            if (prev.some((b) => b.id === newBook.id)) return prev;
            return [newBook, ...prev];
          });
        }

        if (eventType === "UPDATE") {
          const updated = dbToBook(payload.new as DbBook);
          setBooks((prev) =>
            prev.map((b) => (b.id === updated.id ? updated : b))
          );
        }

        if (eventType === "DELETE") {
          const deletedId = (payload.old as { id: string }).id;
          setBooks((prev) => prev.filter((b) => b.id !== deletedId));
        }
      }
    );

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const addBook = async (data: Omit<Book, "id" | "addedAt">) => {
    const now = new Date().toISOString();
    const startDate = data.status === "reading" ? data.startDate || now.split("T")[0] : data.startDate;
    const endDate = data.status === "finished" ? data.endDate || now.split("T")[0] : data.endDate;

    const { data: inserted, error } = await supabase.from("books").insert({
      user_id: userId,
      title: data.title,
      author: data.author,
      cover_url: data.coverUrl || null,
      has_saga: data.hasSaga,
      saga: data.saga || null,
      saga_order: data.sagaOrder || null,
      genre: data.genre,
      format: data.format,
      source: data.source,
      price: data.price || null,
      ...(data.purchaseDate ? { purchase_date: data.purchaseDate } : {}),
      start_date: startDate || null,
      end_date: endDate || null,
      pages_read: data.pagesRead,
      total_pages: data.totalPages,
      rating: data.rating,
      ...(hasAspects(data.aspectRatings) ? { aspect_ratings: cleanAspects(data.aspectRatings) } : {}),
      notes: data.notes,
      status: data.status,
      tags: data.tags || [],
      // Solo se envía si es privada, para no depender de la columna en los demás casos.
      ...(data.reviewPrivate ? { review_private: true } : {}),
    }).select().single();

    if (error) {
      toast({ title: "Error anadiendo libro", description: error.message, variant: "destructive" });
      throw error;
    } else if (inserted) {
      setBooks((prev) => [dbToBook(inserted as DbBook), ...prev]);
      await supabase.from("wishlist")
        .delete()
        .eq("user_id", userId)
        .ilike("title", data.title.trim())
        .ilike("author", data.author.trim());
    }
  };

  const addBooksInBatch = async (booksData: Omit<Book, "id" | "addedAt">[]) => {
    const now = new Date().toISOString();
    const BATCH_SIZE = 50;
    const allInserted: DbBook[] = [];

    for (let i = 0; i < booksData.length; i += BATCH_SIZE) {
      const batch = booksData.slice(i, i + BATCH_SIZE);

      const booksToInsert = batch.map(data => {
        const startDate = data.status === "reading" ? data.startDate || now.split("T")[0] : data.startDate;
        const endDate = data.status === "finished" ? data.endDate || now.split("T")[0] : data.endDate;

        return {
          user_id: userId,
          title: data.title,
          author: data.author,
          cover_url: data.coverUrl || null,
          has_saga: data.hasSaga,
          saga: data.saga || null,
          saga_order: data.sagaOrder || null,
          genre: data.genre,
          format: data.format,
          source: data.source,
          price: data.price || null,
          ...(data.purchaseDate ? { purchase_date: data.purchaseDate } : {}),
          start_date: startDate || null,
          end_date: endDate || null,
          pages_read: data.pagesRead,
          total_pages: data.totalPages,
          rating: data.rating,
          ...(hasAspects(data.aspectRatings) ? { aspect_ratings: cleanAspects(data.aspectRatings) } : {}),
          notes: data.notes,
          status: data.status,
          tags: data.tags || [],
        };
      });

      const { data: inserted, error } = await supabase
        .from("books")
        .insert(booksToInsert)
        .select();

      if (error) {
        const detailedError = `Error en lote ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`;
        toast({ title: "Error importando libros", description: detailedError, variant: "destructive" });
        throw new Error(detailedError);
      }

      if (inserted) {
        allInserted.push(...(inserted as DbBook[]));
      }
    }

    const newBooks = allInserted.map(dbToBook);
    setBooks((prev) => [...newBooks, ...prev]);
    return newBooks;
  };

  const updateBook = async (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => {
    const currentBook = books.find((b) => b.id === id);
    // Fecha local (no UTC): si terminas un libro pasada la medianoche, cuenta como hoy y no como ayer.
    const today = localToday();

    const updateData: TablesUpdate<"books"> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.author !== undefined) updateData.author = data.author;
    if (data.coverUrl !== undefined) updateData.cover_url = data.coverUrl || null;
    if (data.hasSaga !== undefined) updateData.has_saga = data.hasSaga;
    if (data.saga !== undefined) updateData.saga = data.saga || null;
    if (data.sagaOrder !== undefined) updateData.saga_order = data.sagaOrder || null;
    if (data.genre !== undefined) updateData.genre = data.genre;
    if (data.format !== undefined) updateData.format = data.format;
    if (data.source !== undefined) updateData.source = data.source;
    if (data.price !== undefined) updateData.price = data.price || null;
    if (data.purchaseDate !== undefined) updateData.purchase_date = data.purchaseDate || null;
    if (data.startDate !== undefined) updateData.start_date = data.startDate || null;
    if (data.endDate !== undefined) updateData.end_date = data.endDate || null;
    if (data.pagesRead !== undefined) updateData.pages_read = data.pagesRead;
    if (data.totalPages !== undefined) updateData.total_pages = data.totalPages;
    if (data.rating !== undefined) updateData.rating = data.rating;
    // Solo se envía si cambia, para no depender de la columna en los demás casos.
    if (data.aspectRatings !== undefined && !sameAspects(data.aspectRatings, currentBook?.aspectRatings)) {
      updateData.aspect_ratings = hasAspects(data.aspectRatings) ? cleanAspects(data.aspectRatings) : null;
    }
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.reviewPrivate !== undefined && data.reviewPrivate !== (currentBook?.reviewPrivate ?? false)) {
      updateData.review_private = data.reviewPrivate;
    }

    if (data.status === "reading" && currentBook?.status !== "reading" && !data.startDate) {
      updateData.start_date = today;
    }
    if (data.status === "finished" && currentBook?.status !== "finished" && !data.endDate) {
      updateData.end_date = today;
    }
    if (data.status === "finished" && currentBook) {
      updateData.pages_read = data.totalPages ?? currentBook.totalPages;
    }

    const { data: updated, error } = await supabase
      .from("books")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      toast({ title: "Error actualizando libro", description: error.message, variant: "destructive" });
    } else if (updated) {
      setBooks((prev) => prev.map((b) => (b.id === id ? dbToBook(updated as DbBook) : b)));
    }
  };

  const deleteBook = async (id: string) => {
    const { error } = await supabase
      .from("books")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) {
      toast({ title: "Error eliminando libro", description: error.message, variant: "destructive" });
    } else {
      setBooks((prev) => prev.filter((b) => b.id !== id));
    }
  };

  return { books, loading, addBook, addBooksInBatch, updateBook, deleteBook, refetch: fetchBooks };
}
