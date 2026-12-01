import type { ReactNode } from "react";
import { BookCoverImage } from "@/components/BookCoverImage";
import { cn } from "@/lib/utils";

/** Bloque con título para los formularios de libro (añadir y editar). */
export function FormSection({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border/35 bg-muted/[0.16] p-4 sm:p-5", className)}>
      <div className="mb-4">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * Cabecera con la portada del libro, como en su ficha: la portada difuminada
 * de fondo y, encima, la portada, el título, el autor y la saga.
 */
export function CoverHero({ coverUrl, title, author, saga, sagaOrder, eyebrow, empty, children }: {
  coverUrl?: string;
  title?: string;
  author?: string;
  saga?: string;
  sagaOrder?: string;
  eyebrow: string;
  empty: ReactNode;
  children?: ReactNode;
}) {
  const hasBook = Boolean(title?.trim() || coverUrl);
  return (
    <div className="relative overflow-hidden border-b border-border/35 px-5 pb-5 pt-6 sm:px-7">
      {coverUrl && (
        <img src={coverUrl} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70 blur-2xl saturate-150" style={{ transform: "scale(1.4)" }} />
      )}
      <div className={cn("pointer-events-none absolute inset-0", coverUrl ? "bg-gradient-to-b from-black/10 via-black/40 to-background" : "bg-gradient-to-br from-primary/[0.13] via-background to-background")} aria-hidden />
      <div className="relative flex items-end gap-4 pr-8">
        <BookCoverImage
          src={coverUrl}
          alt={title || "Portada"}
          title={title || "Portada"}
          className="h-32 w-[86px] shrink-0 rounded-lg object-cover shadow-[0_14px_32px_rgba(0,0,0,0.5)] ring-1 ring-white/10"
          fallbackClassName="h-32 w-[86px] shrink-0 rounded-lg border border-dashed border-primary/40 bg-primary/10"
          iconClassName="h-7 w-7"
        />
        <div className="min-w-0 flex-1 pb-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
          {hasBook ? (
            <>
              <p className="mt-1 line-clamp-2 font-display text-xl font-semibold leading-tight drop-shadow">{title || "Sin título"}</p>
              {author && <p className="mt-0.5 truncate text-sm text-foreground/75">{author}</p>}
              {saga && <p className="mt-0.5 truncate text-xs font-semibold text-primary">{saga}{sagaOrder ? ` #${sagaOrder}` : ""}</p>}
            </>
          ) : (
            <div className="mt-1 text-sm text-muted-foreground">{empty}</div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

/** Botones grandes para elegir el estado de la lectura. */
export function StatusPicker<T extends string>({ value, onChange, options }: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; title: string; description?: string }[];
}) {
  return (
    <div className={cn("grid gap-2", options.length > 3 ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-3")}>
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "rounded-2xl border p-3 text-left transition-all",
              active ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20" : "border-border/45 bg-card hover:border-primary/45 hover:bg-primary/[0.05]",
            )}
          >
            <span className="block font-display text-sm font-semibold">{option.title}</span>
            {option.description && <span className={cn("mt-1 block text-[11px] leading-snug", active ? "text-primary-foreground/80" : "text-muted-foreground")}>{option.description}</span>}
          </button>
        );
      })}
    </div>
  );
}
