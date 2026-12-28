import { describe, expect, it } from "vitest";
import { formatRating, normalizeRating, parseRating } from "@/lib/rating";
import { formatPrice, parsePrice } from "@/lib/money";
import { getBookMonth, getBookYear, parseFlexibleDate } from "@/lib/dateUtils";

describe("valoraciones", () => {
  it("acepta coma o punto y limita de 0 a 5", () => {
    expect(parseRating("4,3")).toBe(4.3);
    expect(parseRating("4.3")).toBe(4.3);
    expect(parseRating("9")).toBe(5);
    expect(parseRating("hola")).toBeNull();
    expect(normalizeRating(-1)).toBe(0);
    expect(formatRating(4.3)).toBe("4,3");
  });
});

describe("precios", () => {
  it("entiende los formatos habituales", () => {
    expect(parsePrice("22,90 €")).toBe(22.9);
    expect(parsePrice("9€")).toBe(9);
    expect(parsePrice("")).toBe(0);
    expect(formatPrice("22.7")).toBe("22,70 €");
  });
});

describe("fechas", () => {
  it("lee día/mes/año como en España, no como en Estados Unidos", () => {
    const d = parseFlexibleDate("05/03/2026")!;
    expect([d.getDate(), d.getMonth() + 1, d.getFullYear()]).toEqual([5, 3, 2026]);
  });
  it("un libro cuenta en el mes en que se terminó", () => {
    const libro = { startDate: "2025-12-20", endDate: "2026-01-03", addedAt: "2026-06-01" };
    expect([getBookYear(libro), getBookMonth(libro)]).toEqual([2026, 0]);
  });
});
