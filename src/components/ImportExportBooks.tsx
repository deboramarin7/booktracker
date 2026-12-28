import { useRef, useState } from "react";
import { localToday } from "@/lib/formUtils";
import { Upload, Download, Loader as Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Book } from "@/hooks/useBooks";
// La librería de Excel pesa mucho: se descarga sólo al importar o exportar.
const loadXLSX = () => import("xlsx");
import { supabase } from "@/integrations/supabase/client";

interface WishlistImportItem {
  title: string;
  author: string;
  coverUrl?: string;
  totalPages: number;
}

interface ImportExportBooksProps {
  onImport: (books: Omit<Book, "id" | "addedAt">[]) => Promise<Book[] | void>;
  onImportWishlist?: (items: WishlistImportItem[]) => Promise<void>;
  /** Botón que abre el diálogo (por defecto, «Importar»). */
  trigger?: React.ReactNode;
  /** Libros que ya tienes (biblioteca y Wish List): se saltan para no duplicarlos. */
  existing?: { title: string; author: string }[];
}

const bookKey = (title: string, author: string) =>
  `${title}|${author}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/[^a-z0-9|]+/g, " ").trim();

interface ParsedBook extends Omit<Book, "id" | "addedAt"> {
  _isbn?: string;
  _isWishlist?: boolean;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (char === ',' && !inQuotes) {
      result.push(current); current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function fixEncoding(str: string): string {
  try { return decodeURIComponent(escape(str)); } catch { return str; }
}

/** "2024/05/12", "12/05/2024" o "2024-05-12" → "2024-05-12"; si no se entiende, vacío. */
function toIsoDate(raw: string): string {
  const v = raw.trim();
  let m = v.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return "";
}

/** Encuadernación de Goodreads → formato de la web. */
function toFormat(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (!v) return "";
  if (/audio/.test(v)) return "Audiolibro";
  if (/kindle|ebook|e-book|digital|nook|kobo/.test(v)) return "Digital";
  if (["físico", "fisico", "digital", "audiolibro"].includes(v)) return raw.trim().charAt(0).toUpperCase() + raw.trim().slice(1).toLowerCase();
  return "Físico";
}

function cleanIsbn(raw: string): string {
  return raw.replace(/[^0-9X]/gi, "").trim();
}

function findIdx(header: string[], ...matches: string[]): number {
  return header.findIndex(h => matches.some(m => h === m || h.includes(m)));
}

function normalizeRows(rows: string[][]): ParsedBook[] {
  if (rows.length < 2) return [];

  const header = rows[0].map(h => String(h ?? "").trim().toLowerCase());

  const idx = {
    title:     findIdx(header, "title", "título", "titulo", "libro"),
    author:    findIdx(header, "author", "autor", "autora"),
    pages:     findIdx(header, "number of pages", "num pages", "páginas", "paginas", "pages"),
    rating:    findIdx(header, "my rating", "rating", "puntuación", "puntuacion", "valoración"),
    // «Exclusive Shelf» es el estado real en Goodreads; «Bookshelves» lleva también las estanterías propias.
    status:    findIdx(header, "exclusive shelf"),
    shelf:     findIdx(header, "bookshelves", "shelf", "estado", "estante"),
    dateRead:  findIdx(header, "date read", "fecha de lectura", "fecha leído"),
    dateAdded: findIdx(header, "date added", "fecha añadido", "fecha agregado"),
    isbn13:    findIdx(header, "isbn13"),
    isbn:      findIdx(header, "isbn"),
    notes:     findIdx(header, "my review", "review", "notes", "notas", "reseña"),
    format:    findIdx(header, "binding", "format", "formato", "encuadernación"),
  };

  const results: ParsedBook[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (!cols || cols.every(c => !c)) continue;

    try {
      const title  = idx.title  >= 0 ? fixEncoding(String(cols[idx.title]  ?? "").trim()) : "";
      const author = idx.author >= 0 ? fixEncoding(String(cols[idx.author] ?? "").trim()) : "";
      if (!title || !author) continue;

      const shelves    = (i: number) => i >= 0 ? String(cols[i] ?? "").toLowerCase().split(",").map(x => x.trim()).filter(Boolean) : [];
      const own        = shelves(idx.shelf);
      const exclusive  = shelves(idx.status);
      const state      = exclusive.length ? exclusive : own;
      const isWishlist = state.some(x => ["to-read", "quiero-leer", "quiero leer", "want to read"].includes(x));
      // Los abandonados suelen estar en «read» y, además, en una estantería propia como «dnf».
      const status     = state.some(x => x === "currently-reading" || x === "leyendo") ? "reading" as const
        : [...state, ...own].some(x => /dnf|did-not-finish|abandon/.test(x)) ? "abandoned" as const : "finished" as const;
      const rating     = idx.rating >= 0 ? Math.min(5, Math.max(0, Math.round((parseFloat(String(cols[idx.rating] ?? "0").replace(",", ".")) || 0) * 10) / 10)) : 0;
      const totalPages = idx.pages >= 0 ? parseInt(String(cols[idx.pages] ?? "0").replace(/\D/g, "") || "0") || 0 : 0;
      const dateRead   = idx.dateRead  >= 0 ? toIsoDate(String(cols[idx.dateRead]  ?? "")) : "";
      const dateAdded  = idx.dateAdded >= 0 ? toIsoDate(String(cols[idx.dateAdded] ?? "")) : "";
      const notes      = idx.notes  >= 0 ? String(cols[idx.notes]  ?? "").replace(/<br\s*\/?>/gi, "\n").trim() : "";
      const format     = toFormat(idx.format >= 0 ? String(cols[idx.format] ?? "") : "");
      // Goodreads pone la saga en el título: «Alas de sangre (Empíreo, #1)».
      const series     = title.match(/^(.*?)\s*\(([^()]+?),?\s*#(\d+(?:[.,]\d+)?)\)\s*$/);
      const isbn       = cleanIsbn(String(cols[idx.isbn13] ?? "")) || cleanIsbn(String(cols[idx.isbn] ?? ""));

      results.push({
        title: series ? series[1] : title, author, format, status, totalPages, rating, notes,
        hasSaga: Boolean(series), saga: series ? series[2].trim() : undefined, sagaOrder: series ? series[3].replace(",", ".") : undefined,
        genre: "", source: "", tags: [],
        pagesRead:  status === "finished" ? totalPages : 0,
        // Goodreads no guarda cuándo empezaste: solo se pone inicio a lo que estás leyendo ahora.
        startDate:  status === "reading" ? dateAdded || undefined : undefined,
        // Si no hay fecha de lectura, se usa la de cuando lo añadiste (nunca hoy, para no inflar el año en curso).
        endDate:    status === "reading" ? undefined : dateRead || dateAdded || undefined,
        _isbn:      isbn      || undefined,
        _isWishlist: isWishlist,
      });
    } catch (err) {
      console.error(`Error parsing row ${i}:`, err);
    }
  }

  return results;
}

function parseCSV(text: string): ParsedBook[] {
  return normalizeRows(text.split(/\r?\n/).map(parseCSVLine));
}

async function parseExcel(buffer: ArrayBuffer): Promise<ParsedBook[]> {
  const XLSX = await loadXLSX();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "" });
  return normalizeRows(rows as string[][]);
}

async function fetchCover(book: ParsedBook): Promise<string | undefined> {
  try {
    const cleanTitle  = book.title.replace(/\s*\(.*?\)\s*/g, "").trim();
    const body: Record<string, string> = { title: cleanTitle, author: book.author };
    if (book._isbn) body.isbn = book._isbn;

    const { data, error } = await supabase.functions.invoke("search-books", { body });
    if (!error && data?.books?.length) return data.books[0]?.coverUrl ?? undefined;
  } catch {
    // Si falla la búsqueda de portada, el libro se importa sin ella.
  }
  return undefined;
}

async function enrichWithCovers(
  books: ParsedBook[],
  onProgress: (current: number, total: number) => void
): Promise<ParsedBook[]> {
  const CONCURRENCY = 5;
  const results: ParsedBook[] = new Array(books.length);
  let done = 0;

  for (let i = 0; i < books.length; i += CONCURRENCY) {
    const batch = books.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (book, j) => {
      const coverUrl = await fetchCover(book);
      results[i + j] = { ...book, coverUrl: coverUrl || undefined };
      onProgress(++done, books.length);
    }));
  }

  return results;
}

export function ImportBooksDialog({ onImport, onImportWishlist, trigger, existing = [] }: ImportExportBooksProps) {
  const [skipped, setSkipped] = useState(0);
  const [open, setOpen]               = useState(false);
  const [importing, setImporting]     = useState(false);
  const [fetchingCovers, setFetching] = useState(false);
  const [coverProgress, setProgress] = useState({ current: 0, total: 0 });
  const [preview, setPreview]         = useState<ParsedBook[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
    const reader = new FileReader();

    reader.onload = async () => {
      try {
        const books = isExcel
          ? await parseExcel(reader.result as ArrayBuffer)
          : parseCSV(reader.result as string);

        if (!books.length) {
          toast({ title: "No se encontraron libros", description: "Verifica que el archivo tenga columnas: Título, Autor, Páginas...", variant: "destructive" });
        }
        // Fuera los que ya tienes, para no duplicarlos.
        const have = new Set(existing.map((b) => bookKey(b.title, b.author)));
        const fresh = books.filter((b) => !have.has(bookKey(b.title, b.author)));
        setSkipped(books.length - fresh.length);
        setPreview(fresh);
      } catch (err) {
        toast({ title: "Error al leer el archivo", description: err instanceof Error ? err.message : "Error desconocido", variant: "destructive" });
      }
    };

    if (isExcel) reader.readAsArrayBuffer(file);
    else reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!preview.length) return;

    setFetching(true);
    setProgress({ current: 0, total: preview.length });
    let enriched = preview;
    try {
      enriched = await enrichWithCovers(preview, (current, total) => setProgress({ current, total }));
    } catch {
      // Sin portadas no se pierde nada: se importan los libros tal cual.
    } finally {
      setFetching(false);
    }

    setImporting(true);
    try {
      const libraryBooks  = enriched.filter(b => !b._isWishlist);
      const wishlistBooks = enriched.filter(b => b._isWishlist);
      let libraryCount = 0;
      let wishlistCount = 0;

      if (libraryBooks.length > 0) {
        const toSave = libraryBooks.map(({ _isbn, _isWishlist, ...rest }) => rest);
        const result = await onImport(toSave);
        libraryCount = Array.isArray(result) ? result.length : toSave.length;
      }

      if (wishlistBooks.length > 0 && onImportWishlist) {
        const items = wishlistBooks.map(b => ({ title: b.title, author: b.author, coverUrl: b.coverUrl, totalPages: b.totalPages }));
        await onImportWishlist(items);
        wishlistCount = items.length;
      }

      const parts = [
        libraryCount  > 0 ? `${libraryCount} libro${libraryCount  !== 1 ? "s" : ""} a tu biblioteca` : "",
        wishlistCount > 0 ? `${wishlistCount} libro${wishlistCount !== 1 ? "s" : ""} a la Wish List` : "",
      ].filter(Boolean);

      toast({ title: "Importación completada", description: parts.join(" · ") || "Sin cambios" });
      setOpen(false);
      setPreview([]);
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      toast({ title: "Error al importar", description: err instanceof Error ? err.message : "Error desconocido", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  const libCount  = preview.filter(b => !b._isWishlist).length;
  const wishCount = preview.filter(b => b._isWishlist).length;
  const isWorking = importing || fetchingCovers;

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setPreview([]); }}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-1.5">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Importar</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Importar desde Goodreads</DialogTitle>
          <DialogDescription>En Goodreads, ve a «My Books» → «Import and export» → «Export Library» y sube aquí el archivo .csv que descargas. También vale cualquier CSV o Excel con columnas Título, Autor y Páginas.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleFile} className="hidden" />
            <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full">
              Seleccionar archivo CSV o Excel
            </Button>
            <p className="text-xs text-muted-foreground mt-1.5 text-center">Formatos: .csv · .xlsx · .xls</p>
          </div>

          {skipped > 0 && (
            <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              {skipped === 1 ? "1 libro ya lo tenías y se salta." : `${skipped} libros ya los tenías y se saltan.`}{preview.length === 0 ? " No queda nada nuevo que importar." : ""}
            </p>
          )}

          {preview.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">
                {libCount > 0 && <span>{libCount} a tu biblioteca</span>}
                {libCount > 0 && wishCount > 0 && <span> · </span>}
                {wishCount > 0 && <span>{wishCount} a la Wish List</span>}
              </p>
              <div className="max-h-48 overflow-y-auto rounded-md border divide-y text-sm">
                {preview.slice(0, 20).map((b, i) => (
                  <div key={i} className="p-2 flex justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{b.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{b.author}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {b._isWishlist ? "Wish List" : b.status === "reading" ? "Leyendo" : b.status === "abandoned" ? "Abandonado" : "Terminado"}
                    </span>
                  </div>
                ))}
                {preview.length > 20 && (
                  <p className="p-2 text-center text-xs text-muted-foreground">...y {preview.length - 20} más</p>
                )}
              </div>
              <Button onClick={handleImport} disabled={isWorking} className="w-full">
                {fetchingCovers ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Buscando portadas... {coverProgress.current}/{coverProgress.total}</>
                ) : importing ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Importando...</>
                ) : (
                  `Importar ${preview.length} libro${preview.length !== 1 ? "s" : ""}`
                )}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ExportBooksButton({ books }: { books: Book[] }) {
  const { toast } = useToast();

  const handleExport = async () => {
    if (!books.length) {
      toast({ title: "No hay libros para exportar", variant: "destructive" });
      return;
    }

    const rows = books.map(b => ({
      "Título":        b.title,
      "Autor/a":       b.author,
      "Estado":        b.status === "finished" ? "Terminado" : b.status === "reading" ? "Leyendo" : b.status === "paused" ? "En pausa" : b.status === "abandoned" ? "Abandonado" : "Quiero leer",
      "Género":        b.genre || "",
      "Formato":       b.format || "",
      "Páginas":       b.totalPages || "",
      "Valoración":    b.rating || "",
      "Saga":          b.hasSaga && b.saga ? b.saga : "",
      "Orden en saga": b.sagaOrder || "",
      "Precio (€)":    b.price || "",
      "Fecha de compra": b.purchaseDate || "",
      "Procedencia":   b.source || "",
      "Fecha inicio":  b.startDate || "",
      "Fecha fin":     b.endDate || "",
      "Notas":         b.notes || "",
    }));

    const XLSX = await loadXLSX();
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mis libros");

    // Auto column width
    const colWidths = Object.keys(rows[0]).map(key => ({
      wch: Math.max(key.length, ...rows.map(r => String(r[key as keyof typeof r] || "").length)) + 2
    }));
    ws["!cols"] = colWidths;

    XLSX.writeFile(wb, `mybooktracker_${localToday()}.xlsx`);
    toast({ title: "Exportado correctamente", description: `${books.length} libros exportados a Excel` });
  };

  return (
    <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExport}>
      <Download className="h-4 w-4" />
      <span className="hidden sm:inline">Exportar</span>
    </Button>
  );
}
