/** Barra de desplazamiento a juego con el tema para las ventanas largas. */
export const themedScrollbar = { scrollbarWidth: "thin", scrollbarColor: "color-mix(in srgb, var(--primary) 45%, transparent) transparent" } as const;

/** Fecha de hoy en hora local (AAAA-MM-DD). */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
