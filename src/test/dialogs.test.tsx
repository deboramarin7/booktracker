import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddBookDialog } from "@/components/AddBookDialog";
import { EditBookDialog } from "@/components/EditBookDialog";
import { BooksContext, type BooksContextType } from "@/components/BooksContext";
import type { Book } from "@/hooks/useBooks";
import { localToday } from "@/lib/formUtils";

const fake = await vi.hoisted(async () => (await import("./fakeSupabase")).createFakeSupabase());
vi.mock("@/integrations/supabase/client", () => ({ supabase: fake.client }));

afterEach(cleanup);

const libro: Book = {
  id: "1", title: "Alas de sangre", author: "Rebecca Yarros", hasSaga: true, saga: "Empíreo", sagaOrder: "1",
  genre: "Romantasy", format: "Físico", source: "Comprado", price: "22,90", startDate: "2026-01-02", endDate: "2026-01-20",
  pagesRead: 730, totalPages: 730, rating: 4.5, notes: "", status: "finished", tags: [], addedAt: "2026-01-01",
};

describe("pasar un libro de la Wish List a la biblioteca", () => {
  const deseo = { id: "w1", title: "Alas de ónix", author: "Rebecca Yarros", priority: 3, status: "Buscar" } as never;
  const abrirConDeseo = (onAdd: ReturnType<typeof vi.fn>) => {
    const onRemoveWish = vi.fn().mockResolvedValue(undefined);
    const ctx = { books: [libro], loading: false } as unknown as BooksContextType;
    render(<BooksContext.Provider value={ctx}><AddBookDialog onAdd={onAdd} wishItems={[deseo]} onRemoveWish={onRemoveWish} /></BooksContext.Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Añadir libro" }));
    fireEvent.change(screen.getByPlaceholderText("Título del libro"), { target: { value: "Alas de ónix" } });
    fireEvent.change(screen.getByPlaceholderText("Nombre del autor/a"), { target: { value: "Rebecca Yarros" } });
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mi biblioteca" }));
    return { onRemoveWish };
  };

  it("si falla al guardar, el libro NO sale de la Wish List y el formulario sigue abierto", async () => {
    const onAdd = vi.fn().mockRejectedValue(new Error("sin conexión"));
    const { onRemoveWish } = abrirConDeseo(onAdd);
    await waitFor(() => expect(onAdd).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Añadir a mi biblioteca" })).not.toBeDisabled());
    expect(onRemoveWish).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Título del libro")).toHaveValue("Alas de ónix");
  });

  it("si se guarda bien, entonces sí sale de la Wish List", async () => {
    let terminar: () => void = () => {};
    const onAdd = vi.fn().mockImplementation(() => new Promise<void>((r) => { terminar = r; }));
    const { onRemoveWish } = abrirConDeseo(onAdd);
    // Mientras se guarda, todavía no se ha quitado de la Wish List.
    await waitFor(() => expect(onAdd).toHaveBeenCalledTimes(1));
    expect(onRemoveWish).not.toHaveBeenCalled();
    terminar();
    await waitFor(() => expect(onRemoveWish).toHaveBeenCalledWith("w1"));
  });
});

describe("ventana de añadir libro", () => {
  const abrir = () => {
    const onAdd = vi.fn();
    const onAddToWishlist = vi.fn();
    const ctx = { books: [libro], loading: false } as unknown as BooksContextType;
    render(<BooksContext.Provider value={ctx}><AddBookDialog onAdd={onAdd} onAddToWishlist={onAddToWishlist} /></BooksContext.Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Añadir libro" }));
    return { onAdd, onAddToWishlist };
  };
  const escribir = (placeholder: string, value: string) => fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

  it("envía los datos escritos, sin espacios de más", () => {
    const { onAdd } = abrir();
    escribir("Título del libro", "  Nosotros en la luna ");
    escribir("Nombre del autor/a", "Alice Kellen");
    escribir("350", "480");
    escribir("0", "25");
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mi biblioteca" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0]).toMatchObject({
      title: "Nosotros en la luna", author: "Alice Kellen", totalPages: 480, pagesRead: 25,
      status: "reading", hasSaga: false, startDate: localToday(), endDate: undefined,
    });
  });

  it("no guarda nada si falta el autor", () => {
    const { onAdd } = abrir();
    escribir("Título del libro", "Sin autor");
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mi biblioteca" }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("«Quiero leerlo» va a la Wish List, no a la biblioteca", () => {
    const { onAdd, onAddToWishlist } = abrir();
    fireEvent.click(screen.getByRole("button", { name: /Quiero leerlo/ }));
    escribir("Título del libro", "Deseo");
    escribir("Nombre del autor/a", "Alguien");
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mi Wish List" }));
    expect(onAdd).not.toHaveBeenCalled();
    expect(onAddToWishlist.mock.calls[0][0]).toMatchObject({ title: "Deseo", author: "Alguien", priority: 3, status: "Buscar" });
  });

  it("avisa si el libro ya está en la biblioteca", () => {
    abrir();
    escribir("Título del libro", "ALAS DE SANGRE");
    expect(screen.getByText(/Ya tienes/)).toBeInTheDocument();
  });
});

describe("ventana de editar libro", () => {
  const abrir = () => {
    const onSave = vi.fn();
    render(<EditBookDialog book={libro} open onOpenChange={() => {}} onSave={onSave} />);
    return onSave;
  };
  const guardar = () => fireEvent.submit(document.querySelector("form")!);

  it("guardar sin cambiar nada conserva los datos", () => {
    const onSave = abrir();
    guardar();
    // Las etiquetas ya no se editan: no se envían y así se conservan las que hubiera.
    const { id, addedAt, tags, ...datos } = libro;
    expect(onSave).toHaveBeenCalledWith(id, expect.objectContaining({ ...datos }));
    expect(onSave.mock.calls[0][1]).not.toHaveProperty("tags");
    expect(tags).toEqual([]);
    expect(addedAt).toBeTruthy();
  });

  it("al volver a «Leyendo» se borran la fecha de fin y la valoración", () => {
    const onSave = abrir();
    fireEvent.click(screen.getByRole("button", { name: /Leyendo/ }));
    guardar();
    expect(onSave.mock.calls[0][1]).toMatchObject({ status: "reading", startDate: "2026-01-02", endDate: "", rating: 0 });
  });
});
