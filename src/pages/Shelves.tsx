import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Holly, LightString, MiniTree, SnowCap, Snowfall, useChristmasDecor } from "@/components/ChristmasDecor";
import { useBooksContext } from "@/components/BooksContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Book } from "@/hooks/useBooks";
import { useRereads } from "@/hooks/useRereads";
import { useShelfOrders } from "@/hooks/useShelfOrders";
import { getBookYear, parseFlexibleDate } from "@/lib/dateUtils";
import { BookOpen, Columns3, Image as ImageIcon, LibraryBig } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { StarRating } from "@/components/RatingStars";
import { formatRating } from "@/lib/rating";

/** Un hueco en la estantería: un libro, o una relectura de un libro (con su propia fecha). */
type ShelfEntry = Book & { rereadFinishedAt?: string };


type ShelfView = "covers" | "spines";

const COVER_W = 75;
const COVER_H = 112;
const GAP = 5;
const SHELF_PAD = 20; // margen interior a cada lado del hueco
const VIEW_KEY = "book-tracker-shelf-view";

function entryTime(entry: ShelfEntry): number {
  const d = parseFlexibleDate(entry.rereadFinishedAt ?? entry.endDate ?? entry.startDate ?? entry.addedAt);
  return d ? d.getTime() : 0;
}

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Colores de tela/cartoné para los lomos: tonos de libro, apagados para no chillar sobre el nogal. */
const SPINE_COLORS = [
  ["#5b1f2a", "#f3d9c4"], ["#1f3a4d", "#d8e6ef"], ["#2f4a36", "#e3eedb"], ["#6b4a1c", "#f5e6c8"],
  ["#3b2a4f", "#e7dcf2"], ["#7a2e22", "#f6dccf"], ["#20444a", "#d5ecec"], ["#4a4a52", "#ececf0"],
  ["#8a6a2f", "#2a1d0c"], ["#c9bfa8", "#3a2f22"], ["#1d2633", "#c9d6e6"], ["#5e3a5a", "#f1dceb"],
];

function spineWidth(book: ShelfEntry): number {
  const pages = book.totalPages || 320;
  return Math.max(18, Math.min(56, Math.round(pages / 15)));
}

function spineHeight(book: ShelfEntry): number {
  return 128 + (hash(book.title) % 30); // 128–157 px: alturas distintas, como en una balda de verdad
}

function itemWidth(book: ShelfEntry, view: ShelfView): number {
  return view === "covers" ? COVER_W + 4 : spineWidth(book);
}

// --- Madera de nogal (texturas en CSS) ---
const WALNUT = {
  frame: "linear-gradient(90deg, #3a2216 0%, #4a2c1c 45%, #3d2418 100%)",
  grain:
    "repeating-linear-gradient(92deg, rgba(0,0,0,0.10) 0px, rgba(0,0,0,0.10) 1px, transparent 1px, transparent 7px), repeating-linear-gradient(88deg, rgba(255,220,180,0.035) 0px, rgba(255,220,180,0.035) 2px, transparent 2px, transparent 13px)",
  back: "linear-gradient(180deg, #1d120c 0%, #24160e 100%)",
  backBoards: "repeating-linear-gradient(90deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 1px, transparent 1px, transparent 140px)",
  plankTop: "linear-gradient(180deg, #6a4430 0%, #57361f 100%)",
  plankFront: "linear-gradient(180deg, #4d2f1d 0%, #3a2214 70%, #2c190f 100%)",
};

