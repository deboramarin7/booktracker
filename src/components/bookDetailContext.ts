import { createContext, useContext } from "react";

/** Abre la ficha de un libro desde cualquier página (id del libro o "reread-<id>"). */
export interface BookDetailContextType {
  openBook: (id: string) => void;
}

export const BookDetailContext = createContext<BookDetailContextType>({ openBook: () => {} });

export function useBookDetail() {
  return useContext(BookDetailContext);
}
