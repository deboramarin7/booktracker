/**
 * Separa los libros con varios autores: "Holly Black, Jaime Valero" →
 * ["Holly Black", "Jaime Valero"]. Así cada persona suma sus libros una sola vez.
 */
export function splitAuthors(value: string | null | undefined): string[] {
  return (value || "")
    .split(/\s*(?:,|;|&|\s\/\s)\s*/)
    .map((name) => name.trim())
    .filter(Boolean);
}