function Wood({ className, style, children }: { className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  return <div className={className} style={{ backgroundImage: `${WALNUT.grain}, ${WALNUT.frame}`, ...style }}>{children}</div>;
}

function Plank() {
  return (
    <div className="relative z-10">
      <div className="h-[6px]" style={{ backgroundImage: `${WALNUT.grain}, ${WALNUT.plankTop}` }} />
      <div
        className="h-[14px]"
        style={{ backgroundImage: `${WALNUT.grain}, ${WALNUT.plankFront}`, boxShadow: "0 10px 18px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,215,170,0.12)" }}
      />
    </div>
  );
}

/** Sujetalibros pegado al último libro (dibujo propio). */
function Bookend() {
  return (
    <svg width="26" height="76" viewBox="0 0 26 76" className="shrink-0 drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)]" aria-hidden>
      <defs>
        <linearGradient id="brass" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a32" />
          <stop offset="0.5" stopColor="#d8b46a" />
          <stop offset="1" stopColor="#8a6a32" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="7" height="76" rx="2" fill="url(#brass)" />
      <rect x="0" y="69" width="26" height="7" rx="2" fill="url(#brass)" />
    </svg>
  );
}

/** Plantita para el fondo del último estante (dibujo propio). */
function Plant({ height }: { height: number }) {
  return (
    <svg width="46" height={Math.min(height, 120)} viewBox="0 0 46 120" className="pointer-events-none ml-auto shrink-0 drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)]" aria-hidden>
      <path d="M8 120 L38 120 L33 88 L13 88 Z" fill="#a5523a" />
      <rect x="6" y="84" width="34" height="7" rx="2" fill="#b9634a" />
      <path d="M23 86 C22 60 16 44 6 34" stroke="#3f6b3a" strokeWidth="2.5" fill="none" />
      <path d="M23 86 C24 58 30 40 40 28" stroke="#3f6b3a" strokeWidth="2.5" fill="none" />
      <path d="M23 86 L23 22" stroke="#3f6b3a" strokeWidth="2.5" />
      <ellipse cx="9" cy="36" rx="9" ry="5" transform="rotate(-35 9 36)" fill="#5e9150" />
      <ellipse cx="16" cy="56" rx="9" ry="4.5" transform="rotate(-20 16 56)" fill="#4f8445" />
      <ellipse cx="37" cy="30" rx="9" ry="5" transform="rotate(35 37 30)" fill="#5e9150" />
      <ellipse cx="31" cy="52" rx="9" ry="4.5" transform="rotate(25 31 52)" fill="#4f8445" />
      <ellipse cx="23" cy="20" rx="5" ry="9" fill="#6aa05a" />
    </svg>
  );
}

function SortableBook({ book, view, disabled }: { book: ShelfEntry; view: ShelfView; disabled: boolean }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id, disabled });
  const showCover = view === "covers" && book.coverUrl && !coverFailed;
  const [bg, fg] = SPINE_COLORS[hash(book.title) % SPINE_COLORS.length];
  const w = view === "covers" ? COVER_W : spineWidth(book);
  const h = view === "covers" ? COVER_H : spineHeight(book);
  const bands = hash(book.author || book.title) % 3;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          ref={setNodeRef}
          style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 50 : undefined, width: w, height: h }}
          className={cn(
            "group relative shrink-0 select-none",
            !disabled && "cursor-grab touch-none active:cursor-grabbing",
            isDragging ? "scale-105 opacity-80" : "transition-transform duration-200 hover:z-20 hover:-translate-y-2",
          )}
          {...attributes}
          {...listeners}
        >
          {/* sombra sobre la balda */}
          <div className="absolute -bottom-1 left-1 right-0 h-2 rounded-full bg-black/60 blur-[3px]" />

          {showCover ? (
            <div className="relative h-full w-full">
              <img
                src={book.coverUrl}
                alt={book.title}
                draggable={false}
                onError={() => setCoverFailed(true)}
                className="h-full w-full rounded-r-[3px] rounded-l-[1px] object-cover"
                style={{ transform: "none", boxShadow: "2px 4px 10px rgba(0,0,0,0.45)" }}
              />
              {/* pliegue del lomo */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-[7px] rounded-l-[1px]" style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.45), rgba(255,255,255,0.18) 55%, rgba(0,0,0,0.12))" }} />
              {/* páginas asomando */}
              <div className="pointer-events-none absolute -right-[3px] bottom-[2px] top-[3px] w-[3px] rounded-r-[1px]" style={{ background: "repeating-linear-gradient(180deg, #efe6d2 0px, #efe6d2 1px, #cfc3a8 1px, #cfc3a8 2px)" }} />
              <div className="pointer-events-none absolute inset-0 rounded-r-[3px] bg-gradient-to-tr from-transparent via-transparent to-white/10 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          ) : (
            <div
              className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[2px] py-2"
              style={{
                backgroundColor: bg,
                backgroundImage: "linear-gradient(90deg, rgba(0,0,0,0.35) 0%, rgba(255,255,255,0.10) 35%, rgba(255,255,255,0.04) 60%, rgba(0,0,0,0.38) 100%)",
                boxShadow: "1px 3px 8px rgba(0,0,0,0.5)",
              }}
            >
              {bands > 0 && <div className="h-[3px] w-full" style={{ background: "rgba(216,180,106,0.75)" }} />}
              <span
                className="min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap px-0.5 py-1.5 font-display font-semibold leading-none"
                style={{ writingMode: "vertical-rl", color: fg, fontSize: w < 24 ? 9 : 11, maxHeight: h - 34 }}
              >
                {book.title}
              </span>
              {bands > 1 && <div className="h-[3px] w-full" style={{ background: "rgba(216,180,106,0.75)" }} />}
              <span className="mt-1 text-[8px] font-bold uppercase" style={{ color: fg, opacity: 0.75 }}>
                {(book.author || "").split(/\s+/).pop()?.slice(0, w < 24 ? 3 : 5)}
              </span>
            </div>
          )}

          {book.rereadFinishedAt && (
            <span className="absolute -right-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground shadow-md" aria-label="Relectura">↻</span>
          )}
        </div>
      </TooltipTrigger>

      <TooltipContent side="top" className="max-w-[200px] bg-popover/95 backdrop-blur-sm">
        <p className="text-xs font-semibold">{book.title}</p>
        <p className="text-[10px] text-muted-foreground">{book.author}</p>
        {book.rereadFinishedAt && <p className="mt-0.5 text-[10px] text-primary">Relectura · {parseFlexibleDate(book.rereadFinishedAt)?.toLocaleDateString("es-ES")}</p>}
        {book.rating > 0 && (
          <div className="mt-0.5 flex items-center gap-1">
            <StarRating rating={book.rating} sizeClassName="h-2.5 w-2.5" filledClassName="text-primary fill-primary" emptyClassName="text-primary/30" />
            <span className="text-[10px] text-primary">{formatRating(book.rating)}</span>
          </div>
        )}
        {book.totalPages > 0 && <p className="mt-0.5 text-[10px] text-muted-foreground">{book.totalPages} páginas</p>}
        {book.hasSaga && book.saga && <p className="mt-0.5 text-[9px] italic text-muted-foreground/70">{book.saga}{book.sagaOrder ? ` #${book.sagaOrder}` : ""}</p>}
      </TooltipContent>
    </Tooltip>
  );
}

