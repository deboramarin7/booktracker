import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));
// La cámara no existe en las pruebas: el «escáner» es un botón que devuelve un ISBN.
vi.mock("@/components/BarcodeScanner", async (orig) => {
  const real = await orig<typeof import("@/components/BarcodeScanner")>();
  return {
    ...real,
    canScan: () => true,
    BarcodeScanner: ({ open, onDetected }: { open: boolean; onDetected: (isbn: string) => void }) =>
      open ? <button onClick={() => onDetected("9788408172178")}>leer código</button> : null,
  };
});

import { isValidIsbn13 } from "@/components/BarcodeScanner";
import { BookSearch } from "@/components/BookSearch";

afterEach(() => { cleanup(); invoke.mockReset(); });

describe("ISBN del código de barras", () => {
  it("acepta ISBN-13 de libro con dígito de control correcto", () => {
    expect(isValidIsbn13("9788408172178")).toBe(true);
    expect(isValidIsbn13("9780306406157")).toBe(true);
  });
  it("rechaza códigos que no son de libro o con el control mal", () => {
    expect(isValidIsbn13("9788408172179")).toBe(false); // control incorrecto
    expect(isValidIsbn13("8410000000008")).toBe(false); // EAN de un producto, no de un libro
    expect(isValidIsbn13("97884081721")).toBe(false);
  });
});

describe("escanear desde el buscador", () => {
  const abrirYLeer = (onSelect: ReturnType<typeof vi.fn>) => {
    render(<BookSearch onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Escanear código de barras" }));
    fireEvent.click(screen.getByRole("button", { name: "leer código" }));
  };

  it("si el ISBN da un solo libro, lo elige directamente", async () => {
    invoke.mockResolvedValue({ data: { books: [{ title: "Alas de sangre", author: "Rebecca Yarros", totalPages: 736 }] }, error: null });
    const onSelect = vi.fn();
    abrirYLeer(onSelect);
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ title: "Alas de sangre", totalPages: 736 })));
    expect(invoke).toHaveBeenCalledWith("search-books", { body: { query: "9788408172178" } });
  });

  it("si da varios, los enseña para elegir", async () => {
    invoke.mockResolvedValue({ data: { books: [{ title: "Edición A", author: "X" }, { title: "Edición B", author: "X" }] }, error: null });
    const onSelect = vi.fn();
    abrirYLeer(onSelect);
    await screen.findByText("Edición B");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("si no encuentra nada, lo dice con el ISBN leído", async () => {
    invoke.mockResolvedValue({ data: { books: [] }, error: null });
    abrirYLeer(vi.fn());
    await screen.findByText(/No hemos encontrado el ISBN 9788408172178/);
  });
});
