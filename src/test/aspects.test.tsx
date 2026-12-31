import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { cleanAspects, sameAspects, aspectsToText, summarizeAspects } from "@/lib/aspects";
import { AspectRatingsInput } from "@/components/AspectRatings";

afterEach(cleanup);

describe("valoración por aspectos", () => {
  it("limpia valores raros", () => {
    expect(cleanAspects({ trama: 4, ritmo: 9, otra: 3, personajes: "5", final: 0 })).toEqual({ trama: 4, personajes: 5 });
    expect(cleanAspects(null)).toEqual({});
  });
  it("compara y pasa a texto", () => {
    expect(sameAspects({ trama: 4 }, { trama: 4 })).toBe(true);
    expect(sameAspects({ trama: 4 }, {})).toBe(false);
    expect(aspectsToText({ ritmo: 3, trama: 5 })).toBe("Trama 5, Ritmo 3");
  });
  it("resume medias y mejores libros, contando cada libro una vez", () => {
    const res = summarizeAspects([
      { id: "a", title: "A", aspectRatings: { trama: 5, ritmo: 2 } },
      { id: "a", title: "A", aspectRatings: { trama: 5, ritmo: 2 } },
      { id: "b", title: "B", aspectRatings: { trama: 3, ritmo: 4 } },
      { id: "c", title: "C" },
    ]);
    expect(res.map((r) => r.key)).toEqual(["trama", "ritmo"]);
    expect(res[0].average).toBe(4);
    expect(res[0].best).toEqual([{ title: "A", score: 5 }]);
    expect(res[1].average).toBe(3);
  });
  it("el selector se abre, puntúa y quita", () => {
    const onChange = vi.fn();
    const { rerender } = render(<AspectRatingsInput value={{}} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /valorar por aspectos/i }));
    fireEvent.click(screen.getByRole("button", { name: "Trama: 4 estrellas" }));
    expect(onChange).toHaveBeenLastCalledWith({ trama: 4 });
    rerender(<AspectRatingsInput value={{ trama: 4 }} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Trama: 4 estrellas" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });
});
