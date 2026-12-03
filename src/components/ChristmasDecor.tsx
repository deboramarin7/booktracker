/**
 * Decoración navideña de la estantería (dibujos propios).
 * Solo se muestra en temporada: del 1 de diciembre al 6 de enero.
 */
import { useEffect, useState } from "react";

export function isChristmasSeason(date = new Date()) {
  const m = date.getMonth();
  return m === 11 || (m === 0 && date.getDate() <= 6);
}

const KEY = "booktracker-xmas-decor";

/** Preferencia de mostrar la decoración (activada por defecto en temporada). */
export function useChristmasDecor() {
  const inSeason = isChristmasSeason();
  const read = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
  const [on, setOn] = useState(read);
  // Todas las partes de la web (cabeceras y estantería) comparten el mismo botón.
  useEffect(() => {
    const sync = () => setOn(read());
    window.addEventListener("xmas-decor-changed", sync);
    return () => window.removeEventListener("xmas-decor-changed", sync);
  }, []);
  const toggle = () => {
    const next = !on;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* sin almacenamiento */ }
    setOn(next);
    window.dispatchEvent(new Event("xmas-decor-changed"));
  };
  return { inSeason, active: inSeason && on, on, toggle };
}

const BULB_COLORS = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4dabff", "#ff8a3d", "#e86bff"];

/** Guirnalda de luces que cuelga a lo ancho (cable en ondas y bombillas que parpadean). */
export function LightString({ count = 18, className = "", offset = 0 }: { count?: number; className?: string; offset?: number }) {
  const path = Array.from({ length: count }, (_, i) => {
    const x0 = (i / count) * 100;
    const x1 = ((i + 1) / count) * 100;
    return `${i === 0 ? `M${x0} 1` : ""} Q${(x0 + x1) / 2} 9 ${x1} 1`;
  }).join(" ");
  return (
    <div className={`pointer-events-none absolute inset-x-0 h-5 ${className}`} aria-hidden="true">
      <svg className="absolute inset-0 h-3 w-full" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d={path} fill="none" stroke="#1d2a1d" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: count }, (_, i) => {
        const color = BULB_COLORS[(i + offset) % BULB_COLORS.length];
        return (
          <span
            key={i}
            className="xmas-bulb absolute top-[7px] h-[9px] w-[6px] -translate-x-1/2 rounded-full"
            style={{
              left: `${((i + 0.5) / count) * 100}%`,
              backgroundColor: color,
              boxShadow: `0 0 6px 2px ${color}aa, 0 0 14px 4px ${color}44`,
              animationDelay: `${((i * 7 + offset * 3) % 11) * 0.23}s`,
            }}
          >
            <span className="absolute -top-[3px] left-1/2 h-[4px] w-[4px] -translate-x-1/2 rounded-[1px] bg-[#2d3a2d]" />
          </span>
        );
      })}
    </div>
  );
}

/** Capa de nieve sobre el copete. */
export function SnowCap() {
  return (
    <svg className="pointer-events-none absolute -top-[9px] left-0 h-[16px] w-full" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 16 L0 9 Q6 2 14 7 Q22 1 31 6 Q40 0 50 6 Q58 2 66 7 Q76 0 86 6 Q94 2 102 7 Q112 0 122 6 Q130 2 138 7 Q148 0 158 6 Q166 2 174 7 Q184 1 192 6 Q197 3 200 8 L200 16 Z"
        fill="#f3f7fb"
      />
      <path d="M0 16 L0 13 L200 13 L200 16 Z" fill="#dfe8f1" />
    </svg>
  );
}

/** Ramita de acebo para la placa. */
export function Holly({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="30" height="18" viewBox="0 0 30 18" className="shrink-0" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <path d="M15 9 C10 2 4 3 1 5 C4 6 4 9 2 11 C6 10 9 13 15 9 Z" fill="#2f7a3e" />
      <path d="M15 9 C17 2 24 1 28 3 C25 5 26 8 28 10 C23 10 20 13 15 9 Z" fill="#3a8f4a" />
      <circle cx="13" cy="11" r="2.6" fill="#d6283a" />
      <circle cx="17" cy="12" r="2.6" fill="#e33547" />
      <circle cx="15" cy="8.5" r="2.4" fill="#c51f31" />
    </svg>
  );
}

/** Arbolito de Navidad para el hueco del último estante. */
export function MiniTree({ height }: { height: number }) {
  const h = Math.min(height, 120);
  return (
    <svg width={h * 0.62} height={h} viewBox="0 0 62 100" className="pointer-events-none ml-auto shrink-0 drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)]" aria-hidden="true">
      <rect x="26" y="86" width="10" height="10" fill="#6b4226" />
      <path d="M12 98 L50 98 L46 88 L16 88 Z" fill="#a83232" />
      <path d="M31 10 L54 52 L41 50 L58 80 L4 80 L21 50 L8 52 Z" fill="#2c6e3f" />
      <path d="M31 10 L45 36 L36 35 L31 22 Z" fill="#3a8a50" opacity="0.6" />
      <path d="M14 66 Q31 74 50 60" stroke="#e8c15a" strokeWidth="1.5" fill="none" />
      <path d="M18 44 Q31 50 44 40" stroke="#e8c15a" strokeWidth="1.5" fill="none" />
      {[[20, 70, "#ff4d4d"], [40, 66, "#4dabff"], [30, 56, "#ffd23f"], [24, 46, "#e86bff"], [38, 44, "#3ddc84"], [31, 32, "#ff8a3d"], [48, 74, "#ffd23f"], [12, 76, "#4dabff"]].map(([x, y, c], i) => (
        <circle key={i} className="xmas-bulb" cx={x as number} cy={y as number} r="2.6" fill={c as string} style={{ animationDelay: `${i * 0.37}s` }} />
      ))}
      <path d="M31 2 L33.2 7.4 L39 7.6 L34.4 11 L36 16.6 L31 13.4 L26 16.6 L27.6 11 L23 7.6 L28.8 7.4 Z" fill="#ffd23f" />
    </svg>
  );
}

/** Copos de nieve cayendo suavemente (en la estantería, o «short» para cajas bajas como las cabeceras). */
export function Snowfall({ flakes = 22, short = false }: { flakes?: number; short?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      {Array.from({ length: flakes }, (_, i) => {
        const size = 2 + ((i * 37) % 4);
        return (
          <span
            key={i}
            className={`${short ? "xmas-flake-short" : "xmas-flake"} absolute -top-3 rounded-full bg-white`}
            style={{
              left: `${(i * 53) % 100}%`,
              width: size,
              height: size,
              opacity: 0.35 + ((i * 13) % 5) / 10,
              animationDuration: `${(short ? 7 : 9) + ((i * 17) % 9)}s`,
              animationDelay: `${-((i * 29) % 15)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Gorrito de Papá Noel sobre el logo (solo en temporada y con la decoración puesta). */
export function SantaHat({ size = 22, className = "" }: { size?: number; className?: string }) {
  const { active } = useChristmasDecor();
  if (!active) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={`pointer-events-none absolute z-10 drop-shadow ${className}`} aria-hidden="true">
      <path d="M4 22 C6 12 14 4 24 6 C27 7 29 11 28 15 C25 12 21 12 19 16 L26 22 Z" fill="#d6283a" />
      <path d="M8 16 C12 10 18 8 23 9" stroke="#ff6b7d" strokeWidth="1.5" fill="none" opacity="0.6" />
      <rect x="2" y="20" width="26" height="7" rx="3.5" fill="#f5f7fa" />
      <circle cx="28" cy="16" r="3.6" fill="#f5f7fa" />
    </svg>
  );
}
