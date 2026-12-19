import { Link, useLocation } from "react-router-dom";
import { Timer } from "lucide-react";
import { formatElapsed, useReadingTimer } from "@/hooks/useReadingTimer";

/** Si sales del perfil con el cronómetro en marcha, esta pastilla te recuerda que sigue contando. */
export function ReadingTimerPill() {
  const { active, elapsed } = useReadingTimer();
  const { pathname } = useLocation();
  if (!active || pathname.startsWith("/perfil")) return null;
  return (
    <Link
      to="/perfil"
      className="fixed bottom-5 right-5 z-40 flex max-w-[calc(100vw-2.5rem)] items-center gap-2.5 rounded-full border border-primary/50 bg-card/95 py-2 pl-3 pr-4 text-sm shadow-xl backdrop-blur transition-colors hover:border-primary"
      aria-label={`Leyendo ${active.title}: ${formatElapsed(elapsed)}. Ir a tu perfil para pararlo`}
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" /></span>
      <Timer className="h-4 w-4 shrink-0 text-primary" />
      <span className="truncate">Leyendo «{active.title}»</span>
      <span className="shrink-0 font-semibold tabular-nums text-primary">{formatElapsed(elapsed)}</span>
    </Link>
  );
}
