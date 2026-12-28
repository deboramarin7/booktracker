/**
 * Leer y escribir archivos de Excel (.xlsx).
 * Usa read-excel-file y write-excel-file, que se cargan solo cuando hacen falta
 * (al importar o descargar) para no hacer más pesada la web.
 */

type Cell = string | number | boolean | Date | null;

/** Pasa una fecha de Excel a «AAAA-MM-DD» (Excel guarda las fechas sin hora ni zona). */
function dateToIso(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Devuelve las filas de la primera hoja: fechas como «AAAA-MM-DD», celdas vacías como "". */
export async function readFirstSheet(file: ArrayBuffer | Blob): Promise<(string | number | boolean)[][]> {
  const { readSheet } = await import("read-excel-file/universal");
  const rows = (await readSheet(file)) as unknown as Cell[][];
  return rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? "" : cell instanceof Date ? dateToIso(cell) : cell)));
}

export interface SheetToWrite {
  name: string;
  rows: Record<string, unknown>[];
  /** Ancho máximo de columna (en caracteres). */
  maxWidth?: number;
}

const toCell = (value: unknown): Cell => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" || typeof value === "boolean" || value instanceof Date) return value;
  return String(value);
};

/** Crea el .xlsx (una o varias hojas): se puede pedir como Blob o como ArrayBuffer. */
export async function buildWorkbook(sheets: SheetToWrite[]): Promise<{ toBlob(): Promise<Blob>; toArrayBuffer(): Promise<ArrayBuffer> }> {
  const { default: writeExcelFile } = await import("write-excel-file/universal");
  const parts = sheets.map(({ name, rows, maxWidth = 60 }) => {
    const list = rows.length ? rows : [{ "": "Sin datos" }];
    const headers = Object.keys(list[0]);
    const data: Cell[][] = [
      headers.map((h) => h),
      ...list.map((r) => headers.map((h) => toCell(r[h]))),
    ];
    const columns = headers.map((h) => ({
      width: Math.min(maxWidth, Math.max(h.length, ...list.map((r) => String(r[h] ?? "").length)) + 2),
    }));
    // Excel no admite ciertos caracteres en el nombre de la hoja ni más de 31 letras.
    return { sheet: name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31), data, columns, dateFormat: "dd/mm/yyyy" };
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (writeExcelFile as any)(parts);
}

/** Crea el .xlsx y lo descarga con ese nombre. */
export async function downloadWorkbook(fileName: string, sheets: SheetToWrite[]) {
  const blob = await (await buildWorkbook(sheets)).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
