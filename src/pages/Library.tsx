import { useEffect, useState, useMemo, useRef } from "react";
import { useBooks } from "@/hooks/useBooks";
import { BookCard } from "@/components/BookCard";
import { AddBookDialog } from "@/components/AddBookDialog";
import { ExportBooksButton } from "@/components/ImportExportBooks";
import { useWishlist, type WishItem } from "@/hooks/useWishlist";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Pencil, Check, LayoutGrid, AlignJustify, Target, Star, Image, Trash2, Search, SlidersHorizontal, Sparkles, RotateCcw } from "lucide-react";
import type { Book, ReadingStatus } from "@/hooks/useBooks";
import { GENRES, FORMATS } from "@/lib/constants";
import { EditBookDialog } from "@/components/EditBookDialog";
import { BookCoverImage } from "@/components/BookCoverImage";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getBookYear, getBookMonth, getBookDate } from "@/lib/dateUtils";
import { useReadingGoals } from "@/hooks/useReadingGoals";
import { useRereads, type Reread } from "@/hooks/useRereads";
import { useActiveReread } from "@/hooks/useActiveReread";
import { FinishRereadDialog } from "@/components/FinishRereadDialog";

const GOALS_KEY = "book-tracker-reading-goals";
function loadGoals(): Record<number, number> {
  try { return JSON.parse(localStorage.getItem(GOALS_KEY) || "{}"); } catch { return {}; }
}
function saveGoals(goals: Record<number, number>) {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

type SortOption = "read-desc" | "read-asc" | "added-desc" | "added-asc" | "title-asc" | "title-desc" | "rating-desc" | "author-asc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "read-desc", label: "Leídos recientemente" },
  { value: "read-asc", label: "Leídos antes" },
  { value: "added-desc", label: "Añadidos recientemente" },
  { value: "added-asc", label: "Añadidos antes" },
  { value: "title-asc", label: "Título A-Z" },
  { value: "title-desc", label: "Título Z-A" },
  { value: "rating-desc", label: "Mejor valorados" },
  { value: "author-asc", label: "Autor A-Z" },
];

const STATUS_LABELS: Record<string, string> = {
  "want-to-read": "Quiero leer",
  reading: "Leyendo",
  finished: "Terminado",
};

type LibraryEntry = Book & { reread?: Reread };

