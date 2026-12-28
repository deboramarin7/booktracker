import { supabase } from "@/integrations/supabase/client";
import { localToday } from "@/lib/formUtils";

type Row = Record<string, unknown>;

const STATUS: Record<string, string> = {
  "want-to-read": "Quiero leer",
  reading: "Leyendo",
  paused: "En pausa",
  finished: "Terminado",
  abandoned: "Abandonado",
};

/** Nombre de columna en la base de datos → encabezado en el Excel. */
const HEADERS: Record<string, string> = {
  title: "Título",
  author: "Autor/a",
  saga: "Saga",
  saga_order: "Nº en la saga",
  has_saga: "Es de una saga",
  genre: "Género",
  format: "Formato",
  source: "Procedencia",
  price: "Precio",
  status: "Estado",
  total_pages: "Páginas",
  pages_read: "Páginas leídas",
  start_date: "Empezado",
  end_date: "Terminado",
  started_at: "Empezado",
  finished_at: "Terminado",
  rating: "Valoración",
  notes: "Notas / reseña",
  tags: "Etiquetas",
  synopsis: "Sinopsis",
  cover_url: "Portada",
  added_at: "Añadido",
  priority: "Prioridad",
  book: "Libro",
  year: "Año",
  month: "Mes",
  goal: "Objetivo",
  date: "Día",
  emoji: "Emoji",
  rule_type: "Tipo de reto",
  rule_value: "Valor",
  target: "Meta",
  created_at: "Creado",
  updated_at: "Actualizado",
};

const HIDDEN = new Set(["id", "user_id", "book_id", "winner_id", "notes_backup"]);

/** Fechas con hora → solo el día, listas → texto, estados → en español. */
function cell(key: string, value: unknown): unknown {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (key === "status" && typeof value === "string") return STATUS[value] ?? value;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return value.slice(0, 10);
  if (typeof value === "object") return JSON.stringify(value);
  return value;
}

function sheetRows(rows: Row[], titles: Map<string, string>): Row[] {
  return rows.map((row) => {
    const out: Row = {};
    if (typeof row.book_id === "string") out["Libro"] = titles.get(row.book_id) ?? "";
    Object.entries(row).forEach(([key, value]) => {
      if (HIDDEN.has(key)) return;
      out[HEADERS[key] ?? key] = cell(key, value);
    });
    return out;
  });
}

/** Cambia los id de libros que aparezcan (p. ej. en el libro del año) por su título. */
function withTitles(value: unknown, titles: Map<string, string>): unknown {
  if (typeof value === "string") return titles.get(value) ?? value;
  if (Array.isArray(value)) return value.map((v) => withTitles(v, titles)).join(", ");
  if (value && typeof value === "object") {
    return Object.entries(value as Row).map(([k, v]) => `${k}: ${withTitles(v, titles)}`).join(" · ");
  }
  return value ?? "";
}

async function read(table: string, userId: string): Promise<Row[]> {
  const { data, error } = await supabase.from(table as "books").select("*").eq("user_id", userId);
  if (error) throw new Error(`No se pudo leer ${table}: ${error.message}`);
  return (data ?? []) as Row[];
}

/** Descarga un Excel con todos los datos del usuario, una hoja por tipo de dato. */
export async function downloadMyData(userId: string, extra: { profile?: Record<string, unknown> }) {
  const XLSX = await import("xlsx");
  const [books, wishlist, rereads, active, goals, monthly, habits, bookOfYear, custom] = await Promise.all([
    read("books", userId),
    read("wishlist", userId),
    read("book_rereads", userId),
    read("active_rereads", userId),
    read("reading_goals", userId),
    read("monthly_goals", userId),
    read("reading_habits", userId),
    read("book_of_year_selections", userId),
    read("custom_achievements", userId),
  ]);
  const titles = new Map(books.map((b) => [String(b.id), String(b.title)]));
  const byDate = (key: string) => (a: Row, b: Row) => String(b[key] ?? "").localeCompare(String(a[key] ?? ""));

  const sheets: [string, Row[]][] = [
    ["Libros", sheetRows([...books].sort(byDate("end_date")), titles)],
    ["Wish List", sheetRows(wishlist, titles)],
    ["Relecturas", sheetRows([...rereads].sort(byDate("finished_at")), titles)],
    ["Releyendo ahora", sheetRows(active, titles)],
    ["Objetivos anuales", sheetRows(goals, titles)],
    ["Objetivos mensuales", sheetRows(monthly, titles)],
    ["Días de lectura", habits.map((h) => ({ Día: cell("date", h.date) })).sort((a, b) => String(b.Día).localeCompare(String(a.Día)))],
    ["Libro del año", bookOfYear.map((row) => ({
      Año: row.year,
      Ganador: withTitles(row.winner_id, titles),
      Finalistas: withTitles(row.finalists, titles),
      Semifinalistas: withTitles(row.semifinalists, titles),
      "Elegidos por mes": withTitles(row.monthly_picks, titles),
    }))],
    ["Logros propios", sheetRows(custom, titles)],
    ["Perfil", Object.entries(extra.profile ?? {}).map(([key, value]) => ({ Dato: key, Valor: withTitles(value, titles) }))],
  ];

  const wb = XLSX.utils.book_new();
  sheets.forEach(([name, rows]) => {
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ "": "Sin datos" }]);
    // Ancho de columna según el contenido (con un máximo para las reseñas).
    const headers = Object.keys(rows[0] ?? { "": "" });
    ws["!cols"] = headers.map((h) => ({
      wch: Math.min(50, Math.max(h.length, ...rows.map((r) => String(r[h] ?? "").length)) + 2),
    }));
    XLSX.utils.book_append_sheet(wb, ws, name);
  });
  XLSX.writeFile(wb, `mybooktracker-mis-datos-${localToday()}.xlsx`);
}

/**
 * Elimina la cuenta y todos sus datos. Borra primero la foto de perfil
 * (Storage) y después llama a la función delete_my_account de la base de
 * datos, que borra las filas del usuario y el propio usuario.
 * Devuelve un mensaje de error o null si todo fue bien.
 */
export async function deleteMyAccount(userId: string): Promise<string | null> {
  await supabase.storage.from("avatars").remove([`${userId}/avatar.jpg`]);
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return error.message;
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("book-tracker") || key.startsWith("booktracker"))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* sin almacenamiento local que limpiar */
  }
  return null;
}
