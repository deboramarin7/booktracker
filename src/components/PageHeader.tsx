import type { CSSProperties, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Icono pequeño del rótulo superior. */
  icon: ElementType;
  /** Rótulo superior en mayúsculas, p. ej. "Tu rincón lector". */
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  /** Botones, selectores o cifras que van a la derecha del título. */
  actions?: ReactNode;
  /** Contenido que va debajo, dentro de la misma tarjeta (buscador, cifras...). */
  children?: ReactNode;
  /** Tono (0-360) propio de la página: tiñe solo esta caja. Sin él, usa el color del tema. */
  hue?: number;
}

/**
 * Cabecera común de todas las páginas: misma tarjeta, rótulo, título y sitio
 * para las acciones. Cada página tiene su color (hue), que solo cambia
 * --primary dentro de esta caja; el resto de la página sigue con el del tema.
 */
export function PageHeader({ icon: Icon, eyebrow, title, description, actions, children, hue }: PageHeaderProps) {
  return (
    <section
      className={cn("relative overflow-clip rounded-3xl border border-primary/20 bg-card px-5 py-7 shadow-[0_18px_70px_rgba(0,0,0,0.18)] sm:p-8", hue !== undefined && "page-accent")}
      style={hue !== undefined ? ({ "--page-hue": hue } as CSSProperties) : undefined}
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
      <div className="relative">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0 max-w-2xl xl:flex-1">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <Icon className="h-3.5 w-3.5" /> {eyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h2>
            {description && (
              <div className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">{description}</div>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 xl:justify-end">{actions}</div>}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
