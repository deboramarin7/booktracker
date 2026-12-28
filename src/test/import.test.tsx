import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildWorkbook, readFirstSheet } from "@/lib/excel";
import { ImportBooksDialog } from "@/components/ImportExportBooks";

const fake = await vi.hoisted(async () => (await import("./fakeSupabase")).createFakeSupabase());
vi.mock("@/integrations/supabase/client", () => ({ supabase: fake.client }));

afterEach(cleanup);

async function importar(file: File, existing: { title: string; author: string }[] = []) {
  const onImport = vi.fn(async () => {});
  const onImportWishlist = vi.fn(async () => {});
  render(<ImportBooksDialog onImport={onImport} onImportWishlist={onImportWishlist} existing={existing} />);
  fireEvent.click(screen.getByRole("button", { name: "Importar" }));
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
  fireEvent.click(await screen.findByRole("button", { name: /^Importar \d+ libro/ }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const biblioteca = (onImport.mock.calls as unknown as [Record<string, unknown>[]][])[0]?.[0] ?? [];
  const deseos = (onImportWishlist.mock.calls as unknown as [Record<string, unknown>[]][])[0]?.[0] ?? [];
  return { biblioteca, deseos };
}

const GOODREADS = [
  "Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review",
  '1,"Alas de sangre (Empíreo, #1)",Rebecca Yarros,"Yarros, Rebecca",,"=""8408279998""","=""9788408279990""",5,4.58,Planeta,Hardcover,730,2023,2023,2024/05/12,2024/04/01,,,read,"Dragones, magia<br/>y ""salseo"""',
  '2,Deseo,Autora Dos,"Dos, Autora",,"=""""","=""""",0,4.00,X,Paperback,300,2020,2020,,2024/06/01,to-read,to-read (#1),to-read,',
  '3,En curso,Autor Tres,"Tres, Autor",,"=""""","=""""",0,4.00,X,Kindle Edition,200,2020,2020,,2024/07/01,currently-reading,currently-reading (#1),currently-reading,',
  '4,Repetido,Autor Cuatro,"Cuatro, Autor",,"=""""","=""""",3,4.00,X,Paperback,100,2020,2020,2023/01/05,2023/01/01,,,read,',
].join("\n");

describe("importar", () => {
  it("lee el archivo de Goodreads: saga, reseña, fechas, estados y duplicados", async () => {
    const { biblioteca, deseos } = await importar(
      new File([GOODREADS], "goodreads.csv", { type: "text/csv" }),
      [{ title: "repetido", author: "Autor Cuatro" }],
    );
    expect(biblioteca).toHaveLength(2);
    expect(biblioteca[0]).toMatchObject({
      title: "Alas de sangre", author: "Rebecca Yarros", hasSaga: true, saga: "Empíreo", sagaOrder: "1", rating: 5,
      totalPages: 730, pagesRead: 730, status: "finished", endDate: "2024-05-12", format: "Físico",
      notes: 'Dragones, magia\ny "salseo"', coverUrl: "https://ejemplo.com/portada.jpg",
    });
    expect(biblioteca[1]).toMatchObject({ title: "En curso", status: "reading", format: "Digital", startDate: "2024-07-01", endDate: undefined });
    expect(deseos).toEqual([expect.objectContaining({ title: "Deseo", author: "Autora Dos", totalPages: 300 })]);
  });

  it("usa el estado de Goodreads aunque el libro esté también en estanterías propias", async () => {
    const csv = [
      "Title,Author,Bookshelves,Bookshelves with positions,Exclusive Shelf",
      'Pendiente,A,"fantasia, to-read","fantasia (#1), to-read (#2)",to-read',
      'Pendiente sin repetir,B,fantasia,fantasia (#2),to-read',
      'En curso,C,"fantasia, currently-reading","fantasia (#3), currently-reading (#1)",currently-reading',
      "Leído,D,fantasia,fantasia (#4),read",
      "Dejado,E,dnf,dnf (#1),read",
      "Dejado aparte,F,did-not-finish,did-not-finish (#1),did-not-finish",
    ].join("\n");
    const { biblioteca, deseos } = await importar(new File([csv], "goodreads.csv"));
    expect(deseos.map((b) => b.title)).toEqual(["Pendiente", "Pendiente sin repetir"]);
    expect(biblioteca.map((b) => [b.title, b.status])).toEqual([
      ["En curso", "reading"], ["Leído", "finished"], ["Dejado", "abandoned"], ["Dejado aparte", "abandoned"],
    ]);
  });

  it("si solo hay columna de estanterías, busca el estado entre ellas", async () => {
    const csv = 'Title,Author,Bookshelves\nPendiente,A,"fantasia, to-read"\nEn curso,B,"currently-reading, fantasia"\nLeído,C,fantasia';
    const { biblioteca, deseos } = await importar(new File([csv], "goodreads.csv"));
    expect(deseos.map((b) => b.title)).toEqual(["Pendiente"]);
    expect(biblioteca.map((b) => [b.title, b.status])).toEqual([["En curso", "reading"], ["Leído", "finished"]]);
  });

  it("lee un Excel en español con decimales y fechas día/mes/año", async () => {
    const blob = await buildWorkbook([{ name: "Libros", rows: [
      { "Título": "Ñandú y otros cuentos", "Autor": "José Núñez", "Páginas": 210, "Valoración": "4,3", "Fecha de lectura": "05/03/2026" },
      { "Título": "", "Autor": "Fila sin título", "Páginas": 1, "Valoración": 1, "Fecha de lectura": "" },
    ] }]);
    const { biblioteca } = await importar(new File([await blob.toArrayBuffer()], "libros.xlsx"));
    expect(biblioteca).toHaveLength(1);
    expect(biblioteca[0]).toMatchObject({ title: "Ñandú y otros cuentos", author: "José Núñez", totalPages: 210, rating: 4.3, endDate: "2026-03-05" });
  });

  it("lee las celdas que Excel guarda como fecha", async () => {
    const blob = await buildWorkbook([{ name: "Libros", rows: [
      { "Título": "Con fecha de verdad", "Autor": "Alguien", "Fecha de lectura": new Date(Date.UTC(2026, 11, 28)) },
    ] }]);
    const { biblioteca } = await importar(new File([await blob.toArrayBuffer()], "fechas.xlsx"));
    expect(biblioteca[0]).toMatchObject({ title: "Con fecha de verdad", endDate: "2026-12-28" });
  });

  it("lo que se descarga se puede volver a leer igual (varias hojas, acentos, vacíos)", async () => {
    const blob = await buildWorkbook([
      { name: "Mis libros", rows: [{ "Título": "Alas de sangre", "Páginas": 730, "Notas": "" }] },
      { name: "Sin nada", rows: [] },
    ]);
    const rows = await readFirstSheet(await blob.toArrayBuffer());
    expect(rows[0]).toEqual(["Título", "Páginas", "Notas"]);
    expect(rows[1].slice(0, 2)).toEqual(["Alas de sangre", 730]);
  });
});
