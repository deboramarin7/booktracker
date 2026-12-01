import { useEffect, useState } from "react";
import {
  Check, Trash2, RotateCcw, PauseCircle, PlayCircle, Heart, Pencil,
  Bookmark, FileText, Gift, Landmark, ShoppingBag, Euro, Tablet, Headphones, BookOpen, ChevronLeft, ChevronRight,
} from "lucide-react";
import type { Book } from "@/hooks/useBooks";
import type { Reread } from "@/hooks/useRereads";
import { BookCoverImage } from "@/components/BookCoverImage";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RatingInput, StarRating } from "@/components/RatingStars";
import { RichNotesDisplay } from "@/components/RichNotesEditor";
import { formatRating } from "@/lib/rating";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { daysBetween, displayDate, today } from "@/lib/bookDates";

/** Un libro tal como se muestra: el propio libro o una de sus relecturas. */
export type LibraryEntry = Book & { reread?: Reread };

// ---------------------------------------------------------------------------
// Terminar un libro: siempre guarda la fecha (antes un camino no lo hacía).
// ---------------------------------------------------------------------------
export function FinishReadingDialog({ book, open, onOpenChange, onFinish }: {
  book: Book | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void;
}) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [endDate, setEndDate] = useState(today());

  useEffect(() => {
    if (open && book) {
      setRating(book.rating || 0);
      setReview(book.notes || "");
      setEndDate(today());
    }
  }, [open, book]);

  if (!book) return null;

  const completeBook = () => {
    onFinish(book.id, {
      status: "finished",
      pagesRead: book.totalPages || book.pagesRead,
      startDate: book.startDate || endDate,
      endDate: endDate || today(),
      rating,
      notes: review.trim() || book.notes,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Capítulo cerrado</p>
          <DialogTitle className="font-display text-2xl">¡Libro terminado!</DialogTitle>
          <DialogDescription>Si quieres, deja tu valoración y una pequeña reseña. También puedes guardarlo sin escribir nada.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 rounded-2xl border border-border/40 bg-muted/[0.16] p-3">
          <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-20 w-14 shrink-0 rounded-lg object-cover shadow-md" fallbackClassName="h-20 w-14 shrink-0 rounded-lg" />
          <div className="min-w-0 self-center"><p className="font-display font-semibold leading-tight">{book.title}</p><p className="mt-1 text-sm text-muted-foreground">{book.author}</p></div>
        </div>
        <label className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm font-medium">
          ¿Cuándo lo terminaste?
          <input type="date" value={endDate} max={today()} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2 text-sm" />
        </label>
        <div>
          <p className="mb-2 text-sm font-medium">¿Cuánto te gustó?</p>
          <RatingInput value={rating} onChange={setRating} sizeClassName="h-8 w-8" emptyLabel="Opcional" filledClassName="text-primary fill-primary" />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="finish-review">Tu reseña <span className="font-normal text-muted-foreground">opcional</span></label>
          <textarea id="finish-review" value={review} onChange={(event) => setReview(event.target.value)} placeholder="¿Qué te ha parecido esta historia?" className="min-h-28 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40" />
        </div>
        <button type="button" onClick={completeBook} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground transition-opacity hover:opacity-90"><Check className="h-4 w-4" /> Guardar como terminado</button>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Ficha del libro (una sola para todas las vistas)
// ---------------------------------------------------------------------------
export function BookDetailDialog({ entry, bookRereads, sagaBooks, nav, onOpenBook, onClose, onUpdate, onDelete, onEdit, onFinish, onReread, onMoveToWishlist }: {
  entry: LibraryEntry | null;
  bookRereads: Reread[];
  sagaBooks: Book[];
  nav: { index: number; total: number; onPrev: () => void; onNext: () => void } | null;
  onOpenBook: (id: string) => void;
  onClose: () => void;
  onUpdate: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void;
  onDelete: (id: string) => void;
  onEdit: (book: Book) => void;
  onFinish: (book: Book) => void;
  onReread: (book: Book) => void;
  onMoveToWishlist: (book: Book) => void;
}) {
  const [confirm, setConfirm] = useState<null | "delete" | "abandon" | "wishlist">(null);
  useEffect(() => setConfirm(null), [entry?.id]);
  if (!entry) return <Dialog open={false} />;

  const reread = entry.reread;
  const book = entry;
  const rating = reread ? reread.rating : book.rating;
  const notes = reread ? reread.notes : book.notes;
  const start = reread ? reread.startedAt : book.startDate;
  const end = reread ? reread.finishedAt : book.status === "finished" || book.status === "abandoned" ? book.endDate : undefined;
  const days = daysBetween(start, end);
  const progress = book.totalPages > 0 ? Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100)) : 0;
  const timesRead = book.status === "finished" ? 1 + bookRereads.length : bookRereads.length;

  const confirmButton = (kind: "delete" | "abandon" | "wishlist", label: string, confirmLabel: string, icon: React.ReactNode, action: () => void, danger = false) => (
    <button
      type="button"
      onClick={() => { if (confirm !== kind) { setConfirm(kind); return; } action(); setConfirm(null); onClose(); }}
      className={cn(
        "flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border text-xs font-medium transition-colors",
        confirm === kind
          ? danger ? "border-destructive bg-destructive/10 text-destructive" : "border-primary bg-primary/10 text-primary"
          : "border-border/50 text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {icon}{confirm === kind ? confirmLabel : label}
    </button>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto overflow-x-hidden rounded-3xl p-0 sm:max-w-md" style={{ scrollbarWidth: "thin", scrollbarColor: "color-mix(in srgb, var(--primary) 45%, transparent) transparent" }}>
        {/* Cabecera con la propia portada difuminada de fondo */}
        <div className="relative overflow-hidden px-6 pb-5 pt-6">
          {book.coverUrl && (
            <img src={book.coverUrl} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 blur-2xl saturate-150" style={{ transform: "scale(1.4)" }} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/35 to-background" aria-hidden />
          <div className="relative flex gap-5 pr-6">
            <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-44 w-[118px] shrink-0 rounded-lg object-cover shadow-[0_18px_40px_rgba(0,0,0,0.55)] ring-1 ring-white/10" fallbackClassName="h-44 w-[118px] shrink-0 rounded-lg bg-primary/15" iconClassName="h-8 w-8" />
            <div className="flex min-w-0 flex-1 flex-col justify-end">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                {reread ? "Relectura" : book.status === "reading" ? "Leyendo" : book.status === "abandoned" ? "Abandonado" : "Terminado"}
              </p>
              <DialogTitle className="mt-1 font-display text-xl leading-tight drop-shadow">{book.title}</DialogTitle>
              <DialogDescription className="mt-1 text-foreground/75">{book.author}</DialogDescription>
              {book.hasSaga && book.saga && <p className="mt-1 text-xs font-semibold text-primary">{book.saga}{book.sagaOrder ? ` #${book.sagaOrder}` : ""}</p>}
              {(book.status === "finished" || reread) && (
                <div className="mt-3 flex items-center gap-2">
                  {reread ? <StarRating rating={rating} sizeClassName="h-4 w-4" /> : <RatingInput value={rating} onChange={(value) => onUpdate(book.id, { rating: value })} sizeClassName="h-5 w-5" emptyLabel="Sin valorar" filledClassName="text-primary fill-primary" />}
                  {reread && rating > 0 && <span className="text-xs text-muted-foreground">{formatRating(rating)}</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 px-6 pb-6 pt-1">
        {/* Datos en etiquetas */}
        <div className="flex flex-wrap gap-1.5">
          {[
            book.genre && { icon: Bookmark, text: book.genre },
            book.format && { icon: book.format === "Digital" ? Tablet : book.format === "Audiolibro" ? Headphones : BookOpen, text: book.format },
            book.totalPages > 0 && { icon: FileText, text: `${book.totalPages} págs.` },
            book.source && { icon: book.source === "Regalo" ? Gift : book.source === "Biblioteca" ? Landmark : ShoppingBag, text: book.source },
            book.price && { icon: Euro, text: formatPrice(book.price) },
          ].filter(Boolean).map((chip) => {
            const { icon: Icon, text } = chip as { icon: typeof Bookmark; text: string };
            return <span key={text} className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-2.5 py-1 text-xs font-medium"><Icon className="h-3.5 w-3.5 text-primary" />{text}</span>;
          })}
          {book.tags?.map((tag) => <span key={`tag-${tag}`} className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs text-primary">#{tag}</span>)}
        </div>

        {/* Tu lectura en una línea */}
        {start && end && (
          <div className="rounded-2xl border border-border/40 bg-muted/15 p-3.5">
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="shrink-0">{displayDate(start)}</span>
              <div className="relative h-1.5 flex-1 rounded-full bg-gradient-to-r from-primary/40 via-primary to-primary">
                <span className="absolute -left-0.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-primary bg-card" />
                <span className="absolute -right-0.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-primary" />
              </div>
              <span className="shrink-0">{displayDate(end)}</span>
            </div>
            {days && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {book.status === "abandoned" && !reread ? "Lo intentaste durante " : ""}
                <strong className="text-foreground">{days} {days === 1 ? "día" : "días"}</strong>
                {book.status !== "abandoned" && book.totalPages > 0 && <> · unas <strong className="text-foreground">{Math.round(book.totalPages / days)}</strong> páginas al día</>}
              </p>
            )}
          </div>
        )}
        {!(start && end) && (start || end) && <p className="text-xs text-muted-foreground">{start ? `Empezado el ${displayDate(start)}` : `Terminado el ${displayDate(end)}`}</p>}

        {/* Reseña como cita */}
        {notes && (
          <figure className="relative rounded-2xl border border-primary/15 bg-primary/[0.05] px-5 pb-4 pt-6">
            <span className="absolute left-3 top-0 font-display text-6xl leading-none text-primary/40" aria-hidden>“</span>
            <blockquote className="font-display text-[15px] italic leading-relaxed text-foreground/90"><RichNotesDisplay text={notes} /></blockquote>
            <figcaption className="mt-2 text-right text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{reread ? "Tu reseña de la relectura" : "Tu reseña"}</figcaption>
          </figure>
        )}

        {/* Tu sitio en la saga */}
        {sagaBooks.length > 1 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{book.saga} · {sagaBooks.length} en tu biblioteca</p>
            <div className="flex gap-2 overflow-x-auto pb-1 pt-2">
              {sagaBooks.map((other) => {
                const current = other.id === (reread ? reread.bookId : book.id);
                return (
                  <button key={other.id} type="button" disabled={current} onClick={() => onOpenBook(other.id)} title={other.title} className={cn("relative shrink-0 transition-all", current ? "-translate-y-1" : "opacity-55 hover:opacity-100")}>
                    <BookCoverImage src={other.coverUrl} alt={other.title} title={other.title} className={cn("h-[66px] w-11 rounded-md object-cover", current && "ring-2 ring-primary ring-offset-2 ring-offset-card")} fallbackClassName="h-[66px] w-11 rounded-md bg-primary/15" iconClassName="h-4 w-4" />
                    {other.sagaOrder && <span className={cn("mt-1 block text-center text-[10px] font-semibold", current ? "text-primary" : "text-muted-foreground")}>#{other.sagaOrder}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!reread && timesRead > 1 && (
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] p-3.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-primary"><RotateCcw className="h-3.5 w-3.5" />Lo has leído {timesRead} veces</p>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {book.status === "finished" && <li>Primera lectura · {displayDate(book.endDate) || "sin fecha"}{book.rating > 0 && ` · ★ ${formatRating(book.rating)}`}</li>}
              {bookRereads.map((r, i) => <li key={r.id}>Relectura {i + 1} · {displayDate(r.finishedAt)}{r.rating > 0 && ` · ★ ${formatRating(r.rating)}`}</li>)}
            </ul>
          </div>
        )}

        {!reread && book.status === "reading" && (
          <div className="space-y-2.5 rounded-2xl border border-border/40 p-3.5">
            {book.totalPages > 0 && (
              <>
                <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Progreso</span><span className="font-medium">{book.pagesRead} / {book.totalPages} págs. · {progress}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted/60"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div>
                <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  Voy por la página
                  <input
                    type="number" min={0} max={book.totalPages} defaultValue={book.pagesRead} key={book.pagesRead}
                    onBlur={(e) => { const v = Math.max(0, Math.min(book.totalPages, Number(e.target.value) || 0)); if (v !== book.pagesRead) onUpdate(book.id, { pagesRead: v }); }}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    className="h-9 w-24 rounded-lg border border-border bg-background px-2 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </label>
              </>
            )}
            <button type="button" onClick={() => { onClose(); onFinish(book); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Check className="h-4 w-4" />He terminado este libro</button>
            <div className="flex gap-2">
              {confirmButton("abandon", "Abandonar", "¿Seguro? Pulsa otra vez", <PauseCircle className="h-3.5 w-3.5" />, () => onUpdate(book.id, { status: "abandoned", endDate: today() }))}
              {confirmButton("wishlist", "Volver a Wish List", "¿Seguro? Pulsa otra vez", <Heart className="h-3.5 w-3.5" />, () => onMoveToWishlist(book))}
            </div>
          </div>
        )}

        {!reread && book.status === "abandoned" && (
          <button type="button" onClick={() => { onUpdate(book.id, { status: "reading", startDate: book.startDate || today(), endDate: "" }); onClose(); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-primary/35 bg-primary/10 text-sm font-medium text-primary hover:bg-primary/20">
            <PlayCircle className="h-4 w-4" />Retomar la lectura
          </button>
        )}

        {!reread && book.status === "finished" && (
          <button type="button" onClick={() => { onClose(); onReread(book); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-primary/35 bg-primary/10 text-sm font-medium text-primary hover:bg-primary/20">
            <RotateCcw className="h-4 w-4" />Empezar relectura
          </button>
        )}

        {!reread && (
          <div className="flex gap-2">
            <button type="button" onClick={() => { onClose(); onEdit(book); }} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-border/50 text-xs font-medium hover:border-primary/40"><Pencil className="h-3.5 w-3.5" />Editar</button>
            {confirmButton("delete", "Eliminar", "¿Seguro? Pulsa otra vez", <Trash2 className="h-3.5 w-3.5" />, () => onDelete(book.id), true)}
          </div>
        )}
        {nav && nav.total > 1 && (
          <div className="flex items-center justify-between border-t border-border/40 pt-3">
            <button type="button" onClick={nav.onPrev} disabled={nav.index === 0} className="flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium text-muted-foreground hover:bg-muted/40 hover:text-foreground disabled:opacity-30"><ChevronLeft className="h-4 w-4" />Anterior</button>
            <span className="text-[11px] text-muted-foreground">{nav.index + 1} de {nav.total}</span>
            <button type="button" onClick={nav.onNext} disabled={nav.index === nav.total - 1} className="flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium text-muted-foreground hover:bg-muted/40 hover:text-foreground disabled:opacity-30">Siguiente<ChevronRight className="h-4 w-4" /></button>
          </div>
        )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

