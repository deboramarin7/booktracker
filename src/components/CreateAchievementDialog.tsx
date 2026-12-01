import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { Book } from "@/hooks/useBooks";
import { FORMATS, GENRES } from "@/lib/constants";
import { describeRule, RULE_LABELS, type CustomRuleType, type NewCustomAchievement } from "@/hooks/useCustomAchievements";

const EMOJIS = ["🏅", "🏆", "⭐", "🔥", "📚", "💘", "🐉", "🧙‍♀️", "🗡️", "🌙", "☕", "🌸", "🎧", "🕵️‍♀️", "👑", "✨"];
const VALUE_LABELS: Partial<Record<CustomRuleType, string>> = { genre: "Género", author: "Autora o autor", format: "Formato", tag: "Etiqueta", saga: "Saga" };
const RULE_ORDER: CustomRuleType[] = ["genre", "author", "saga", "tag", "format", "pages_over", "books"];

const inputClass = "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";
const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground";

interface Props {
  books: Book[];
  defaultYear: number;
  years: number[];
  onCreate: (item: NewCustomAchievement) => Promise<string | null>;
}

/** Diálogo para crear un logro personalizado («Leer 5 libros de Romantasy en 2026»). */
export function CreateAchievementDialog({ books, defaultYear, years, onCreate }: Props) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [ruleType, setRuleType] = useState<CustomRuleType>("genre");
  const [ruleValue, setRuleValue] = useState("");
  const [target, setTarget] = useState(5);
  const [year, setYear] = useState(defaultYear);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setTitle(""); setEmoji(EMOJIS[0]); setRuleType("genre"); setRuleValue(""); setTarget(5); setYear(defaultYear); }
  }, [open, defaultYear]);

  // Opciones según lo que tienes en tu biblioteca.
  const options = useMemo(() => {
    const uniq = (values: (string | undefined | null)[]) =>
      [...new Set(values.filter((v): v is string => Boolean(v && v.trim())))].sort((a, b) => a.localeCompare(b, "es"));
    return {
      genre: GENRES,
      author: uniq(books.map((b) => b.author)),
      format: FORMATS,
      tag: uniq(books.flatMap((b) => b.tags ?? [])),
      saga: uniq(books.filter((b) => b.hasSaga).map((b) => b.saga)),
    } as Record<string, string[]>;
  }, [books]);

  const needsList = ["genre", "author", "format", "tag", "saga"].includes(ruleType);
  const list = options[ruleType] ?? [];
  const valid = title.trim().length > 0 && target >= 1 && (ruleType === "books" || (ruleType === "pages_over" ? Number(ruleValue) > 0 : Boolean(ruleValue)));

  const handleCreate = async () => {
    if (!valid) return;
    setSaving(true);
    const error = await onCreate({ title: title.trim(), emoji, ruleType, ruleValue: ruleType === "books" ? "" : ruleValue, target, year });
    setSaving(false);
    if (error) {
      toast({ title: "No se pudo crear el logro", description: error, variant: "destructive" });
      return;
    }
    setOpen(false);
    toast({ title: `${emoji} Logro creado`, description: describeRule({ ruleType, ruleValue, target, year }) });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Crear logro
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border-border/60 bg-card">
        <div className="pr-6">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Logro personal</p>
          <DialogTitle className="font-display text-2xl font-semibold">Crea tu propio logro</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">Elige qué contar y cuánto; el progreso se calcula solo con tus libros terminados.</DialogDescription>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="ach-title" className={labelClass}>Nombre</label>
            <input id="ach-title" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Reina del Romantasy" className={inputClass} />
          </div>

          <div>
            <p className={labelClass}>Icono</p>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((e) => (
                <button key={e} type="button" onClick={() => setEmoji(e)} aria-pressed={emoji === e} aria-label={`Icono ${e}`}
                  className={`grid h-9 w-9 place-items-center rounded-xl border text-lg transition-colors ${emoji === e ? "border-primary bg-primary/15" : "border-border/50 bg-background/50 hover:border-border"}`}>
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={labelClass}>Qué cuenta</p>
            <Select value={ruleType} onValueChange={(v) => { setRuleType(v as CustomRuleType); setRuleValue(""); }}>
              <SelectTrigger aria-label="Qué cuenta" className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{RULE_ORDER.map((r) => <SelectItem key={r} value={r}>{RULE_LABELS[r]}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          {needsList && (
            <div>
              <p className={labelClass}>{VALUE_LABELS[ruleType]}</p>
              {list.length ? (
                <Select value={ruleValue} onValueChange={setRuleValue}>
                  <SelectTrigger aria-label="Valor" className="h-10 rounded-xl"><SelectValue placeholder="Elige uno…" /></SelectTrigger>
                  <SelectContent className="max-h-72">{list.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground">Todavía no tienes ninguno en tu biblioteca.</p>
              )}
            </div>
          )}

          {ruleType === "pages_over" && (
            <div>
              <label htmlFor="ach-pages" className={labelClass}>Más de cuántas páginas</label>
              <input id="ach-pages" type="number" min={1} value={ruleValue} onChange={(e) => setRuleValue(e.target.value)} placeholder="500" className={inputClass} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ach-target" className={labelClass}>Objetivo</label>
              <input id="ach-target" type="number" min={1} max={1000} value={target}
                onChange={(e) => setTarget(Math.max(1, Math.min(1000, Math.floor(Number(e.target.value) || 1))))} className={inputClass} />
            </div>
            <div>
              <p className={labelClass}>Año</p>
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger aria-label="Año" className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {valid && (
            <p className="rounded-xl border border-primary/25 bg-primary/10 px-3 py-2 text-sm">
              {emoji} <span className="font-semibold">{title.trim()}</span>: {describeRule({ ruleType, ruleValue, target, year })}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-xl border border-border px-4 text-sm hover:bg-muted">Cancelar</button>
          <button type="button" onClick={handleCreate} disabled={!valid || saving}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {saving ? "Creando..." : "Crear logro"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
