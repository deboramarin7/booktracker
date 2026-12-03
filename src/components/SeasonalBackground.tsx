/**
 * Fondo de temporada: motivos suaves repartidos por la página según la estación.
 *  · Invierno  (21 dic – 21 mar): copos de nieve
 *  · Primavera (22 mar – 21 jun): flores
 *  · Verano    (22 jun – 21 sep): helados y soles
 *  · Otoño     (22 sep – 20 dic): hojas y calabazas
 * Dibujos propios en SVG; se repiten como un papel pintado muy tenue.
 */
import { useEffect, useState } from "react";
import { useTheme } from "@/hooks/useTheme";

export type Season = "winter" | "spring" | "summer" | "autumn";

export const SEASON_LABELS: Record<Season, string> = {
  winter: "invierno ❄️",
  spring: "primavera 🌸",
  summer: "verano 🍦",
  autumn: "otoño 🍂",
};

export function currentSeason(date = new Date()): Season {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  if (md >= 1221 || md <= 321) return "winter";
  if (md <= 621) return "spring";
  if (md <= 921) return "summer";
  return "autumn";
}

const KEY = "booktracker-season-bg";

/** Preferencia de mostrar el fondo de temporada (activado por defecto). */
export function useSeasonalBackground() {
  const read = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
  const [on, setOn] = useState(read);
  useEffect(() => {
    const sync = () => setOn(read());
    window.addEventListener("season-bg-changed", sync);
    return () => window.removeEventListener("season-bg-changed", sync);
  }, []);
  const toggle = () => {
    const next = !on;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* sin almacenamiento */ }
    setOn(next);
    window.dispatchEvent(new Event("season-bg-changed"));
  };
  return { on, toggle, season: currentSeason() };
}

// —— Motivos (cada uno dibujado en una caja de unos 40×40) ——
const snowflake = (c: string) =>
  `<g stroke="${c}" stroke-width="2.2" stroke-linecap="round" fill="none">` +
  [0, 60, 120].map((a) => `<g transform="rotate(${a} 20 20)"><path d="M20 3 L20 37"/><path d="M20 9 L15 5 M20 9 L25 5 M20 31 L15 35 M20 31 L25 35"/></g>`).join("") +
  `</g>`;

const flower = (petal: string, center: string) =>
  [0, 72, 144, 216, 288].map((a) => `<ellipse cx="20" cy="10" rx="6" ry="9" fill="${petal}" transform="rotate(${a} 20 20)"/>`).join("") +
  `<circle cx="20" cy="20" r="5.5" fill="${center}"/>`;

const tulip = (c: string) =>
  `<path d="M20 38 L20 20" stroke="#5aa055" stroke-width="2.5"/><path d="M20 30 C14 28 12 24 12 22 C16 23 19 26 20 30Z" fill="#5aa055"/>` +
  `<path d="M11 8 L15 13 L20 6 L25 13 L29 8 L28 18 C27 23 23 25 20 25 C17 25 13 23 12 18Z" fill="${c}"/>`;

const iceCream = (scoop: string) =>
  `<path d="M13 19 L20 38 L27 19Z" fill="#d9a35b"/><path d="M15 23 L25 23 M16 27 L24 27" stroke="#b8823e" stroke-width="1.2"/>` +
  `<circle cx="20" cy="14" r="8" fill="${scoop}"/><circle cx="25" cy="8" r="2" fill="#e8364f"/>`;

const sun = (c: string) =>
  `<circle cx="20" cy="20" r="7" fill="${c}"/>` +
  [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M20 4 L20 9" stroke="${c}" stroke-width="2.5" stroke-linecap="round" transform="rotate(${a} 20 20)"/>`).join("");

const leaf = (c: string) =>
  `<path d="M20 37 L20 26" stroke="#8a5a2b" stroke-width="2"/>` +
  `<path d="M20 27 L13 30 L14 25 L6 22 L10 19 L5 12 L13 13 L14 6 L18 11 L20 3 L22 11 L26 6 L27 13 L35 12 L30 19 L34 22 L26 25 L27 30Z" fill="${c}"/>`;

const oakLeaf = (c: string) =>
  `<path d="M20 4 C26 8 30 15 28 24 C26 31 22 34 20 37 C18 34 14 31 12 24 C10 15 14 8 20 4Z" fill="${c}"/><path d="M20 8 L20 36" stroke="#6b3f1d" stroke-width="1.3" opacity="0.6"/>`;

const pumpkin = () =>
  `<ellipse cx="13" cy="24" rx="8" ry="11" fill="#e07a24"/><ellipse cx="27" cy="24" rx="8" ry="11" fill="#e07a24"/>` +
  `<ellipse cx="20" cy="24" rx="8" ry="12" fill="#f08c2e"/><path d="M20 12 C20 9 22 6 25 5" stroke="#5a7a2c" stroke-width="3" fill="none" stroke-linecap="round"/>`;

// En modo claro los colores pálidos se pierden sobre el blanco: versión más intensa.
const MOTIFS_LIGHT: Record<Season, string[]> = {
  winter: [snowflake("#4f86cf"), snowflake("#7aa7e0"), snowflake("#3a6fb8")],
  spring: [flower("#f26aa0", "#f2b705"), flower("#9a78f0", "#f2c94c"), tulip("#e8476d"), flower("#f59ac0", "#f2b705")],
  summer: [iceCream("#f26aa0"), iceCream("#38b98a"), sun("#f5a700"), iceCream("#f2c14e")],
  autumn: [leaf("#d9622b"), oakLeaf("#c98a2a"), leaf("#b8432b"), pumpkin()],
};

const MOTIFS: Record<Season, string[]> = {
  winter: [snowflake("#cfe6ff"), snowflake("#ffffff"), snowflake("#a9d2ff")],
  spring: [flower("#ff9ec7", "#ffd23f"), flower("#c8a6ff", "#ffe08a"), tulip("#ff6b8b"), flower("#ffffff", "#ffcf4d")],
  summer: [iceCream("#ff9ec7"), iceCream("#8fe3c4"), sun("#ffc93c"), iceCream("#fff1c9")],
  autumn: [leaf("#d9622b"), oakLeaf("#c98a2a"), leaf("#b8432b"), pumpkin()],
};

/** Papel pintado de 360×360 con los motivos repartidos y girados (siempre igual). */
function patternUrl(season: Season, light = false): string {
  const motifs = (light ? MOTIFS_LIGHT : MOTIFS)[season];
  const spots = [
    [24, 30, -15, 0.9], [150, 18, 20, 0.7], [280, 46, -30, 1], [92, 118, 35, 0.8], [214, 136, -10, 1.1],
    [330, 170, 15, 0.75], [30, 210, 25, 1], [140, 236, -25, 0.85], [262, 262, 40, 0.9], [70, 318, -5, 0.7], [196, 330, 10, 1],
  ];
  const items = spots.map(([x, y, r, s], i) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-20 -20)">${motifs[i % motifs.length]}</g>`
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360">${items}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function SeasonalBackground() {
  const { on, season } = useSeasonalBackground();
  const { dark } = useTheme();
  if (!on) return null;
  return (
    <div
      className="seasonal-bg pointer-events-none fixed inset-0 z-0"
      style={{ backgroundImage: patternUrl(season, !dark), backgroundSize: "360px 360px" }}
      aria-hidden="true"
    />
  );
}
