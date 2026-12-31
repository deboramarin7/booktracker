import { useState, useRef } from "react";
import { Search, Loader as Loader2, ScanBarcode } from "lucide-react";
import { BarcodeScanner, canScan } from "@/components/BarcodeScanner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface BookSearchResult {
  title: string;
  author: string;
  coverUrl?: string;
  totalPages: number;
  genre?: string;
  sagaName?: string;
  sagaOrder?: string;
  spanish?: boolean;
}

interface BookSearchProps {
  onSelect: (result: BookSearchResult) => void;
}

/** Resultado tal como lo devuelve la edge function "search-books". */
interface RawSearchBook {
  title?: string;
  author?: string;
  coverUrl?: string;
  totalPages?: number;
  genre?: string;
  sagaName?: string;
  language?: string;
  [key: string]: unknown;
}

// Búsqueda con la función search-books (Open Library + Google Books): título, autor o ISBN
async function searchBooks(query: string): Promise<BookSearchResult[]> {
  try {
    const { data, error } = await supabase.functions.invoke("search-books", {
      body: { query }, // la función search-books busca a la vez en Open Library y Google Books
    });
const books = Array.isArray(data) ? data : (data?.books || []);
if (error || !books.length) return [];
return (books as RawSearchBook[]).map((b) => ({
      title:      b.title      || "",
      author:     b.author     || "",
      coverUrl:   b.coverUrl   || undefined,
      totalPages: b.totalPages || 0,
      genre:      b.genre      || undefined,
      sagaName:   b.sagaName   ? String(b.sagaName).trim() || undefined : undefined,
      sagaOrder:  b.sagaOrder  ? String(b.sagaOrder).trim() || undefined : undefined,
      spanish:    b.language === "es",
    }));
  } catch {
    return [];
  }
}

export function BookSearch({ onSelect }: BookSearchProps) {
  const [query, setQuery]       = useState("");
  const [results, setResults]   = useState<BookSearchResult[]>([]);
  const [loading, setLoading]   = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState<string | null>(null);

  const search = async (q: string): Promise<BookSearchResult[]> => {
    if (!q.trim()) { setResults([]); setSearched(false); return []; }
    setLoading(true);
    setSearched(true);
    setResults([]);
    try {
      const books = await searchBooks(q.trim());
      setResults(books);
      return books;
    } finally {
      setLoading(false);
    }
  };

  // Código leído con la cámara: se busca por ISBN y, si sale un único libro, se elige solo.
  const handleScanned = async (isbn: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQuery(isbn);
    setScanned(isbn);
    const books = await search(isbn);
    if (books.length === 1) { onSelect(books[0]); setResults([]); setQuery(""); setSearched(false); setScanned(null); }
  };

  const handleChange = (value: string) => {
    setScanned(null);
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) { setResults([]); setSearched(false); return; }
    debounceRef.current = setTimeout(() => search(value), 400);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Buscar por título, autor o ISBN..."
          className="h-10 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (debounceRef.current) clearTimeout(debounceRef.current);
              search(query);
            }
          }}
        />
        {canScan() && (
          <Button type="button" size="sm" variant="outline" onClick={() => setScanning(true)} className="h-10 w-10 shrink-0 px-0" title="Escanear código de barras" aria-label="Escanear código de barras">
            <ScanBarcode className="h-4 w-4" />
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => { if (debounceRef.current) clearTimeout(debounceRef.current); search(query); }}
          disabled={loading}
          className="h-10 w-10 px-0"
        >
          {loading
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <Search className="h-3.5 w-3.5" />
          }
        </Button>
      </div>

      {results.length > 0 && (
        <div className="max-h-72 divide-y divide-border/40 overflow-y-auto rounded-xl border border-border/50 bg-popover" style={{ scrollbarWidth: "thin" }}>
          {results.map((r, i) => (
            <button
              key={i}
              type="button"
              className="flex w-full items-center gap-3 p-2.5 text-left transition-colors hover:bg-primary/[0.07]"
              onClick={() => { onSelect(r); setResults([]); setQuery(""); setSearched(false); }}
            >
              {r.coverUrl ? (
                <img src={r.coverUrl} alt="" className="h-16 w-11 shrink-0 rounded-md object-cover shadow" style={{ transform: "none" }} />
              ) : (
                <div className="h-16 w-11 shrink-0 rounded-md bg-muted" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{r.title}</p>
                <p className="truncate text-xs text-muted-foreground">{r.author}</p>
                <p className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
                  {r.sagaName && <span className="text-primary">{r.sagaName}{r.sagaOrder ? ` #${r.sagaOrder}` : ""}</span>}
                  {r.totalPages > 0 && <span>{r.totalPages} págs.</span>}
                  {r.spanish && <span>· en español</span>}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {searched && results.length === 0 && !loading && (
        <p className="text-xs text-muted-foreground text-center py-2">
          {scanned ? `No hemos encontrado el ISBN ${scanned}. Prueba a buscarlo por título.` : "No se encontraron resultados"}
        </p>
      )}

      <BarcodeScanner open={scanning} onOpenChange={setScanning} onDetected={handleScanned} />
    </div>
  );
}
