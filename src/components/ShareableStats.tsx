import { useRef, useCallback, useState, useMemo } from "react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Share2, Download, Star, BookOpen, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Book } from "@/hooks/useBooks";
import { formatRating } from "@/components/RatingStars";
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
  const dataUrl = await toPng(node, {
    pixelRatio: 3,
    cacheBust: true,
    skipFonts: true,
    width: node.offsetWidth,
    height: node.offsetHeight,
    style: { margin: "0" },
  });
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
}

const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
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

export function ShareableStats({ year, books }: ShareableStatsProps) {
  const cardRef = useRef<HTMLDivElement>(null);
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
  const maxTiles = MOSAIC_COLUMNS * MOSAIC_ROWS;
  const overflow = mosaic.length > maxTiles ? mosaic.length - (maxTiles - 1) : 0;
  const tiles = overflow ? mosaic.slice(0, maxTiles - 1) : mosaic.slice(0, maxTiles);

  const facts = useMemo(() => {
    const list: { label: string; value: string; detail?: string }[] = [];
    const genre = mostCommon(entries.map((b) => b.genre));
    if (genre) list.push({ label: "Género favorito", value: genre.value, detail: `${genre.count} libro${genre.count !== 1 ? "s" : ""}` });
    const author = mostCommon(entries.map((b) => b.author));
    if (author) list.push({ label: "Autor/a del año", value: author.value, detail: `${author.count} libro${author.count !== 1 ? "s" : ""}` });
    const month = mostCommon(entries.map((b) => String(entryDate(b).getMonth())));
    if (month) list.push({ label: "Mes más lector", value: capitalize(MONTH_NAMES[Number(month.value)]), detail: `${month.count} libro${month.count !== 1 ? "s" : ""}` });
    const rated = entries.filter((b) => b.rating > 0);
    if (rated.length) {
      const avg = rated.reduce((s, b) => s + b.rating, 0) / rated.length;
      const best = Math.max(...rated.map((b) => b.rating));
      list.push({ label: "Valoración media", value: `${avg.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★`, detail: `tu mejor nota: ${formatRating(best)} ★` });
    }
    return list;
  }, [entries]);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      await shareOrDownloadImage(cardRef.current, `mi-año-lector-${year}.png`);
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
  }, [year, toast]);

  const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif";
  const accent = "#74eee0";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Share2 className="h-4 w-4" />
          <span className="hidden sm:inline">Compartir</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Tu Año Lector {year}</DialogTitle>
        </DialogHeader>

        {/* Contenedor de bloque: dentro del grid del diálogo la tarjeta 9:16 se solapaba con el botón. */}
        <div className="space-y-3">
        {/* Tarjeta 9:16 para historias. */}
        <div
          ref={cardRef}
          className="rounded-2xl overflow-hidden relative mx-auto"
          style={{
            aspectRatio: "9 / 16",
            width: "100%",
            maxWidth: "420px",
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
              <span style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "2px", padding: "3px 9px", borderRadius: "999px", border: `1px solid ${accent}`, color: accent }}>{year}</span>
            </div>

            {/* Título */}
            <div style={{ marginTop: "14px", textAlign: "center" }}>
              <p style={{ fontSize: "38px", lineHeight: 1, letterSpacing: "-1.2px", margin: 0 }}>Mi año en libros</p>
              <p style={{ fontSize: "12.5px", lineHeight: 1.35, fontStyle: "italic", opacity: 0.85, margin: "9px auto 0", maxWidth: "300px" }}>
                «Estar a solas con un buen libro es ser capaz de comprenderte más a ti mismo.»
              </p>
              <p style={{ fontFamily: sans, fontSize: "8px", letterSpacing: "1.8px", textTransform: "uppercase", color: accent, margin: "5px 0 0" }}>Harold Bloom</p>
            </div>

            {/* Mosaico de portadas */}
            <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: `repeat(${MOSAIC_COLUMNS}, 1fr)`, gap: "4px" }}>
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
                    <span style={{ fontSize: "6.5px", lineHeight: 1.15, textAlign: "center", fontFamily: sans, fontWeight: 700, overflow: "hidden", maxHeight: "100%" }}>{book.title}</span>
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

        <Button onClick={handleDownload} disabled={isGenerating} className="w-full gap-2">
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {isGenerating ? "Generando imagen..." : "Descargar imagen"}
        </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface BestOfYearProps {
  year: number;
  books: Book[];
}

export function BestOfYearExport({ year, books }: BestOfYearProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);

  const topBooks = books
    .filter(b => b.rating > 0)
    .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
    .slice(0, 10);

  const handleDownloadImage = useCallback(async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      await shareOrDownloadImage(cardRef.current, `mejores-libros-${year}.png`);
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
  }, [year, toast]);

  const handleDownloadCSV = useCallback(() => {
    const headers = ["Puesto", "Título", "Autor/a", "Puntuación", "Género", "Páginas"];
    const rows = topBooks.map((b, i) => [
      i + 1, b.title, b.author, formatRating(b.rating), b.genre, b.totalPages,
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mejores-libros-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [topBooks, year]);

  if (topBooks.length === 0) return null;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Star className="h-4 w-4" />
          <span className="hidden sm:inline">Mejores del año</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Mejores Libros de {year}</DialogTitle>
        </DialogHeader>

        <div
          ref={cardRef}
          className="rounded-xl overflow-hidden"
          style={{
            background: "linear-gradient(135deg, hsl(220,40%,15%) 0%, hsl(250,35%,20%) 100%)",
            padding: "28px",
            color: "white",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <p style={{ fontSize: "12px", letterSpacing: "2px", textTransform: "uppercase", opacity: 0.6 }}>⭐ Mis mejores libros</p>
            <p style={{ fontSize: "36px", fontWeight: "800", lineHeight: 1.2 }}>{year}</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {topBooks.map((book, i) => (
              <div
                key={book.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: i === 0 ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.06)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                }}
              >
                <span style={{
                  fontSize: i === 0 ? "20px" : "14px",
                  fontWeight: "800",
                  opacity: 0.5,
                  minWidth: "24px",
                }}>
                  {i === 0 ? "🏆" : `${i + 1}`}
                </span>
                {book.coverUrl && (
                  <CoverImg
                    url={book.coverUrl}
                    onFail={() => undefined}
                    style={{ width: "28px", height: "42px", objectFit: "cover", borderRadius: "3px", flexShrink: 0 }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{book.title}</p>
                  <p style={{ fontSize: "11px", opacity: 0.6 }}>{book.author}</p>
                </div>
                <span style={{ fontSize: "12px", color: "gold", flexShrink: 0 }}>
                  ★ {formatRating(book.rating)}
                </span>
              </div>
            ))}
          </div>

          <p style={{ textAlign: "center", fontSize: "10px", opacity: 0.3, marginTop: "16px", letterSpacing: "1px" }}>
            📚 Book Tracker
          </p>
        </div>

        <div className="flex gap-2 mt-2">
          <Button onClick={handleDownloadImage} disabled={isGenerating} className="flex-1 gap-2">
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Imagen
          </Button>
          <Button onClick={handleDownloadCSV} variant="outline" className="flex-1 gap-2">
            <Download className="h-4 w-4" />
            CSV
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
