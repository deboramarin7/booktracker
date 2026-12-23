/**
 * Versión ligera de una portada para mostrarla en pequeño (listas, estanterías, bingo…).
 * Amazon y Open Library sirven la misma imagen a menor tamaño si se pide en la URL;
 * el resto se deja igual. Si la versión pequeña fallara, quien la usa vuelve a la original.
 */
export function smallCover(url?: string | null): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    if (/(^|\.)media-amazon\.com$|(^|\.)ssl-images-amazon\.com$/.test(u.hostname)) {
      const m = u.pathname.match(/^(\/images\/I\/[^./]+)(?:\.[^/]*?)?\.(jpe?g|png|webp)$/i);
      if (m) { u.pathname = `${m[1]}._SY400_.${m[2]}`; return u.toString(); }
    }
    if (u.hostname === "covers.openlibrary.org") {
      u.pathname = u.pathname.replace(/-L\.jpg$/i, "-M.jpg");
      return u.toString();
    }
  } catch { /* URL rara: se usa tal cual */ }
  return url;
}
