import { useState } from "react";
import { cn } from "@/lib/utils";
import { smallCover } from "@/lib/cover";

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Colores de tela/cartoné para los lomos sin portada: tonos de libro, apagados. */
const SPINE_COLORS = [
  ["#5b1f2a", "#f3d9c4"], ["#1f3a4d", "#d8e6ef"], ["#2f4a36", "#e3eedb"], ["#6b4a1c", "#f5e6c8"],
  ["#3b2a4f", "#e7dcf2"], ["#7a2e22", "#f6dccf"], ["#20444a", "#d5ecec"], ["#4a4a52", "#ececf0"],
  ["#8a6a2f", "#2a1d0c"], ["#c9bfa8", "#3a2f22"], ["#1d2633", "#c9d6e6"], ["#5e3a5a", "#f1dceb"],
];

/** Grosor del lomo según las páginas: un libro de 800 páginas abulta más que uno de 200. */
export function spineWidth(pages: number, scale = 1): number {
  const p = pages || 320;
  return Math.round(Math.max(18, Math.min(58, 12 + p / 16)) * scale);
}

/** Altura algo distinta para cada libro (siempre la misma para el mismo título), como en una balda de verdad. */
export function spineHeight(title: string, pages: number, scale = 1): number {
  const base = 126 + (hash(title) % 26) + (pages > 600 ? 6 : 0);
  return Math.round(base * scale);
}

/**
 * Lomo de un libro. Si tiene portada, el lomo se «pinta» con una franja de su portada
 * (así cada libro conserva sus colores); si no, con un color de cartoné.
 */
export function BookSpine({
  title, author, coverUrl, width, height, faded = false, className,
}: { title: string; author?: string; coverUrl?: string; width: number; height: number; faded?: boolean; className?: string }) {
  const [attempt, setAttempt] = useState(0);
  const light = smallCover(coverUrl);
  const useCover = coverUrl && attempt < 2;
  const [bg, fg] = SPINE_COLORS[hash(title) % SPINE_COLORS.length];
  const bands = hash(author || title) % 3;
  const surname = (author || "").split(/[,&]/)[0].trim().split(/\s+/).pop() || "";

  return (
    <div
      className={cn("relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[2px] py-2", faded && "opacity-35 grayscale-[70%]", className)}
      style={{ width, height, backgroundColor: bg, boxShadow: "1px 3px 8px rgba(0,0,0,0.5)" }}
    >
      {useCover && (
        <>
          {/* Franja central de la portada, ampliada a lo alto del lomo */}
          <img src={attempt === 0 ? light : coverUrl} alt="" aria-hidden draggable={false} loading="lazy" decoding="async" onError={() => setAttempt((a) => (a === 0 && light !== coverUrl ? 1 : 2))}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${30 + (hash(title) % 40)}% 50%`, filter: "saturate(1.1) brightness(0.9)" }} />
          {/* Banda oscura detrás del título para que se lea */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ width: Math.max(12, width - 8), background: "linear-gradient(90deg, transparent, rgba(0,0,0,0.5) 25%, rgba(0,0,0,0.5) 75%, transparent)" }} />
        </>
      )}
      {/* Curvatura del lomo: luz en el centro, sombra en los cantos */}
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(255,255,255,0.12) 32%, rgba(255,255,255,0.05) 60%, rgba(0,0,0,0.45) 100%)" }} />

      {!useCover && bands > 0 && <div className="relative h-[3px] w-full" style={{ background: "rgba(216,180,106,0.75)" }} />}
      <span
        className="relative min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap px-0.5 py-1.5 font-display font-semibold leading-none"
        style={{ writingMode: "vertical-rl", color: useCover ? "#fff" : fg, fontSize: width < 24 ? 9 : 11, maxHeight: height - 34, textShadow: useCover ? "0 1px 2px rgba(0,0,0,0.9)" : undefined }}
      >
        {title}
      </span>
      {!useCover && bands > 1 && <div className="relative h-[3px] w-full" style={{ background: "rgba(216,180,106,0.75)" }} />}
      <span className="relative mt-1 text-[8px] font-bold uppercase" style={{ color: useCover ? "#fff" : fg, opacity: 0.85, textShadow: useCover ? "0 1px 2px rgba(0,0,0,0.9)" : undefined }}>
        {surname.slice(0, width < 24 ? 3 : 5)}
      </span>
    </div>
  );
}