export default function Shelves() {
  const xmas = useChristmasDecor();
  const { books } = useBooksContext();
  const { rereads } = useRereads();
  const { loaded: ordersLoaded, remote: remoteOrders, getOrder, saveOrder } = useShelfOrders();
  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState<string>(String(currentYear));
  const [groupBySaga, setGroupBySaga] = useState(false);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [view, setView] = useState<ShelfView>(() => {
    try { return localStorage.getItem(VIEW_KEY) === "spines" ? "spines" : "covers"; } catch { return "covers"; }
  });
  const changeView = (next: ShelfView) => {
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* sin almacenamiento */ }
  };

  // Ancho real del hueco de la estantería (cambia al abrir paneles o girar el móvil).
  const [shelfWidth, setShelfWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);
  const measureRef = useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    if (!node) return;
    const update = () => setShelfWidth(node.clientWidth);
    update();
    observerRef.current = new ResizeObserver(update);
    observerRef.current.observe(node);
  }, []);

  const finishedBooks = useMemo(
    () => books.filter((b) => b.status === "finished"),
    [books]
  );

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    finishedBooks.forEach((b) => years.add(getBookYear(b)));
    rereads.forEach((r) => {
      const d = parseFlexibleDate(r.finishedAt);
      if (d) years.add(d.getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [finishedBooks, rereads, currentYear]);

  // Lo que se ve en la pestaña elegida.
  // - Un año: libros terminados ese año + relecturas terminadas ese año.
  // - Todos: cada libro una sola vez (las relecturas no duplican la portada).
  const viewEntries = useMemo<ShelfEntry[]>(() => {
    if (yearFilter === "all") return finishedBooks;
    const year = Number(yearFilter);
    const bookMap = new Map(books.map((b) => [b.id, b]));
    const rereadEntries: ShelfEntry[] = rereads.flatMap((r) => {
      const original = bookMap.get(r.bookId);
      const d = parseFlexibleDate(r.finishedAt);
      if (!original || !d || d.getFullYear() !== year) return [];
      return [{ ...original, id: `reread-${r.id}`, rating: r.rating || original.rating, rereadFinishedAt: r.finishedAt }];
    });
    return [...finishedBooks.filter((b) => getBookYear(b) === year), ...rereadEntries];
  }, [yearFilter, finishedBooks, books, rereads]);

  useEffect(() => {
    if (!ordersLoaded) return;
    const saved = getOrder(yearFilter) ?? [];
    const viewIds = new Set(viewEntries.map((b) => b.id));
    const existing = saved.filter((id) => viewIds.has(id));
    const existingSet = new Set(existing);
    // Lo nuevo se añade al final; en un año, por orden de fecha de lectura.
    const fresh = viewEntries.filter((b) => !existingSet.has(b.id));
    if (yearFilter !== "all") fresh.sort((a, b) => entryTime(a) - entryTime(b));
    const newIds = fresh.map((b) => b.id);

    const merged = [...existing, ...newIds];
    setOrderedIds(merged);

    // Se guarda si hay libros nuevos, o si este orden sólo existía en el navegador
    // (así se sube a tu cuenta la primera vez y lo ves igual en el móvil).
    const onlyLocal = remoteOrders !== null && !(yearFilter in remoteOrders) && merged.length > 0;
    if (newIds.length > 0 || onlyLocal) saveOrder(yearFilter, merged);
  }, [viewEntries, yearFilter, ordersLoaded, remoteOrders, getOrder, saveOrder]);

  const orderedBooks = useMemo(() => {
    const bookMap = new Map(viewEntries.map((b) => [b.id, b]));
    const ordered = orderedIds
      .map((id) => bookMap.get(id))
      .filter(Boolean) as ShelfEntry[];

    if (!groupBySaga) return ordered;

    const sagaGroups = new Map<string, ShelfEntry[]>();
    const individuals: ShelfEntry[] = [];

    ordered.forEach((book) => {
      if (book.hasSaga && book.saga) {
        if (!sagaGroups.has(book.saga)) sagaGroups.set(book.saga, []);
        sagaGroups.get(book.saga)!.push(book);
      } else {
        individuals.push(book);
      }
    });

    sagaGroups.forEach((booksInSaga, saga) => {
      sagaGroups.set(
        saga,
        [...booksInSaga].sort((a, b) => {
          const aOrder = parseFloat(a.sagaOrder || "9999") || 9999;
          const bOrder = parseFloat(b.sagaOrder || "9999") || 9999;
          return aOrder - bOrder;
        })
      );
    });

    return [...Array.from(sagaGroups.values()).flat(), ...individuals];
  }, [orderedIds, viewEntries, groupBySaga]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = orderedIds.indexOf(String(active.id));
      const newIndex = orderedIds.indexOf(String(over.id));
      if (oldIndex < 0 || newIndex < 0) return;
      const newOrder = arrayMove(orderedIds, oldIndex, newIndex);
      setOrderedIds(newOrder);
      saveOrder(yearFilter, newOrder);
    }
  };

  // Reparte los libros en baldas según lo que de verdad cabe en cada una.
  const shelves = useMemo(() => {
    const available = Math.max(160, (shelfWidth || 1000) - SHELF_PAD * 2);
    const rows: { books: ShelfEntry[]; used: number }[] = [];
    let current: ShelfEntry[] = [];
    let used = 0;
    orderedBooks.forEach((book) => {
      const w = itemWidth(book, view) + (current.length ? GAP : 0);
      if (current.length && used + w > available) {
        rows.push({ books: current, used });
        current = [];
        used = 0;
      }
      used += itemWidth(book, view) + (current.length ? GAP : 0);
      current.push(book);
    });
    if (current.length || rows.length === 0) rows.push({ books: current, used });
    return rows.map((row) => ({ ...row, free: available - row.used }));
  }, [orderedBooks, shelfWidth, view]);

  const compartmentHeight = view === "covers" ? COVER_H + 22 : 172;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={28}
        icon={BookOpen}
        eyebrow="Tu refugio lector"
        title="Mi Estantería"
        description={<>
            <span className="font-semibold text-foreground">{viewEntries.length}</span>{" "}
            {yearFilter === "all"
              ? `libro${viewEntries.length !== 1 ? "s" : ""} leído${viewEntries.length !== 1 ? "s" : ""}`
              : `lectura${viewEntries.length !== 1 ? "s" : ""} terminada${viewEntries.length !== 1 ? "s" : ""}`}
            <span className="opacity-60">
              {yearFilter === "all" ? " (histórico, todos los años)" : ` en ${yearFilter}`}
            </span>
            <span className="mx-2 opacity-30">·</span>
            {groupBySaga ? (
              <span className="opacity-60">agrupado por saga (quita la agrupación para reordenar)</span>
            ) : (
              <>
                <span className="opacity-60 hidden sm:inline">arrastra para reorganizar</span>
                <span className="opacity-60 sm:hidden">mantén pulsado para mover</span>
              </>
            )}
        </>}
        actions={<>
          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger aria-label="Filtrar por año" className="h-10 w-24 border-border/50 bg-background/50 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {availableYears.map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <button
            onClick={() => setGroupBySaga(!groupBySaga)}
            className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-sm transition-colors ${
              groupBySaga
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-border/50 bg-background/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            <LibraryBig className="h-4 w-4" />
            {groupBySaga ? "Agrupado por saga" : "Agrupar por saga"}
          </button>

          {xmas.inSeason && (
            <button
              type="button"
              onClick={xmas.toggle}
              aria-pressed={xmas.on}
              title={xmas.on ? "Quitar la decoración navideña" : "Poner la decoración navideña"}
              className={cn("flex h-10 items-center gap-2 rounded-xl border px-3 text-sm transition-colors",
                xmas.on ? "border-primary/40 bg-primary/15 text-primary" : "border-border/50 bg-background/50 text-muted-foreground hover:text-foreground")}
            >
              <span aria-hidden="true">🎄</span>Navidad
            </button>
          )}

          <div className="flex rounded-xl border border-border/50 bg-background/50 p-1" role="group" aria-label="Vista">
            <button type="button" onClick={() => changeView("covers")} aria-pressed={view === "covers"} className={cn("flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium", view === "covers" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}><ImageIcon className="h-3.5 w-3.5" />Portadas</button>
            <button type="button" onClick={() => changeView("spines")} aria-pressed={view === "spines"} className={cn("flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium", view === "spines" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}><Columns3 className="h-3.5 w-3.5 rotate-90" />Lomos</button>
          </div>
        </>}
      />

      {finishedBooks.length > 0 && viewEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-2 rounded-2xl border border-border/30 bg-card/30">
          <span className="text-4xl">📚</span>
          <p className="text-lg font-semibold font-display">Este estante aún está vacío</p>
          <p className="text-sm text-muted-foreground">
            Cuando termines un libro en {yearFilter}, su portada aparecerá aquí.
          </p>
        </div>
      ) : finishedBooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-4 rounded-2xl border border-border/30 bg-card/30">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-primary/10 border border-primary/15 flex items-center justify-center">
              <span className="text-4xl">📖</span>
            </div>
            <div className="absolute -top-1 -right-1 text-xl">✨</div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xl font-semibold font-display text-foreground">
              Tu estantería te espera
            </p>
            <p className="text-sm text-muted-foreground font-display max-w-xs mx-auto">
              "No hay mejor amigo que un libro, ni mejor compañero que una buena historia."
            </p>
          </div>

          <p className="text-xs text-muted-foreground/60 font-display">
            Marca libros como <span className="text-primary font-medium">Terminado</span> y
            aparecerán aquí automáticamente
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={orderedIds} strategy={rectSortingStrategy}>
            <div className="relative mx-auto w-full" style={{ filter: "drop-shadow(0 24px 40px rgba(0,0,0,0.45))" }}>
              {xmas.active && <Snowfall />}
              {/* Copete con placa */}
              <Wood className={cn("relative flex h-[34px] items-center justify-center rounded-t-lg", xmas.active && "gap-1")} style={{ boxShadow: "inset 0 1px 0 rgba(255,215,170,0.15), inset 0 -3px 6px rgba(0,0,0,0.35)" }}>
                {xmas.active && <SnowCap />}
                {xmas.active && <Holly />}
                <div
                  className="rounded-[4px] px-4 py-[3px] font-display text-[11px] font-bold uppercase tracking-[0.25em]"
                  style={{ background: "linear-gradient(180deg, #e2c27c, #b38a45 55%, #9a7436)", color: "#3a2412", boxShadow: "0 1px 2px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.45)" }}
                >
                  {yearFilter === "all" ? "Todas mis lecturas" : `Lecturas ${yearFilter}`}
                </div>
                {xmas.active && <Holly flip />}
              </Wood>

              <div className="flex">
                <Wood className="w-[14px] shrink-0 sm:w-[18px]" style={{ boxShadow: "inset -3px 0 6px rgba(0,0,0,0.4)" }} />
                <div ref={measureRef} className="min-w-0 flex-1" style={{ backgroundImage: `${WALNUT.backBoards}, ${WALNUT.back}` }}>
                  {shelves.map((row, rowIndex) => (
                    <div key={rowIndex}>
                      <div
                        className={cn("relative flex items-end", rowIndex < shelves.length - 1 && "justify-center")}
                        style={{
                          height: compartmentHeight,
                          gap: GAP,
                          paddingLeft: SHELF_PAD,
                          paddingRight: SHELF_PAD,
                          boxShadow: "inset 0 14px 18px -8px rgba(0,0,0,0.75)",
                        }}
                      >
                        {xmas.active && <LightString className="top-0 z-10" offset={rowIndex} />}
                        {row.books.map((book) => (
                          <SortableBook key={book.id} book={book} view={view} disabled={groupBySaga} />
                        ))}
                        {rowIndex === shelves.length - 1 && row.free >= 40 && <Bookend />}
                        {rowIndex === shelves.length - 1 && row.free >= 140 && (xmas.active ? <MiniTree height={compartmentHeight - 16} /> : <Plant height={compartmentHeight - 16} />)}
                      </div>
                      <Plank />
                    </div>
                  ))}
                </div>
                <Wood className="w-[14px] shrink-0 sm:w-[18px]" style={{ boxShadow: "inset 3px 0 6px rgba(0,0,0,0.4)" }} />
              </div>

              {/* Zócalo */}
              <Wood className="h-[18px] rounded-b-md" style={{ boxShadow: "inset 0 2px 0 rgba(255,215,170,0.1)" }} />
              <div className="mx-6 h-2 rounded-b-md" style={{ background: "#1a0f09" }} />
            </div>
          </SortableContext>
        </DndContext>
      )}

    </div>
  );
}
