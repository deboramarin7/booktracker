import { Lock } from "lucide-react";
import { Switch } from "@/components/ui/switch";

/** Casilla para que la reseña de un libro no la vean las personas que te siguen. */
export function PrivateReviewToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/40 px-3 py-2">
      <span className="flex items-center gap-2 text-xs">
        <Lock className="h-3.5 w-3.5 text-muted-foreground" />
        <span>
          <span className="font-medium">Reseña privada</span>
          <span className="block text-muted-foreground">Quien te sigue verá el libro, pero no esta reseña.</span>
        </span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label="Reseña privada" />
    </label>
  );
}
