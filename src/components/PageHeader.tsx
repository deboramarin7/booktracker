import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LightString, Snowfall, useChristmasDecor } from "@/components/ChristmasDecor";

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
  /** Tono (0-360) propio de la página: ilumina el fondo de esta caja. */
  hue?: number;
  /** Versión más baja: menos relleno y título más pequeño. */
  compact?: boolean;
  /** Columna a la derecha del título (en pantallas grandes); las acciones pasan debajo de la descripción. */
  aside?: ReactNode;
}

/**
 * Cabecera común de todas las páginas: misma tarjeta, rótulo, título y sitio
 * para las acciones. Cada página tiene su color (hue), que solo ilumina
 * el fondo de esta caja; botones y cifras siguen con el color del tema.
 */
export function PageHeader({ icon: Icon, eyebrow, title, description, actions, children, hue, compact, aside }: PageHeaderProps) {
  const xmas = useChristmasDecor();
  return (
    <section
      className={cn("relative overflow-clip rounded-3xl border border-primary/20 bg-card shadow-[0_18px_70px_rgba(0,0,0,0.18)]", compact ? "px-5 py-4 sm:px-6" : "px-5 py-5 sm:px-7 sm:py-6")}
      style={hue !== undefined ? { borderColor: `hsl(${hue} 70% 55% / 0.3)` } : undefined}
    >
      {hue !== undefined ? (
        <>
          {/* Brillo del color de la página, como en las tarjetas de Logros. */}
          <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(135deg, hsl(${hue} 75% 55% / 0.16) 0%, hsl(${hue} 75% 55% / 0.05) 45%, transparent 75%)` }} aria-hidden="true" />
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-30 blur-3xl" style={{ backgroundColor: `hsl(${hue} 75% 55%)` }} aria-hidden="true" />
        </>
      ) : (
        <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
      )}
      {xmas.active && (
        <>
          {/* Navidad (del 1 de diciembre al 6 de enero): guirnalda de luces y unos copos. */}
          <LightString count={22} className="top-0 z-[1] opacity-90" />
          <Snowfall flakes={12} short />
        </>
      )}
      <div className="relative">
        <div className={cn("flex flex-col gap-4", aside ? "lg:flex-row lg:items-start lg:justify-between lg:gap-8" : "xl:flex-row xl:items-end xl:justify-between")}>
          <div className={cn("min-w-0 max-w-2xl", aside ? "lg:flex-1" : "xl:flex-1")}>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <Icon className="h-3.5 w-3.5" /> {eyebrow}
            </p>
            <h2 className={cn("font-display font-semibold tracking-tight", compact ? "mt-1.5 text-2xl sm:text-3xl" : "mt-2 text-3xl sm:text-4xl")}>{title}</h2>
            {description && (
              <div className={cn("max-w-xl text-sm leading-6 text-muted-foreground", compact ? "mt-1.5" : "mt-2")}>{description}</div>
            )}
            {aside && actions && <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {!aside && actions && <div className="flex flex-wrap items-center gap-2 xl:justify-end">{actions}</div>}
          {aside && <div className="w-full shrink-0 lg:w-[300px]">{aside}</div>}
        </div>
        {children && <div className={compact ? "mt-3" : "mt-4"}>{children}</div>}
      </div>
    </section>
  );
}
