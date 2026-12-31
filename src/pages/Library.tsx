import { useEffect, useState, useMemo, useRef } from "react";
import { useBooksContext } from "@/components/BooksContext";
import { AddBookDialog } from "@/components/AddBookDialog";
import { ImportBooksDialog } from "@/components/ImportExportBooks";
import { useReadingTimer, formatElapsed, formatDuration } from "@/hooks/useReadingTimer";
import { useReadingHabits } from "@/hooks/useReadingHabits";
import { useWishlist, type WishItem } from "@/hooks/useWishlist";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen, Pencil, Check, LayoutGrid, AlignJustify, Target, Image as ImageIcon, Trash2,
  SlidersHorizontal, Sparkles, Settings, Eye, UsersRound, RotateCcw, PauseCircle, Pause, PlayCircle, Heart, Upload, Timer, Square,
  Bookmark, FileText, Gift, Landmark, ShoppingBag, Euro, Tablet, Headphones, ChevronLeft, ChevronRight,
} from "lucide-react";
import type { Book, ReadingStatus } from "@/hooks/useBooks";
import { GENRES, FORMATS } from "@/lib/constants";
import { EditBookDialog } from "@/components/EditBookDialog";
import { BookCoverImage } from "@/components/BookCoverImage";
import { PageHeader } from "@/components/PageHeader";
import { formatPrice } from "@/lib/money";
import { useProfile } from "@/hooks/useProfile";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { smallCover } from "@/lib/cover";
import { getBookYear, getBookMonth, getBookDate } from "@/lib/dateUtils";
import { useReadingGoals } from "@/hooks/useReadingGoals";
import { useRereads, type Reread } from "@/hooks/useRereads";
import { useActiveReread } from "@/hooks/useActiveReread";
import { FinishRereadDialog } from "@/components/FinishRereadDialog";
import { EditRereadDialog } from "@/components/EditRereadDialog";
import { RatingInput, StarRating } from "@/components/RatingStars";
import { AspectRatingsInput, AspectRatingsView } from "@/components/AspectRatings";
import type { AspectRatings } from "@/lib/aspects";
import { RichNotesDisplay } from "@/components/RichNotesEditor";
import { formatRating } from "@/lib/rating";
import { useToast } from "@/hooks/use-toast";
import { Link, useSearchParams } from "react-router-dom";
import { ReaderAvatar } from "@/components/ReaderAvatar";
import { ReadersPanel } from "@/pages/Readers";
import { useMyReader } from "@/hooks/useReaders";

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

type SortOption = "read-desc" | "read-asc" | "added-desc" | "added-asc" | "title-asc" | "title-desc" | "rating-desc" | "author-asc";
type ViewMode = "covers" | "grid" | "spine";
type QuickFilter = "all" | "reading" | "paused" | "finished" | "abandoned" | "top" | "rereads";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "read-desc", label: "Últimos leídos" },
  { value: "read-asc", label: "Primeros leídos" },
  { value: "added-desc", label: "Últimos añadidos" },
  { value: "added-asc", label: "Primeros añadidos" },
  { value: "title-asc", label: "Título A-Z" },
  { value: "title-desc", label: "Título Z-A" },
  { value: "rating-desc", label: "Mejor valorados" },
  { value: "author-asc", label: "Autor A-Z" },
];

// Los libros que estás leyendo no salen en la lista: se siguen desde la tarjeta «Leyendo ahora» de la cabecera.
const GROUPS: { status: ReadingStatus; label: string }[] = [
  { status: "finished", label: "Terminados" },
  { status: "abandoned", label: "Abandonados" },
];

type LibraryEntry = Book & { reread?: Reread };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const displayDate = (date?: string) =>
  date ? new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
const daysBetween = (from?: string, to?: string) => {
  if (!from || !to) return null;
  const d = Math.round((new Date(`${to.slice(0, 10)}T12:00:00`).getTime() - new Date(`${from.slice(0, 10)}T12:00:00`).getTime()) / 86400000) + 1;
  return d > 0 ? d : null;
};

