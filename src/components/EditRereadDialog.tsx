import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RatingInput } from "@/components/RatingStars";
import { RichNotesEditor } from "@/components/RichNotesEditor";
import { BookCoverImage } from "@/components/BookCoverImage";
import { normalizeRating } from "@/lib/rating";
import { localToday } from "@/lib/formUtils";
import type { Reread } from "@/hooks/useRereads";
import type { Book } from "@/hooks/useBooks";

/** Editar una relectura: fechas, valoración y reseña de esa lectura. */
export function EditRereadDialog({ book, reread, open, onOpenChange, onSave }: {
  book: Book | null;
  reread: Reread | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, changes: Pick<Reread, "startedAt" | "finishedAt" | "rating" | "notes">) => Promise<boolean>;
}) {
  const [startedAt, setStartedAt] = useState("");
  const [finishedAt, setFinishedAt] = useState("");
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !reread) return;
    setStartedAt(reread.startedAt || "");
    setFinishedAt(reread.finishedAt || "");
    setRating(reread.rating || 0);
    setNotes(reread.notes || "");
  }, [open, reread]);

  if (!book || !reread) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await onSave(reread.id, { startedAt, finishedAt, rating: normalizeRating(rating), notes: notes.trim() });
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  const dateInput = "h-10 w-full rounded-xl border border-border/60 bg-background/60 px-3 text-sm outline-none focus:border-primary/60 [color-scheme:dark]";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-md">
        <form onSubmit={submit} className="min-w-0 space-y-5">
          <div className="flex gap-4">
            <BookCoverImage src={book.coverUrl} alt={book.title} title={book.title} className="h-24 w-16 shrink-0 rounded-md object-cover shadow-lg" fallbackClassName="h-24 w-16 shrink-0 rounded-md bg-primary/15" />
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary"><RotateCcw className="h-3 w-3" />Editar relectura</p>
              <DialogTitle className="mt-1 font-display text-xl leading-tight">{book.title}</DialogTitle>
              <DialogDescription>{book.author}</DialogDescription>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5 text-sm font-medium">
              Inicio
              <input type="date" value={startedAt} min="1900-01-01" max={finishedAt || localToday()} onChange={(e) => setStartedAt(e.target.value)} className={dateInput} />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Fin
              <input type="date" required value={finishedAt} min={startedAt || "1900-01-01"} max={localToday()} onChange={(e) => setFinishedAt(e.target.value)} className={dateInput} />
            </label>
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">Valoración de esta lectura</p>
            <RatingInput value={rating} onChange={setRating} sizeClassName="h-6 w-6" emptyClassName="text-muted-foreground/35" />
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">Reseña de esta relectura</p>
            <RichNotesEditor value={notes} onChange={setNotes} maxLength={2000} placeholder="¿Qué te ha parecido esta vez?" />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || !finishedAt}><Save className="mr-1.5 h-4 w-4" />{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
