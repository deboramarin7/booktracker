import { useRef, useCallback, useState, useMemo } from "react";
import { splitAuthors } from "@/lib/authors";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Share2, Download, BookOpen, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Book } from "@/hooks/useBooks";
import { formatRating } from "@/lib/rating";
import { getBookDate, parseFlexibleDate } from "@/lib/dateUtils";

/**
 * Las portadas vienen de dominios externos (Open Library, Amazon...) que no
 * siempre responden con cabeceras CORS, así que se piden a través de un proxy
 * (images.weserv.nl) para que la tarjeta se pueda exportar como imagen.
 */
function proxiedCoverUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const bare = url.replace(/^https?:\/\//, "");
  return `https://images.weserv.nl/?url=${encodeURIComponent(bare)}&output=jpg`;
}

/**
 * Portada exportable. Cada servidor de portadas se comporta distinto: Amazon y
 * Google sólo funcionan pidiéndolas directamente (el proxy les da 404) y otros,
 * como algunas librerías, sólo a través del proxy. Se prueba primero la directa,
 * luego el proxy, y si ninguna carga se avisa con onFail para pintar un sustituto.
 */
function CoverImg({ url, style, onFail }: { url: string; style: React.CSSProperties; onFail: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const sources = [url, proxiedCoverUrl(url)].filter(Boolean) as string[];
  if (failed) return null;
  return (
    <img
      src={sources[attempt]}
      alt=""
      crossOrigin="anonymous"
      onError={() => {
        if (attempt + 1 < sources.length) setAttempt(attempt + 1);
        else { setFailed(true); onFail(); }
      }}
      style={style}
    />
  );
}

/**
 * Se descarga siempre de forma directa. Esto evita que el botón "Descargar"
 * abra solamente la hoja de compartir en algunos móviles y parezca que no ha
 * hecho nada. En iPhone Safari puede abrir la imagen en otra pestaña: desde
 * ahí se guarda con una pulsación mantenida sobre la tarjeta.
 */
async function shareOrDownloadImage(node: HTMLElement, filename: string) {
  // La tarjeta está centrada con margen automático; al exportar hay que quitarlo,
  // porque la librería lo copia y desplaza la imagen (franja blanca y borde cortado).
  // Cada portada se copia dentro de la propia tarjeta (como data URL). Así la librería no
  // tiene que volver a pedirlas, que en Safari a veces repetía la misma portada en varios huecos.
  await Promise.all([...node.querySelectorAll("img")].map(async (img) => {
    if (!img.src || img.src.startsWith("data:")) return;
    try {
      const res = await fetch(img.src, { mode: "cors", cache: "force-cache" });
      if (!res.ok) return;
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      img.src = dataUrl;
    } catch { /* si no se puede, se queda la original */ }
  }));
  // Antes de «fotografiar» la tarjeta, espera a que todas las portadas y el fondo estén cargados.
  await Promise.all([...node.querySelectorAll("img")].map((img) =>
    img.complete && img.naturalWidth ? img.decode().catch(() => undefined)
      : new Promise<void>((resolve) => { img.addEventListener("load", () => resolve(), { once: true }); img.addEventListener("error", () => resolve(), { once: true }); setTimeout(resolve, 4000); })));
  // En el móvil (sobre todo Safari en iPhone) la imagen gigante se queda sin memoria
  // y la primera captura sale sin portadas ni fondo: se usa menos resolución y se
  // repite la captura, quedándose con la última, que ya trae todas las imágenes.
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const options = {
    pixelRatio: isMobile ? 2 : 3,
    cacheBust: false,
    skipFonts: true,
    width: CARD_W,
    height: CARD_H,
    // La tarjeta se muestra encogida en pantallas estrechas; la imagen se saca siempre a tamaño real.
    style: { margin: "0", transform: "none" },
  };
  let dataUrl = await toPng(node, options);
  if (isMobile) {
    dataUrl = await toPng(node, options);
    dataUrl = await toPng(node, options);
  }
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

interface ShareableStatsProps {
  year: number;
  books: Book[];
  /** Si se indica (0–11), la tarjeta es el resumen de ese mes. */
  month?: number;
  /** Días que leíste en ese periodo (para el resumen del mes). */
  daysRead?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** Tamaño real de la tarjeta (9:16). En el móvil se ve encogida, pero se exporta siempre así. */
const CARD_W = 420;
const CARD_H = Math.round((CARD_W * 16) / 9);
const MOSAIC_COLUMNS = 8;
const MOSAIC_ROWS = 4;
const SPINE_COLORS = ["#7c3aed", "#0f766e", "#b91c1c", "#b45309", "#1d4ed8", "#be185d", "#15803d", "#c2410c", "#0e7490"];

type ShareEntry = Book & { rereadFinishedAt?: string };

/** Valor más repetido de una lista (y cuántas veces aparece). */
function mostCommon(values: string[]): { value: string; count: number } | null {
  const counts = new Map<string, number>();
  values.filter(Boolean).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  let best: { value: string; count: number } | null = null;
  counts.forEach((count, value) => {
    if (!best || count > best.count) best = { value, count };
  });
  return best;
}

function entryDate(entry: ShareEntry): Date {
  return parseFlexibleDate(entry.rereadFinishedAt) ?? getBookDate(entry);
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Columnas del mosaico según cuántas portadas haya: pocas portadas, más grandes. */
function mosaicLayout(n: number, monthly: boolean): { columns: number; rows: number } {
  if (!monthly) return { columns: MOSAIC_COLUMNS, rows: MOSAIC_ROWS };
  if (n <= 2) return { columns: 2, rows: 1 };
  if (n <= 3) return { columns: 3, rows: 1 };
  if (n <= 6) return { columns: 3, rows: 2 };
  if (n <= 8) return { columns: 4, rows: 2 };
  if (n <= 15) return { columns: 5, rows: 3 };
  return { columns: 6, rows: 3 };
}

export function ShareableStats({ year, books, month, daysRead, open, onOpenChange }: ShareableStatsProps) {
  const monthly = month !== undefined;
  const monthName = monthly ? MONTH_NAMES[month] : "";
  const cardRef = useRef<HTMLDivElement>(null);
  // Escala para que la tarjeta de 420 px quepa en pantallas más estrechas.
  const [scale, setScale] = useState(1);
  const frameRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / CARD_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
  }, []);
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Set<string>>(new Set());

  const entries = books as ShareEntry[];
  const totalBooks = entries.length;
  const totalPages = entries.reduce((s, b) => s + b.totalPages, 0);

  // Portadas en orden de lectura, sin repetir el mismo libro (las relecturas comparten portada).
  const mosaic = useMemo(() => {
    const seen = new Set<string>();
    return [...entries]
      .sort((a, b) => entryDate(a).getTime() - entryDate(b).getTime())
      .filter((b) => {
        const key = b.coverUrl || b.title;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [entries]);
  const layout = mosaicLayout(mosaic.length, monthly);
  const maxTiles = layout.columns * layout.rows;
  const overflow = mosaic.length > maxTiles ? mosaic.length - (maxTiles - 1) : 0;
  const tiles = overflow ? mosaic.slice(0, maxTiles - 1) : mosaic.slice(0, maxTiles);

  const facts = useMemo(() => {
    const list: { label: string; value: string; detail?: string }[] = [];
    if (monthly) {
      const rated = entries.filter((b) => b.rating > 0);
      if (rated.length) {
        const best = [...rated].sort((a, b) => b.rating - a.rating || entryDate(b).getTime() - entryDate(a).getTime())[0];
        list.push({ label: "Favorito del mes", value: best.title, detail: `${formatRating(best.rating)} ★ · ${splitAuthors(best.author)[0] || best.author}` });
      }
      const genre = mostCommon(entries.map((b) => b.genre));
      if (genre) list.push({ label: "Género del mes", value: genre.value, detail: `${genre.count} libro${genre.count !== 1 ? "s" : ""}` });
      if (daysRead) {
        const inMonth = new Date(year, month + 1, 0).getDate();
        list.push({ label: "Días leyendo", value: `${daysRead} de ${inMonth}`, detail: totalPages ? `unas ${Math.round(totalPages / Math.max(1, daysRead))} págs. al día` : undefined });
      }
      if (rated.length) {
        const avg = rated.reduce((sum, b) => sum + b.rating, 0) / rated.length;
        list.push({ label: "Valoración media", value: `${avg.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★`, detail: `${rated.length} libro${rated.length !== 1 ? "s" : ""} valorado${rated.length !== 1 ? "s" : ""}` });
      }
      return list.slice(0, 4);
    }
    const genre = mostCommon(entries.map((b) => b.genre));
    if (genre) list.push({ label: "Género favorito", value: genre.value, detail: `${genre.count} libro${genre.count !== 1 ? "s" : ""}` });
    const author = mostCommon(entries.flatMap((b) => splitAuthors(b.author)));
    if (author) list.push({ label: "Autor/a del año", value: author.value, detail: `${author.count} libro${author.count !== 1 ? "s" : ""}` });
    const topMonth = mostCommon(entries.map((b) => String(entryDate(b).getMonth())));
    if (topMonth) list.push({ label: "Mes más lector", value: capitalize(MONTH_NAMES[Number(topMonth.value)]), detail: `${topMonth.count} libro${topMonth.count !== 1 ? "s" : ""}` });
    const rated = entries.filter((b) => b.rating > 0);
    if (rated.length) {
      const avg = rated.reduce((s, b) => s + b.rating, 0) / rated.length;
      const best = Math.max(...rated.map((b) => b.rating));
      list.push({ label: "Valoración media", value: `${avg.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★`, detail: `tu mejor nota: ${formatRating(best)} ★` });
    }
    return list;
  }, [entries, monthly, month, year, daysRead, totalPages]);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      await shareOrDownloadImage(cardRef.current, monthly ? `mi-${monthName}-lector-${year}.png` : `mi-año-lector-${year}.png`);
    } catch (err) {
      console.error("Error generating image", err);
      toast({
        title: "No se pudo generar la imagen",
        description: "Puede que alguna portada haya bloqueado la descarga. Inténtalo de nuevo en unos segundos.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  }, [year, toast, monthly, monthName]);

  const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif";
  const accent = "#74eee0";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5" aria-label={monthly ? `Compartir el resumen de ${monthName}` : "Compartir el resumen del año"}>
          <Share2 className="h-4 w-4" />
          <span className="hidden sm:inline">Compartir</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">{monthly ? `Tu ${monthName} lector` : `Tu Año Lector ${year}`}</DialogTitle>
        </DialogHeader>

        {/* Contenedor de bloque: dentro del grid del diálogo la tarjeta 9:16 se solapaba con el botón. */}
        <div className="min-w-0 space-y-3">
        {/* Tarjeta 9:16 para historias: siempre mide 420 px; en pantallas estrechas se encoge con una escala. */}
        <div ref={frameRef} className="relative mx-auto w-full min-w-0 overflow-hidden rounded-2xl" style={{ maxWidth: `${CARD_W}px`, height: `${CARD_H * scale}px` }}>
        <div
          ref={cardRef}
          className="rounded-2xl overflow-hidden"
          style={{
            // Fuera del flujo: así sus 420 px no ensanchan la ventana en el móvil.
            position: "absolute",
            top: 0,
            left: 0,
            width: `${CARD_W}px`,
            height: `${CARD_H}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: "top left",
            backgroundImage: "linear-gradient(180deg, rgba(4, 8, 16, 0.55) 0%, rgba(4, 8, 16, 0.78) 45%, rgba(4, 8, 16, 0.92) 100%), url('/login.webp')",
            backgroundPosition: "center",
            backgroundSize: "cover",
            border: "1px solid rgba(255, 255, 255, 0.18)",
            color: "#fffdf8",
            fontFamily: "Georgia, 'Times New Roman', serif",
          }}
        >
          <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column", padding: "26px 22px 20px" }}>
            {/* Cabecera */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: sans }}>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "9px", fontWeight: 700, letterSpacing: "2.2px", textTransform: "uppercase" }}>
                <BookOpen style={{ width: "13px", height: "13px", color: accent }} /> Book Tracker
              </span>
              <span style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "2px", padding: "3px 9px", borderRadius: "999px", border: `1px solid ${accent}`, color: accent }}>{monthly ? `${monthName.slice(0, 3).toUpperCase()} ${year}` : year}</span>
            </div>

            {/* Título */}
            <div style={{ marginTop: "14px", textAlign: "center" }}>
              <p style={{ fontSize: monthly && monthName.length > 7 ? "33px" : "38px", lineHeight: 1, letterSpacing: "-1.2px", margin: 0 }}>{monthly ? `Mi ${monthName} en libros` : "Mi año en libros"}</p>
              <p style={{ fontSize: "12.5px", lineHeight: 1.35, fontStyle: "italic", opacity: 0.85, margin: "9px auto 0", maxWidth: "300px" }}>
                «Estar a solas con un buen libro es ser capaz de comprenderte más a ti mismo.»
              </p>
              <p style={{ fontFamily: sans, fontSize: "8px", letterSpacing: "1.8px", textTransform: "uppercase", color: accent, margin: "5px 0 0" }}>Harold Bloom</p>
            </div>

            {/* Mosaico de portadas */}
            <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: `repeat(${layout.columns}, 1fr)`, gap: monthly ? "10px" : "4px", ...(monthly && layout.columns <= 3 ? { padding: `0 ${layout.columns === 2 ? 70 : 30}px` } : {}) }}>
              {tiles.map((book, i) => {
                return book.coverUrl && !failedCovers.has(book.id) ? (
                  <CoverImg
                    key={book.id}
                    url={book.coverUrl}
                    onFail={() => setFailedCovers((prev) => new Set(prev).add(book.id))}
                    style={{ width: "100%", aspectRatio: "2 / 3", objectFit: "cover", borderRadius: "4px", boxShadow: "0 4px 10px rgba(0,0,0,0.45)", display: "block" }}
                  />
                ) : (
                  <div
                    key={book.id}
                    style={{ width: "100%", aspectRatio: "2 / 3", borderRadius: "4px", background: SPINE_COLORS[i % SPINE_COLORS.length], display: "flex", alignItems: "center", justifyContent: "center", padding: "3px", boxShadow: "0 4px 10px rgba(0,0,0,0.45)" }}
                  >
                    <span style={{ fontSize: monthly ? "11px" : "6.5px", lineHeight: 1.15, textAlign: "center", fontFamily: sans, fontWeight: 700, overflow: "hidden", maxHeight: "100%" }}>{book.title}</span>
                  </div>
                );
              })}
              {overflow > 0 && (
                <div style={{ width: "100%", aspectRatio: "2 / 3", borderRadius: "4px", border: `1px solid ${accent}66`, background: "rgba(116, 238, 224, 0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontWeight: 700, fontSize: "13px", color: accent }}>
                  +{overflow}
                </div>
              )}
            </div>

            {/* Cifras principales */}
            <div style={{ marginTop: "16px", display: "grid", gridTemplateColumns: "1fr 1px 1fr", alignItems: "center", gap: "12px" }}>
              <div style={{ textAlign: "center" }}>
                <p style={{ fontSize: "40px", lineHeight: 0.95, margin: 0, letterSpacing: "-1.4px" }}>{totalBooks}</p>
                <p style={{ fontFamily: sans, fontSize: "9px", letterSpacing: "1.8px", textTransform: "uppercase", opacity: 0.75, margin: "7px 0 0" }}>libros leídos</p>
              </div>
              <div style={{ width: "1px", height: "52px", background: "rgba(255, 255, 255, 0.35)" }} />
              <div style={{ textAlign: "center" }}>
                <p style={{ fontSize: "40px", lineHeight: 0.95, margin: 0, letterSpacing: "-1.4px" }}>{totalPages.toLocaleString("es-ES")}</p>
                <p style={{ fontFamily: sans, fontSize: "9px", letterSpacing: "1.8px", textTransform: "uppercase", opacity: 0.75, margin: "7px 0 0" }}>páginas</p>
              </div>
            </div>

            {/* Datos curiosos */}
            {facts.length > 0 && (
              <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                {facts.map((fact) => (
                  <div key={fact.label} style={{ borderRadius: "10px", padding: "9px 11px", background: "rgba(255, 255, 255, 0.07)", border: "1px solid rgba(255, 255, 255, 0.12)" }}>
                    <p style={{ fontFamily: sans, fontSize: "8px", letterSpacing: "1.5px", textTransform: "uppercase", color: accent, margin: 0 }}>{fact.label}</p>
                    <p style={{ fontSize: "14px", lineHeight: 1.15, margin: "4px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fact.value}</p>
                    {fact.detail && <p style={{ fontFamily: sans, fontSize: "9px", opacity: 0.6, margin: "2px 0 0" }}>{fact.detail}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Pie */}
            <div style={{ marginTop: "auto", textAlign: "center" }}>
              <div style={{ width: "34px", height: "2px", background: accent, margin: "0 auto 10px" }} />
              <p style={{ fontFamily: sans, fontSize: "9px", letterSpacing: "1.6px", opacity: 0.75, margin: 0 }}>mybooktracker.net</p>
            </div>
          </div>
        </div>
        </div>

        <Button onClick={handleDownload} disabled={isGenerating} className="w-full gap-2">
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {isGenerating ? "Generando imagen..." : "Descargar imagen"}
        </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
