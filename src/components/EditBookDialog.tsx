import { useState } from "react";
import { RichNotesEditor } from "@/components/RichNotesEditor";
import { PrivateReviewToggle } from "@/components/PrivateReviewToggle";
import { TagInput } from "@/components/TagInput";
import { CoverSearch } from "@/components/CoverSearch";
import { CoverHero, FormSection, StatusPicker } from "@/components/BookFormParts";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, Image as ImageIcon, Save } from "lucide-react";
import type { ReadingStatus, Book } from "@/hooks/useBooks";
import { GENRES, FORMATS, SOURCES } from "@/lib/constants";
import { RatingInput } from "@/components/RatingStars";
import { normalizeRating } from "@/lib/rating";
import { AspectRatingsInput } from "@/components/AspectRatings";
import type { AspectRatings } from "@/lib/aspects";
import { localToday, themedScrollbar } from "@/lib/formUtils";
import { cn } from "@/lib/utils";

interface EditBookDialogProps {
  book: Book;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, data: Partial<Omit<Book, "id" | "addedAt">>) => void;
}

const STATUS_OPTIONS: { value: ReadingStatus; title: string }[] = [
  { value: "reading", title: "Leyendo" },
  { value: "paused", title: "En pausa" },
  { value: "finished", title: "Terminado" },
  { value: "abandoned", title: "Abandonado" },
  { value: "want-to-read", title: "Quiero leer" },
];

