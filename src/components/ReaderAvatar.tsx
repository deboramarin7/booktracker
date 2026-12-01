import { useState } from "react";
import { cn } from "@/lib/utils";

/** Foto de un lector, o su inicial si no tiene. */
export function ReaderAvatar({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return src && !failed ? (
    <img src={src} alt="" onError={() => setFailed(true)} className={cn("shrink-0 rounded-full object-cover ring-1 ring-border", className)} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-primary/15 font-display font-semibold text-primary ring-1 ring-primary/25", className)} aria-hidden="true">
      {initial}
    </span>
  );
}
