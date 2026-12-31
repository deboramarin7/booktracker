import { useEffect, useMemo, useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { TagInput } from "@/components/TagInput";
import { BookSearch } from "@/components/BookSearch";
import { CoverSearch } from "@/components/CoverSearch";
import { RichNotesEditor } from "@/components/RichNotesEditor";
import { PrivateReviewToggle } from "@/components/PrivateReviewToggle";
import { CoverHero, FormSection, StatusPicker } from "@/components/BookFormParts";
import { useBooksContext } from "@/components/BooksContext";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, ChevronDown, Heart, Image as ImageIcon, Info, Plus, Search, Sparkles } from "lucide-react";
import type { ReadingStatus, Book } from "@/hooks/useBooks";
import type { WishItem } from "@/hooks/useWishlist";
import { GENRES, FORMATS, SOURCES } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import { RatingInput } from "@/components/RatingStars";
import { normalizeRating } from "@/lib/rating";
import { AspectRatingsInput } from "@/components/AspectRatings";
import type { AspectRatings } from "@/lib/aspects";
import { localToday, themedScrollbar } from "@/lib/formUtils";
import { cn } from "@/lib/utils";

type AddStatus = Exclude<ReadingStatus, "abandoned" | "paused">;
type WishStatus = "Buscar" | "Comprado" | "En biblioteca" | "En kindle";

interface AddBookDialogProps {
  /** Si falla debe lanzar un error (o devolver false): así el libro no sale de la Wish List. */
  onAdd: (data: Omit<Book, "id" | "addedAt">) => unknown;
  onAddToWishlist?: (data: Omit<WishItem, "id">) => unknown;
  /** Deseos actuales: para avisar de duplicados y quitarlo de la lista al empezarlo. */
  wishItems?: WishItem[];
  onRemoveWish?: (id: string) => void;
  /** Estado con el que se abre (la Wish List lo abre en "Quiero leerlo"). */
  defaultStatus?: ReadingStatus;
  triggerLabel?: string;
}

const STATUS_OPTIONS: { value: AddStatus; title: string; description: string }[] = [
  { value: "reading", title: "Estoy leyendo", description: "Guarda el libro y sigue tu progreso." },
  { value: "finished", title: "Ya lo terminé", description: "Añade fechas y tu valoración." },
  { value: "want-to-read", title: "Quiero leerlo", description: "Se guardará en tu Wish List." },
];

const STATUS_LABEL: Record<string, string> = { reading: "Leyendo", paused: "En pausa", finished: "Terminado", abandoned: "Abandonado", "want-to-read": "Quiero leer" };
const norm = (value: string) => value.trim().toLocaleLowerCase("es").normalize("NFD").replace(/[̀-ͯ]/g, "");