export function EditBookDialog({ book, open, onOpenChange, onSave }: EditBookDialogProps) {
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author);
  const [coverUrl, setCoverUrl] = useState(book.coverUrl || "");
  const [sagaName, setSagaName] = useState(book.hasSaga ? book.saga || "" : "");
  const [sagaOrder, setSagaOrder] = useState(book.hasSaga ? book.sagaOrder || "" : "");
  const [genre, setGenre] = useState(book.genre);
  const [format, setFormat] = useState(book.format);
  const [source, setSource] = useState(book.source || SOURCES[0]);
  const [price, setPrice] = useState(book.price || "");
  const [purchaseDate, setPurchaseDate] = useState(book.purchaseDate || "");
  const [status, setStatus] = useState<ReadingStatus>(book.status);
  const [totalPages, setTotalPages] = useState(String(book.totalPages || ""));
  const [pagesRead, setPagesRead] = useState(String(book.pagesRead || ""));
  const [startDate, setStartDate] = useState(book.startDate || "");
  const [endDate, setEndDate] = useState(book.endDate || "");
  const [rating, setRating] = useState(book.rating || 0);
  const [aspects, setAspects] = useState<AspectRatings>(book.aspectRatings || {});
  const [notes, setNotes] = useState(book.notes);
  const [reviewPrivate, setReviewPrivate] = useState(book.reviewPrivate ?? false);
  const [tags, setTags] = useState<string[]>(book.tags || []);
  const [showCoverSearch, setShowCoverSearch] = useState(false);

  // Si el libro tiene un género que no está en la lista, se mantiene como opción.
  const genres = genre && !GENRES.includes(genre) ? [genre, ...GENRES] : GENRES;
  const formats = format && !FORMATS.includes(format) ? [format, ...FORMATS] : FORMATS;
  const hasEnd = status === "finished" || status === "abandoned" || status === "paused";

  const changeStatus = (next: ReadingStatus) => {
    setStatus(next);
    if ((next === "finished" || next === "abandoned" || next === "paused") && !endDate) setEndDate(localToday());
    if (next === "reading" && !startDate) setStartDate(localToday());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pages = Number(totalPages) || 0;
    onSave(book.id, {
      title: title.trim(),
      author: author.trim(),
      coverUrl: coverUrl.trim() || undefined,
      hasSaga: !!sagaName.trim(),
      saga: sagaName.trim() || "",
      sagaOrder: sagaName.trim() ? sagaOrder.trim() : "",
      genre,
      format,
      source,
      price: source === "Comprado" ? price.trim() : "",
      // Sólo se envía si cambia, para no tocar la columna si no hace falta.
      ...((source === "Comprado" ? purchaseDate : "") !== (book.purchaseDate || "") ? { purchaseDate: source === "Comprado" ? purchaseDate : "" } : {}),
      status,
      totalPages: pages,
      pagesRead: status === "finished" ? pages : Math.min(Number(pagesRead) || 0, pages || Infinity),
      startDate: status === "want-to-read" ? "" : startDate,
      // Al volver a "Leyendo" o "Quiero leer" se borra la fecha de fin: si no,
      // el libro seguiría contando en el mes en que lo terminaste.
      endDate: hasEnd ? endDate || localToday() : "",
      rating: status === "finished" ? normalizeRating(rating) : 0,
      aspectRatings: status === "finished" ? aspects : book.aspectRatings,
      notes,
      tags,
      reviewPrivate,
    });
    onOpenChange(false);
  };

  const dateInput = "[color-scheme:dark]";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Editar «{book.title}»</DialogTitle>
        <DialogDescription className="sr-only">Cambia los datos del libro y guarda.</DialogDescription>
        <form onSubmit={handleSubmit} className="flex max-h-[92vh] min-w-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto" style={themedScrollbar}>
            <CoverHero coverUrl={coverUrl.trim() || undefined} title={title} author={author} saga={sagaName} sagaOrder={sagaOrder} eyebrow="Editar libro" empty="Sin título">
              <button type="button" onClick={() => setShowCoverSearch((v) => !v)} className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80">
                <ImageIcon className="h-3.5 w-3.5" />{showCoverSearch ? "Listo" : "Cambiar portada"}
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showCoverSearch && "rotate-180")} />
              </button>
            </CoverHero>

            <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
              {showCoverSearch && (
                <div className="animate-fade-in rounded-2xl border border-border/35 bg-muted/[0.16] p-4">
                  <CoverSearch title={title} author={author} currentCoverUrl={coverUrl} onCoverSelect={setCoverUrl} />
                </div>
              )}

              <section>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Estado</p>
                <StatusPicker<ReadingStatus> value={status} onChange={changeStatus} options={STATUS_OPTIONS} />
              </section>

              <FormSection title="El libro">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-sm">Título <span className="text-primary">*</span></Label>
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Autor/a <span className="text-primary">*</span></Label>
                    <Input value={author} onChange={(e) => setAuthor(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Género</Label>
                    <Select value={genre} onValueChange={setGenre}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{genres.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Saga <span className="font-normal text-muted-foreground">si es de una</span></Label>
                    <Input value={sagaName} onChange={(e) => setSagaName(e.target.value)} placeholder="Ej.: Empíreo" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Número en la saga</Label>
                    <Input value={sagaOrder} onChange={(e) => setSagaOrder(e.target.value)} placeholder="1" disabled={!sagaName.trim()} />
                  </div>
                </div>
              </FormSection>

              <FormSection title="Tu edición">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-sm">Formato</Label>
                    <Select value={format} onValueChange={setFormat}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{formats.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Páginas</Label>
                    <Input type="number" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} min={0} placeholder="350" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Procedencia</Label>
                    <Select value={source} onValueChange={setSource}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {source === "Comprado" && (
                    <div className="animate-fade-in space-y-1.5">
                      <Label className="text-sm">Precio</Label>
                      <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="22,90 €" />
                    </div>
                  )}
                  {source === "Comprado" && (
                    <div className="animate-fade-in space-y-1.5 sm:col-span-2">
                      <Label className="text-sm">Fecha de compra <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                      <Input type="date" min="1900-01-01" max={localToday()} value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className={dateInput} />
                      <p className="text-xs text-muted-foreground">Si lo compraste en otro momento (por ejemplo, en físico después de leerlo en digital), el gasto contará en esa fecha.</p>
                    </div>
                  )}
                </div>
              </FormSection>

              {status !== "want-to-read" && (
                <FormSection title="Tu lectura">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(status === "reading" || status === "paused" || status === "abandoned") && (
                      <div className="space-y-1.5">
                        <Label className="text-sm">{status === "abandoned" ? "Páginas que leíste" : "Voy por la página"}</Label>
                        <Input type="number" value={pagesRead} onChange={(e) => setPagesRead(e.target.value)} min={0} placeholder="0" />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label className="text-sm">Lo empecé el</Label>
                      <Input type="date" min="1900-01-01" value={startDate} max={localToday()} onChange={(e) => setStartDate(e.target.value)} className={dateInput} />
                    </div>
                    {hasEnd && (
                      <div className="space-y-1.5">
                        <Label className="text-sm">{status === "abandoned" ? "Lo dejé el" : status === "paused" ? "Lo pausé el" : "Lo terminé el"}</Label>
                        <Input type="date" value={endDate} min={startDate || "1900-01-01"} max={localToday()} onChange={(e) => setEndDate(e.target.value)} className={dateInput} />
                      </div>
                    )}
                    {status === "finished" && (
                      <div className="space-y-2 sm:col-span-2">
                        <Label className="text-sm">Tu valoración <span className="font-normal text-muted-foreground">admite un decimal</span></Label>
                        <RatingInput value={rating} onChange={setRating} sizeClassName="h-6 w-6" emptyClassName="text-muted-foreground/35" />
                        <AspectRatingsInput value={aspects} onChange={setAspects} />
                      </div>
                    )}
                  </div>
                </FormSection>
              )}

              <FormSection title="Reseña y etiquetas">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm">Tu reseña o notas</Label>
                    <RichNotesEditor value={notes} onChange={setNotes} maxLength={2000} placeholder="¿Qué te ha parecido esta historia?" />
                    {notes.trim() && <PrivateReviewToggle checked={reviewPrivate} onChange={setReviewPrivate} />}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Etiquetas</Label>
                    <TagInput tags={tags} onChange={setTags} placeholder="vacaciones, recomendado..." />
                  </div>
                </div>
              </FormSection>
            </div>
          </div>

          <div className="flex gap-2 border-t border-border/35 bg-background/95 px-5 py-4 backdrop-blur sm:px-7">
            <Button type="button" variant="ghost" className="h-11 rounded-xl" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" className="h-11 flex-1 gap-2 rounded-xl font-semibold"><Save className="h-4 w-4" />Guardar cambios</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
