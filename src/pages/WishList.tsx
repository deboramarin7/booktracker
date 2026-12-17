import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { useWishlist } from "@/hooks/useWishlist";
import type { WishItem, WishStatus } from "@/hooks/useWishlist";
import {
  BookHeart, BookMarked, Dices, Flame, Heart, LayoutGrid, Layers, Loader as Loader2, Pencil, Search,
  SlidersHorizontal, Sparkles, StepForward, Trash2, Pause, PlayCircle, PauseCircle,
} from "lucide-react";
import { BookCoverImage } from "@/components/BookCoverImage";
import { PageHeader } from "@/components/PageHeader";
import { useBooksContext } from "@/components/BooksContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FORMATS, GENRES, SOURCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUSES: WishStatus[] = ["Comprado", "En kindle", "En biblioteca", "Buscar"];
const OWNED: WishStatus[] = ["Comprado", "En kindle", "En biblioteca"];

type QuickFilter = "all" | "owned" | "search" | "must" | "next" | "paused";
type SortMode = "priority" | "recent" | "title" | "pages";
type ViewMode = "grid" | "sagas";

const norm = (value?: string) => (value || "").trim().toLocaleLowerCase("es");
const parseOrder = (value?: string) => {
  if (!value) return null;
  const n = Number(value.replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && value.trim() !== "" ? n : null;
};
const formatOrder = (value?: string) => (value ? value.replace(".", ",") : "");

function Hearts({ value, onChange, size = "sm" }: { value: number; onChange?: (v: number) => void; size?: "sm" | "md" }) {
  const icon = (i: number) => (
    <Heart className={cn(size === "md" ? "h-5 w-5" : "h-3.5 w-3.5", "transition-colors", i <= value ? "fill-primary text-primary" : "text-muted-foreground/30")} />
  );
  // Solo lectura: sin botones (las tarjetas ya son un botón).
  if (!onChange) {
    return <span className="flex gap-0.5" aria-label={`Prioridad ${value} de 5`}>{[1, 2, 3, 4, 5].map((i) => <span key={i}>{icon(i)}</span>)}</span>;
  }
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" onClick={(event) => { event.stopPropagation(); onChange(i); }} aria-label={`Prioridad ${i}`}>
          {icon(i)}
        </button>
      ))}
    </div>
  );
}

function StatusPill({ status, className }: { status: WishStatus; className?: string }) {
  const owned = OWNED.includes(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md",
        owned ? "bg-background/85 text-primary ring-1 ring-primary/40" : "bg-background/85 text-muted-foreground ring-1 ring-border",
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", owned ? "bg-primary" : "bg-muted-foreground/60")} />
      {status}
    </span>
  );
}

