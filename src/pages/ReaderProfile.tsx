import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Heart, Lock, Quote, Sparkles, UserRound } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ReaderAvatar } from "@/components/ReaderAvatar";
import { FollowButton } from "@/components/FollowButton";
import { BookCoverImage } from "@/components/BookCoverImage";
import { StarRating } from "@/components/RatingStars";
import { RichNotesDisplay } from "@/components/RichNotesEditor";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useBooksContext } from "@/components/BooksContext";
import { useWishlist } from "@/hooks/useWishlist";
import { getReader, getReaderBooks, type ReaderBook, type ReaderDetail } from "@/hooks/useReaders";
import { formatRating } from "@/lib/rating";
import { cn } from "@/lib/utils";

/** Título normalizado para comparar libros entre dos personas (sin tildes, mayúsculas ni signos). */
const titleKey = (title: string) =>
  title.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();

const fmtDate = (d: string | null) =>
  d ? new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";

export default function ReaderProfile() {
  const { username = "" } = useParams();
  const { user } = useAuth();
  const [reader, setReader] = useState<ReaderDetail | null | undefined>(undefined);
  const [books, setBooks] = useState<ReaderBook[]>([]);
  const [year, setYear] = useState<number | "all">("all");
  const [onlyReviews, setOnlyReviews] = useState(false);
  const [open, setOpen] = useState<ReaderBook | null>(null);
  const [onlyCommon, setOnlyCommon] = useState(false);
  const { books: myBooks } = useBooksContext();
  const { items: myWish } = useWishlist();

  useEffect(() => {
    let cancelled = false;
    setReader(undefined);
    setBooks([]);
    getReader(username)
      .then(async (r) => {
        if (cancelled) return;
        setReader(r);
        if (r && (r.isSelf || r.followStatus === "accepted")) {
          const list = await getReaderBooks(r.userId);
          if (!cancelled) setBooks(list);
        }
      })
      .catch(() => { if (!cancelled) setReader(null); });
    return () => { cancelled = true; };
  }, [username]);

  const years = useMemo(
    () => [...new Set(books.map((b) => b.endDate?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse().map(Number),
    [books]
  );
  // Lo que tenéis en común: libros que habéis terminado las dos personas y los de tu Wish List que ya ha leído.
  const myFinished = useMemo(() => {
    const map = new Map<string, number>();
    myBooks.filter((b) => b.status === "finished").forEach((b) => map.set(titleKey(b.title), b.rating || 0));
    return map;
  }, [myBooks]);
  const common = useMemo(() => books.filter((b) => myFinished.has(titleKey(b.title))), [books, myFinished]);
  const commonIds = useMemo(() => new Set(common.map((b) => b.id)), [common]);
  const fromWish = useMemo(() => {
    const wish = new Set(myWish.map((w) => titleKey(w.title)));
    return books.filter((b) => wish.has(titleKey(b.title)) && !myFinished.has(titleKey(b.title)));
  }, [books, myWish, myFinished]);
  const ratingMatch = useMemo(() => {
    const both = common.filter((b) => b.rating > 0 && (myFinished.get(titleKey(b.title)) || 0) > 0);
    if (both.length < 3) return null;
    const diff = both.reduce((sum, b) => sum + Math.abs(b.rating - (myFinished.get(titleKey(b.title)) || 0)), 0) / both.length;
    const text = diff <= 0.5 ? "Coincidís mucho en las notas" : diff <= 1 ? "Coincidís bastante en las notas" : "Puntuáis bastante distinto";
    return { text, diff };
  }, [common, myFinished]);

  const shown = books.filter((b) => (year === "all" || b.endDate?.startsWith(String(year))) && (!onlyReviews || b.review) && (!onlyCommon || commonIds.has(b.id)));
  const canSee = !!reader && (reader.isSelf || reader.followStatus === "accepted");
  const reviewsCount = books.filter((b) => b.review).length;

  if (reader === undefined) return <div className="py-24 text-center text-sm text-muted-foreground">Cargando…</div>;

  if (reader === null) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-24 text-center">
        <UserRound className="mx-auto h-10 w-10 text-muted-foreground/50" />
        <p className="font-display text-2xl font-semibold">No encontramos a @{username}</p>
        <Link to="/perfil" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"><ArrowLeft className="h-4 w-4" />Volver a mi perfil</Link>
      </div>
    );
  }

  const name = reader.displayName || `@${reader.username}`;

  return (
    <div className="space-y-8 pb-8">
      <Link to="/perfil" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Mi perfil</Link>
      <PageHeader
        hue={95}
        compact
        icon={UserRound}
        eyebrow={`@${reader.username}`}
        title={
          <span className="flex items-center gap-4">
            <ReaderAvatar src={reader.avatarUrl} name={name} className="h-12 w-12 text-lg sm:h-14 sm:w-14" />
            <span className="min-w-0 break-words">{name}</span>
          </span>
        }
        description={reader.motto ? <span className="inline-flex items-start gap-2 italic"><Quote className="mt-1 h-3.5 w-3.5 shrink-0 text-primary" />{reader.motto}</span> : undefined}
        actions={!reader.isSelf && user ? (
          <FollowButton myId={user.id} targetId={reader.userId} name={name} status={reader.followStatus}
            onChange={(s) => { setReader({ ...reader, followStatus: s }); if (s !== "accepted") setBooks([]); }} />
        ) : reader.isSelf ? <span className="rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-xs text-muted-foreground">Así te ven quienes te siguen</span> : undefined}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border/40 pt-3 text-sm">
          <Stat value={reader.booksCount} label={reader.booksCount === 1 ? "libro leído" : "libros leídos"} />
          <Stat value={reader.followersCount} label={reader.followersCount === 1 ? "seguidor" : "seguidores"} />
          <Stat value={reader.followingCount} label="siguiendo" />
          {!reader.isSelf && reader.followsMe === "accepted" && <span className="rounded-full bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground">Te sigue</span>}
        </div>
      </PageHeader>

      {!canSee ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-border/60 px-6 py-12 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="mt-3 font-display text-xl font-semibold">
            {reader.followStatus === "pending" ? "Solicitud enviada" : `Las lecturas de ${name} son privadas`}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {reader.followStatus === "pending"
              ? `Cuando ${name} la acepte, aquí verás sus libros leídos y sus reseñas.`
              : `Pulsa «Seguir» y, cuando acepte, verás sus libros leídos y sus reseñas.`}
          </p>
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border/60 px-6 py-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="mt-3 text-sm text-muted-foreground">{reader.isSelf ? "Aún no has terminado ningún libro." : `${name} aún no ha terminado ningún libro.`}</p>
        </div>
      ) : (
        <section className="space-y-5">
          {!reader.isSelf && (common.length > 0 || fromWish.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {common.length > 0 && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Heart className="h-4 w-4 text-primary" />{common.length === 1 ? "1 libro en común" : `${common.length} libros en común`}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {ratingMatch ? `${ratingMatch.text} (os separan ${ratingMatch.diff.toLocaleString("es-ES", { maximumFractionDigits: 1 })} ★ de media).` : `Los habéis terminado ${name} y tú.`}
                  </p>
                  <CoverStrip items={common} onOpen={setOpen} caption={(b) => {
                    const mine = myFinished.get(titleKey(b.title)) || 0;
                    if (!mine && !b.rating) return null;
                    return (
                      <>
                        <span className="block truncate">Tú: {mine ? `${formatRating(mine)} ★` : "–"}</span>
                        <span className="block truncate">{name.split(" ")[0]}: {b.rating ? `${formatRating(b.rating)} ★` : "–"}</span>
                      </>
                    );
                  }} />
                </div>
              )}
              {fromWish.length > 0 && (
                <div className="rounded-2xl border border-border/40 bg-card p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />Ha leído {fromWish.length} de tu Wish List</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Mira qué le parecieron antes de empezarlos.</p>
                  <CoverStrip items={fromWish} onOpen={setOpen} caption={(b) => (b.rating ? `${formatRating(b.rating)} ★` : null)} />
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={year === "all"} onClick={() => setYear("all")}>Todos · {books.length}</Chip>
            {years.map((y) => <Chip key={y} active={year === y} onClick={() => setYear(y)}>{y}</Chip>)}
            {!reader.isSelf && common.length > 0 && <Chip active={onlyCommon} onClick={() => setOnlyCommon((v) => !v)}>En común · {common.length}</Chip>}
            {reviewsCount > 0 && (
              <Chip active={onlyReviews} onClick={() => setOnlyReviews((v) => !v)} className="sm:ml-auto">Con reseña · {reviewsCount}</Chip>
            )}
          </div>
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
            {shown.map((b) => (
              <button key={b.id} type="button" onClick={() => setOpen(b)} className="group text-left">
                <div className="relative">
                  <BookCoverImage src={b.coverUrl} alt={b.title} title={b.title}
                    className="aspect-[2/3] w-full rounded-lg object-cover shadow-lg ring-1 ring-black/20 transition-transform group-hover:-translate-y-1"
                    fallbackClassName="aspect-[2/3] w-full rounded-lg" />
                  {b.review && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground shadow" title="Tiene reseña"><Quote className="h-2.5 w-2.5" /></span>}
                </div>
                <p className="mt-1.5 line-clamp-2 font-display text-xs font-semibold leading-tight sm:text-sm">{b.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{b.author}</p>
                {b.rating > 0 && <StarRating rating={b.rating} sizeClassName="h-3 w-3" className="mt-1" filledClassName="text-primary fill-primary" />}
              </button>
            ))}
          </div>
        </section>
      )}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          {open && (
            <div className="space-y-5">
              <div className="flex gap-4">
                <BookCoverImage src={open.coverUrl} alt={open.title} title={open.title} className="h-40 w-[106px] shrink-0 rounded-xl object-cover shadow-lg" fallbackClassName="h-40 w-[106px] shrink-0 rounded-xl" />
                <div className="min-w-0 space-y-1.5">
                  <DialogTitle className="font-display text-2xl leading-tight">{open.title}</DialogTitle>
                  <p className="text-sm text-muted-foreground">{open.author}</p>
                  {open.saga && <p className="text-xs text-muted-foreground">{open.saga}{open.sagaOrder ? ` · #${open.sagaOrder}` : ""}</p>}
                  {open.genre && <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">{open.genre}</span>}
                  {open.rating > 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <StarRating rating={open.rating} sizeClassName="h-4 w-4" filledClassName="text-primary fill-primary" />
                      <span className="text-sm font-semibold">{formatRating(open.rating)}</span>
                    </div>
                  )}
                  {open.endDate && <p className="text-xs text-muted-foreground">Terminado el {fmtDate(open.endDate)}</p>}
                  {!reader.isSelf && myFinished.has(titleKey(open.title)) && (
                    <p className="text-xs font-medium text-primary">También lo leíste tú{(myFinished.get(titleKey(open.title)) || 0) > 0 ? ` · tu nota: ${formatRating(myFinished.get(titleKey(open.title)) || 0)} ★` : ""}</p>
                  )}
                </div>
              </div>
              {open.review ? (
                <figure className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <blockquote className="font-display text-[15px] italic leading-relaxed text-foreground/90"><RichNotesDisplay text={open.review} /></blockquote>
                  <figcaption className="mt-2 text-right text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Reseña de {name}</figcaption>
                </figure>
              ) : (
                <p className="text-sm text-muted-foreground">{reader.isSelf ? "Sin reseña (o la tienes como privada)." : "Sin reseña."}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Fila de portadas pequeñas que se desliza en horizontal. */
function CoverStrip({ items, onOpen, caption }: { items: ReaderBook[]; onOpen: (b: ReaderBook) => void; caption: (b: ReaderBook) => React.ReactNode }) {
  return (
    <div className="-mx-1 mt-3 flex gap-2.5 overflow-x-auto px-1 pb-1">
      {items.map((b) => (
        <button key={b.id} type="button" onClick={() => onOpen(b)} title={b.title} className="w-16 shrink-0 text-left">
          <BookCoverImage src={b.coverUrl} alt={b.title} title={b.title} className="aspect-[2/3] w-16 rounded-md object-cover shadow ring-1 ring-black/20 transition-transform hover:-translate-y-0.5" fallbackClassName="aspect-[2/3] w-16 rounded-md" />
          {caption(b) && <p className="mt-1 truncate text-[10px] leading-tight text-muted-foreground">{caption(b)}</p>}
        </button>
      ))}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <p className="text-muted-foreground">
      <span className="font-display text-lg font-semibold text-foreground">{value.toLocaleString("es-ES")}</span> {label}
    </p>
  );
}

function Chip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("h-8 rounded-full border px-3 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border/50 bg-card text-muted-foreground hover:text-foreground", className)}>
      {children}
    </button>
  );
}
