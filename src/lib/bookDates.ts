/** Fechas de lectura: hoy en formato AAAA-MM-DD, fecha legible y días entre dos fechas. */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const displayDate = (date?: string) =>
  date ? new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
export const daysBetween = (from?: string, to?: string) => {
  if (!from || !to) return null;
  const d = Math.round((new Date(`${to.slice(0, 10)}T12:00:00`).getTime() - new Date(`${from.slice(0, 10)}T12:00:00`).getTime()) / 86400000) + 1;
  return d > 0 ? d : null;
};
