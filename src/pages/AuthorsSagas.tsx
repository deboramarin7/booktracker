import { useMemo, useState } from "react";
import { useBooksContext } from "@/components/BooksContext";
import { PageHeader } from "@/components/PageHeader";
import { BookCoverImage } from "@/components/BookCoverImage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useWishlist } from "@/hooks/useWishlist";
import type { Book } from "@/hooks/useBooks";
import { formatRating } from "@/lib/rating";
import { cn } from "@/lib/utils";
import { BookSpine, spineHeight, spineWidth } from "@/components/BookSpine";
import { splitAuthors } from "@/lib/authors";
import { BookOpen, Heart, LibraryBig, Search, Sparkles, Star, UsersRound } from "lucide-react";

type Kind = "author" | "saga";
type SortMode = "count" | "rating" | "alpha";

/** Un libro dentro de una saga: leído, en tu biblioteca sin leer, o en la wish list. */
interface SagaItem {
  key: string;
  title: string;
  coverUrl?: string;
  order: number | null;
  state: "read" | "reading" | "paused" | "pending" | "abandoned" | "wish";
  book?: Book;
}

interface Entry {
  name: string;
  books: Book[]; // terminados (en el año elegido, o todos)
  avgRating: number | null;
  pages: number;
  lastRead: string | null;
  saga?: { items: SagaItem[]; read: number; known: number; nextWish?: SagaItem; nextIsAfter: boolean };
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const parseOrder = (value?: string) => {
  if (!value) return null;
  const n = Number(value.replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && value.trim() !== "" ? n : null;
};

const bookYear = (book: Book) => {
  const date = book.endDate || book.startDate || book.addedAt;
  return date ? Number(date.slice(0, 4)) : null;
};

const formatMonth = (date: string | null) => {
  if (!date) return "";
  const [y, m] = date.slice(0, 7).split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const norm = (value: string) => value.trim().toLocaleLowerCase("es");

function CoverFan({ covers, size = "md" }: { covers: { key: string; src?: string; title: string }[]; size?: "md" | "lg" }) {
  const shown = covers.slice(0, 4);
  const w = size === "lg" ? "w-16" : "w-12";
  const h = size === "lg" ? "h-24" : "h-[72px]";
  return (
    <div className="relative flex shrink-0 items-end" style={{ width: size === "lg" ? 64 + (shown.length - 1) * 26 : 48 + (shown.length - 1) * 20 }}>
      {shown.map((cover, i) => (
        <div
          key={cover.key}
          className="absolute bottom-0 transition-transform duration-300 group-hover:-translate-y-1"
          style={{
            left: i * (size === "lg" ? 26 : 20),
            zIndex: shown.length - i,
            transform: `rotate(${(i - (shown.length - 1) / 2) * 4}deg)`,
            transitionDelay: `${i * 40}ms`,
          }}
        >
          <BookCoverImage
            src={cover.src}
            alt=""
            title={cover.title}
            className={cn(w, h, "rounded-md border border-background/80 object-cover shadow-lg")}
            fallbackClassName={cn(w, h, "rounded-md border border-background/80 bg-primary/15")}
            iconClassName="h-4 w-4"
          />
        </div>
      ))}
      <div className={h} />
    </div>
  );
}

function EntryCard({ entry, kind, onOpen }: { entry: Entry; kind: Kind; onOpen: () => void }) {
  const saga = entry.saga;
  const covers = kind === "saga" && saga
    ? saga.items.filter((item) => item.state === "read").map((item) => ({ key: item.key, src: item.coverUrl, title: item.title }))
    : entry.books.map((book) => ({ key: book.id, src: book.coverUrl, title: book.title }));
  const complete = saga && saga.known > 0 && saga.read >= saga.known;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full flex-col gap-4 rounded-2xl border border-border/45 bg-card p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:shadow-[0_12px_28px_rgba(0,0,0,0.16)]"
    >
      <div className="flex items-end gap-4">
        <CoverFan covers={covers.length ? covers : [{ key: "x", title: entry.name }]} />
        <div className="ml-auto text-right">
          <p className="font-display text-3xl font-semibold leading-none text-primary">{entry.books.length}</p>
          <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{entry.books.length === 1 ? "leído" : "leídos"}</p>
        </div>
      </div>

      <div className="min-w-0">
        <h4 className="truncate font-display text-lg font-semibold">{entry.name}</h4>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {entry.avgRating !== null && (
            <span className="flex items-center gap-1"><Star className="h-3 w-3 fill-primary text-primary" />{formatRating(entry.avgRating)}</span>
          )}
          {entry.pages > 0 && <span>· {entry.pages.toLocaleString("es-ES")} págs.</span>}
          {entry.lastRead && <span>· último en {formatMonth(entry.lastRead)}</span>}
        </p>
      </div>

      {saga && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{complete ? "¡Al día! Has leído todos los que tienes" : `${saga.read} de ${saga.known} que tienes registrados`}</span>
            <span className="font-semibold text-primary">{saga.known ? Math.round((saga.read / saga.known) * 100) : 0}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted/50">
            <div className="h-full rounded-full bg-primary" style={{ width: `${saga.known ? (saga.read / saga.known) * 100 : 0}%` }} />
          </div>
          {saga.nextWish && (
            <p className="flex items-center gap-1.5 pt-1 text-[11px] text-primary">
              <Heart className="h-3 w-3 fill-primary" />
              <span className="truncate">{saga.nextIsAfter ? "El siguiente" : "Te falta"}, <em>{saga.nextWish.title}</em>, {saga.nextIsAfter ? "te espera" : "está"} en la Wish List</span>
            </p>
          )}
        </div>
      )}
    </button>
  );
}

function EmptyState({ kind, filtered }: { kind: Kind; filtered: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 px-5 py-12 text-center">
      <BookOpen className="mx-auto h-7 w-7 text-primary/60" />
      <p className="mt-3 font-display text-lg">
        {filtered ? "Nada coincide con tu búsqueda" : kind === "author" ? "Tus autoras y autores aparecerán aquí" : "Tus sagas aparecerán aquí"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {filtered ? "Prueba con otro nombre o cambia el año." : kind === "author" ? "Termina un libro para empezar a construir tu mapa lector." : "Añade y termina libros que formen parte de una saga."}
      </p>
    </div>
  );
}

const STATE_LABEL: Record<SagaItem["state"], string> = {
  read: "Leído",
  reading: "Leyendo",
  paused: "En pausa",
  pending: "En tu biblioteca",
  abandoned: "Abandonado",
  wish: "En tu Wish List",
};

/** Balda de una saga: sus tomos en orden; los que aún no has leído, en sombra. */
function SagaShelf({ items }: { items: SagaItem[] }) {
  const scale = 0.78;
  const wood = "repeating-linear-gradient(92deg, rgba(0,0,0,0.10) 0px, rgba(0,0,0,0.10) 1px, transparent 1px, transparent 7px), linear-gradient(180deg, #4d2f1d 0%, #3a2214 70%, #2c190f 100%)";
  return (
    <div className="mt-3 overflow-hidden rounded-xl" style={{ background: "linear-gradient(180deg, #1d120c 0%, #24160e 100%)" }}>
      <div className="flex items-end gap-1 overflow-x-auto px-4 pb-0 pt-4" style={{ minHeight: 150, boxShadow: "inset 0 14px 18px -8px rgba(0,0,0,0.75)" }}>
        {items.map((item) => {
          const pages = item.book?.totalPages || 320;
          const w = spineWidth(pages, scale);
          const h = spineHeight(item.title, pages, scale);
          const read = item.state === "read";
          return (
            <div key={item.key} title={`${item.order !== null ? `#${item.order.toLocaleString("es-ES")} · ` : ""}${item.title} · ${STATE_LABEL[item.state]}`} className="relative shrink-0 transition-transform hover:-translate-y-1.5">
              <BookSpine title={item.title} author={item.book?.author} coverUrl={item.coverUrl} width={w} height={h} faded={!read} />
            </div>
          );
        })}
        <svg width="20" height="60" viewBox="0 0 20 60" className="shrink-0" aria-hidden><rect x="0" y="0" width="6" height="60" rx="2" fill="#b8954f" /><rect x="0" y="54" width="20" height="6" rx="2" fill="#b8954f" /></svg>
      </div>
      <div className="h-[12px]" style={{ backgroundImage: wood, boxShadow: "0 8px 14px rgba(0,0,0,0.5)" }} />
    </div>
  );
}

function DetailDialog({ selected, onClose }: { selected: { entry: Entry; kind: Kind } | null; onClose: () => void }) {
  const entry = selected?.entry;
  const isSaga = selected?.kind === "saga";

  const rows = !entry
    ? []
    : isSaga && entry.saga
    ? entry.saga.items
    : [...entry.books]
        .sort((a, b) => (b.endDate || "").localeCompare(a.endDate || ""))
        .map<SagaItem>((book) => ({ key: book.id, title: book.title, coverUrl: book.coverUrl, order: null, state: "read", book }));

  return (
    <Dialog open={!!selected} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto rounded-3xl">
        {entry && (
          <>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">{isSaga ? "Saga" : "Autora / autor"}</p>
            <DialogTitle className="pr-8 font-display text-3xl font-semibold">{entry.name}</DialogTitle>
            <DialogDescription className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              <span>{plural(entry.books.length, "libro terminado", "libros terminados")}</span>
              {entry.avgRating !== null && <span className="flex items-center gap-1">·<Star className="h-3.5 w-3.5 fill-primary text-primary" />{formatRating(entry.avgRating)} de media</span>}
              {entry.pages > 0 && <span>· {entry.pages.toLocaleString("es-ES")} páginas</span>}
            </DialogDescription>

            {isSaga && entry.saga && (
              <div className="mt-1 space-y-1.5">
                <div className="h-2 overflow-hidden rounded-full bg-muted/50">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${entry.saga.known ? (entry.saga.read / entry.saga.known) * 100 : 0}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">Llevas {entry.saga.read} de {entry.saga.known} libros que tienes registrados de esta saga.</p>
                <SagaShelf items={entry.saga.items} />
              </div>
            )}

            <div className="mt-3 space-y-2">
              {rows.map((item) => {
                const read = item.state === "read";
                return (
                  <div key={item.key} className={cn("flex items-center gap-3 rounded-2xl border border-border/40 bg-muted/20 p-2.5", !read && "opacity-60")}>
                    <BookCoverImage
                      src={item.coverUrl}
                      alt=""
                      title={item.title}
                      className="h-16 w-11 shrink-0 rounded-md object-cover shadow"
                      fallbackClassName="h-16 w-11 shrink-0 rounded-md bg-primary/15"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {isSaga && item.order !== null && <span className="mr-1.5 text-primary">#{item.order.toLocaleString("es-ES")}</span>}
                        {item.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        {read && item.book ? (
                          <>
                            {item.book.rating > 0 && <span className="flex items-center gap-1"><Star className="h-3 w-3 fill-primary text-primary" />{formatRating(item.book.rating)}</span>}
                            {item.book.endDate && <span>{formatMonth(item.book.endDate)}</span>}
                            {!isSaga && item.book.saga && <span className="truncate">· {item.book.saga}</span>}
                          </>
                        ) : (
                          <span className={cn(item.state === "wish" && "flex items-center gap-1 text-primary")}>
                            {item.state === "wish" && <Heart className="h-3 w-3 fill-primary" />}
                            {STATE_LABEL[item.state]}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AuthorsSagas() {
  const { books } = useBooksContext();
  const { items: wishItems } = useWishlist();
  const [search, setSearch] = useState("");
  const [year, setYear] = useState<string>("all");
  const [sort, setSort] = useState<SortMode>("count");
  const [selected, setSelected] = useState<{ entry: Entry; kind: Kind } | null>(null);

  const finishedAll = useMemo(() => books.filter((book) => book.status === "finished"), [books]);
  const years = useMemo(
    () => [...new Set(finishedAll.map(bookYear).filter((y): y is number => !!y))].sort((a, b) => b - a),
    [finishedAll],
  );
  const finished = useMemo(
    () => (year === "all" ? finishedAll : finishedAll.filter((book) => bookYear(book) === Number(year))),
    [finishedAll, year],
  );

  const summarize = (name: string, list: Book[]): Entry => {
    const rated = list.filter((book) => book.rating > 0);
    const lastRead = list.map((book) => book.endDate || "").filter(Boolean).sort().pop() || null;
    return {
      name,
      books: list,
      avgRating: rated.length ? rated.reduce((sum, book) => sum + book.rating, 0) / rated.length : null,
      pages: list.reduce((sum, book) => sum + (book.totalPages || 0), 0),
      lastRead,
    };
  };

  const authors = useMemo<Entry[]>(() => {
    // Agrupa sin distinguir mayúsculas ni espacios, pero muestra el nombre tal cual lo escribiste.
    const map = new Map<string, { name: string; books: Book[] }>();
    finished.forEach((book) => {
      splitAuthors(book.author || "").forEach((name) => {
        const key = norm(name);
        const group = map.get(key) || { name, books: [] };
        if (!group.books.includes(book)) group.books.push(book);
        map.set(key, group);
      });
    });
    return [...map.values()].map((group) => summarize(group.name, group.books));
     
  }, [finished]);

  const sagas = useMemo<Entry[]>(() => {
    const groups = new Map<string, { name: string; read: Book[] }>();
    finished.forEach((book) => {
      const name = book.saga?.trim();
      if (!book.hasSaga || !name) return;
      const key = norm(name);
      const group = groups.get(key) || { name, read: [] };
      group.read.push(book);
      groups.set(key, group);
    });

    return [...groups.entries()].map(([key, group]) => {
      // Progreso siempre con todos tus libros de la saga, sea cual sea el año elegido.
      const items = new Map<string, SagaItem>();
      books
        .filter((book) => book.hasSaga && book.saga && norm(book.saga) === key)
        .forEach((book) => {
          const state: SagaItem["state"] = book.status === "finished" ? "read" : book.status === "reading" ? "reading" : book.status === "paused" ? "paused" : book.status === "abandoned" ? "abandoned" : "pending";
          const titleKey = norm(book.title);
          const prev = items.get(titleKey);
          if (!prev || state === "read") {
            items.set(titleKey, { key: book.id, title: book.title, coverUrl: book.coverUrl, order: parseOrder(book.sagaOrder), state, book });
          }
        });
      wishItems
        .filter((wish) => wish.saga && norm(wish.saga) === key)
        .forEach((wish) => {
          const titleKey = norm(wish.title);
          if (!items.has(titleKey)) {
            items.set(titleKey, { key: `wish-${wish.id}`, title: wish.title, coverUrl: wish.coverUrl, order: parseOrder(wish.sagaOrder), state: "wish" });
          }
        });

      const list = [...items.values()].sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, "es"));
      const read = list.filter((item) => item.state === "read").length;
      const lastReadOrder = Math.max(-Infinity, ...list.filter((item) => item.state === "read" && item.order !== null).map((item) => item.order!));
      const after = list.find((item) => item.state === "wish" && item.order !== null && item.order > lastReadOrder);
      const nextWish = after || list.find((item) => item.state === "wish");

      return { ...summarize(group.name, group.read), saga: { items: list, read, known: list.length, nextWish, nextIsAfter: !!after } };
    });
     
  }, [finished, books, wishItems]);

  const sortEntries = (list: Entry[]) =>
    [...list].sort((a, b) => {
      if (sort === "alpha") return a.name.localeCompare(b.name, "es");
      if (sort === "rating") return (b.avgRating ?? -1) - (a.avgRating ?? -1) || b.books.length - a.books.length;
      return b.books.length - a.books.length || a.name.localeCompare(b.name, "es");
    });

  const query = norm(search);
  const matches = (entry: Entry) =>
    !query || norm(`${entry.name} ${entry.books.map((book) => book.title).join(" ")}`).includes(query);
  const visibleAuthors = sortEntries(authors.filter(matches));
  const visibleSagas = sortEntries(sagas.filter(matches));

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={270}
        icon={Sparkles}
        eyebrow="Tu mapa literario"
        title="Autores y Sagas"
        description="Las voces que vuelves a buscar y los universos en los que te gusta quedarte."
        actions={
          <div className="grid grid-cols-2 gap-5 rounded-2xl border border-border/45 bg-background/40 px-5 py-3 text-right">
            <div><p className="font-display text-2xl font-semibold">{authors.length}</p><p className="text-xs text-muted-foreground">autores</p></div>
            <div><p className="font-display text-2xl font-semibold text-primary">{sagas.length}</p><p className="text-xs text-muted-foreground">sagas</p></div>
          </div>
        }
      >
        <div className="flex flex-wrap gap-3">
          <label className="flex h-11 w-full max-w-2xl items-center gap-3 sm:w-auto sm:min-w-[240px] sm:flex-1 rounded-2xl border border-border/50 bg-background/60 px-4 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" placeholder="Busca una autora, un autor, una saga o un título" aria-label="Buscar en autores y sagas" />
            {search && <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-primary hover:underline">Limpiar</button>}
          </label>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger aria-label="Año" className="h-11 flex-1 rounded-2xl border-border/50 bg-background/60 sm:w-36 sm:flex-none"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as SortMode)}>
            <SelectTrigger aria-label="Ordenar" className="h-11 flex-1 rounded-2xl border-border/50 bg-background/60 sm:w-44 sm:flex-none"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="count">Más leídos</SelectItem>
              <SelectItem value="rating">Mejor valorados</SelectItem>
              <SelectItem value="alpha">De la A a la Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </PageHeader>

      <Tabs defaultValue="authors" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-border/40 bg-card p-1">
          <TabsTrigger value="authors" className="gap-2 rounded-xl"><UsersRound className="h-4 w-4" />Autores</TabsTrigger>
          <TabsTrigger value="sagas" className="gap-2 rounded-xl"><LibraryBig className="h-4 w-4" />Sagas</TabsTrigger>
        </TabsList>

        <TabsContent value="authors" className="mt-6">
          {visibleAuthors.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleAuthors.map((entry) => <EntryCard key={entry.name} entry={entry} kind="author" onOpen={() => setSelected({ entry, kind: "author" })} />)}
            </div>
          ) : <EmptyState kind="author" filtered={!!query || year !== "all"} />}
        </TabsContent>

        <TabsContent value="sagas" className="mt-6">
          {visibleSagas.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleSagas.map((entry) => <EntryCard key={entry.name} entry={entry} kind="saga" onOpen={() => setSelected({ entry, kind: "saga" })} />)}
            </div>
          ) : <EmptyState kind="saga" filtered={!!query || year !== "all"} />}
        </TabsContent>
      </Tabs>

      <DetailDialog selected={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
