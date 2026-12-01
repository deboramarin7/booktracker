import { useState } from "react";
import { Check, Clock, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { notifyReadersChanged, requestFollow, unfollow, type FollowStatus } from "@/hooks/useReaders";

/** Botón Seguir → Solicitado → Siguiendo. Volver a pulsar cancela o deja de seguir. */
export function FollowButton({ myId, targetId, name, status, onChange, className }: {
  myId: string;
  targetId: string;
  name: string;
  status: FollowStatus;
  onChange: (status: FollowStatus) => void;
  className?: string;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const click = async () => {
    if (status && !confirming) { setConfirming(true); window.setTimeout(() => setConfirming(false), 3000); return; }
    setBusy(true);
    try {
      if (status) {
        await unfollow(myId, targetId);
        onChange(null);
      } else {
        await requestFollow(myId, targetId);
        onChange("pending");
        toast({ title: "Solicitud enviada", description: `Cuando ${name} la acepte, verás sus lecturas.` });
      }
      notifyReadersChanged();
    } catch (e) {
      toast({ title: "No se pudo completar", description: e instanceof Error ? e.message : "Inténtalo de nuevo.", variant: "destructive" });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  const label = confirming
    ? status === "pending" ? "¿Cancelar solicitud?" : "¿Dejar de seguir?"
    : status === "accepted" ? "Siguiendo" : status === "pending" ? "Solicitado" : "Seguir";
  const Icon = status === "accepted" ? Check : status === "pending" ? Clock : UserPlus;

  return (
    <button
      type="button"
      onClick={click}
      disabled={busy}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors disabled:opacity-50",
        confirming
          ? "border border-destructive/40 bg-destructive/10 text-destructive"
          : status
          ? "border border-border/60 bg-background/50 text-foreground hover:border-primary/40"
          : "bg-primary text-primary-foreground hover:bg-primary/90",
        className,
      )}
    >
      {!confirming && <Icon className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}