/** Formulario para editar un deseo (los deseos se añaden desde la Biblioteca, con «Quiero leerlo»). */
function WishEditDialog({ item, open, onOpenChange, onSave }: {
  item: WishItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: Omit<WishItem, "id">) => void;
}) {
  const [draft, setDraft] = useState<WishItem>(item);
  const set = <K extends keyof WishItem>(key: K, value: WishItem[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const genres = draft.genre && !GENRES.includes(draft.genre) ? [draft.genre, ...GENRES] : GENRES;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) setDraft(item); onOpenChange(o); }}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Editar deseo</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-4">
            <BookCoverImage src={draft.coverUrl} alt="" title={draft.title} className="h-28 w-20 shrink-0 rounded-lg object-cover shadow" fallbackClassName="h-28 w-20 shrink-0 rounded-lg bg-primary/15" iconClassName="h-6 w-6" />
            <div className="min-w-0 flex-1 space-y-3">
              <div><Label>Título *</Label><Input value={draft.title} onChange={(e) => set("title", e.target.value)} /></div>
              <div><Label>Autor/a *</Label><Input value={draft.author} onChange={(e) => set("author", e.target.value)} /></div>
            </div>
          </div>
          <div><Label>Enlace de la portada</Label><Input value={draft.coverUrl || ""} onChange={(e) => set("coverUrl", e.target.value)} placeholder="https://..." /></div>
          <div className="flex items-center gap-2">
            <Label>¿Pertenece a una saga?</Label>
            <Switch checked={draft.hasSaga} onCheckedChange={(v) => set("hasSaga", v)} />
          </div>
          {draft.hasSaga && (
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <div><Label>Saga</Label><Input value={draft.saga || ""} onChange={(e) => set("saga", e.target.value)} /></div>
              <div><Label>Número</Label><Input value={draft.sagaOrder || ""} onChange={(e) => set("sagaOrder", e.target.value)} placeholder="1" /></div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Género</Label>
              <Select value={draft.genre || genres[0]} onValueChange={(v) => set("genre", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{genres.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Estado</Label>
              <Select value={draft.status} onValueChange={(v) => set("status", v as WishStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Formato</Label>
              <Select value={draft.format || "none"} onValueChange={(v) => set("format", v === "none" ? undefined : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Sin decidir</SelectItem>{FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Procedencia</Label>
              <Select value={draft.source || "none"} onValueChange={(v) => set("source", v === "none" ? undefined : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Sin decidir</SelectItem>{SOURCES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Páginas</Label><Input type="number" min={0} value={draft.totalPages || ""} onChange={(e) => set("totalPages", Number(e.target.value) || 0)} placeholder="350" /></div>
            <div><Label>Precio</Label><Input value={draft.price || ""} onChange={(e) => set("price", e.target.value)} placeholder="18,90 €" /></div>
          </div>
          <div><Label>Prioridad</Label><div className="mt-1"><Hearts value={draft.priority} onChange={(v) => set("priority", v)} size="md" /></div></div>
          <div><Label>Notas</Label><textarea value={draft.notes || ""} onChange={(e) => set("notes", e.target.value)} placeholder="Quién te lo recomendó, dónde lo viste…" className="mt-1 min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40" /></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            disabled={!draft.title.trim() || !draft.author.trim()}
            onClick={() => {
              const { id: _id, ...rest } = draft;
              onSave({ ...rest, title: draft.title.trim(), author: draft.author.trim(), coverUrl: draft.coverUrl?.trim() || undefined });
              onOpenChange(false);
            }}
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WishDetailDialog({ item, isNext, onClose, onUpdate, onDelete, onStart }: {
  item: WishItem | null;
  isNext: boolean;
  onClose: () => void;
  onUpdate: (id: string, data: Omit<WishItem, "id">) => void;
  onDelete: (id: string) => void;
  onStart: (item: WishItem) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = (data: Omit<WishItem, "id">) => item && onUpdate(item.id, data);
  const rest = (wish: WishItem): Omit<WishItem, "id"> => { const { id: _id, ...data } = wish; return data; };

  return (
    <>
      <Dialog open={!!item && !editing} onOpenChange={(open) => { if (!open) { setConfirmDelete(false); onClose(); } }}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto rounded-3xl">
          {item && (
            <>
              <div className="flex gap-4">
                <BookCoverImage src={item.coverUrl} alt={item.title} title={item.title} className="h-32 w-[86px] shrink-0 rounded-xl object-cover shadow-lg" fallbackClassName="h-32 w-[86px] shrink-0 rounded-xl bg-primary/15" iconClassName="h-8 w-8" />
                <div className="min-w-0 flex-1">
                  <DialogTitle className="font-display text-xl leading-tight">{item.title}</DialogTitle>
                  <DialogDescription className="mt-1">{item.author}</DialogDescription>
                  {item.hasSaga && item.saga && <p className="mt-1 text-xs font-medium text-primary">{item.saga}{item.sagaOrder && ` #${formatOrder(item.sagaOrder)}`}</p>}
                  <div className="mt-2.5"><Hearts value={item.priority} onChange={(v) => save({ ...rest(item), priority: v })} size="md" /></div>
                  {isNext && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary"><StepForward className="h-3 w-3" />Siguiente en tu saga</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border/40 pt-3 text-sm">
                <span className="text-muted-foreground">Estado</span>
                <Select value={item.status} onValueChange={(v) => save({ ...rest(item), status: v as WishStatus })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
                {item.genre && <><span className="text-muted-foreground">Género</span><span className="font-medium">{item.genre}</span></>}
                {item.totalPages > 0 && <><span className="text-muted-foreground">Páginas</span><span className="font-medium">{item.totalPages}</span></>}
                {item.format && <><span className="text-muted-foreground">Formato</span><span className="font-medium">{item.format}</span></>}
                {item.source && <><span className="text-muted-foreground">Procedencia</span><span className="font-medium">{item.source}</span></>}
                {item.price && <><span className="text-muted-foreground">Precio</span><span className="font-medium">{item.price}</span></>}
              </div>

              {item.synopsis && <p className="line-clamp-6 text-sm text-muted-foreground">{item.synopsis}</p>}
              {item.notes && <p className="rounded-xl border border-border/40 bg-muted/20 p-3 text-sm italic text-muted-foreground">{item.notes}</p>}

              <div className="flex flex-col gap-2 pt-1">
                <Button onClick={() => { onStart(item); onClose(); }} className="h-10 gap-2"><BookMarked className="h-4 w-4" />Empezar a leer</Button>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1 gap-2" onClick={() => setEditing(true)}><Pencil className="h-3.5 w-3.5" />Editar</Button>
                  <Button
                    variant="outline"
                    className={cn("flex-1 gap-2", confirmDelete && "border-destructive bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive")}
                    onClick={() => {
                      if (!confirmDelete) { setConfirmDelete(true); return; }
                      onDelete(item.id); setConfirmDelete(false); onClose();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />{confirmDelete ? "¿Seguro? Pulsa otra vez" : "Eliminar"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      {item && <WishEditDialog item={item} open={editing} onOpenChange={setEditing} onSave={save} />}
    </>
  );
}

function WishCard({ item, isNext, onOpen }: { item: WishItem; isNext: boolean; onOpen: () => void }) {
  const isMust = item.priority >= 5;
  return (
    <button type="button" onClick={onOpen} className="group text-left">
      <div className="book-3d relative mb-2 aspect-[2/3] overflow-hidden rounded-xl bg-muted">
        <BookCoverImage src={item.coverUrl} alt={item.title} title={item.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" iconClassName="h-10 w-10" />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {isMust && <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow"><Flame className="h-3 w-3" />Must read</span>}
          <StatusPill status={item.status} />
        </div>
        {isNext && (
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-background/95 to-background/60 px-2 py-1.5 text-[10px] font-semibold text-primary backdrop-blur-sm">
            <StepForward className="h-3 w-3" />Siguiente en tu saga
          </div>
        )}
      </div>
      <h3 className="truncate text-sm font-semibold">{item.title}</h3>
      <p className="truncate text-xs text-muted-foreground">{item.author}</p>
      {item.hasSaga && item.saga && <p className="mt-0.5 truncate text-[10px] text-primary">{item.saga}{item.sagaOrder && ` #${formatOrder(item.sagaOrder)}`}</p>}
      <span className="mt-1 block"><Hearts value={item.priority} /></span>
    </button>
  );
}

function SagaCard({ name, items, nextIds, onOpen }: { name: string; items: WishItem[]; nextIds: Set<string>; onOpen: (item: WishItem) => void }) {
  const owned = items.filter((i) => OWNED.includes(i.status)).length;
  return (
    <div className="rounded-2xl border border-border/45 bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="truncate font-display text-lg font-semibold">{name}</h3>
        <span className="shrink-0 text-xs text-muted-foreground">{items.length} {items.length === 1 ? "libro" : "libros"}{owned > 0 && ` · ${owned} ya contigo`}</span>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => onOpen(item)} className="group w-[72px] shrink-0 text-left" title={item.title}>
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-muted shadow">
              <BookCoverImage src={item.coverUrl} alt={item.title} title={item.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" iconClassName="h-5 w-5" />
              {item.sagaOrder && <span className="absolute left-1 top-1 rounded-md bg-background/85 px-1 text-[10px] font-bold text-primary">#{formatOrder(item.sagaOrder)}</span>}
              {nextIds.has(item.id) && <span className="absolute inset-x-0 bottom-0 bg-primary py-0.5 text-center text-[9px] font-bold text-primary-foreground">Siguiente</span>}
            </div>
            <p className={cn("mt-1 truncate text-[10px]", OWNED.includes(item.status) ? "text-primary" : "text-muted-foreground")}>{item.status}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function WishList() {
  const { items, loading, addItem, updateItem, deleteItem } = useWishlist();
  const { books, addBook, updateBook } = useBooksContext();
  // Libros en pausa: siguen en tu biblioteca (con su página y su fecha), pero se ven aquí, con lo pendiente.
  const pausedBooks = books.filter((b) => b.status === "paused");
  const [confirmAbandon, setConfirmAbandon] = useState<string | null>(null);
  const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const resumeBook = async (id: string, title: string, startDate?: string) => {
    await updateBook(id, { status: "reading", startDate: startDate || localToday(), endDate: "" });
    toast({ title: "¡De vuelta a la lectura!", description: `«${title}» vuelve a «Leyendo ahora» en tu perfil.` });
  };
  const abandonBook = async (id: string) => { await updateBook(id, { status: "abandoned", endDate: localToday() }); setConfirmAbandon(null); };
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [quick, setQuick] = useState<QuickFilter>("all");
  const [view, setView] = useState<ViewMode>("grid");
  const [sort, setSort] = useState<SortMode>("priority");
  const [filterGenre, setFilterGenre] = useState("all");
  const [sagaFilter, setSagaFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<WishItem | null>(null);

  // Deseos que son el siguiente libro de una saga que ya has empezado.
  const nextIds = useMemo(() => {
    const progress = new Map<string, number>();
    books.forEach((book) => {
      if (!book.hasSaga || !book.saga || book.status === "want-to-read" || book.status === "abandoned") return;
      const order = parseOrder(book.sagaOrder) ?? 0;
      const key = norm(book.saga);
      progress.set(key, Math.max(progress.get(key) ?? -Infinity, order));
    });
    const ids = new Set<string>();
    const bySaga = new Map<string, WishItem[]>();
    items.forEach((item) => {
      if (!item.hasSaga || !item.saga || !progress.has(norm(item.saga))) return;
      const list = bySaga.get(norm(item.saga)) || [];
      list.push(item);
      bySaga.set(norm(item.saga), list);
    });
    bySaga.forEach((list, key) => {
      const done = progress.get(key)!;
      const next = list
        .map((item) => ({ item, order: parseOrder(item.sagaOrder) }))
        .filter((x) => x.order === null || x.order > done)
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))[0];
      if (next) ids.add(next.item.id);
    });
    return ids;
  }, [books, items]);

  const handleStart = async (item: WishItem) => {
    const source = item.source || (item.status === "En biblioteca" ? "Biblioteca" : item.status === "En kindle" ? "Comprado" : "Comprado");
    const format = item.format || (item.status === "En kindle" ? "Digital" : "Físico");
    try {
      await addBook({
        title: item.title,
        author: item.author,
        coverUrl: item.coverUrl,
        hasSaga: item.hasSaga,
        saga: item.saga,
        sagaOrder: item.sagaOrder,
        genre: item.genre,
        format,
        source,
        price: item.price,
        status: "reading",
        totalPages: item.totalPages || 0,
        pagesRead: 0,
        rating: 0,
        notes: "",
        tags: item.tags || [],
      });
      await deleteItem(item.id);
      toast({ title: "¡A leer!", description: `«${item.title}» ya está en tu biblioteca, en Leyendo.` });
    } catch {
      toast({ title: "No se pudo mover el libro", description: "Inténtalo de nuevo.", variant: "destructive" });
    }
  };

  const suggest = () => {
    const owned = items.filter((i) => OWNED.includes(i.status));
    const pool = [
      owned.filter((i) => i.priority >= 5 || nextIds.has(i.id)),
      owned,
      items,
    ].find((list) => list.filter((i) => i.id !== suggestion?.id).length > 0) || [];
    const options = pool.filter((i) => i.id !== suggestion?.id);
    setSuggestion(options.length ? options[Math.floor(Math.random() * options.length)] : null);
  };

  const sagaNames = [...new Set(items.filter((i) => i.hasSaga && i.saga).map((i) => i.saga!))].sort((a, b) => a.localeCompare(b, "es"));
  const genreNames = [...new Set(items.filter((i) => i.genre).map((i) => i.genre))].sort((a, b) => a.localeCompare(b, "es"));

  const query = norm(search);
  const filtered = items
    .filter((i) => quick === "all" || (quick === "owned" && OWNED.includes(i.status)) || (quick === "search" && i.status === "Buscar") || (quick === "must" && i.priority >= 5) || (quick === "next" && nextIds.has(i.id)))
    .filter((i) => filterGenre === "all" || i.genre === filterGenre)
    .filter((i) => sagaFilter === "all" || (sagaFilter === "individual" ? !i.hasSaga || !i.saga : i.saga === sagaFilter))
    .filter((i) => !query || norm(`${i.title} ${i.author} ${i.saga || ""}`).includes(query));

  const bySagaOrder = (a: WishItem, b: WishItem) =>
    norm(a.saga).localeCompare(norm(b.saga), "es") || (parseOrder(a.sagaOrder) ?? 999) - (parseOrder(b.sagaOrder) ?? 999);
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "recent") return (b.addedAt || "").localeCompare(a.addedAt || "");
    if (sort === "title") return a.title.localeCompare(b.title, "es");
    if (sort === "pages") return (a.totalPages || 9999) - (b.totalPages || 9999);
    // Prioridad; a igualdad, los de la misma saga juntos y en orden.
    return b.priority - a.priority || (a.saga && b.saga ? bySagaOrder(a, b) : a.saga ? -1 : b.saga ? 1 : 0) || a.title.localeCompare(b.title, "es");
  });

  const sagaGroups = useMemo(() => {
    const map = new Map<string, WishItem[]>();
    filtered.forEach((item) => {
      if (!item.hasSaga || !item.saga) return;
      const list = map.get(item.saga) || [];
      list.push(item);
      map.set(item.saga, list);
    });
    return [...map.entries()]
      .map(([name, list]) => ({ name, items: list.sort(bySagaOrder), top: Math.max(...list.map((i) => i.priority)) }))
      .sort((a, b) => b.top - a.top || b.items.length - a.items.length || a.name.localeCompare(b.name, "es"));
     
  }, [filtered]);
  const standalone = sorted.filter((i) => !i.hasSaga || !i.saga);

  const mustReadCount = items.filter((i) => i.priority >= 5).length;
  const ownedCount = items.filter((i) => OWNED.includes(i.status)).length;
  const pendingPages = items.reduce((sum, i) => sum + (i.totalPages || 0), 0);
  const activeFilterCount = [filterGenre !== "all", sagaFilter !== "all"].filter(Boolean).length;
  const openItem = items.find((i) => i.id === openId) || null;

  const chips: { id: QuickFilter; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: items.length },
    { id: "owned", label: "Ya lo tengo", count: ownedCount },
    { id: "search", label: "Por conseguir", count: items.length - ownedCount },
    { id: "must", label: "Must read", count: mustReadCount },
    { id: "next", label: "Siguiente en tu saga", count: nextIds.size },
    ...(pausedBooks.length > 0 ? [{ id: "paused" as const, label: "En pausa", count: pausedBooks.length }] : []),
  ];
  const shownPaused = pausedBooks.filter((b) => !query || norm(`${b.title} ${b.author} ${b.saga || ""}`).includes(query));

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={335}
        icon={Sparkles}
        eyebrow="Próximas obsesiones"
        title="Wish List"
        description="Los mundos que todavía no has abierto, pero que ya tienen un hueco reservado para ti."
        actions={
          <>
            <button type="button" onClick={suggest} disabled={!items.length} className="flex h-10 items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary transition-transform hover:-translate-y-0.5 hover:bg-primary/15 disabled:opacity-50">
              <Dices className="h-4 w-4" />¿Qué leo ahora?
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="flex h-10 max-w-2xl items-center gap-3 rounded-2xl border border-border/50 bg-background/60 px-4 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input placeholder="Busca por título, autor o saga" value={search} onChange={(e) => setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" aria-label="Buscar en Wish List" />
            {search && <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-primary hover:underline">Limpiar</button>}
          </label>
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-border/40 pt-3 text-sm text-muted-foreground">
            <span><strong className="font-display text-lg font-semibold text-foreground">{items.length}</strong> por descubrir</span>
            <span><strong className="font-display text-lg font-semibold text-primary">{mustReadCount}</strong> must read</span>
            <span><strong className="font-display text-lg font-semibold text-foreground">{ownedCount}</strong> ya contigo</span>
            <span><strong className="font-display text-lg font-semibold text-foreground">{pendingPages.toLocaleString("es-ES")}</strong> páginas por leer</span>
            {pausedBooks.length > 0 && <button type="button" onClick={() => setQuick("paused")} className="hover:text-foreground"><strong className="font-display text-lg font-semibold text-foreground">{pausedBooks.length}</strong> en pausa</button>}
          </div>
        </div>
      </PageHeader>

      <div className="space-y-3 border-y border-border/40 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setQuick(chip.id)}
                aria-pressed={quick === chip.id}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
                  quick === chip.id ? "border-primary bg-primary text-primary-foreground" : "border-border/50 bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
                )}
              >
                {chip.id === "must" && <Flame className="h-3.5 w-3.5" />}
                {chip.id === "next" && <StepForward className="h-3.5 w-3.5" />}
                {chip.id === "paused" && <Pause className="h-3.5 w-3.5" />}
                {chip.label}
                <span className={cn("text-xs", quick === chip.id ? "text-primary-foreground/80" : "text-muted-foreground/70")}>{chip.count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-border/50 bg-card p-1" role="group" aria-label="Vista">
              <button type="button" onClick={() => setView("grid")} aria-pressed={view === "grid"} className={cn("flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium", view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}><LayoutGrid className="h-3.5 w-3.5" />Todo junto</button>
              <button type="button" onClick={() => setView("sagas")} aria-pressed={view === "sagas"} className={cn("flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium", view === "sagas" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}><Layers className="h-3.5 w-3.5" />Por sagas</button>
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as SortMode)}>
              <SelectTrigger aria-label="Ordenar" className="h-10 w-[150px] rounded-xl sm:w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="priority">Por prioridad</SelectItem>
                <SelectItem value="recent">Recién añadidos</SelectItem>
                <SelectItem value="title">Por título</SelectItem>
                <SelectItem value="pages">Más cortos primero</SelectItem>
              </SelectContent>
            </Select>
            <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className="flex h-10 items-center gap-2 rounded-xl border border-border/50 bg-card px-3 text-sm font-medium hover:border-primary/50">
              <SlidersHorizontal className="h-4 w-4" />Filtros
              {activeFilterCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{activeFilterCount}</span>}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-border/40 bg-card/60 p-3">
            <Select value={filterGenre} onValueChange={setFilterGenre}>
              <SelectTrigger aria-label="Filtrar por género" className="h-10 w-full text-xs sm:w-[200px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Todos los géneros</SelectItem>{genreNames.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={sagaFilter} onValueChange={setSagaFilter}>
              <SelectTrigger aria-label="Filtrar por saga" className="h-10 w-full text-xs sm:w-[220px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Todas las sagas</SelectItem><SelectItem value="individual">Solo libros sueltos</SelectItem>{sagaNames.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            {activeFilterCount > 0 && <Button variant="ghost" size="sm" className="h-10 text-xs text-muted-foreground" onClick={() => { setFilterGenre("all"); setSagaFilter("all"); }}>Limpiar filtros</Button>}
          </div>
        )}
      </div>

      {quick === "paused" ? (
        shownPaused.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/60 px-5 py-12 text-center">
            <p className="font-display text-lg">{pausedBooks.length === 0 ? "No tienes libros en pausa" : "Nada coincide con lo que buscas"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Libros que empezaste y dejaste para más adelante. Guardan la página por la que ibas.</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shownPaused.map((book) => {
                const progress = book.totalPages > 0 ? Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100)) : 0;
                return (
                  <div key={book.id} className="flex gap-4 rounded-2xl border border-border/40 bg-card p-3">
                    <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-28 w-[74px] shrink-0 rounded-md object-cover shadow" fallbackClassName="h-28 w-[74px] shrink-0 rounded-md bg-primary/15" iconClassName="h-5 w-5" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary"><Pause className="h-3 w-3" />En pausa</p>
                      <h3 className="mt-0.5 line-clamp-2 font-display text-sm font-semibold leading-tight">{book.title}</h3>
                      <p className="truncate text-xs text-muted-foreground">{book.author}</p>
                      {book.totalPages > 0 && (
                        <div className="mt-2">
                          <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted-foreground">Pág. {book.pagesRead} de {book.totalPages}</span><span className="font-semibold text-primary">{progress}%</span></div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted/60"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
                        </div>
                      )}
                      <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                        <button type="button" onClick={() => resumeBook(book.id, book.title, book.startDate)} className="flex h-8 min-w-[90px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"><PlayCircle className="h-3.5 w-3.5" />Retomar</button>
                        <button type="button" onClick={() => confirmAbandon === book.id ? abandonBook(book.id) : setConfirmAbandon(book.id)} className={cn("flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium", confirmAbandon === book.id ? "border-destructive bg-destructive/10 text-destructive" : "border-border/50 text-muted-foreground hover:text-foreground")}><PauseCircle className="h-3.5 w-3.5" />{confirmAbandon === book.id ? "¿Seguro?" : "Abandonar"}</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-4 py-24 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10"><BookHeart className="h-10 w-10 text-primary/50" /></div>
          <p className="font-display text-xl font-semibold">Tu lista de deseos está vacía</p>
          <p className="mx-auto max-w-xs text-sm text-muted-foreground">«Una casa sin libros es como un cuerpo sin alma.» — Cicerón</p>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">Para añadir un libro, ve a tu perfil, pulsa «Añadir libro» y elige «Quiero leerlo».</p>
          <Link to="/perfil" className="inline-flex h-9 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Ir a mi perfil</Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 px-5 py-12 text-center">
          <p className="font-display text-lg">Nada coincide con lo que buscas</p>
          <p className="mt-1 text-sm text-muted-foreground">Prueba con otro filtro o búsqueda.</p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {sorted.map((item) => <WishCard key={item.id} item={item} isNext={nextIds.has(item.id)} onOpen={() => setOpenId(item.id)} />)}
        </div>
      ) : (
        <div className="space-y-8">
          {sagaGroups.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {sagaGroups.map((group) => <SagaCard key={group.name} name={group.name} items={group.items} nextIds={nextIds} onOpen={(item) => setOpenId(item.id)} />)}
            </div>
          )}
          {standalone.length > 0 && (
            <div>
              <h3 className="mb-3 font-display text-lg font-semibold">Libros sueltos <span className="text-sm font-normal text-muted-foreground">({standalone.length})</span></h3>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {standalone.map((item) => <WishCard key={item.id} item={item} isNext={false} onOpen={() => setOpenId(item.id)} />)}
              </div>
            </div>
          )}
        </div>
      )}

      <WishDetailDialog
        item={openItem}
        isNext={!!openItem && nextIds.has(openItem.id)}
        onClose={() => setOpenId(null)}
        onUpdate={updateItem}
        onDelete={deleteItem}
        onStart={handleStart}
      />

      <Dialog open={!!suggestion} onOpenChange={(open) => !open && setSuggestion(null)}>
        <DialogContent className="max-w-sm rounded-3xl text-center">
          {suggestion && (
            <>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Tu próxima lectura podría ser…</p>
              <BookCoverImage src={suggestion.coverUrl} alt={suggestion.title} title={suggestion.title} className="mx-auto h-56 w-[150px] rounded-xl object-cover shadow-2xl" fallbackClassName="mx-auto h-56 w-[150px] rounded-xl bg-primary/15" iconClassName="h-10 w-10" />
              <DialogTitle className="font-display text-2xl leading-tight">{suggestion.title}</DialogTitle>
              <DialogDescription>
                {suggestion.author}
                {suggestion.hasSaga && suggestion.saga && <span className="block text-xs text-primary">{suggestion.saga}{suggestion.sagaOrder && ` #${formatOrder(suggestion.sagaOrder)}`}</span>}
              </DialogDescription>
              <p className="text-xs text-muted-foreground">
                {nextIds.has(suggestion.id) ? "Es el siguiente de una saga que ya empezaste. " : ""}
                {OWNED.includes(suggestion.status) ? `Ya lo tienes (${suggestion.status.toLowerCase()}).` : "Todavía tienes que conseguirlo."}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 gap-2" onClick={suggest}><Dices className="h-4 w-4" />Otro</Button>
                <Button className="flex-1 gap-2" onClick={() => { handleStart(suggestion); setSuggestion(null); }}><BookMarked className="h-4 w-4" />Empezar</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
