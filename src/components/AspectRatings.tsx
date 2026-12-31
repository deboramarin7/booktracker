import { useState } from "react";
import { ChevronDown, Star, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { ASPECTS, cleanAspects, hasAspects, type AspectKey, type AspectRatings } from "@/lib/aspects";

function Stars({ value, onChange, size = "h-5 w-5", label }: { value: number; onChange?: (v: number) => void; size?: string; label: string }) {
  return (
    <div className="flex items-center gap-0.5" role={onChange ? undefined : "img"} aria-label={onChange ? undefined : `${label}: ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const star = <Star className={cn(size, i <= value ? "fill-primary text-primary" : "text-muted-foreground/30")} />;
        return onChange ? (
          <button key={i} type="button" aria-label={`${label}: ${i} ${i === 1 ? "estrella" : "estrellas"}`} onClick={() => onChange(value === i ? 0 : i)} className="rounded p-0.5 transition-transform hover:scale-110">
            {star}
          </button>
        ) : <span key={i}>{star}</span>;
      })}
    </div>
  );
}

/** Selector plegable: «Valorar por aspectos (opcional)». */
export function AspectRatingsInput({ value, onChange, defaultOpen }: { value: AspectRatings; onChange: (v: AspectRatings) => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? hasAspects(value));
  const clean = cleanAspects(value);
  const set = (key: AspectKey, n: number) => {
    const next = { ...clean };
    if (n > 0) next[key] = n; else delete next[key];
    onChange(next);
  };
  return (
    <div className="rounded-xl border border-border/40 bg-muted/[0.12]">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-medium">
        <SlidersHorizontal className="h-4 w-4 text-primary" />
        <span className="flex-1">Valorar por aspectos <span className="font-normal text-muted-foreground">opcional</span></span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-border/30 px-3 pb-3 pt-2">
          {ASPECTS.map((a) => (
            <div key={a.key} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm">{a.label}</p>
                <p className="truncate text-[11px] text-muted-foreground">{a.hint}</p>
              </div>
              <Stars value={clean[a.key] ?? 0} onChange={(n) => set(a.key, n)} label={a.label} />
            </div>
          ))}
          <p className="pt-1 text-[11px] text-muted-foreground">Pulsa otra vez la misma estrella para quitarla.</p>
        </div>
      )}
    </div>
  );
}

/** Vista de solo lectura para la ficha del libro. */
export function AspectRatingsView({ value }: { value?: AspectRatings }) {
  const clean = cleanAspects(value);
  const rows = ASPECTS.filter((a) => clean[a.key]);
  if (!rows.length) return null;
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-1.5 rounded-2xl border border-border/40 bg-muted/15 p-3.5 sm:grid-cols-2">
      {rows.map((a) => (
        <div key={a.key} className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium">{a.label}</span>
          <Stars value={clean[a.key]!} size="h-3.5 w-3.5" label={a.label} />
        </div>
      ))}
    </div>
  );
}