function RereadCard({ book, mode }: { book: LibraryEntry; mode: "covers" | "grid" | "spine" }) {
  const [open, setOpen] = useState(false);
  const reread = book.reread;
  if (!reread) return null;
  const displayDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("es-ES");
  return (
    <>
      {mode === "spine" ? (
        <button type="button" onClick={() => setOpen(true)} title={`${book.title} — Relectura`} aria-label={`Ver relectura de ${book.title}`} className="relative h-[205px] w-[48px] flex-shrink-0 overflow-hidden rounded-sm border border-primary/50 sm:h-[230px] sm:w-[56px]">
          <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-full w-full object-cover" />
          <span className="absolute bottom-1 left-1 rounded bg-black/80 p-1 text-primary"><RotateCcw className="h-3 w-3" /></span>
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={cn("group min-w-0 text-left", mode === "grid" && "flex gap-4 rounded-xl border border-border/50 bg-card p-3")}>
          <div className={cn("relative overflow-hidden rounded-[var(--radius)] bg-muted", mode === "covers" ? "aspect-[2/3] mb-2" : "h-28 w-20 shrink-0")}>
            <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-full w-full object-cover" iconClassName="h-10 w-10" />
            <span className="absolute left-2 top-2 rounded-full bg-primary/90 px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">Relectura</span>
          </div>
          <div className="min-w-0"><h3 className="truncate text-sm font-semibold">{book.title}</h3><p className="truncate text-xs text-muted-foreground">{book.author}</p><p className="mt-1 text-xs text-primary">Terminada el {displayDate(reread.finishedAt)}</p></div>
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader className="sr-only"><DialogTitle>Relectura de {book.title}</DialogTitle><DialogDescription>Detalles de esta relectura.</DialogDescription></DialogHeader>
          <div className="flex gap-4 pr-6">
            <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-28 w-20 shrink-0 rounded-xl object-cover shadow-md" />
            <div className="min-w-0"><p className="text-xs font-medium text-primary">Relectura</p><p className="font-display text-lg font-bold leading-tight">{book.title}</p><p className="mt-1 text-sm text-muted-foreground">{book.author}</p>{book.hasSaga && book.saga && <p className="mt-1 text-xs text-primary">{book.saga}{book.sagaOrder ? ` #${book.sagaOrder}` : ""}</p>}{reread.rating > 0 && <div className="mt-2 flex gap-0.5" aria-label={`${reread.rating} de 5 estrellas`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("h-4 w-4", i <= reread.rating ? "fill-accent text-accent" : "text-muted-foreground/20")} />)}</div>}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-border/40 pt-3 text-sm">
            {book.genre && <><span className="text-muted-foreground">Género</span><span className="font-medium">{book.genre}</span></>}
            {book.format && <><span className="text-muted-foreground">Formato</span><span className="font-medium">{book.format}</span></>}
            {book.totalPages > 0 && <><span className="text-muted-foreground">Páginas</span><span className="font-medium">{book.totalPages}</span></>}
            {book.source && <><span className="text-muted-foreground">Procedencia</span><span className="font-medium">{book.source}</span></>}
            <span className="text-muted-foreground">Fechas</span><span className="text-xs font-medium">{reread.startedAt && `${displayDate(reread.startedAt)} → `}{displayDate(reread.finishedAt)}</span>
          </div>
          {reread.notes && <div className="border-t border-border/40 pt-3"><p className="mb-1 text-xs text-muted-foreground">Reseña de esta relectura</p><p className="whitespace-pre-wrap text-sm leading-relaxed">{reread.notes}</p></div>}
          <button type="button" onClick={() => setOpen(false)} className="h-9 w-full rounded-[var(--radius)] bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">Cerrar</button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function FinishReadingDialog({ book, open, onOpenChange, onFinish }: {
  book: Book | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void;
}) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");

  useEffect(() => {
    if (open && book) {
      setRating(book.rating || 0);
      setReview(book.notes || "");
    }
  }, [open, book]);

  if (!book) return null;

  const completeBook = () => {
    onFinish(book.id, {
      status: "finished",
      pagesRead: book.totalPages || book.pagesRead,
      endDate: new Date().toISOString().slice(0, 10),
      rating,
      notes: review.trim() || book.notes,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Capítulo cerrado</p>
          <DialogTitle className="font-display text-2xl">¡Libro terminado!</DialogTitle>
          <DialogDescription>Si quieres, deja tu valoración y una pequeña reseña. También puedes guardarlo sin escribir nada.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 rounded-2xl border border-border/40 bg-muted/[0.16] p-3">
          <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-20 w-14 shrink-0 rounded-lg object-cover shadow-md" fallbackClassName="h-20 w-14 shrink-0 rounded-lg" />
          <div className="min-w-0 self-center"><p className="font-display font-semibold leading-tight">{book.title}</p><p className="mt-1 text-sm text-muted-foreground">{book.author}</p></div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">¿Cuánto te gustó?</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} estrellas`} className="rounded-lg p-1 text-amber-400 transition-transform hover:scale-110">
                <Star className={`h-8 w-8 ${value <= rating ? "fill-current" : "text-muted-foreground/30"}`} />
              </button>
            ))}
            <span className="ml-2 self-center text-sm text-muted-foreground">{rating ? `${rating}/5` : "Opcional"}</span>
          </div>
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

function CoverCard({ book, onUpdate, onDelete, onReread }: { book: Book; onUpdate: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void; onDelete: (id: string) => void; onReread: (book: Book) => void }) {
  const [editing, setEditing] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showFinishForm, setShowFinishForm] = useState(false);
  const [finishRating, setFinishRating] = useState(0);
  const [finishNotes, setFinishNotes] = useState("");

  const statusBadge = () => {
    switch (book.status) {
      case "finished":
        return <span className="px-2 py-0.5 text-[10px] font-medium bg-green-500/20 text-green-200 dark:text-green-400 rounded-full backdrop-blur-sm">Terminado</span>;
      case "reading":
        return <span className="px-2 py-0.5 text-[10px] font-medium bg-blue-500/20 text-blue-200 dark:text-blue-400 rounded-full backdrop-blur-sm">Leyendo</span>;
      case "want-to-read":
        return <span className="px-2 py-0.5 text-[10px] font-medium bg-pink-500/20 text-pink-200 dark:text-pink-400 rounded-full backdrop-blur-sm">Quiero leer</span>;
      default:
        return null;
    }
  };

  return (
    <>
      <div className="group cursor-pointer" onClick={() => setShowDetail(true)}>
        <div className="aspect-[2/3] rounded-[var(--radius)] overflow-hidden bg-muted mb-2 book-3d relative">
          <BookCoverImage
            src={book.coverUrl}
            alt={book.title}
            title={book.title}
            className="w-full h-full object-cover"
            iconClassName="h-10 w-10"
          />
          <div className="absolute top-2 left-2">
            {statusBadge()}
          </div>
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); setEditing(true); }}
              aria-label={`Editar ${book.title}`}
              className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); if (window.confirm(`Eliminar "${book.title}"? Esta acción no se puede deshacer.`)) onDelete(book.id); }}
              aria-label={`Eliminar ${book.title}`}
              className="w-7 h-7 rounded-full bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <h3 className="text-sm font-semibold truncate font-body">{book.title}</h3>
        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
        {book.hasSaga && book.saga && (
          <p className="text-[10px] text-primary truncate mt-0.5">
            {book.saga} #{book.sagaOrder}
          </p>
        )}
        {book.rating > 0 && (
          <div className="flex gap-0.5 mt-1" aria-label={`${book.rating} de 5 estrellas`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={cn(
                  "h-3 w-3",
                  i <= book.rating ? "text-accent fill-accent" : "text-muted-foreground/20"
                )}
              />
            ))}
          </div>
        )}
      </div>
      {editing && (
        <EditBookDialog book={book} open={editing} onOpenChange={setEditing} onSave={onUpdate} />
      )}

      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => { setShowDetail(false); setShowFinishForm(false); }}>
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex gap-4">
              <div className="w-20 h-28 rounded-xl overflow-hidden shrink-0 shadow-md">
                <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="w-full h-full object-cover" iconClassName="h-8 w-8" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg font-display leading-tight text-foreground">{book.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{book.author}</p>
                {book.hasSaga && book.saga && (
                  <p className="text-xs text-primary mt-1">{book.saga} #{book.sagaOrder}</p>
                )}
                {book.rating > 0 && (
                  <div className="flex gap-0.5 mt-2">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className={`h-4 w-4 ${i <= book.rating ? "text-accent fill-accent" : "text-muted-foreground/20"}`} />
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Details grid */}
            <div className="grid grid-cols-2 gap-2 text-sm border-t border-border/40 pt-3">
              {book.genre && <><span className="text-muted-foreground">Género</span><span className="text-foreground font-medium">{book.genre}</span></>}
              {book.format && <><span className="text-muted-foreground">Formato</span><span className="text-foreground font-medium">{book.format}</span></>}
              {book.totalPages > 0 && <><span className="text-muted-foreground">Páginas</span><span className="text-foreground font-medium">{book.totalPages}</span></>}
              {book.price && <><span className="text-muted-foreground">Precio</span><span className="text-foreground font-medium">{book.price}€</span></>}
              {book.source && <><span className="text-muted-foreground">Procedencia</span><span className="text-foreground font-medium">{book.source}</span></>}
              {(book.startDate || book.endDate) && (
                <><span className="text-muted-foreground">Fechas</span>
                <span className="text-foreground font-medium text-xs">
                  {book.startDate && new Date(book.startDate + "T12:00:00").toLocaleDateString("es-ES", {day:"2-digit",month:"2-digit",year:"2-digit"})}
                  {book.startDate && book.endDate && " -> "}
                  {book.endDate && new Date(book.endDate + "T12:00:00").toLocaleDateString("es-ES", {day:"2-digit",month:"2-digit",year:"2-digit"})}
                </span></>
              )}
            </div>
            {book.notes && (
              <div className="border-t border-border/40 pt-3">
                <p className="text-xs text-muted-foreground mb-1">Notas</p>
                <p className="text-sm text-foreground leading-relaxed">{book.notes}</p>
              </div>
            )}

            {/* Progress — solo para libros en estado "reading" */}
            {book.status === "reading" && book.totalPages > 0 && (
              <div className="border-t border-border/40 pt-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Progreso</span>
                  <span className="text-foreground font-medium">{book.pagesRead} / {book.totalPages} pag. ({Math.round((book.pagesRead / book.totalPages) * 100)}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted/60 overflow-hidden">
                  <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.round((book.pagesRead / book.totalPages) * 100)}%` }} />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    min={0}
                    max={book.totalPages}
                    defaultValue={book.pagesRead}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onFocus={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") {
                        const val = Math.min(Math.max(0, Number((e.target as HTMLInputElement).value) || 0), book.totalPages);
                        onUpdate(book.id, { pagesRead: val });
                      }
                    }}
                    onBlur={(e) => {
                      const val = Math.min(Math.max(0, Number(e.target.value) || 0), book.totalPages);
                      if (val !== book.pagesRead) onUpdate(book.id, { pagesRead: val });
                    }}
                    className="flex-1 h-9 text-sm px-3 rounded-[var(--radius)] border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Páginas leídas"
                  />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">/ {book.totalPages}</span>
                </div>

                {/* Marcar como terminado — con formulario de valoracion */}
                {!showFinishForm ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowFinishForm(true);
                      setFinishRating(0);
                      setFinishNotes("");
                    }}
                    className="w-full h-9 rounded-[var(--radius)] bg-green-500/20 text-green-400 text-sm font-medium hover:bg-green-500/30 transition-colors flex items-center justify-center gap-2"
                  >
                    <Check className="h-4 w-4" />
                    Marcar como terminado
                  </button>
                ) : (
                  <div className="space-y-3 p-3 rounded-[var(--radius)] bg-muted/30 border border-border/40" onClick={(e) => e.stopPropagation()}>
                    <p className="text-sm font-medium text-foreground">Valoración</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-7 w-7 cursor-pointer transition-colors",
                            i <= finishRating ? "text-accent fill-accent" : "text-muted-foreground/30 hover:text-accent/50"
                          )}
                          onClick={() => setFinishRating(i)}
                        />
                      ))}
                    </div>
                    <textarea
                      value={finishNotes}
                      onChange={(e) => setFinishNotes(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onFocus={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Escribe tu reseña (opcional)"
                      className="w-full h-20 text-sm px-3 py-2 rounded-[var(--radius)] border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowFinishForm(false)}
                        className="flex-1 h-9 rounded-[var(--radius)] border border-border/50 text-sm font-medium hover:bg-muted/50 transition-colors text-foreground"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={() => {
                          onUpdate(book.id, {
                            status: "finished",
                            pagesRead: book.totalPages,
                            rating: finishRating,
                            notes: finishNotes.trim() || book.notes,
                          });
                          setShowDetail(false);
                          setShowFinishForm(false);
                        }}
                        className="flex-1 h-9 rounded-[var(--radius)] bg-green-500/20 text-green-400 text-sm font-medium hover:bg-green-500/30 transition-colors flex items-center justify-center gap-2"
                      >
                        <Check className="h-4 w-4" />
                        Confirmar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {book.status === "finished" && (
              <button type="button" onClick={() => { setShowDetail(false); onReread(book); }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-primary/35 bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary/20">
                <RotateCcw className="h-4 w-4" /> Empezar relectura
              </button>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button onClick={() => { setShowDetail(false); setShowFinishForm(false); setEditing(true); }} className="flex-1 flex items-center justify-center gap-2 h-9 rounded-[var(--radius)] border border-border/50 text-sm font-medium hover:bg-muted/50 transition-colors text-foreground">
                <Pencil className="h-3.5 w-3.5" /> Editar
              </button>
              <button onClick={() => { setShowDetail(false); setShowFinishForm(false); }} className="flex-1 h-9 rounded-[var(--radius)] bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function LibraryPage() {
  const { books, loading, addBook, addBooksInBatch, updateBook, deleteBook } = useBooks();
  const { addItem } = useWishlist();
  const { rereads, addReread } = useRereads();
  const { activeRereads, startReread, updatePages: updateActiveRereadPages, clearActiveReread } = useActiveReread();

  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState<string>(String(currentYear));
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"covers" | "grid" | "spine">("covers");
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<ReadingStatus | "all">("all");
  const [sort, setSort] = useState<SortOption>("read-desc");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [finishBookId, setFinishBookId] = useState<string | null>(null);
  const [finishRereadId, setFinishRereadId] = useState<string | null>(null);

  const { goals, saveGoal } = useReadingGoals();
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const goalInputRef = useRef<HTMLInputElement>(null);

  const availableYears = useMemo(() => {
    const yearSet = new Set<number>();
    yearSet.add(currentYear);
    books.forEach((b) => yearSet.add(getBookYear(b)));
    rereads.forEach((reread) => yearSet.add(new Date(`${reread.finishedAt}T12:00:00`).getFullYear()));
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [books, rereads, currentYear]);

  const selectedYear = yearFilter === "all" ? null : Number(yearFilter);
  const currentGoal = selectedYear ? (goals[selectedYear] ?? 0) : 0;

  const handleGoalSave = () => {
    const val = parseInt(goalInput, 10);
    if (!isNaN(val) && val >= 0 && selectedYear) {
      saveGoal(selectedYear, val);
    }
    setEditingGoal(false);
  };

  const handleGoalEdit = () => {
    setGoalInput(String(currentGoal || ""));
    setEditingGoal(true);
    setTimeout(() => goalInputRef.current?.focus(), 0);
  };

  const handleImportWishlist = async (items: { title: string; author: string; coverUrl?: string; totalPages: number }[]) => {
    for (const item of items) {
      await addItem({
        title: item.title, author: item.author, coverUrl: item.coverUrl,
        hasSaga: false, genre: "", priority: 3, status: "Buscar", totalPages: item.totalPages,
      });
    }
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
  };

  const yearBooks = useMemo(() => {
    let result = books;
    if (selectedYear) result = result.filter((b) => getBookYear(b) === selectedYear);
    if (monthFilter !== "all") result = result.filter((b) => getBookMonth(b) === Number(monthFilter));
    return result;
  }, [books, selectedYear, monthFilter]);

  const finishedYearBooks = useMemo(() => yearBooks.filter((b) => b.status === "finished"), [yearBooks]);
  // Cada relectura terminada cuenta en el año y el mes en que se terminó.
  const yearRereads = useMemo(() => rereads.filter((reread) => {
    const finishedDate = new Date(`${reread.finishedAt}T12:00:00`);
    const matchesYear = selectedYear === null || finishedDate.getFullYear() === selectedYear;
    const matchesMonth = monthFilter === "all" || finishedDate.getMonth() === Number(monthFilter);
    return matchesYear && matchesMonth;
  }), [rereads, selectedYear, monthFilter]);
  const finishedReadingsCount = finishedYearBooks.length + yearRereads.length;
  // El objetivo anual no debe cambiar al filtrar la biblioteca por mes.
  const annualReadingsCount = useMemo(() => selectedYear === null ? 0 :
    books.filter((book) => book.status === "finished" && getBookYear(book) === selectedYear).length +
    rereads.filter((reread) => new Date(`${reread.finishedAt}T12:00:00`).getFullYear() === selectedYear).length,
  [books, rereads, selectedYear]);
  const totalPages = useMemo(() => finishedYearBooks.reduce((s, b) => s + b.totalPages, 0) + yearRereads.reduce((s, reread) => s + reread.pagesRead, 0), [finishedYearBooks, yearRereads]);
  const totalSpent = useMemo(() => {
    return finishedYearBooks.reduce((s, b) => {
      const p = parseFloat(b.price || "0");
      return s + (isNaN(p) ? 0 : p);
    }, 0);
  }, [finishedYearBooks]);
  const physicalCount = useMemo(() => finishedYearBooks.filter((b) => b.format === "Físico").length, [finishedYearBooks]);
  const digitalCount = useMemo(() => finishedYearBooks.filter((b) => b.format === "Digital").length, [finishedYearBooks]);

  const filtered = useMemo(() => {
    // Eventos de relectura solo para esta vista: nunca se crean libros duplicados.
    const rereadEntries: LibraryEntry[] = yearRereads.flatMap((reread) => {
      const original = books.find((book) => book.id === reread.bookId);
      if (!original) return [];
      return [{ ...original, id: `reread-${reread.id}`, status: "finished" as const, startDate: reread.startedAt, endDate: reread.finishedAt, addedAt: reread.finishedAt, rating: reread.rating, notes: reread.notes, reread }];
    });
    let result: LibraryEntry[] = [...yearBooks, ...rereadEntries];
    const normalizedSearch = search.trim().toLocaleLowerCase();
    if (normalizedSearch) {
      result = result.filter((b) =>
        [b.title, b.author, b.saga, b.genre, ...(b.tags || [])]
          .filter(Boolean)
          .some((value) => value!.toLocaleLowerCase().includes(normalizedSearch))
      );
    }
    if (statusFilter !== "all") result = result.filter((b) => b.status === statusFilter);
    if (genreFilter !== "all") result = result.filter((b) => b.genre === genreFilter);
    if (formatFilter !== "all") result = result.filter((b) => b.format === formatFilter);
    result.sort((a, b) => {
      switch (sort) {
        case "read-desc": return getBookDate(b).getTime() - getBookDate(a).getTime();
        case "read-asc": return getBookDate(a).getTime() - getBookDate(b).getTime();
        case "added-desc": return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
        case "added-asc": return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
        case "title-asc": return a.title.localeCompare(b.title);
        case "title-desc": return b.title.localeCompare(a.title);
        case "rating-desc": return b.rating - a.rating;
        case "author-asc": return a.author.localeCompare(b.author);
        default: return 0;
      }
    });
    return result;
  }, [yearBooks, yearRereads, books, search, statusFilter, genreFilter, formatFilter, sort]);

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

  const groupedByStatus = useMemo(() => {
    const groups: { status: ReadingStatus; label: string; books: LibraryEntry[] }[] = [];
    const statuses: ReadingStatus[] = ["reading", "finished"];
    for (const s of statuses) {
      const booksInGroup = filtered.filter((b) => b.status === s && b.status !== "reading");
      if (booksInGroup.length > 0) {
        groups.push({ status: s, label: STATUS_LABELS[s] ?? s, books: booksInGroup });
      }
    }
    return groups;
  }, [filtered]);

  const goalPercent = currentGoal > 0 ? Math.min(100, Math.round((annualReadingsCount / currentGoal) * 100)) : 0;
  const booksRemaining = Math.max(0, currentGoal - annualReadingsCount);
  const handleStartReread = async (book: Book) => {
    if (activeRereads.some((item) => item.bookId === book.id)) {
      window.alert("Ya estás releyendo este libro.");
      return;
    }
    const started = await startReread(book.id);
    if (!started) window.alert("No se pudo iniciar la relectura. Comprueba que has ejecutado el script de relecturas activas en Supabase.");
  };
  const handleFinishActiveReread = async ({ startedAt, finishedAt, rating, notes }: { startedAt: string; finishedAt: string; rating: number; notes: string }) => {
    if (!finishingReread || !finishingRereadBook) return false;
    const saved = await addReread({
      bookId: finishingReread.bookId,
      startedAt,
      finishedAt,
      pagesRead: finishingReread.pagesRead || finishingRereadBook.totalPages || 0,
      rating,
      notes,
    });
    if (!saved) return false;
    return clearActiveReread(finishingReread.id);
  };
  const handleAbandonActiveReread = async (id: string, title: string) => {
    const confirmed = window.confirm(`¿Abandonar la relectura de “${title}”?\n\nNo contará como lectura terminada ni sumará páginas. El libro original seguirá guardado en tu biblioteca.`);
    if (!confirmed) return;
    const removed = await clearActiveReread(id);
    if (!removed) window.alert("No se pudo abandonar la relectura. Inténtalo de nuevo.");
  };
  const activeFilterCount = [statusFilter !== "all", genreFilter !== "all", formatFilter !== "all"].filter(Boolean).length;

  return (
    <div className="space-y-8 pb-8">
      <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card px-5 py-5 sm:px-8 sm:py-6 shadow-[0_18px_70px_rgba(0,0,0,0.18)]">
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 left-1/3 h-52 w-52 rounded-full bg-cyan-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative space-y-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary"><Sparkles className="h-3.5 w-3.5" /> Tu rincón lector</p>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Mi Biblioteca</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Cada portada guarda una versión de ti. Explora tu historia, encuentra tu próxima lectura y deja que tu biblioteca respire.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={yearFilter} onValueChange={setYearFilter}>
                <SelectTrigger aria-label="Filtrar por año" className="h-10 w-24 border-border/50 bg-background/50 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">Todos</SelectItem>{availableYears.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={monthFilter} onValueChange={setMonthFilter}>
                <SelectTrigger aria-label="Filtrar por mes" className="h-10 w-48 border-border/50 bg-background/50 text-sm"><SelectValue placeholder="Mes" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Todos los meses</SelectItem>{MONTHS.map((name, i) => <SelectItem key={i} value={String(i)}>{name}</SelectItem>)}</SelectContent>
              </Select>
              <ExportBooksButton books={books} />
              <AddBookDialog onAdd={addBook} onAddToWishlist={addItem} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(350px,0.85fr)]">
            <label className="group flex h-14 items-center gap-3 rounded-2xl border border-border/50 bg-background/60 px-4 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
              <Search className="h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" placeholder="Busca por título, autora, saga, género o etiqueta" aria-label="Buscar en mi biblioteca" />
              {search && <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-primary hover:underline">Limpiar</button>}
            </label>
            <div className="space-y-3">
            {currentReads.length ? currentReads.map(({ book: currentRead, reread }) => {
              const isRereadingNow = Boolean(reread);
              const currentReadPages = reread ? reread.pagesRead : currentRead.pagesRead || 0;
              const currentReadProgress = currentRead.totalPages > 0 ? Math.min(100, Math.round((currentReadPages / currentRead.totalPages) * 100)) : 0;
              return (
              <div key={reread ? `reread-${reread.id}` : `book-${currentRead.id}`} className="relative overflow-hidden rounded-2xl border border-primary/25 bg-primary/10 p-4">
                <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/20 blur-2xl" aria-hidden="true" />
                <div className="relative flex gap-4">
                  <BookCoverImage src={currentRead.coverUrl} alt={currentRead.title} title={currentRead.title} className="h-28 w-[76px] rounded-lg object-cover shadow-xl" iconClassName="h-5 w-5" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{isRereadingNow && <RotateCcw className="h-3.5 w-3.5" />}{isRereadingNow ? "Releyendo ahora" : "Leyendo ahora"}</p>
                    <p className="mt-1 line-clamp-2 break-words font-display text-lg font-semibold leading-tight">{currentRead.title}</p>
                    <p className="truncate text-sm text-muted-foreground">{currentRead.author}</p>
                    {currentRead.totalPages > 0 ? <>
                      <div className="mt-4 flex items-end justify-between gap-3"><p className="text-xs text-muted-foreground">{currentReadPages} de {currentRead.totalPages} páginas</p><p className="text-sm font-semibold text-primary">{currentReadProgress}%</p></div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-background/60"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${currentReadProgress}%` }} /></div>
                      <label className="mt-3 grid grid-cols-[minmax(0,1fr)_76px] items-center gap-2 text-xs text-muted-foreground"><span className="min-w-0">Actualizar página</span><input type="number" min={0} max={currentRead.totalPages} defaultValue={currentReadPages} onBlur={(event) => { const pagesRead = Math.max(0, Math.min(currentRead.totalPages, Number(event.target.value) || 0)); event.target.value = String(pagesRead); if (pagesRead !== currentReadPages) { if (reread) updateActiveRereadPages(reread.id, pagesRead); else updateBook(currentRead.id, { pagesRead }); } }} onKeyDown={(event) => { if (event.key === "Enter") (event.target as HTMLInputElement).blur(); }} aria-label={`Página actual de ${currentRead.title}`} className="h-9 w-full rounded-lg border border-white/80 bg-white px-2 text-sm font-semibold text-black outline-none focus:border-primary focus:ring-2 focus:ring-primary/30" /></label>
                    </> : <p className="mt-4 text-xs text-muted-foreground">Añade el total de páginas para seguir tu progreso.</p>}
                    <button type="button" onClick={() => reread ? setFinishRereadId(reread.id) : setFinishBookId(currentRead.id)} className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-primary/35 bg-primary/10 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"><Check className="h-3.5 w-3.5" /> {isRereadingNow ? "He terminado esta relectura" : "He terminado este libro"}</button>
                    {reread && <button type="button" onClick={() => handleAbandonActiveReread(reread.id, currentRead.title)} className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-destructive/25 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/60 hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /> Abandonar relectura</button>}
                    {!reread && <button type="button" onClick={() => { if (window.confirm(`¿Devolver “${currentRead.title}” a tu Wish List? Se conservarán todos sus datos y no contará como lectura terminada.`)) handleMoveToWishlist(currentRead); }} className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-border/50 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/45 hover:bg-primary/[0.06] hover:text-primary"><RotateCcw className="h-3.5 w-3.5" /> Volver a Wish List</button>}
                  </div>
                </div>
              </div>
            ); }) : (
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border/60 bg-background/30 px-4 py-3 text-sm text-muted-foreground"><BookOpen className="h-5 w-5 text-primary" /> Tu próxima lectura te está esperando.</div>
            )}
            </div>
            <FinishReadingDialog book={finishingBook || null} open={Boolean(finishBookId)} onOpenChange={(open) => { if (!open) setFinishBookId(null); }} onFinish={updateBook} />
            <FinishRereadDialog book={finishingRereadBook || null} startedAt={finishingReread?.startedAt || ""} pagesRead={finishingReread?.pagesRead || 0} open={Boolean(finishRereadId)} onOpenChange={(open) => { if (!open) setFinishRereadId(null); }} onFinish={handleFinishActiveReread} />
          </div>

          {!loading && (finishedReadingsCount > 0 || yearRereads.length > 0) && <div className="grid grid-cols-2 gap-3 border-t border-border/40 pt-5 sm:grid-cols-4">
            <div><p className="font-display text-2xl font-semibold">{finishedReadingsCount}</p><p className="text-xs text-muted-foreground">lecturas terminadas{yearRereads.length > 0 ? ` · incluye ${yearRereads.length} relectura${yearRereads.length === 1 ? "" : "s"}` : ""}</p></div>
            <div><p className="font-display text-2xl font-semibold">{totalPages.toLocaleString()}</p><p className="text-xs text-muted-foreground">páginas vividas</p></div>
            <div><p className="font-display text-2xl font-semibold">{digitalCount} <span className="text-base text-primary">digitales</span> <span className="text-muted-foreground/50">·</span> {physicalCount} <span className="text-base text-primary">físicos</span></p><p className="text-xs text-muted-foreground">formatos de tus lecturas</p></div>
            <div><p className="font-display text-2xl font-semibold">{totalSpent > 0 ? `${totalSpent.toFixed(0)}€` : "—"}</p><p className="text-xs text-muted-foreground">invertidos en historias</p></div>
          </div>}
        </div>
      </section>

      {selectedYear && (
        <section className="rounded-3xl border border-border/40 bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <Target className="h-5 w-5 text-primary" />
              <span className="text-base font-semibold font-body">Objetivo Anual {selectedYear}</span>
            </div>
            {editingGoal ? (
              <div className="flex items-center gap-2">
                <input ref={goalInputRef} type="number" min={0} value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleGoalSave(); if (e.key === "Escape") setEditingGoal(false); }}
                  className="w-20 h-8 text-sm px-2 rounded-[var(--radius)] border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="0" />
                <button onClick={handleGoalSave} className="h-8 px-3 rounded-[var(--radius)] bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button onClick={handleGoalEdit}
                className="flex items-center gap-2 h-8 px-3 rounded-[var(--radius)] text-sm border border-border/50 hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground">
                <Pencil className="h-3.5 w-3.5" />
                {currentGoal > 0 ? "Editar" : "Fijar objetivo"}
              </button>
            )}
          </div>
          {currentGoal > 0 ? (
            <>
              <div className="flex items-end gap-8 mb-4">
                <div>
                  <p className="text-4xl font-light tracking-tighter font-display text-foreground">{annualReadingsCount}</p>
                  <p className="text-sm text-muted-foreground">Libros leídos</p>
                </div>
                <div>
                  <p className="text-4xl font-light tracking-tighter font-display text-muted-foreground/60">{currentGoal}</p>
                  <p className="text-sm text-muted-foreground">Objetivo</p>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-3xl font-light tracking-tighter font-display text-primary">{goalPercent}%</p>
                  <p className="text-sm text-primary font-medium">{booksRemaining === 0 ? "Objetivo conseguido" : `Faltan ${booksRemaining} libros`}</p>
                </div>
              </div>
              <div className="h-3 rounded-full bg-muted/60 overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${goalPercent}%` }} />
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Sin objetivo definido. Haz clic en "Fijar objetivo" para establecer cuántos libros quieres leer este año.</p>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/40 py-4">
        <div className="flex items-center gap-1 rounded-xl border border-border/50 bg-card p-1" role="group" aria-label="Cambiar vista">
          {[{ value: "covers", label: "Vista de portadas", icon: Image }, { value: "grid", label: "Vista detallada", icon: LayoutGrid }, { value: "spine", label: "Vista de lomos", icon: AlignJustify }].map(({ value, label, icon: Icon }) => (
            <button key={value} type="button" onClick={() => setViewMode(value as typeof viewMode)} aria-label={label} aria-pressed={viewMode === value} className={`rounded-lg p-2 transition-colors ${viewMode === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}><Icon className="h-4 w-4" /></button>
          ))}
        </div>
        <button type="button" onClick={() => setShowFilters((visible) => !visible)} aria-expanded={showFilters} className="relative flex h-10 items-center gap-2 rounded-xl border border-border/50 bg-card px-3 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary"><SlidersHorizontal className="h-4 w-4" /> Filtros {activeFilterCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{activeFilterCount}</span>}</button>
      </div>

      {showFilters && <div className="grid grid-cols-1 gap-2 rounded-2xl border border-border/40 bg-card/60 p-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ReadingStatus | "all")}>
          <SelectTrigger aria-label="Filtrar por estado" className="w-full lg:w-[170px] h-10 text-sm"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent><SelectItem value="all">Todos los estados</SelectItem><SelectItem value="reading">Leyendo</SelectItem><SelectItem value="finished">Terminado</SelectItem></SelectContent>
        </Select>
        <Select value={genreFilter} onValueChange={setGenreFilter}>
          <SelectTrigger aria-label="Filtrar por género" className="w-full lg:w-[190px] h-10 text-sm"><SelectValue placeholder="Género" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los géneros</SelectItem>
            {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={formatFilter} onValueChange={setFormatFilter}>
          <SelectTrigger aria-label="Filtrar por formato" className="w-full lg:w-[190px] h-10 text-sm"><SelectValue placeholder="Formato" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los formatos</SelectItem>
            {FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
          <SelectTrigger aria-label="Ordenar libros" className="w-full lg:w-[220px] h-10 text-sm"><SelectValue placeholder="Ordenar por" /></SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        {activeFilterCount > 0 && (
          <button onClick={() => { setStatusFilter("all"); setGenreFilter("all"); setFormatFilter("all"); }} className="h-10 text-sm text-muted-foreground hover:text-foreground transition-colors">
            Limpiar filtros
          </button>
        )}
      </div>}

      {/* CONTENIDO */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3] rounded-[var(--radius)]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-5">
          <div className="w-28 h-28 rounded-[var(--radius)] bg-primary/10 border border-primary/20 flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-primary/40" />
          </div>
          <div className="space-y-2">
            <p className="text-2xl font-light font-display text-foreground tracking-tight">
              {books.length === 0 ? "Tu historia empieza aquí" : "Ningún libro coincide"}
            </p>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {books.length === 0 ? "Cada gran biblioteca empezó con un único libro." : "Prueba a cambiar los filtros o el año seleccionado"}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByStatus.map(({ status, label, books: groupBooks }) => (
            <div key={status}>
              <div className="flex items-center gap-3 mb-5">
                <h2 className="text-lg font-semibold font-body text-foreground">{label}</h2>
                <span className="text-xs text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-full font-medium">{groupBooks.length}</span>
              </div>

              {viewMode === "covers" ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
                  {groupBooks.map((book) => (
                    book.reread ? <RereadCard key={book.id} book={book} mode="covers" /> : <CoverCard key={book.id} book={book} onUpdate={updateBook} onDelete={deleteBook} onReread={handleStartReread} />
                  ))}
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {groupBooks.map((book, index) => (
                    book.reread ? <RereadCard key={book.id} book={book} mode="grid" /> : <BookCard key={book.id} book={book} index={index} onUpdate={updateBook} onDelete={deleteBook} onMoveToWishlist={handleMoveToWishlist} />
                  ))}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-b from-muted/40 via-card to-background px-4 pb-7 pt-5 shadow-inner sm:px-6">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/[0.06] to-transparent" aria-hidden="true" />
                  <div className="relative flex gap-1.5 overflow-x-auto px-1 pb-2 pt-1 sm:gap-2">
                    {groupBooks.map((book, index) => book.reread ? <RereadCard key={book.id} book={book} mode="spine" /> : (
                      <div key={book.id}
                        className="group relative h-[205px] w-[48px] flex-shrink-0 cursor-pointer overflow-hidden rounded-sm border border-white/10 shadow-[3px_4px_8px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-2 hover:shadow-[5px_12px_18px_rgba(0,0,0,0.45)] sm:h-[230px] sm:w-[56px]"
                        title={`${book.title} — ${book.author}`}
                        style={{ zIndex: index }}>
                        {book.coverUrl ? (
                          <img src={book.coverUrl} alt="" className="h-full w-full object-cover object-center opacity-90 transition-opacity group-hover:opacity-100" />
                        ) : (
                          <div className="h-full w-full" style={{ background: `linear-gradient(135deg, hsl(${Math.abs(book.title.charCodeAt(0) * 7 + book.title.charCodeAt(1) * 13) % 360}, 42%, 34%), hsl(${Math.abs(book.title.charCodeAt(0) * 11 + book.title.charCodeAt(1) * 5) % 360}, 38%, 18%))` }} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-black/40" />
                        <span className="absolute inset-x-1 bottom-2 line-clamp-3 text-center text-[9px] font-semibold leading-tight text-white drop-shadow-md" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{book.title}</span>
                      </div>
                    ))}
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-5 border-t border-amber-100/10 bg-gradient-to-b from-amber-100/15 via-amber-900/50 to-amber-950/80 shadow-[0_-4px_10px_rgba(0,0,0,0.25)]" aria-hidden="true" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
