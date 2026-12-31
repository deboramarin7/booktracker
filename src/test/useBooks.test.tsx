import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBooks, type Book } from "@/hooks/useBooks";
import { USER_ID } from "./fakeSupabase";

const fake = await vi.hoisted(async () => (await import("./fakeSupabase")).createFakeSupabase());
vi.mock("@/integrations/supabase/client", () => ({ supabase: fake.client }));
// La sesión llega de useAuth (también sin conexión).
const auth = vi.hoisted(() => ({ user: { id: "" } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth }));

const HOY = "2026-06-15";
const nuevo: Omit<Book, "id" | "addedAt"> = {
  title: "Alas de sangre", author: "Rebecca Yarros", hasSaga: true, saga: "Empíreo", sagaOrder: "1",
  genre: "Romantasy", format: "Físico", source: "Comprado", price: "22,90", purchaseDate: "2026-05-01",
  pagesRead: 0, totalPages: 730, rating: 0, notes: "", status: "reading", tags: ["dragones"],
};

async function abrir() {
  const hook = renderHook(() => useBooks());
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  await waitFor(() => expect(fake.calls.some((c) => c.table === "books" && c.action === "select")).toBe(true));
  await act(async () => {});
  return hook.result;
}

beforeEach(() => {
  auth.user.id = USER_ID;
  fake.reset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${HOY}T12:00:00Z`) });
});
afterEach(() => vi.useRealTimers());

describe("cargar libros", () => {
  it("solo carga los de la persona que ha entrado", async () => {
    fake.tables.books = [
      { id: "a", user_id: USER_ID, title: "Mío", author: "X", rating: "4.3", tags: null, status: "finished" },
      { id: "b", user_id: "otra", title: "Ajeno", author: "Y", rating: 5, tags: null, status: "finished" },
    ];
    const r = await abrir();
    expect(r.current.books.map((b) => b.title)).toEqual(["Mío"]);
    expect(r.current.books[0].rating).toBe(4.3);
    expect(r.current.books[0].tags).toEqual([]);
  });
});

describe("añadir un libro", () => {
  it("guarda todos los datos y lo enseña en la lista", async () => {
    const r = await abrir();
    await act(() => r.current.addBook(nuevo));
    expect(fake.tables.books).toHaveLength(1);
    expect(fake.tables.books[0]).toMatchObject({
      user_id: USER_ID, title: "Alas de sangre", saga: "Empíreo", saga_order: "1", price: "22,90",
      purchase_date: "2026-05-01", total_pages: 730, tags: ["dragones"], start_date: HOY, end_date: null,
    });
    expect(r.current.books[0]).toMatchObject({ title: "Alas de sangre", purchaseDate: "2026-05-01", status: "reading" });
  });

  it("lo quita de la Wish List, sin tocar los demás deseos", async () => {
    fake.tables.wishlist = [
      { id: "w1", user_id: USER_ID, title: "ALAS DE SANGRE", author: "Rebecca Yarros" },
      { id: "w2", user_id: USER_ID, title: "Otro", author: "Rebecca Yarros" },
      { id: "w3", user_id: "otra", title: "Alas de sangre", author: "Rebecca Yarros" },
    ];
    const r = await abrir();
    await act(() => r.current.addBook(nuevo));
    expect(fake.tables.wishlist.map((w) => w.id)).toEqual(["w2", "w3"]);
  });

  it("si Supabase falla, no lo enseña como guardado ni toca la Wish List", async () => {
    fake.tables.wishlist = [{ id: "w1", user_id: USER_ID, title: "Alas de sangre", author: "Rebecca Yarros" }];
    const r = await abrir();
    fake.failNextWith("sin conexión");
    await act(async () => { await expect(r.current.addBook(nuevo)).rejects.toMatchObject({ message: "sin conexión" }); });
    expect(r.current.books).toHaveLength(0);
    expect(fake.tables.wishlist).toHaveLength(1);
  });
});

describe("editar un libro", () => {
  const conUno = async () => {
    const r = await abrir();
    await act(() => r.current.addBook(nuevo));
    return { r, id: r.current.books[0].id };
  };

  it("cambia solo lo que se ha editado", async () => {
    const { r, id } = await conUno();
    await act(() => r.current.updateBook(id, { notes: "Me encanta" }));
    expect(fake.calls.at(-1)).toMatchObject({ table: "books", action: "update", payload: { notes: "Me encanta" } });
    expect(Object.keys(fake.calls.at(-1)!.payload as object)).toEqual(["notes"]);
    expect(r.current.books[0]).toMatchObject({ notes: "Me encanta", title: "Alas de sangre" });
  });

  it("al terminarlo pone la fecha de hoy y todas las páginas", async () => {
    const { r, id } = await conUno();
    await act(() => r.current.updateBook(id, { status: "finished", rating: 4.3 }));
    expect(r.current.books[0]).toMatchObject({ status: "finished", endDate: HOY, pagesRead: 730, rating: 4.3 });
  });

  it("permite borrar la fecha de compra", async () => {
    const { r, id } = await conUno();
    await act(() => r.current.updateBook(id, { purchaseDate: "" }));
    expect(fake.tables.books[0].purchase_date).toBeNull();
  });

  it("si Supabase falla, deja el libro como estaba", async () => {
    const { r, id } = await conUno();
    fake.failNextWith("sin conexión");
    await act(() => r.current.updateBook(id, { title: "Otro" }));
    expect(r.current.books[0].title).toBe("Alas de sangre");
  });
});

describe("borrar e importar", () => {
  it("borra solo el libro elegido", async () => {
    const r = await abrir();
    await act(() => r.current.addBook(nuevo));
    await act(() => r.current.addBook({ ...nuevo, title: "Alas de hierro" }));
    const id = r.current.books.find((b) => b.title === "Alas de sangre")!.id;
    await act(() => r.current.deleteBook(id));
    expect(r.current.books.map((b) => b.title)).toEqual(["Alas de hierro"]);
    expect(fake.tables.books).toHaveLength(1);
  });

  it("importa muchos libros por tandas de 50 sin perder ninguno", async () => {
    const r = await abrir();
    const muchos = Array.from({ length: 120 }, (_, i) => ({ ...nuevo, title: `Libro ${i}` }));
    await act(async () => { await r.current.addBooksInBatch(muchos); });
    expect(fake.calls.filter((c) => c.action === "insert").map((c) => (c.payload as unknown[]).length)).toEqual([50, 50, 20]);
    expect(new Set(r.current.books.map((b) => b.title)).size).toBe(120);
  });
});