export function AddBookDialog({ onAdd, onAddToWishlist, wishItems = [], onRemoveWish, defaultStatus = "reading", triggerLabel = "Añadir libro" }: AddBookDialogProps) {
  const { toast } = useToast();
  const { books } = useBooksContext();
  const [open, setOpen] = useState(false);
  const { profile } = useProfile();
  const initialStatus: AddStatus = defaultStatus === "abandoned" || defaultStatus === "paused" ? "reading" : defaultStatus;
  const defaultFormat = FORMATS.includes(profile.preferences.defaultFormat) ? profile.preferences.defaultFormat : FORMATS[0];
  // Tus géneros favoritos primero; después el resto, en el orden de siempre.
  const genreOptions = useMemo(() => {
    const favs = GENRES.filter((g) => profile.favoriteGenres.includes(g));
    return [...favs, ...GENRES.filter((g) => !favs.includes(g))];
  }, [profile.favoriteGenres]);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [sagaName, setSagaName] = useState("");
  const [sagaOrder, setSagaOrder] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [source, setSource] = useState(SOURCES[0]);
  const [price, setPrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [status, setStatus] = useState<AddStatus>(initialStatus);
  const [totalPages, setTotalPages] = useState("");
  const [pagesRead, setPagesRead] = useState("");
  const [startDate, setStartDate] = useState(localToday());
  const [endDate, setEndDate] = useState(localToday());
  const [rating, setRating] = useState(0);
  const [aspects, setAspects] = useState<AspectRatings>({});
  const [review, setReview] = useState("");
  const [reviewPrivate, setReviewPrivate] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [wishStatus, setWishStatus] = useState<WishStatus>("Buscar");
  const [wishPriority, setWishPriority] = useState(3);
  const [showCoverEditor, setShowCoverEditor] = useState(false);
  const [showTags, setShowTags] = useState(false);

  // Al abrir, partir de tus preferencias (formato, género favorito y estado).
  useEffect(() => {
    if (open) { setFormat(defaultFormat); setGenre(genreOptions[0]); setStatus(initialStatus); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const reset = () => {
    setTitle(""); setAuthor(""); setCoverUrl(""); setSagaName(""); setSagaOrder("");
    setGenre(genreOptions[0]); setFormat(defaultFormat); setSource(SOURCES[0]); setPrice("");
    setStatus(initialStatus); setTotalPages(""); setPagesRead("");
    setStartDate(localToday()); setEndDate(localToday()); setRating(0); setAspects({}); setReview("");
    setTags([]); setWishStatus("Buscar"); setWishPriority(3); setShowCoverEditor(false); setShowTags(false);
  };

  // ¿Ya lo tienes? Se compara por título (sin tildes ni mayúsculas).
  const key = norm(title);
  const inLibrary = key ? books.find((b) => norm(b.title) === key) : undefined;
  const inWishlist = key ? wishItems.find((w) => norm(w.title) === key) : undefined;

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !author.trim() || saving) return;
    const base = {
      title: title.trim(), author: author.trim(), coverUrl: coverUrl.trim() || undefined,
      hasSaga: !!sagaName.trim(), saga: sagaName.trim() || undefined, sagaOrder: sagaOrder.trim() || undefined,
      genre, format, source, price: source === "Comprado" ? price.trim() || undefined : undefined,
      purchaseDate: source === "Comprado" ? purchaseDate || undefined : undefined,
      totalPages: Number(totalPages) || 0, tags,
    };

    // Se espera a que se guarde de verdad antes de avisar, quitarlo de la Wish List o cerrar:
    // si falla la conexión, el libro sigue donde estaba y el formulario sigue abierto.
    setSaving(true);
    try {
    if (status === "want-to-read" && onAddToWishlist) {
      const ok = await onAddToWishlist({ ...base, priority: wishPriority, status: wishStatus });
      if (ok === false) return;
      toast({ title: "Añadido a tu Wish List", description: `«${title.trim()}» ya está en tu lista de deseos.` });
    } else {
      const ok = await onAdd({
        ...base,
        status,
        pagesRead: status === "finished" ? (Number(totalPages) || 0) : (Number(pagesRead) || 0),
        startDate: startDate || undefined,
        endDate: status === "finished" ? endDate || localToday() : undefined,
        rating: status === "finished" ? normalizeRating(rating) : 0,
        aspectRatings: status === "finished" ? aspects : undefined,
        notes: status === "finished" ? review.trim() : "",
        reviewPrivate: status === "finished" && !!review.trim() && reviewPrivate,
      });
      if (ok === false) return;
      // Ya está guardado en la biblioteca: ahora sí, sale de la Wish List.
      if (inWishlist && onRemoveWish) await onRemoveWish(inWishlist.id);
      toast({
        title: "Libro añadido",
        description: inWishlist && onRemoveWish ? `«${title.trim()}» ya está en tu biblioteca y ha salido de tu Wish List.` : `«${title.trim()}» ya forma parte de tu biblioteca.`,
      });
    }
    reset();
    setOpen(false);
    } catch {
      // El aviso del error ya lo muestra quien guarda; el formulario se queda abierto para reintentar.
    } finally {
      setSaving(false);
    }
  };

  const buttonText = status === "want-to-read" ? "Añadir a mi Wish List" : "Añadir a mi biblioteca";
  const dateInput = "[color-scheme:dark]";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 hover:bg-primary/90">
          <Plus className="h-4 w-4" />
          {triggerLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[92vh] gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Añadir un libro</DialogTitle>
        <DialogDescription className="sr-only">Busca el libro o rellena los datos que quieras guardar.</DialogDescription>
        <form onSubmit={handleSubmit} className="flex max-h-[92vh] min-w-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto" style={themedScrollbar}>
            <CoverHero
              coverUrl={coverUrl.trim() || undefined}
              title={title}
              author={author}
              saga={sagaName}
              sagaOrder={sagaOrder}
              eyebrow="Una nueva historia"
              empty={<>Busca tu libro y aquí verás su portada antes de guardarlo.</>}
            >
              {(title || coverUrl) && (
                <button type="button" onClick={() => setShowCoverEditor((v) => !v)} className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80">
                  <ImageIcon className="h-3.5 w-3.5" />{showCoverEditor ? "Listo" : "Cambiar portada"}
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showCoverEditor && "rotate-180")} />
                </button>
              )}
            </CoverHero>

            <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
              {showCoverEditor && (
                <div className="animate-fade-in rounded-2xl border border-border/35 bg-muted/[0.16] p-4">
                  <CoverSearch title={title} author={author} currentCoverUrl={coverUrl} onCoverSelect={setCoverUrl} />
                </div>
              )}

              <section>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">¿En qué momento está esta lectura?</p>
                <StatusPicker<AddStatus> value={status} onChange={setStatus} options={STATUS_OPTIONS} />
              </section>

              <FormSection title="Encuentra tu libro" description="Busca en Open Library y Google Books: se rellenan título, autor, portada, páginas y saga.">
                <Label className="mb-2 flex items-center gap-1.5 text-sm"><Search className="h-3.5 w-3.5 text-primary" /> Título, autor o ISBN</Label>
                <BookSearch onSelect={(result) => {
                  setTitle(result.title);
                  setAuthor(result.author);
                  setCoverUrl(result.coverUrl || "");
                  if (result.totalPages) setTotalPages(String(result.totalPages));
                  setSagaName(result.sagaName || "");
                  setSagaOrder(result.sagaOrder || "");
                }} />
              </FormSection>

              {(inLibrary || inWishlist) && (
                <div className={cn("flex gap-3 rounded-2xl border p-3.5 text-sm", inLibrary ? "border-primary/50 bg-primary/15" : "border-primary/30 bg-primary/10")}>
                  {inLibrary ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                  <p>
                    {inLibrary
                      ? <>Ya tienes <strong>«{inLibrary.title}»</strong> en tu biblioteca ({STATUS_LABEL[inLibrary.status].toLowerCase()}). Si lo estás releyendo, mejor usa «Empezar relectura» en su ficha.</>
                      : status === "want-to-read"
                      ? <>«{inWishlist!.title}» ya está en tu Wish List.</>
                      : <>«{inWishlist!.title}» está en tu Wish List: al guardarlo en tu biblioteca, saldrá de allí.</>}
                  </p>
                </div>
              )}

              <FormSection title="El libro" description="Lo esencial para que encuentre su sitio en tu colección.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-sm">Título <span className="text-primary">*</span></Label>
                    <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Título del libro" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Autor/a <span className="text-primary">*</span></Label>
                    <Input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Nombre del autor/a" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Género</Label>
                    <Select value={genre} onValueChange={setGenre}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{genreOptions.map((item) => <SelectItem key={item} value={item}>{item}{profile.favoriteGenres.includes(item) ? " ♥" : ""}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Saga <span className="font-normal text-muted-foreground">si es de una</span></Label>
                    <Input value={sagaName} onChange={(event) => setSagaName(event.target.value)} placeholder="Ej.: Empíreo" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Número en la saga</Label>
                    <Input value={sagaOrder} onChange={(event) => setSagaOrder(event.target.value)} placeholder="1" />
                  </div>
                </div>
              </FormSection>

              <FormSection title={status === "want-to-read" ? "Para tu Wish List" : "Tu edición"} description={status === "want-to-read" ? "Unos pocos detalles y ya estará guardado." : "Cómo es el ejemplar que tienes entre manos."}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-sm">Formato</Label>
                    <Select value={format} onValueChange={setFormat}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{FORMATS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">Páginas</Label>
                    <Input type="number" value={totalPages} onChange={(event) => setTotalPages(event.target.value)} placeholder="350" min={0} />
                  </div>
                  {status === "want-to-read" && (
                    <div className="space-y-1.5">
                      <Label className="text-sm">Estado en tu Wish List</Label>
                      <Select value={wishStatus} onValueChange={(value) => setWishStatus(value as WishStatus)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Buscar">Buscar</SelectItem><SelectItem value="Comprado">Comprado</SelectItem>
                          <SelectItem value="En biblioteca">En biblioteca</SelectItem><SelectItem value="En kindle">En Kindle</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label className="text-sm">Procedencia</Label>
                    <Select value={source} onValueChange={setSource}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SOURCES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {source === "Comprado" && (
                    <div className="animate-fade-in space-y-1.5">
                      <Label className="text-sm">Precio</Label>
                      <Input value={price} onChange={(event) => setPrice(event.target.value)} placeholder="22,90 €" />
                    </div>
                  )}
                  {source === "Comprado" && (
                    <div className="animate-fade-in space-y-1.5 sm:col-span-2">
                      <Label className="text-sm">Fecha de compra <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                      <Input type="date" min="1900-01-01" value={purchaseDate} onChange={(event) => setPurchaseDate(event.target.value)} />
                      <p className="text-xs text-muted-foreground">Si lo compraste en otro momento que cuando lo leíste, el gasto contará en esa fecha.</p>
                    </div>
                  )}
                </div>
                {status === "want-to-read" && (
                  <div className="mt-4 border-t border-border/35 pt-4">
                    <Label className="text-sm">¿Cuántas ganas tienes de leerlo?</Label>
                    <div className="mt-2 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button key={value} type="button" onClick={() => setWishPriority(value)} aria-label={`Prioridad ${value}`} className="rounded-md p-1 transition-transform hover:scale-110">
                          <Heart className={cn("h-6 w-6", value <= wishPriority ? "fill-primary text-primary" : "text-muted-foreground/30")} />
                        </button>
                      ))}
                      <span className="ml-2 text-xs text-muted-foreground">{wishPriority === 5 ? "¡Must read!" : `${wishPriority}/5`}</span>
                    </div>
                  </div>
                )}
              </FormSection>

              {status !== "want-to-read" && (
                <FormSection title="Tu lectura" description={status === "finished" ? "Cierra el capítulo con tus fechas y tu valoración." : "Un pequeño punto de partida para tu progreso."}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {status === "reading" && (
                      <div className="space-y-1.5">
                        <Label className="text-sm">Voy por la página</Label>
                        <Input type="number" value={pagesRead} onChange={(event) => setPagesRead(event.target.value)} placeholder="0" min={0} />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label className="text-sm">Lo empecé el</Label>
                      <Input type="date" min="1900-01-01" value={startDate} max={localToday()} onChange={(event) => setStartDate(event.target.value)} className={dateInput} />
                    </div>
                    {status === "finished" && (
                      <>
                        <div className="space-y-1.5">
                          <Label className="text-sm">Lo terminé el</Label>
                          <Input type="date" value={endDate} min={startDate || "1900-01-01"} max={localToday()} onChange={(event) => setEndDate(event.target.value)} className={dateInput} />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label className="text-sm">¿Cuánto te gustó?</Label>
                          <RatingInput value={rating} onChange={setRating} sizeClassName="h-6 w-6" emptyClassName="text-muted-foreground/35" />
                          <AspectRatingsInput value={aspects} onChange={setAspects} />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label className="text-sm">Tu reseña <span className="font-normal text-muted-foreground">opcional</span></Label>
                          <RichNotesEditor value={review} onChange={setReview} maxLength={2000} placeholder="¿Qué te ha parecido esta historia?" />
                          {review.trim() && <PrivateReviewToggle checked={reviewPrivate} onChange={setReviewPrivate} />}
                        </div>
                      </>
                    )}
                  </div>
                </FormSection>
              )}

              <div>
                <button type="button" onClick={() => setShowTags((value) => !value)} className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-left text-sm font-medium text-muted-foreground hover:text-foreground">
                  <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Etiquetas <span className="text-xs font-normal">opcional{tags.length > 0 ? ` · ${tags.length}` : ""}</span></span>
                  <ChevronDown className={cn("h-4 w-4 transition-transform", showTags && "rotate-180")} />
                </button>
                {showTags && (
                  <div className="mt-2 animate-fade-in rounded-2xl border border-border/35 bg-muted/[0.16] p-4">
                    <TagInput tags={tags} onChange={setTags} placeholder="vacaciones, recomendado..." />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-border/35 bg-background/95 px-5 py-4 backdrop-blur sm:px-7">
            <Button type="submit" disabled={saving} className="h-11 w-full gap-2 rounded-xl font-semibold"><Plus className="h-4 w-4" />{saving ? "Guardando…" : buttonText}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
