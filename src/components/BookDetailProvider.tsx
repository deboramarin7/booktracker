import { useMemo, useRef, useState, type ReactNode } from "react";
import { useBooksContext } from "@/components/BooksContext";
import { BookDetailContext } from "@/components/bookDetailContext";
import { BookDetailDialog, FinishReadingDialog, type LibraryEntry } from "@/components/BookDetail";
import { EditBookDialog } from "@/components/EditBookDialog";
import { useRereads } from "@/hooks/useRereads";
import { useActiveReread } from "@/hooks/useActiveReread";
import { useWishlist, type WishItem } from "@/hooks/useWishlist";
import { useToast } from "@/hooks/use-toast";
import type { Book } from "@/hooks/useBooks";

const norm = (value?: string) => (value || "").trim().toLocaleLowerCase("es");
const order = (value?: string) => Number(String(value ?? "").replace(",", ".")) || 999;

/**
 * La ficha de libro de la Biblioteca, disponible en toda la web. Solo carga
 * relecturas y wish list cuando se abre una ficha.
 */
export function BookDetailProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const value = useMemo(() => ({ openBook: (id: string) => setOpenId(id) }), []);
  return (
    <BookDetailContext.Provider value={value}>
      {children}
      {openId && <BookDetailHost id={openId} onOpen={setOpenId} onClose={() => setOpenId(null)} />}
    </BookDetailContext.Provider>
  );
}

function BookDetailHost({ id, onOpen, onClose }: { id: string; onOpen: (id: string) => void; onClose: () => void }) {
  const { books, updateBook, deleteBook } = useBooksContext();
  const { rereads } = useRereads();
  const { activeRereads, startReread } = useActiveReread();
  const { addItem } = useWishlist();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [finishingId, setFinishingId] = useState<string | null>(null);
  // La ficha se cierra justo antes de abrir Editar o Terminar: en ese caso no hay que desmontar todo.
  const handingOff = useRef(false);
  const closeDetail = () => queueMicrotask(() => { if (!handingOff.current) onClose(); });

  const entry: LibraryEntry | null = useMemo(() => {
    if (id.startsWith("reread-")) {
      const reread = rereads.find((r) => `reread-${r.id}` === id);
      const original = reread && books.find((b) => b.id === reread.bookId);
      if (!reread || !original) return null;
      return { ...original, id, status: "finished", startDate: reread.startedAt, endDate: reread.finishedAt, rating: reread.rating, notes: reread.notes, reread };
    }
    return books.find((b) => b.id === id) ?? null;
  }, [id, books, rereads]);

  const bookId = entry?.reread ? entry.reread.bookId : entry?.id;
  const bookRereads = entry && !entry.reread
    ? rereads.filter((r) => r.bookId === bookId).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    : [];
  const sagaBooks = entry?.hasSaga && entry.saga
    ? books.filter((b) => b.hasSaga && norm(b.saga) === norm(entry.saga) && b.status !== "want-to-read").sort((a, b) => order(a.sagaOrder) - order(b.sagaOrder))
    : [];

  const moveToWishlist = async (book: Book) => {
    const wish: Omit<WishItem, "id"> = {
      title: book.title, author: book.author, coverUrl: book.coverUrl,
      hasSaga: book.hasSaga, saga: book.saga, sagaOrder: book.sagaOrder,
      genre: book.genre, priority: 3, status: "Buscar", totalPages: book.totalPages,
      format: book.format, source: book.source, price: book.price, tags: book.tags,
    };
    await addItem(wish);
    await deleteBook(book.id);
    toast({ title: "De vuelta a tu Wish List", description: `«${book.title}» te espera allí.` });
  };

  const startRereading = async (book: Book) => {
    if (activeRereads.some((r) => r.bookId === book.id)) {
      toast({ title: "Ya lo estás releyendo", description: `«${book.title}» está en «Releyendo ahora», en la Biblioteca.` });
      return;
    }
    const ok = await startReread(book.id);
    toast(ok
      ? { title: "¡Relectura empezada!", description: `«${book.title}» está en «Releyendo ahora», en la Biblioteca.` }
      : { title: "No se pudo empezar la relectura", description: "Revisa la conexión e inténtalo de nuevo.", variant: "destructive" });
  };

  const editingBook = books.find((b) => b.id === editingId) ?? null;
  const finishingBook = books.find((b) => b.id === finishingId) ?? null;

  return (
    <>
      {!editingId && !finishingId && (
        <BookDetailDialog
          entry={entry}
          bookRereads={bookRereads}
          sagaBooks={sagaBooks}
          nav={null}
          onOpenBook={onOpen}
          onClose={closeDetail}
          onUpdate={updateBook}
          onDelete={(bookToDelete) => { deleteBook(bookToDelete); toast({ title: "Libro eliminado" }); }}
          onEdit={(book) => { handingOff.current = true; setEditingId(book.id); }}
          onFinish={(book) => { handingOff.current = true; setFinishingId(book.id); }}
          onReread={startRereading}
          onMoveToWishlist={moveToWishlist}
        />
      )}
      {editingBook && (
        <EditBookDialog book={editingBook} open onOpenChange={(open) => { if (!open) { setEditingId(null); onClose(); } }} onSave={updateBook} />
      )}
      <FinishReadingDialog book={finishingBook} open={!!finishingBook} onOpenChange={(open) => { if (!open) { setFinishingId(null); onClose(); } }} onFinish={updateBook} />
    </>
  );
}