// ---------------------------------------------------------------------------
// Terminar un libro: siempre guarda la fecha (antes un camino no lo hacía).
// ---------------------------------------------------------------------------
function FinishReadingDialog({ book, open, onOpenChange, onFinish }: {
  book: Book | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void;
}) {
  const [rating, setRating] = useState(0);
  const [aspects, setAspects] = useState<AspectRatings>({});
  const [review, setReview] = useState("");
  const [endDate, setEndDate] = useState(today());

  useEffect(() => {
    if (open && book) {
      setRating(book.rating || 0);
      setAspects(book.aspectRatings || {});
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
      aspectRatings: aspects,
      notes: review.trim() || book.notes,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md">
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
          <input type="date" min="1900-01-01" value={endDate} max={today()} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2 text-sm" />
        </label>
        <div>
          <p className="mb-2 text-sm font-medium">¿Cuánto te gustó?</p>
          <RatingInput value={rating} onChange={setRating} sizeClassName="h-8 w-8" emptyLabel="Opcional" filledClassName="text-primary fill-primary" />
          <div className="mt-3"><AspectRatingsInput value={aspects} onChange={setAspects} /></div>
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

// Aspectos en la ficha: se ven en pequeño y se cambian ahí mismo.
function BookAspects({ value, onSave }: { value?: AspectRatings; onSave: (v: AspectRatings) => void }) {
  const [editing, setEditing] = useState(false);
  const has = !!value && Object.keys(value).length > 0;
  if (has && !editing) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Por aspectos</p>
          <button type="button" onClick={() => setEditing(true)} className="text-xs font-medium text-primary hover:underline">Cambiar</button>
        </div>
        <AspectRatingsView value={value} />
      </div>
    );
  }
  return <AspectRatingsInput value={value || {}} onChange={onSave} defaultOpen={editing} />;
}

// ---------------------------------------------------------------------------
// Ficha del libro (una sola para todas las vistas)
// ---------------------------------------------------------------------------
function BookDetailDialog({ entry, readingNumber, bookRereads, sagaBooks, nav, onOpenBook, onClose, onUpdate, onDelete, onEdit, onFinish, onReread, onMoveToWishlist, onEditReread, onDeleteReread }: {
  entry: LibraryEntry | null;
  readingNumber: { n: number; year: number } | null;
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
  onEditReread: (reread: Reread) => void;
  onDeleteReread: (reread: Reread) => void;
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
            <img src={smallCover(book.coverUrl)} loading="lazy" decoding="async" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 blur-2xl saturate-150" style={{ transform: "scale(1.4)" }} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/35 to-background" aria-hidden />
          <div className="relative flex gap-5 pr-6">
            <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-44 w-[118px] shrink-0 rounded-lg object-cover shadow-[0_18px_40px_rgba(0,0,0,0.55)] ring-1 ring-white/10" fallbackClassName="h-44 w-[118px] shrink-0 rounded-lg bg-primary/15" iconClassName="h-8 w-8" />
            <div className="flex min-w-0 flex-1 flex-col justify-end">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                {reread ? "Relectura" : book.status === "reading" ? "Leyendo" : book.status === "paused" ? "En pausa" : book.status === "abandoned" ? "Abandonado" : "Terminado"}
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
            {readingNumber && <p className="mt-1.5 text-center text-xs text-muted-foreground">Tu lectura <strong className="text-primary">nº {readingNumber.n}</strong> de {readingNumber.year}</p>}
          </div>
        )}
        {!(start && end) && (start || end) && <p className="text-xs text-muted-foreground">{start ? `Empezado el ${displayDate(start)}` : `Terminado el ${displayDate(end)}`}{!reread && book.status === "paused" && book.endDate ? ` · en pausa desde el ${displayDate(book.endDate)}` : ""}{readingNumber ? ` · tu lectura nº ${readingNumber.n} de ${readingNumber.year}` : ""}</p>}

        {/* Valoración por aspectos (solo de la primera lectura) */}
        {!reread && book.status === "finished" && <BookAspects value={book.aspectRatings} onSave={(v) => onUpdate(book.id, { aspectRatings: v })} />}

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

        {!reread && (book.status === "reading" || book.status === "paused") && (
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
            {book.status === "paused" ? (
              <button type="button" onClick={() => { onUpdate(book.id, { status: "reading", startDate: book.startDate || today(), endDate: "" }); onClose(); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"><PlayCircle className="h-4 w-4" />Retomar la lectura</button>
            ) : (
              <>
                <button type="button" onClick={() => { onClose(); onFinish(book); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Check className="h-4 w-4" />He terminado este libro</button>
                <button type="button" onClick={() => { onUpdate(book.id, { status: "paused", endDate: today() }); onClose(); }} className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-primary/35 bg-primary/10 text-xs font-medium text-primary hover:bg-primary/20"><Pause className="h-3.5 w-3.5" />Pausar: lo guardo en la Wish List</button>
              </>
            )}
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

        {reread && (
          <div className="flex gap-2">
            <button type="button" onClick={() => onEditReread(reread)} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-border/50 text-xs font-medium hover:border-primary/40"><Pencil className="h-3.5 w-3.5" />Editar relectura</button>
            {confirmButton("delete", "Eliminar relectura", "¿Seguro? Pulsa otra vez", <Trash2 className="h-3.5 w-3.5" />, () => onDeleteReread(reread), true)}
          </div>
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

// ---------------------------------------------------------------------------
// Tarjetas
// ---------------------------------------------------------------------------
function CoverTile({ entry, onOpen }: { entry: LibraryEntry; onOpen: () => void }) {
  const rating = entry.reread ? entry.reread.rating : entry.rating;
  const progress = entry.totalPages > 0 ? Math.min(100, Math.round((entry.pagesRead / entry.totalPages) * 100)) : 0;
  return (
    <button type="button" onClick={onOpen} className="group min-w-0 text-left">
      <div className="book-3d relative mb-1.5 aspect-[2/3] overflow-hidden rounded-lg bg-muted">
        <BookCoverImage src={entry.coverUrl} alt={entry.title} title={entry.title} className={cn("h-full w-full object-cover", entry.status === "abandoned" && "opacity-60 grayscale-[40%]")} iconClassName="h-8 w-8" />
        {entry.reread && <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground shadow"><RotateCcw className="h-2.5 w-2.5" />Relectura</span>}
        {entry.status === "paused" && <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-background/85 px-1.5 py-0.5 text-[9px] font-semibold text-primary ring-1 ring-primary/40 backdrop-blur"><Pause className="h-2.5 w-2.5" />En pausa</span>}
        {entry.status === "abandoned" && <span className="absolute left-1.5 top-1.5 rounded-full bg-background/85 px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground ring-1 ring-border backdrop-blur">Abandonado</span>}
        {entry.status === "finished" && (entry.reread ? entry.reread.finishedAt : entry.endDate) && (() => {
          const start = entry.reread ? entry.reread.startedAt : entry.startDate;
          const end = entry.reread ? entry.reread.finishedAt : entry.endDate;
          const days = daysBetween(start, end);
          return (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-2.5 pb-2.5 pt-8 text-white opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
              <p className="text-[11px] font-semibold">Terminado el {displayDate(end)}</p>
              {days && <p className="text-[10px] text-white/75">Leído en {days} {days === 1 ? "día" : "días"}{entry.totalPages > 0 && ` · ${entry.totalPages} págs.`}</p>}
            </div>
          );
        })()}
        {(entry.status === "reading" || entry.status === "paused") && entry.totalPages > 0 && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/95 to-background/50 px-2 pb-2 pt-3 backdrop-blur-[2px]">
            <div className="mb-1 flex justify-between text-[10px] font-semibold"><span>{entry.status === "paused" ? `Pág. ${entry.pagesRead}` : "Leyendo"}</span><span className="text-primary">{progress}%</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted/70"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
      </div>
      <h3 className="truncate text-xs font-semibold sm:text-[13px]">{entry.title}</h3>
      <p className="truncate text-[11px] text-muted-foreground">{entry.author}</p>
      <p className="mt-0.5 h-[15px] truncate text-[10px] text-primary">{entry.hasSaga && entry.saga ? `${entry.saga}${entry.sagaOrder ? ` #${entry.sagaOrder}` : ""}` : ""}</p>
      <div className="mt-0.5 h-3">{rating > 0 && <StarRating rating={rating} sizeClassName="h-2.5 w-2.5" />}</div>
    </button>
  );
}

function RowCard({ entry, onOpen }: { entry: LibraryEntry; onOpen: () => void }) {
  const rating = entry.reread ? entry.reread.rating : entry.rating;
  const end = entry.reread ? entry.reread.finishedAt : entry.endDate;
  const progress = entry.totalPages > 0 ? Math.min(100, Math.round((entry.pagesRead / entry.totalPages) * 100)) : 0;
  return (
    <button type="button" onClick={onOpen} className="group flex min-w-0 gap-4 rounded-2xl border border-border/40 bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40">
      <BookCoverImage src={entry.coverUrl} alt={entry.title} title={entry.title} className={cn("h-24 w-16 shrink-0 rounded-md object-cover shadow", entry.status === "abandoned" && "opacity-60")} fallbackClassName="h-24 w-16 shrink-0 rounded-md bg-primary/15" iconClassName="h-5 w-5" />
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-display text-sm font-semibold leading-tight">{entry.title}</h3>
          {entry.reread && <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-label="Relectura" />}
        </div>
        <p className="truncate text-xs text-muted-foreground">{entry.author}</p>
        {entry.hasSaga && entry.saga && <p className="mt-0.5 truncate text-[11px] text-primary">{entry.saga}{entry.sagaOrder ? ` #${entry.sagaOrder}` : ""}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
          {rating > 0 && <StarRating rating={rating} sizeClassName="h-3 w-3" />}
          {entry.genre && <span>{entry.genre}</span>}
          {entry.totalPages > 0 && <span>· {entry.totalPages} págs.</span>}
          {entry.status === "finished" && end && <span>· {displayDate(end)}</span>}
          {entry.status === "abandoned" && <span className="font-semibold">· Abandonado</span>}
          {entry.status === "paused" && <span className="font-semibold text-primary">· En pausa</span>}
        </div>
        {(entry.status === "reading" || entry.status === "paused") && entry.totalPages > 0 && (
          <div className="mt-2.5">
            <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted-foreground">{entry.pagesRead} de {entry.totalPages}</span><span className="font-semibold text-primary">{progress}%</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted/60"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
      </div>
    </button>
  );
}

function SpineTile({ entry, index, onOpen }: { entry: LibraryEntry; index: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`${entry.title} — ${entry.author}`}
      style={{ zIndex: index }}
      className={cn(
        "group relative mx-auto h-[190px] w-full max-w-[60px] overflow-hidden rounded-sm border shadow-[3px_4px_8px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-2 sm:h-[230px]",
        entry.reread ? "border-primary/60" : "border-white/10",
        entry.status === "abandoned" && "opacity-60",
      )}
    >
      {entry.coverUrl ? (
        <img src={smallCover(entry.coverUrl)} onError={(e) => { if (entry.coverUrl && e.currentTarget.src !== entry.coverUrl) e.currentTarget.src = entry.coverUrl; }} loading="lazy" decoding="async" alt="" className="h-full w-full object-cover object-center opacity-90 transition-opacity group-hover:opacity-100" style={{ transform: "none" }} />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-primary/40 to-primary/10" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-black/40" />
      <span className="absolute inset-x-1 bottom-2 line-clamp-3 text-center text-[9px] font-semibold leading-tight text-white drop-shadow-md" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{entry.title}</span>
      {entry.reread && <span className="absolute left-1 top-1 rounded bg-black/80 p-1 text-primary"><RotateCcw className="h-3 w-3" /></span>}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------
export default function LibraryPage() {
  // Los mismos libros que el resto de la web: al editar aquí, todas las páginas se enteran.
  const { books, loading, addBook, addBooksInBatch, updateBook, deleteBook } = useBooksContext();
  const { items: wishItems, addItem, deleteItem: deleteWish } = useWishlist();
  const { rereads, addReread, updateReread, deleteReread } = useRereads();
  const [editingRereadId, setEditingRereadId] = useState<string | null>(null);
  const editingReread = rereads.find((r) => r.id === editingRereadId) || null;
  const { activeRereads, startReread, updatePages: updateActiveRereadPages, clearActiveReread } = useActiveReread();
  const { toast } = useToast();

  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState<string>(String(currentYear));
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const { profile } = useProfile();
  // Perfil: pestañas «Libros» y «Lectores» (también desde /perfil?tab=lectores)
  const [searchParams, setSearchParams] = useSearchParams();
  const profileTab: "libros" | "lectores" = searchParams.get("tab") === "lectores" ? "lectores" : "libros";
  const setProfileTab = (t: "libros" | "lectores") => setSearchParams(t === "lectores" ? { tab: "lectores" } : {}, { replace: true });
  const [readersTab, setReadersTab] = useState<"following" | "followers">("following");
  const openReaders = (t: "following" | "followers") => {
    setReadersTab(t);
    setProfileTab("lectores");
    window.setTimeout(() => document.getElementById("perfil-pestanas")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const importWishlist = async (list: { title: string; author: string; coverUrl?: string; totalPages: number }[]) => {
    for (const it of list) await addItem({ title: it.title, author: it.author, coverUrl: it.coverUrl, totalPages: it.totalPages, hasSaga: false, genre: "", priority: 3, status: "Buscar" });
  };
  const goToTab = (t: "libros" | "lectores") => {
    setProfileTab(t);
    window.setTimeout(() => document.getElementById("perfil-pestanas")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const { username: myUsername, connections } = useMyReader();
  const followersCount = connections.filter((c) => c.direction === "follower" && c.status === "accepted").length;
  const followingCount = connections.filter((c) => c.direction === "following" && c.status === "accepted").length;
  const pendingCount = connections.filter((c) => c.direction === "follower" && c.status === "pending").length;
  const [viewMode, setViewMode] = useState<ViewMode>(profile.preferences.defaultView);
  useEffect(() => { setViewMode(profile.preferences.defaultView); }, [profile.preferences.defaultView]);
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [quick, setQuick] = useState<QuickFilter>("all");
  const [sort, setSort] = useState<SortOption>("read-desc");
  const [showFilters, setShowFilters] = useState(false);
  const [finishBookId, setFinishBookId] = useState<string | null>(null);
  // Cronómetro de lectura
  const timer = useReadingTimer();
  const { markDay } = useReadingHabits();
  const [stopOpen, setStopOpen] = useState(false);
  const [stopPage, setStopPage] = useState("");
  const [finishRereadId, setFinishRereadId] = useState<string | null>(null);
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);

  const { goals, saveGoal } = useReadingGoals();
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const goalInputRef = useRef<HTMLInputElement>(null);

  const availableYears = useMemo(() => {
    const yearSet = new Set<number>([currentYear]);
    books.forEach((b) => yearSet.add(getBookYear(b)));
    rereads.forEach((reread) => yearSet.add(new Date(`${reread.finishedAt}T12:00:00`).getFullYear()));
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [books, rereads, currentYear]);

  const genreOptions = useMemo(
    () => [...new Set([...GENRES, ...books.map((b) => b.genre).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "es")),
    [books],
  );

  const selectedYear = yearFilter === "all" ? null : Number(yearFilter);
  const currentGoal = selectedYear ? (goals[selectedYear] ?? 0) : 0;

  const handleGoalSave = () => {
    const val = parseInt(goalInput, 10);
    if (!isNaN(val) && val >= 0 && selectedYear) saveGoal(selectedYear, val);
    setEditingGoal(false);
  };
  const handleGoalEdit = () => {
    setGoalInput(String(currentGoal || ""));
    setEditingGoal(true);
    setTimeout(() => goalInputRef.current?.focus(), 0);
  };

  const handleMoveToWishlist = async (book: Book) => {
    const wishItem: Omit<WishItem, "id"> = {
      title: book.title, author: book.author, coverUrl: book.coverUrl,
      hasSaga: book.hasSaga, saga: book.saga, sagaOrder: book.sagaOrder,
      genre: book.genre, priority: 3, status: "Buscar", totalPages: book.totalPages,
      format: book.format, source: book.source, price: book.price, tags: book.tags,
    };
    await addItem(wishItem);
    await deleteBook(book.id);
    toast({ title: "De vuelta a tu Wish List", description: `«${book.title}» te espera allí.` });
  };

  const yearBooks = useMemo(() => {
    let result = books.filter((b) => b.status !== "want-to-read");
    if (selectedYear) result = result.filter((b) => b.status === "reading" || getBookYear(b) === selectedYear);
    if (monthFilter !== "all") result = result.filter((b) => b.status === "reading" || getBookMonth(b) === Number(monthFilter));
    return result;
  }, [books, selectedYear, monthFilter]);

  const yearRereads = useMemo(() => rereads.filter((reread) => {
    const finishedDate = new Date(`${reread.finishedAt}T12:00:00`);
    const matchesYear = selectedYear === null || finishedDate.getFullYear() === selectedYear;
    const matchesMonth = monthFilter === "all" || finishedDate.getMonth() === Number(monthFilter);
    return matchesYear && matchesMonth;
  }), [rereads, selectedYear, monthFilter]);
  const allFinishedCount = useMemo(() => books.filter((b) => b.status === "finished").length, [books]);
  const annualReadingsCount = useMemo(() => selectedYear === null ? 0 :
    books.filter((book) => book.status === "finished" && getBookYear(book) === selectedYear).length +
    rereads.filter((reread) => new Date(`${reread.finishedAt}T12:00:00`).getFullYear() === selectedYear).length,
  [books, rereads, selectedYear]);

  // Lecturas del año anterior, para sugerir el objetivo de un año nuevo.
  const previousYearCount = useMemo(() => selectedYear === null ? 0 :
    books.filter((book) => book.status === "finished" && getBookYear(book) === selectedYear - 1).length +
    rereads.filter((reread) => new Date(`${reread.finishedAt}T12:00:00`).getFullYear() === selectedYear - 1).length,
  [books, rereads, selectedYear]);
  const goalSuggestions = useMemo(() => {
    if (previousYearCount <= 0) return [];
    const same = previousYearCount;
    const more = Math.max(same + 1, Math.round((same * 1.1) / 5) * 5);
    return [{ label: `Igual que en ${(selectedYear ?? 0) - 1}`, value: same }, { label: "Un poco más", value: more }];
  }, [previousYearCount, selectedYear]);

  // Del 26 al 31 de diciembre, pregunta por el objetivo del año que viene (antes de que se ponga el de por defecto).
  const nextYear = currentYear + 1;
  const today0 = new Date();
  const askNextGoal = selectedYear === currentYear && today0.getMonth() === 11 && today0.getDate() >= 26 && !(nextYear in goals) && annualReadingsCount > 0;
  const nextGoalSuggestions = useMemo(() => {
    const same = annualReadingsCount;
    const more = Math.max(same + 1, Math.round((same * 1.1) / 5) * 5);
    return [{ label: `Igual que en ${currentYear}`, value: same }, { label: "Un poco más", value: more }];
  }, [annualReadingsCount, currentYear]);
  const [nextGoalInput, setNextGoalInput] = useState<string | null>(null);
  const saveNextGoal = (value: number) => {
    saveGoal(nextYear, value);
    setNextGoalInput(null);
    toast({ title: `Objetivo ${nextYear}: ${value} libros`, description: "Lo verás en tu perfil a partir del 1 de enero." });
  };

  const baseEntries = useMemo(() => {
    const rereadEntries: LibraryEntry[] = yearRereads.flatMap((reread) => {
      const original = books.find((book) => book.id === reread.bookId);
      if (!original) return [];
      return [{ ...original, id: `reread-${reread.id}`, status: "finished" as const, startDate: reread.startedAt, endDate: reread.finishedAt, addedAt: reread.finishedAt, rating: reread.rating, notes: reread.notes, reread }];
    });
    let result: LibraryEntry[] = [...yearBooks, ...rereadEntries];
    if (genreFilter !== "all") result = result.filter((b) => b.genre === genreFilter);
    if (formatFilter !== "all") result = result.filter((b) => b.format === formatFilter);
    result.sort((a, b) => {
      switch (sort) {
        case "read-desc": return getBookDate(b).getTime() - getBookDate(a).getTime();
        case "read-asc": return getBookDate(a).getTime() - getBookDate(b).getTime();
        case "added-desc": return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
        case "added-asc": return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
        case "title-asc": return a.title.localeCompare(b.title, "es");
        case "title-desc": return b.title.localeCompare(a.title, "es");
        case "rating-desc": return b.rating - a.rating || getBookDate(b).getTime() - getBookDate(a).getTime();
        case "author-asc": return a.author.localeCompare(b.author, "es");
        default: return 0;
      }
    });
    return result;
  }, [yearBooks, yearRereads, books, genreFilter, formatFilter, sort]);

  const matchesQuick = (entry: LibraryEntry, filter: QuickFilter) =>
    filter === "all" ||
    (filter === "top" ? (entry.reread ? entry.reread.rating : entry.rating) >= 5 :
      filter === "rereads" ? !!entry.reread : entry.status === filter);
  // Lo que estás leyendo va en la franja de arriba y lo que está en pausa, en la Wish List.
  const listedEntries = useMemo(() => baseEntries.filter((entry) => entry.status !== "reading" && entry.status !== "paused"), [baseEntries]);
  const filtered = useMemo(() => listedEntries.filter((entry) => matchesQuick(entry, quick)),
     
    [listedEntries, quick]);
  const quickChips: { id: QuickFilter; label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "finished", label: "Terminados" },
    { id: "abandoned", label: "Abandonados" },
    { id: "top", label: "5 estrellas" },
    { id: "rereads", label: "Relecturas" },
  ];

  const groups = useMemo(
    () => GROUPS.map((g) => ({ ...g, entries: filtered.filter((b) => b.status === g.status) })).filter((g) => g.entries.length > 0),
    [filtered],
  );

  const currentReads = [
    ...books.filter((book) => book.status === "reading").map((book) => ({ book, reread: null })),
    ...activeRereads.flatMap((reread) => {
      const book = books.find((item) => item.id === reread.bookId);
      return book ? [{ book, reread }] : [];
    }),
  ];
  const finishingBook = books.find((book) => book.id === finishBookId);
  const finishingReread = activeRereads.find((item) => item.id === finishRereadId);
  const finishingRereadBook = books.find((book) => book.id === finishingReread?.bookId);
  // Número de cada lectura dentro de su año (la 1.ª que terminaste, la 2.ª…), contando relecturas.
  const readingNumbers = useMemo(() => {
    const items: { key: string; end: string; start: string; added: string }[] = [];
    books.forEach((b) => { if (b.status === "finished" && b.endDate) items.push({ key: b.id, end: b.endDate.slice(0, 10), start: (b.startDate || "").slice(0, 10), added: b.addedAt || "" }); });
    rereads.forEach((rr) => { if (rr.finishedAt) items.push({ key: `reread-${rr.id}`, end: rr.finishedAt.slice(0, 10), start: (rr.startedAt || "").slice(0, 10), added: "" }); });
    items.sort((a, b) => a.end.localeCompare(b.end) || a.start.localeCompare(b.start) || a.added.localeCompare(b.added));
    const map = new Map<string, { n: number; year: number }>();
    const perYear = new Map<number, number>();
    items.forEach((it) => {
      const year = Number(it.end.slice(0, 4));
      const n = (perYear.get(year) || 0) + 1;
      perYear.set(year, n);
      map.set(it.key, { n, year });
    });
    return map;
  }, [books, rereads]);

  const openEntry = openEntryId ? filtered.find((e) => e.id === openEntryId) || books.find((b) => b.id === openEntryId) || null : null;
  const openBookRereads = openEntry && !("reread" in openEntry && openEntry.reread)
    ? rereads.filter((r) => r.bookId === openEntry.id).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    : [];
  const editingBook = books.find((b) => b.id === editingBookId) || null;
  const navList = groups.flatMap((g) => g.entries);
  const navIndex = openEntryId ? navList.findIndex((e) => e.id === openEntryId) : -1;
  const goTo = (delta: number) => {
    if (navIndex < 0) return;
    const next = navList[navIndex + delta];
    if (next) setOpenEntryId(next.id);
  };
  useEffect(() => {
    if (!openEntryId) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "ArrowRight") goTo(1);
      if (event.key === "ArrowLeft") goTo(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const openSagaBooks = openEntry?.hasSaga && openEntry.saga
    ? books
        .filter((b) => b.hasSaga && b.saga && b.saga.trim().toLocaleLowerCase("es") === openEntry.saga!.trim().toLocaleLowerCase("es") && b.status !== "want-to-read")
        .sort((a, b) => (Number(String(a.sagaOrder ?? "").replace(",", ".")) || 999) - (Number(String(b.sagaOrder ?? "").replace(",", ".")) || 999))
    : [];

  // El porcentaje puede pasar de 100 si superas el objetivo (la barra sí se queda llena).
  const goalPercent = currentGoal > 0 ? Math.round((annualReadingsCount / currentGoal) * 100) : 0;
  const booksRemaining = Math.max(0, currentGoal - annualReadingsCount);
  const booksOver = Math.max(0, annualReadingsCount - currentGoal);
  // Previsión: solo para el año en curso y si aún falta algo.
  const goalForecast = (() => {
    if (currentGoal > 0 && booksOver > 0) return `¡Enhorabuena! Has superado tu objetivo en ${booksOver === 1 ? "1 libro" : `${booksOver} libros`}.`;
    if (currentGoal > 0 && booksRemaining === 0) return "¡Enhorabuena! Has cumplido tu objetivo.";
    if (selectedYear !== currentYear || currentGoal <= 0) return "";
    const now = new Date();
    const start = new Date(currentYear, 0, 1);
    const end = new Date(currentYear, 11, 31);
    const dayMs = 86400000;
    const elapsed = Math.max(1, Math.round((now.getTime() - start.getTime()) / dayMs) + 1);
    const left = Math.max(1, Math.round((end.getTime() - now.getTime()) / dayMs) + 1);
    const perDay = annualReadingsCount / elapsed;
    if (perDay > 0) {
      const eta = new Date(now.getTime() + (booksRemaining / perDay) * dayMs);
      if (eta <= end) return `A este ritmo lo conseguirás hacia el ${eta.toLocaleDateString("es-ES", { day: "numeric", month: "long" })}.`;
    }
    const weeks = left / 7;
    const perWeek = booksRemaining / weeks;
    return weeks < 1
      ? `Para llegar te quedan ${left} ${left === 1 ? "día" : "días"} y ${booksRemaining === 1 ? "1 libro" : `${booksRemaining} libros`}.`
      : `Para llegar necesitas unos ${perWeek.toLocaleString("es-ES", { maximumFractionDigits: 1 })} libros por semana.`;
  })();

  const handleStartReread = async (book: Book) => {
    if (activeRereads.some((item) => item.bookId === book.id)) {
      toast({ title: "Ya lo estás releyendo", description: `«${book.title}» ya está en «Releyendo ahora».` });
      return;
    }
    const started = await startReread(book.id);
    if (started) toast({ title: "¡Relectura empezada!", description: `«${book.title}» está ahora en «Releyendo ahora».` });
    else toast({ title: "No se pudo empezar la relectura", description: "Revisa la conexión e inténtalo de nuevo.", variant: "destructive" });
  };
  const handleFinishActiveReread = async ({ startedAt, finishedAt, rating, notes }: { startedAt: string; finishedAt: string; rating: number; notes: string }) => {
    if (!finishingReread || !finishingRereadBook) return false;
    const saved = await addReread({
      bookId: finishingReread.bookId, startedAt, finishedAt,
      pagesRead: Math.max(finishingReread.pagesRead || 0, finishingRereadBook.totalPages || 0), rating, notes,
    });
    if (!saved) return false;
    return clearActiveReread(finishingReread.id);
  };
  const handleAbandonActiveReread = async (id: string) => {
    const removed = await clearActiveReread(id);
    if (!removed) toast({ title: "No se pudo abandonar la relectura", description: "Inténtalo de nuevo.", variant: "destructive" });
  };
  const [confirmAbandonReread, setConfirmAbandonReread] = useState<string | null>(null);
  const activeFilterCount = [quick !== "all", genreFilter !== "all", formatFilter !== "all"].filter(Boolean).length;
  const [spinesPerShelf, setSpinesPerShelf] = useState(() => (typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches ? 15 : 8));
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setSpinesPerShelf(query.matches ? 15 : 8);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const renderEntries = (entries: LibraryEntry[]) =>
    viewMode === "covers" ? (
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
        {entries.map((entry) => <CoverTile key={entry.id} entry={entry} onOpen={() => setOpenEntryId(entry.id)} />)}
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {entries.map((entry) => <RowCard key={entry.id} entry={entry} onOpen={() => setOpenEntryId(entry.id)} />)}
      </div>
    );

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={210}
        icon={Sparkles}
        eyebrow={myUsername ? `@${myUsername}` : "Mi perfil"}
        title={
          <span className="flex items-center gap-4">
            <ReaderAvatar src={profile.avatarUrl} name={profile.displayName || myUsername || "?"} className="h-12 w-12 text-lg sm:h-14 sm:w-14" />
            <span className="min-w-0 break-words">{profile.displayName || "Mi perfil"}</span>
          </span>
        }
        description={<>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 not-italic text-foreground">
            {([
              ["libros", allFinishedCount, allFinishedCount === 1 ? "libro" : "libros"],
              ...(myUsername ? [["followers", followersCount, followersCount === 1 ? "seguidor" : "seguidores"], ["following", followingCount, "siguiendo"]] : []),
            ] as [string, number, string][]).map(([id, n, label]) => (
              <button key={id} type="button"
                onClick={() => id === "libros" ? goToTab("libros") : openReaders(id as "followers" | "following")}
                className="group text-muted-foreground transition-colors hover:text-foreground">
                <span className="font-display text-lg font-semibold text-foreground group-hover:text-primary">{n.toLocaleString("es-ES")}</span> {label}
              </button>
            ))}
            {pendingCount > 0 && (
              <button type="button" onClick={() => openReaders("followers")} className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/25">
                {pendingCount === 1 ? "1 solicitud nueva" : `${pendingCount} solicitudes nuevas`}
              </button>
            )}
          </div>
          <p className="mt-2 line-clamp-2 italic sm:line-clamp-3">{profile.motto ? `«${profile.motto}»` : "Cada portada guarda una versión de ti."}</p>
        </>}
        actions={<>
          <AddBookDialog onAdd={addBook} onAddToWishlist={addItem} wishItems={wishItems} onRemoveWish={deleteWish} />
          <button type="button" onClick={() => window.dispatchEvent(new Event("open-profile-settings"))} title="Ajustes" aria-label="Ajustes"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/50 bg-background/50 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
            <Settings className="h-4 w-4" />
          </button>
          {myUsername && (
            <Link to={`/lectores/${myUsername}`} title="Cómo me ven los demás" aria-label="Cómo me ven los demás" className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/50 bg-background/50 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
              <Eye className="h-4 w-4" />
            </Link>
          )}
        </>}
      >
        {currentReads.length > 0 && (
          <div className="mb-4 space-y-2">
            {currentReads.map(({ book: currentRead, reread }) => {
              const isRereadingNow = Boolean(reread);
              const pages = reread ? reread.pagesRead : currentRead.pagesRead || 0;
              const progress = currentRead.totalPages > 0 ? Math.min(100, Math.round((pages / currentRead.totalPages) * 100)) : 0;
              const savePages = (value: string) => {
                const pagesRead = Math.max(0, Math.min(currentRead.totalPages, Number(value) || 0));
                if (pagesRead === pages) return;
                if (reread) updateActiveRereadPages(reread.id, pagesRead);
                else updateBook(currentRead.id, { pagesRead });
              };
              return (
                <div key={reread ? `reread-${reread.id}` : `book-${currentRead.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-primary/25 bg-primary/10 px-3 py-2.5">
                  <button type="button" onClick={() => setOpenEntryId(currentRead.id)} className="flex min-w-0 flex-1 basis-[220px] items-center gap-3 text-left" aria-label={`Abrir la ficha de ${currentRead.title}`}>
                    <BookCoverImage src={currentRead.coverUrl} alt={currentRead.title} title={currentRead.title} className="h-12 w-8 shrink-0 rounded object-cover shadow" fallbackClassName="h-12 w-8 shrink-0 rounded bg-primary/15" iconClassName="h-3 w-3" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">{isRereadingNow && <RotateCcw className="h-3 w-3" />}{isRereadingNow ? "Releyendo ahora" : "Leyendo ahora"}</span>
                      <span className="block truncate font-display text-sm font-semibold leading-tight">{currentRead.title}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{currentRead.author}</span>
                    </span>
                  </button>
                  {currentRead.totalPages > 0 ? (
                    <div className="flex min-w-[200px] flex-[2] items-center gap-2.5">
                      <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                        Pág.
                        <input
                          type="number" min={0} max={currentRead.totalPages} defaultValue={pages} key={pages}
                          onBlur={(e) => savePages(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                          aria-label={`Página actual de ${currentRead.title}`}
                          className="h-7 w-14 rounded-md border border-border bg-background px-1.5 text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/40"
                        />
                        de {currentRead.totalPages}
                      </label>
                      <div className="h-1.5 min-w-[60px] flex-1 overflow-hidden rounded-full bg-background/60"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} /></div>
                      <span className="w-9 shrink-0 text-right text-xs font-semibold text-primary">{progress}%</span>
                    </div>
                  ) : <p className="flex-[2] text-[11px] text-muted-foreground">Añade el total de páginas para seguir tu progreso.</p>}
                  {timer.pace && currentRead.totalPages > pages && (
                    <p className="basis-full text-[11px] text-muted-foreground">
                      A tu ritmo (unas {Math.round(timer.pace)} páginas por hora), te quedan <strong className="text-foreground">{formatDuration(((currentRead.totalPages - pages) / timer.pace) * 60)}</strong> para terminarlo.
                    </p>
                  )}
                  <div className="flex shrink-0 gap-1.5 max-sm:w-full">
                    {(() => {
                      const running = timer.active && timer.active.bookId === currentRead.id && (timer.active.rereadId ?? null) === (reread?.id ?? null);
                      if (running) return (
                        <button type="button" onClick={() => { setStopPage(String(pages)); setStopOpen(true); }} className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary/15 px-3 text-xs font-semibold text-primary hover:bg-primary/25 max-sm:flex-1" aria-label="Parar el cronómetro">
                          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary" /></span>
                          <span className="tabular-nums">{formatElapsed(timer.elapsed)}</span><Square className="h-3 w-3 fill-current" />
                        </button>
                      );
                      if (timer.active) return null;
                      return (
                        <button type="button" onClick={() => timer.start({ bookId: currentRead.id, rereadId: reread?.id, title: currentRead.title, startPage: pages })} title="Empieza el cronómetro mientras lees" className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-primary/40 px-3 text-xs font-semibold text-primary hover:bg-primary/15 max-sm:flex-1"><Timer className="h-3.5 w-3.5" />Leer</button>
                      );
                    })()}
                    <button type="button" onClick={() => reread ? setFinishRereadId(reread.id) : setFinishBookId(currentRead.id)} className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 max-sm:flex-1"><Check className="h-3.5 w-3.5" />Terminado</button>
                    {reread ? (
                      <button type="button" onClick={() => { if (confirmAbandonReread !== reread.id) { setConfirmAbandonReread(reread.id); return; } setConfirmAbandonReread(null); handleAbandonActiveReread(reread.id); }} className={cn("flex h-8 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium", confirmAbandonReread === reread.id ? "border-destructive bg-destructive/10 text-destructive" : "border-border/50 text-muted-foreground hover:text-foreground")}>
                        <PauseCircle className="h-3.5 w-3.5" />{confirmAbandonReread === reread.id ? "¿Seguro?" : "Dejarla"}
                      </button>
                    ) : (
                      <button type="button" onClick={() => setOpenEntryId(currentRead.id)} aria-label="Más opciones" className="flex h-8 items-center justify-center rounded-lg border border-border/50 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground">Más</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {selectedYear && !loading && (
          <div className="border-t border-border/40 pt-4">
            {editingGoal ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold"><Target className="h-4 w-4 text-primary" />Objetivo {selectedYear}</span>
                <input ref={goalInputRef} type="number" min={0} value={goalInput} onChange={(e) => setGoalInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleGoalSave(); if (e.key === "Escape") setEditingGoal(false); }} className="h-8 w-20 rounded-lg border border-border bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="0" aria-label="Libros que quieres leer" />
                <button onClick={handleGoalSave} className="h-8 rounded-lg bg-primary px-3 text-primary-foreground hover:bg-primary/90" aria-label="Guardar objetivo"><Check className="h-4 w-4" /></button>
              </div>
            ) : currentGoal > 0 ? (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <Target className="h-4 w-4 shrink-0 text-primary" />
                  <span className="whitespace-nowrap font-semibold">Objetivo {selectedYear}</span>
                  <span className="whitespace-nowrap text-muted-foreground"><strong className="text-foreground">{annualReadingsCount}</strong> de {currentGoal}</span>
                  <button onClick={handleGoalEdit} className="rounded-lg p-1 text-muted-foreground hover:bg-muted/50 hover:text-foreground" aria-label="Editar objetivo"><Pencil className="h-3.5 w-3.5" /></button>
                  <span className="ml-auto whitespace-nowrap font-semibold text-primary">{goalPercent}%<span className="hidden sm:inline"> · {booksOver > 0 ? `¡superado en ${booksOver}!` : booksRemaining === 0 ? "¡conseguido!" : `faltan ${booksRemaining}`}</span></span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted/60"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${Math.min(100, goalPercent)}%` }} /></div>
                {goalForecast && <p className="mt-1.5 text-xs text-muted-foreground">{goalForecast}</p>}
                {askNextGoal && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
                    <p className="mr-1 text-xs"><strong>¿Y en {nextYear}?</strong> <span className="text-muted-foreground">Elige tu objetivo para el año que viene.</span></p>
                    {nextGoalInput === null ? (
                      <>
                        {nextGoalSuggestions.map((sug) => (
                          <button key={sug.label} type="button" onClick={() => saveNextGoal(sug.value)} className="h-7 rounded-lg border border-primary/40 bg-primary/10 px-2.5 text-xs font-medium text-primary hover:bg-primary/20">{sug.label} · {sug.value}</button>
                        ))}
                        <button type="button" onClick={() => setNextGoalInput("")} className="h-7 rounded-lg border border-border/50 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground">Otro número</button>
                      </>
                    ) : (
                      <>
                        <input autoFocus type="number" min={1} value={nextGoalInput} onChange={(e) => setNextGoalInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && Number(nextGoalInput) > 0) saveNextGoal(Number(nextGoalInput)); if (e.key === "Escape") setNextGoalInput(null); }} className="h-7 w-20 rounded-lg border border-border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50" aria-label={`Objetivo ${nextYear}`} />
                        <button type="button" disabled={!(Number(nextGoalInput) > 0)} onClick={() => saveNextGoal(Number(nextGoalInput))} className="h-7 rounded-lg bg-primary px-2.5 text-primary-foreground disabled:opacity-50" aria-label="Guardar objetivo"><Check className="h-3.5 w-3.5" /></button>
                      </>
                    )}
                  </div>
                )}
              </>
            ) : goalSuggestions.length > 0 ? (
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm"><Target className="h-4 w-4 shrink-0 text-primary" /><span><strong>¿Cuántos libros quieres leer en {selectedYear}?</strong> <span className="text-muted-foreground">En {selectedYear - 1} leíste {previousYearCount}.</span></span></p>
                <div className="flex flex-wrap gap-2">
                  {goalSuggestions.map((sug) => (
                    <button key={sug.label} type="button" onClick={() => saveGoal(selectedYear, sug.value)} className="h-8 rounded-lg border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20">{sug.label} · {sug.value}</button>
                  ))}
                  <button type="button" onClick={handleGoalEdit} className="h-8 rounded-lg border border-border/50 px-3 text-xs font-medium text-muted-foreground hover:text-foreground">Otro número</button>
                </div>
              </div>
            ) : (
              <button onClick={handleGoalEdit} className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"><Target className="h-4 w-4" />Fijar cuántos libros quieres leer en {selectedYear}</button>
            )}
          </div>
        )}
      </PageHeader>

      <div id="perfil-pestanas" className="flex scroll-mt-4 gap-6 border-b border-border/50" role="tablist">
        {([["libros", "Libros", BookOpen], ["lectores", "Lectores", UsersRound]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={profileTab === id} onClick={() => setProfileTab(id)}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-1 pb-3 font-display text-lg font-semibold transition-colors",
              profileTab === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            <Icon className="h-4 w-4" />{label}
            {id === "lectores" && pendingCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 font-sans text-[10px] font-bold text-white">{pendingCount}</span>}
          </button>
        ))}
      </div>

      {profileTab === "lectores" ? (
        <ReadersPanel initialTab={readersTab} />
      ) : !loading && books.length === 0 ? (
        /* Bienvenida: la primera vez, en lugar de filtros vacíos, qué hacer para empezar. */
        <section className="rounded-3xl border border-primary/20 bg-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Primeros pasos</p>
          <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Tu historia empieza aquí</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Cada gran biblioteca empezó con un único libro. Elige por dónde quieres empezar:</p>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { n: 1, title: "Añade lo que estás leyendo", text: "Búscalo por título, autor o ISBN y se rellena solo, con su portada.", action: <AddBookDialog onAdd={addBook} onAddToWishlist={addItem} wishItems={wishItems} onRemoveWish={deleteWish} triggerLabel="Añadir mi primer libro" /> },
              { n: 2, title: "¿Vienes de Goodreads?", text: "Sube el archivo que exportas allí y tendrás tu biblioteca hecha en un minuto.", action: (
                <ImportBooksDialog
                  onImport={addBooksInBatch}
                  onImportWishlist={importWishlist}
                  existing={wishItems}
                  trigger={<button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary hover:bg-primary/20"><Upload className="h-4 w-4" />Importar desde Goodreads</button>}
                />
              ) },
              { n: 3, title: "Ponte un objetivo", text: `¿Cuántos libros quieres leer en ${currentYear}? La web te dirá a qué ritmo vas.`, action: <button type="button" onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); handleGoalEdit(); }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/50 px-4 text-sm font-medium hover:border-primary/50"><Target className="h-4 w-4 text-primary" />Fijar mi objetivo</button> },
              { n: 4, title: "Encuentra a otras lectoras", text: "Sigue a tus amigas para ver qué leen y sus reseñas.", action: <button type="button" onClick={() => setProfileTab("lectores")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/50 px-4 text-sm font-medium hover:border-primary/50"><UsersRound className="h-4 w-4 text-primary" />Buscar lectoras</button> },
            ].map((step) => (
              <li key={step.n} className="flex gap-4 rounded-2xl border border-border/40 bg-background/40 p-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">{step.n}</span>
                <div className="min-w-0 space-y-3">
                  <div>
                    <p className="font-semibold">{step.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{step.text}</p>
                  </div>
                  {step.action}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : (<>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-4">
        <div className="flex items-center gap-1 rounded-xl border border-border/50 bg-card p-1" role="group" aria-label="Cambiar vista">
          {[{ value: "covers", label: "Vista de portadas", icon: ImageIcon }, { value: "grid", label: "Vista detallada", icon: LayoutGrid }, { value: "spine", label: "Vista de lomos", icon: AlignJustify }].map(({ value, label, icon: Icon }) => (
            <button key={value} type="button" onClick={() => setViewMode(value as ViewMode)} aria-label={label} title={label} aria-pressed={viewMode === value} className={cn("rounded-lg p-2 transition-colors", viewMode === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}><Icon className="h-4 w-4" /></button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger aria-label="Filtrar por año" className="h-10 w-24 rounded-xl bg-card text-sm"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Todos</SelectItem>{availableYears.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={monthFilter} onValueChange={setMonthFilter}>
            <SelectTrigger aria-label="Filtrar por mes" className="h-10 w-40 rounded-xl bg-card text-sm"><SelectValue placeholder="Mes" /></SelectTrigger>
            <SelectContent><SelectItem value="all">Todos los meses</SelectItem>{MONTHS.map((name, i) => <SelectItem key={i} value={String(i)}>{name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
            <SelectTrigger aria-label="Ordenar libros" className="h-10 w-[165px] gap-2 sm:w-[230px] rounded-xl text-left text-sm [&>span]:line-clamp-none [&>span]:truncate"><SelectValue /></SelectTrigger>
            <SelectContent>{SORT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
          <button type="button" onClick={() => setShowFilters((visible) => !visible)} aria-expanded={showFilters} className="relative flex h-10 items-center gap-2 rounded-xl border border-border/50 bg-card px-3 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary"><SlidersHorizontal className="h-4 w-4" /> Filtros {activeFilterCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{activeFilterCount}</span>}</button>
        </div>
      </div>

      {showFilters && (
        <div className="grid grid-cols-1 gap-2 rounded-2xl border border-border/40 bg-card/60 p-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <Select value={quick} onValueChange={(v) => setQuick(v as QuickFilter)}>
            <SelectTrigger aria-label="Filtrar por estado" className="h-10 w-full text-sm lg:w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>{quickChips.map((c) => <SelectItem key={c.id} value={c.id}>{c.id === "all" ? "Todos los estados" : c.label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={genreFilter} onValueChange={setGenreFilter}>
            <SelectTrigger aria-label="Filtrar por género" className="h-10 w-full text-sm lg:w-[190px]"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Todos los géneros</SelectItem>{genreOptions.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={formatFilter} onValueChange={setFormatFilter}>
            <SelectTrigger aria-label="Filtrar por formato" className="h-10 w-full text-sm lg:w-[190px]"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Todos los formatos</SelectItem>{FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
          </Select>
          {activeFilterCount > 0 && <button onClick={() => { setQuick("all"); setGenreFilter("all"); setFormatFilter("all"); }} className="h-10 text-sm text-muted-foreground transition-colors hover:text-foreground">Limpiar filtros</button>}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
          {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-5 py-24 text-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-primary/20 bg-primary/10"><BookOpen className="h-12 w-12 text-primary/40" /></div>
          {books.length > 0 && monthFilter !== "all" && listedEntries.length === 0 ? (
            <div className="space-y-4">
              <p className="font-display text-2xl font-light tracking-tight">En {MONTHS[Number(monthFilter)].toLowerCase()} no terminaste ningún libro</p>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">A veces la vida no deja hueco para leer, y no pasa nada.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {Number(monthFilter) > 0 && <button type="button" onClick={() => setMonthFilter(String(Number(monthFilter) - 1))} className="h-9 rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-medium text-primary hover:bg-primary/20">Ver {MONTHS[Number(monthFilter) - 1].toLowerCase()}</button>}
                <button type="button" onClick={() => setMonthFilter("all")} className="h-9 rounded-xl border border-border/50 px-4 text-sm font-medium text-muted-foreground hover:text-foreground">Ver todo el año</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="font-display text-2xl font-light tracking-tight">{books.length === 0 ? "Tu historia empieza aquí" : listedEntries.length === 0 ? "Aún no hay libros terminados aquí" : "Ningún libro coincide"}</p>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">{books.length === 0 ? "Cada gran biblioteca empezó con un único libro." : listedEntries.length === 0 ? "Cuando termines un libro, aparecerá en tu biblioteca. Lo que estás leyendo lo sigues desde la tarjeta de arriba." : "Prueba con otro filtro, otro mes u otro año."}</p>
              {books.length > 0 && (quick !== "all" || activeFilterCount > 0) && <button type="button" onClick={() => { setQuick("all"); setGenreFilter("all"); setFormatFilter("all"); }} className="mt-2 h-9 rounded-xl border border-border/50 px-4 text-sm font-medium text-muted-foreground hover:text-foreground">Quitar filtros</button>}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-12">
          {groups.map(({ status, label, entries }) => (
            <section key={status}>
              <div className="mb-5 flex items-center gap-3">
                <h2 className="font-display text-xl font-semibold">{label}</h2>
                <span className="rounded-full bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">{entries.length}</span>
              </div>

              {viewMode === "spine" ? (
                <div className="space-y-0 overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-b from-muted/30 via-card to-background px-4 pt-5 shadow-inner sm:px-6">
                  {Array.from({ length: Math.ceil(entries.length / spinesPerShelf) }, (_, row) => entries.slice(row * spinesPerShelf, (row + 1) * spinesPerShelf)).map((shelf, row) => (
                    <div key={row} className="pt-4 first:pt-0">
                      <div className="grid gap-1.5 px-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${spinesPerShelf}, minmax(0, 1fr))` }}>
                        {shelf.map((entry, index) => <SpineTile key={entry.id} entry={entry} index={index} onOpen={() => setOpenEntryId(entry.id)} />)}
                      </div>
                      <div className="-mx-4 mt-0 h-4 border-t border-border/40 bg-gradient-to-b from-muted/60 to-muted/20 shadow-[0_6px_10px_rgba(0,0,0,0.3)] sm:-mx-6" aria-hidden="true" />
                    </div>
                  ))}
                </div>
              ) : renderEntries(entries)}
            </section>
          ))}
        </div>
      )}

      </>)}

      <BookDetailDialog
        entry={openEntry}
        readingNumber={openEntry ? readingNumbers.get((openEntry as LibraryEntry).reread ? `reread-${(openEntry as LibraryEntry).reread!.id}` : openEntry.id) ?? null : null}
        bookRereads={openBookRereads}
        sagaBooks={openSagaBooks}
        nav={navIndex >= 0 ? { index: navIndex, total: navList.length, onPrev: () => goTo(-1), onNext: () => goTo(1) } : null}
        onOpenBook={(id) => setOpenEntryId(id)}
        onClose={() => setOpenEntryId(null)}
        onUpdate={updateBook}
        onDelete={(id) => { deleteBook(id); toast({ title: "Libro eliminado" }); }}
        onEdit={(book) => setEditingBookId(book.id)}
        onFinish={(book) => setFinishBookId(book.id)}
        onReread={handleStartReread}
        onMoveToWishlist={handleMoveToWishlist}
        onEditReread={(r) => setEditingRereadId(r.id)}
        onDeleteReread={async (r) => {
          if (await deleteReread(r.id)) toast({ title: "Relectura eliminada" });
          else toast({ title: "No se pudo eliminar la relectura", variant: "destructive" });
        }}
      />
      <EditRereadDialog
        book={editingReread ? books.find((b) => b.id === editingReread.bookId) || null : null}
        reread={editingReread}
        open={!!editingReread}
        onOpenChange={(o) => { if (!o) setEditingRereadId(null); }}
        onSave={async (id, changes) => {
          const ok = await updateReread(id, changes);
          toast(ok ? { title: "Relectura actualizada" } : { title: "No se pudo guardar", description: "Inténtalo de nuevo.", variant: "destructive" });
          return ok;
        }}
      />
      {editingBook && <EditBookDialog book={editingBook} open={!!editingBook} onOpenChange={(open) => !open && setEditingBookId(null)} onSave={updateBook} />}
      <FinishReadingDialog book={finishingBook || null} open={Boolean(finishBookId)} onOpenChange={(open) => { if (!open) setFinishBookId(null); }} onFinish={updateBook} />
      {/* Parar el cronómetro: por qué página vas, y se guarda la sesión */}
      <Dialog open={stopOpen} onOpenChange={setStopOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Sesión de lectura</DialogTitle>
            <DialogDescription>
              Has leído <strong className="text-foreground">{formatDuration(timer.elapsed / 60000)}</strong>{timer.active ? <> de «{timer.active.title}»</> : null}. ¿Por qué página vas?
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const t = timer.active;
            const book = t ? books.find((b) => b.id === t.bookId) : undefined;
            const reread = t?.rereadId ? activeRereads.find((r) => r.id === t.rereadId) : undefined;
            const total = book?.totalPages || 0;
            const save = async () => {
              if (!t) { setStopOpen(false); return; }
              const page = Math.max(0, total ? Math.min(total, Number(stopPage) || 0) : Number(stopPage) || 0);
              if (reread) updateActiveRereadPages(reread.id, page);
              else if (book && page !== book.pagesRead) updateBook(book.id, { pagesRead: page });
              await markDay(today());
              const res = await timer.finish(page);
              setStopOpen(false);
              if (res) toast({ title: "Sesión guardada", description: `${formatDuration(res.minutes)}${res.pages > 0 ? ` · ${res.pages} ${res.pages === 1 ? "página" : "páginas"}` : ""}. Hoy ya cuenta como día leído.` });
            };
            return (
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm">
                  Página
                  <input type="number" min={0} max={total || undefined} value={stopPage} autoFocus onChange={(e) => setStopPage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }}
                    className="h-10 w-24 rounded-xl border border-border bg-background px-3 text-base font-semibold outline-none focus:ring-2 focus:ring-primary/40" aria-label="Página por la que vas" />
                  {total > 0 && <span className="text-muted-foreground">de {total}</span>}
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={save} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Check className="h-4 w-4" />Guardar</button>
                  <button type="button" onClick={() => setStopOpen(false)} className="h-10 rounded-xl border border-border/50 px-4 text-sm">Seguir leyendo</button>
                </div>
                <button type="button" onClick={() => { timer.cancel(); setStopOpen(false); }} className="text-xs text-muted-foreground underline-offset-2 hover:text-destructive hover:underline">Descartar esta sesión</button>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
      <FinishRereadDialog book={finishingRereadBook || null} startedAt={finishingReread?.startedAt || ""} pagesRead={finishingReread?.pagesRead || 0} open={Boolean(finishRereadId)} onOpenChange={(open) => { if (!open) setFinishRereadId(null); }} onFinish={handleFinishActiveReread} />
    </div>
  );
}
