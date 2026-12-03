import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface Reread {
  id: string;
  bookId: string;
  startedAt: string;
  finishedAt: string;
  pagesRead: number;
  rating: number;
  notes: string;
}

type NewReread = Omit<Reread, "id">;

export function useRereads() {
  const { user } = useAuth();
  const userId = user?.id;
  const [rereads, setRereads] = useState<Reread[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRereads = useCallback(async () => {
    if (!userId) {
      setRereads([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.from("book_rereads")
      .select("id, book_id, started_at, finished_at, pages_read, rating, notes")
      .eq("user_id", userId)
      .order("finished_at", { ascending: false });

    if (error) {
      console.error("Error loading rereads:", error);
      setRereads([]);
    } else {
      setRereads((data || []).map((item) => ({
        id: item.id,
        bookId: item.book_id,
        startedAt: item.started_at || item.finished_at,
        finishedAt: item.finished_at,
        pagesRead: item.pages_read || 0,
        rating: Number(item.rating) || 0,
        notes: item.notes || "",
      })));
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchRereads();
  }, [fetchRereads]);

  const addReread = useCallback(async (reread: NewReread) => {
    if (!user) return false;

    const { data, error } = await supabase.from("book_rereads")
      .insert({
        user_id: user.id,
        book_id: reread.bookId,
        started_at: reread.startedAt || null,
        finished_at: reread.finishedAt,
        pages_read: reread.pagesRead,
        rating: reread.rating,
        notes: reread.notes || null,
      })
      .select("id, book_id, started_at, finished_at, pages_read, rating, notes")
      .single();

    if (error) {
      console.error("Error saving reread:", error);
      return false;
    }

    setRereads((previous) => [{
      id: data.id,
      bookId: data.book_id,
      startedAt: data.started_at || data.finished_at,
      finishedAt: data.finished_at,
      pagesRead: data.pages_read || 0,
      rating: Number(data.rating) || 0,
      notes: data.notes || "",
    }, ...previous]);
    return true;
  }, [user]);

  const deleteReread = useCallback(async (rereadId: string) => {
    if (!user) return false;

    const { error } = await supabase.from("book_rereads")
      .delete()
      .eq("id", rereadId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error deleting reread:", error);
      return false;
    }

    setRereads((previous) => previous.filter((reread) => reread.id !== rereadId));
    return true;
  }, [user]);

  const updateReread = useCallback(async (rereadId: string, changes: Partial<Pick<Reread, "startedAt" | "finishedAt" | "rating" | "notes">>) => {
    if (!user) return false;
    const update: { started_at?: string | null; finished_at?: string; rating?: number; notes?: string | null } = {};
    if (changes.startedAt !== undefined) update.started_at = changes.startedAt || null;
    if (changes.finishedAt !== undefined) update.finished_at = changes.finishedAt;
    if (changes.rating !== undefined) update.rating = changes.rating;
    if (changes.notes !== undefined) update.notes = changes.notes || null;

    const { error } = await supabase.from("book_rereads")
      .update(update)
      .eq("id", rereadId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating reread:", error);
      return false;
    }

    setRereads((previous) => previous.map((reread) => (reread.id === rereadId ? { ...reread, ...changes } : reread)));
    return true;
  }, [user]);

  return { rereads, loading, addReread, updateReread, deleteReread, refetch: fetchRereads };
}
