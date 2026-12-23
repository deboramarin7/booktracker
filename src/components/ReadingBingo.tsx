import {
  BookMarked, BookOpen, BrickWall, CalendarDays, Castle, Coffee, Copy, HandCoins, Headphones, Hourglass, Lightbulb, Ruler, Snowflake, Sprout, Sun, Check, Feather, Flag, Repeat, Grid3x3, Heart, Layers, Mountain, PenLine, RotateCcw, Search, Star, Tablet, UserPlus, WandSparkles, Zap,
} from "lucide-react";
import type { BingoSquare, BingoSquareId } from "@/lib/bingo";
import { cn } from "@/lib/utils";
import { smallCover } from "@/lib/cover";

const ICONS: Record<BingoSquareId, typeof Star> = {
  big: Mountain, short: Feather, first: Flag, deep: Layers, standalone: BookMarked, reread: RotateCcw, paper: BookOpen, digital: Tablet,
  five: Star, fast: Zap, newvoice: UserPlus, fantasy: WandSparkles, romance: Heart, mystery: Search, review: PenLine, again: Repeat,
  brick: BrickWall, medium: Ruler, second: Copy, slow: Hourglass, weekend: CalendarDays, summer: Sun, winter: Snowflake, yearfirst: Sprout,
  historical: Castle, nonfiction: Lightbulb, contemporary: Coffee, audio: Headphones, free: HandCoins,
};

/** Cartón de bingo lector: 4×4 casillas que se marcan solas, con la portada del libro que la cumplió. */
export function ReadingBingo({ year, squares, marked, lines, inLine, full }: {
  year: number; squares: BingoSquare[]; marked: number; lines: number; inLine: Set<number>; full: boolean;
}) {
  return (
    <section className="rounded-3xl border border-primary/20 bg-card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Grid3x3 className="h-5 w-5" /></span>
          <div>
            <h2 className="font-display text-xl font-semibold">Bingo lector {year}</h2>
            <p className="text-xs text-muted-foreground">Se marcan solas al terminar libros, y cada libro vale para una casilla. Haz línea… ¡o cartón!</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-full bg-muted/50 px-3 py-1"><strong>{marked}</strong> de 16</span>
          <span className={cn("rounded-full px-3 py-1 font-semibold", lines > 0 ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground")}>
            {full ? "¡Bingo!" : `${lines} ${lines === 1 ? "línea" : "líneas"}`}
          </span>
        </div>
      </div>

      <div className="mx-auto grid max-w-md grid-cols-4 gap-2">
        {squares.map((sq, i) => {
          const Icon = ICONS[sq.id];
          const line = inLine.has(i);
          return (
            <div
              key={sq.id}
              title={sq.book ? `${sq.label}: ${sq.book.title}` : `${sq.label} · ${sq.hint}`}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border text-center sm:rounded-2xl",
                sq.book ? (line ? "border-primary ring-2 ring-primary/60" : "border-primary/40") : "border-dashed border-border/60 bg-muted/15",
              )}
            >
              {sq.book ? (
                <>
                  {sq.book.coverUrl
                    ? <img src={smallCover(sq.book.coverUrl)} onError={(e) => { if (sq.book?.coverUrl && e.currentTarget.src !== sq.book.coverUrl) e.currentTarget.src = sq.book.coverUrl; }} loading="lazy" decoding="async" alt="" className="absolute inset-0 h-full w-full object-cover" />
                    : <div className="absolute inset-0 bg-primary/25" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
                  <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground shadow sm:h-6 sm:w-6"><Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /></span>
                  <div className="absolute inset-x-0 bottom-0 p-1.5 sm:p-2">
                    <p lang="es" className="hyphens-auto break-words text-[10px] font-bold leading-tight text-white sm:text-xs">{sq.label}</p>
                    <p className="hidden truncate text-[10px] text-white/75 sm:block">{sq.book.title}</p>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 p-1.5 sm:gap-1.5 sm:p-2">
                  <Icon className="h-4 w-4 text-primary/70 sm:h-6 sm:w-6" />
                  <p lang="es" className="hyphens-auto break-words text-[10px] font-semibold leading-tight sm:text-xs">{sq.label}</p>
                  <p className="hidden text-[10px] leading-tight text-muted-foreground sm:block">{sq.hint}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
