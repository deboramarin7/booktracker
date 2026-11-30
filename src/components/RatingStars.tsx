import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Redondea a un decimal y limita a 0–5. */
export function normalizeRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(5, Math.max(0, Math.round(value * 10) / 10));
}

/** "4" → "4", "4.3" → "4,3" (formato español). */
export function formatRating(rating: number): string {
  return normalizeRating(rating).toLocaleString("es-ES", { maximumFractionDigits: 1 });
}

/** Admite "4,3" y "4.3". Devuelve null si no es un número. */
export function parseRating(text: string): number | null {
  const cleaned = text.trim().replace(",", ".");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? normalizeRating(n) : null;
}

interface StarRatingProps {
  rating: number;
  /** Clases de tamaño de cada estrella, p. ej. "h-4 w-4". */
  sizeClassName?: string;
  /** Clases de la parte rellena, p. ej. "text-accent fill-accent". */
  filledClassName?: string;
  /** Clases de la estrella vacía. */
  emptyClassName?: string;
  className?: string;
}

/** Cinco estrellas de sólo lectura, con la última rellena en proporción (4,3 → 4 estrellas y un 30 %). */
export function StarRating({
  rating,
  sizeClassName = "h-4 w-4",
  filledClassName = "text-accent fill-accent",
  emptyClassName = "text-muted-foreground/20",
  className,
}: StarRatingProps) {
  const value = normalizeRating(rating);
  return (
    <div className={cn("flex gap-0.5", className)} role="img" aria-label={`${formatRating(value)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.min(1, Math.max(0, value - (i - 1)));
        return (
          <span key={i} className={cn("relative inline-block shrink-0", sizeClassName)}>
            <Star className={cn("absolute inset-0", sizeClassName, emptyClassName)} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn(sizeClassName, filledClassName)} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

interface RatingInputProps {
  value: number;
  onChange: (value: number) => void;
  sizeClassName?: string;
  filledClassName?: string;
  emptyClassName?: string;
  /** Texto cuando no hay valoración. */
  emptyLabel?: string;
}

/**
 * Selector de valoración: clic en una estrella para un número entero, y una
 * casilla para afinar con un decimal (4,3). Pulsar otra vez la misma estrella
 * entera la quita.
 */
export function RatingInput({
  value,
  onChange,
  sizeClassName = "h-7 w-7",
  filledClassName = "text-amber-400 fill-amber-400",
  emptyClassName = "text-muted-foreground/30",
  emptyLabel = "Sin valorar",
}: RatingInputProps) {
  const [text, setText] = useState(value > 0 ? formatRating(value) : "");

  // Si el valor cambia desde fuera (clic en estrella, abrir otro libro), refrescar la casilla.
  useEffect(() => {
    const parsed = parseRating(text);
    if ((parsed ?? 0) !== normalizeRating(value)) setText(value > 0 ? formatRating(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleText = (raw: string) => {
    if (!/^\d?([.,]\d?)?$/.test(raw)) return; // sólo "4", "4,", "4,3"
    setText(raw);
    const parsed = parseRating(raw);
    onChange(parsed ?? 0);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.min(1, Math.max(0, normalizeRating(value) - (i - 1)));
          return (
            <button
              key={i}
              type="button"
              onClick={() => onChange(normalizeRating(value) === i ? 0 : i)}
              aria-label={`${i} estrellas`}
              className="rounded-md p-0.5 transition-transform hover:scale-110"
            >
              <span className={cn("relative block", sizeClassName)}>
                <Star className={cn("absolute inset-0", sizeClassName, emptyClassName)} />
                {fill > 0 && (
                  <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                    <Star className={cn(sizeClassName, filledClassName)} />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1">
        <input
          type="text"
          inputMode="decimal"
          value={text}
          onChange={(e) => handleText(e.target.value)}
          onBlur={() => setText(value > 0 ? formatRating(value) : "")}
          placeholder="0,0"
          aria-label="Valoración con decimal (0 a 5)"
          className="h-8 w-14 rounded-md border border-border/50 bg-background/50 px-2 text-center text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <span className="text-xs text-muted-foreground">{value > 0 ? "/ 5" : emptyLabel}</span>
      </div>
    </div>
  );
}
