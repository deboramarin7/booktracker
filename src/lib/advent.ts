export const isAdventMonth = (date = new Date()) => date.getMonth() === 11;

/** ¿Debe salir «Adviento» en el menú? Todo diciembre hasta Nochebuena; después, solo si quedan casillas sin abrir. */
export function showAdventInMenu(userId: string | undefined, date = new Date()) {
  if (!isAdventMonth(date)) return false;
  if (date.getDate() <= 24) return true;
  try {
    const opened: number[] = JSON.parse(localStorage.getItem(storageKey(userId, date.getFullYear())) || "[]");
    return new Set(opened.filter((d) => d >= 1 && d <= 24)).size < 24;
  } catch {
    return true;
  }
}

export function storageKey(userId: string | undefined, year: number) {
  return `booktracker-advent-${userId ?? "anon"}-${year}`;
}
