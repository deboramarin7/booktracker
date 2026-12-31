import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { getOfflineState, subscribeOffline, setOfflineFailureHandler, type OfflineState } from "@/lib/offline";
import { useToast } from "@/hooks/use-toast";

/** Aviso fino arriba: sin conexión, cambios pendientes y cuando se están enviando. */
export function OfflineBanner() {
  const [state, setState] = useState<OfflineState>(getOfflineState);
  const { toast } = useToast();

  useEffect(() => subscribeOffline(setState), []);
  useEffect(() => {
    setOfflineFailureHandler((n) => toast({
      title: n === 1 ? "No se pudo guardar un cambio" : `No se pudieron guardar ${n} cambios`,
      description: "Lo hiciste sin conexión y el servidor no lo aceptó. Revisa que el libro esté como querías.",
      variant: "destructive",
    }));
  }, [toast]);

  if (state.online && !state.pending) return null;
  const n = state.pending;
  const cambios = `${n} ${n === 1 ? "cambio" : "cambios"}`;

  return (
    <div role="status" className="sticky top-14 z-30 flex items-center lg:top-0 justify-center gap-2 border-b border-amber-500/40 bg-amber-100/95 px-4 py-2 text-center text-xs font-medium text-amber-900 shadow-sm backdrop-blur dark:bg-amber-950/95 dark:text-amber-100">
      {state.online ? <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" /> : <CloudOff className="h-3.5 w-3.5 shrink-0" />}
      <span>
        {state.online
          ? `Guardando ${cambios} que hiciste sin conexión…`
          : n
            ? `Sin conexión · ${cambios} pendiente${n === 1 ? "" : "s"}. Se guardarán al volver internet.`
            : "Sin conexión. Puedes seguir apuntando tus lecturas: se guardarán al volver internet."}
      </span>
    </div>
  );
}
