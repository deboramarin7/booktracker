import { useId } from "react";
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
  const id = useId().replace(/:/g, "");
  // Dos hojas de acebo con los bordes en pico y tres bayas con brillo.
  return (
    <svg width="30" height="18" viewBox="0 0 30 18" className="shrink-0" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-leaf`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4c9a5c" /><stop offset="1" stopColor="#1d5230" /></linearGradient>
        <radialGradient id={`${id}-berry`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#ff8a8a" /><stop offset="0.4" stopColor="#d01f2f" /><stop offset="1" stopColor="#6a0b14" /></radialGradient>
      </defs>
      <path d="M15 9.5 L12.5 7.2 L11.8 4.4 L9.6 5.6 L7.6 3.4 L6.6 6 L3.6 5 L3.8 7.8 L1 8.8 L3.4 10.4 L2.6 12.6 L6 12 L7.4 13.8 L9.6 11.8 L12 12.6 Z" fill={`url(#${id}-leaf)`} />
      <path d="M15 9.5 L9 8.2 L3 8.4" stroke="#a8d8a8" strokeWidth="0.4" fill="none" opacity="0.7" />
      <path d="M15 9.5 L17.6 7 L18.4 4 L20.6 5.4 L22.8 3 L23.6 5.8 L26.8 4.8 L26.4 7.8 L29.2 9 L26.6 10.4 L27.4 12.8 L24 12.2 L22.6 14 L20.4 11.8 L18 12.6 Z" fill={`url(#${id}-leaf)`} />
      <path d="M15 9.5 L21 8 L27.4 8.6" stroke="#a8d8a8" strokeWidth="0.4" fill="none" opacity="0.7" />
      <circle cx="13" cy="11.6" r="2.5" fill={`url(#${id}-berry)`} />
      <circle cx="17.2" cy="12.2" r="2.5" fill={`url(#${id}-berry)`} />
      <circle cx="15.1" cy="8.6" r="2.3" fill={`url(#${id}-berry)`} />
      {[[12.3, 10.8], [16.5, 11.4], [14.4, 7.9]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.6" fill="#fff" opacity="0.7" />)}
    </svg>
  );
}

/** Arbolito de Navidad para el hueco del último estante. */
export function MiniTree({ height }: { height: number }) {
  const h = Math.min(height, 120);
  const id = useId().replace(/:/g, "");
  // Abeto «de verdad»: ramas en capas con puntas caídas, luz por la izquierda,
  // luces cálidas, bolas con brillo y una maceta de cestería.
  const bulbs: [number, number][] = [[24, 38], [38, 46], [21, 55], [34, 62], [45, 70], [17, 76], [28, 82], [41, 84], [30, 27]];
  const balls: [number, number, string][] = [[27, 48, "red"], [42, 58, "gold"], [19, 66, "silver"], [36, 76, "red"], [25, 72, "gold"], [47, 82, "silver"], [33, 36, "gold"]];
  return (
    <svg width={h * 0.62} height={h} viewBox="0 0 62 100" className="pointer-events-none ml-auto shrink-0 drop-shadow-[0_6px_8px_rgba(0,0,0,0.55)]" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fir`} x1="0" x2="1" y1="0" y2="0.3">
          <stop offset="0" stopColor="#4c8a5c" /><stop offset="0.45" stopColor="#2a5e3c" /><stop offset="1" stopColor="#123222" />
        </linearGradient>
        <radialGradient id={`${id}-red`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#ff8a8a" /><stop offset="0.35" stopColor="#c0262c" /><stop offset="1" stopColor="#5a0d12" /></radialGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.35" stopColor="#d9a93a" /><stop offset="1" stopColor="#6e4a10" /></radialGradient>
        <radialGradient id={`${id}-silver`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#b9c3cc" /><stop offset="1" stopColor="#4a545e" /></radialGradient>
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#fff2c8" stopOpacity="0.95" /><stop offset="0.35" stopColor="#ffd27a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffb648" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-star`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff4c2" /><stop offset="0.5" stopColor="#e3b341" /><stop offset="1" stopColor="#8a5f12" /></linearGradient>
        <pattern id={`${id}-needles`} width="3.2" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          <path d="M0 2.6 L1.5 0.6 M1.6 2.9 L3.1 0.9" stroke="#7fbf8c" strokeWidth="0.3" opacity="0.22" />
          <path d="M0.8 2.9 L0.2 1.2 M2.4 2.6 L1.9 0.9" stroke="#0b2416" strokeWidth="0.3" opacity="0.22" />
        </pattern>
        <linearGradient id={`${id}-pot`} x1="0" x2="1"><stop offset="0" stopColor="#a87a4a" /><stop offset="0.5" stopColor="#8a5f36" /><stop offset="1" stopColor="#4f3219" /></linearGradient>
      </defs>
      {/* tronco */}
      <rect x="28.5" y="84" width="5" height="7" fill="#4a2e18" />
      <path d="M31 8 Q35.05 17.9 40 29 L40.0 29.4 L35.5 32.2 L31.0 29.4 L26.5 32.2 L22.0 29.4 Q26.95 17.9 31 8 Z" fill={`url(#${id}-fir)`} />
      <path d="M31 8 Q35.05 17.9 40 29 L40.0 29.4 L35.5 32.2 L31.0 29.4 L26.5 32.2 L22.0 29.4 Q26.95 17.9 31 8 Z" fill={`url(#${id}-needles)`} />
      <path d="M31 12 Q34.15 20.1 38 29 L38.0 29.4 L34.5 32.2 L31.0 29.4 L27.5 32.2 L24.0 29.4 Q27.85 20.1 31 12 Z" fill="#0f2a1b" opacity="0.28" />
      <path d="M31 20 Q37.3 30.8 45 43 L45.0 43.4 L38.0 46.2 L31.0 43.4 L24.0 46.2 L17.0 43.4 Q24.7 30.8 31 20 Z" fill={`url(#${id}-fir)`} />
      <path d="M31 20 Q37.3 30.8 45 43 L45.0 43.4 L38.0 46.2 L31.0 43.4 L24.0 46.2 L17.0 43.4 Q24.7 30.8 31 20 Z" fill={`url(#${id}-needles)`} />
      <path d="M31 24 Q36.4 33.0 43 43 L43.0 43.4 L37.0 46.2 L31.0 43.4 L25.0 46.2 L19.0 43.4 Q25.6 33.0 31 24 Z" fill="#0f2a1b" opacity="0.28" />
      <path d="M31 32 Q39.55 43.7 50 57 L50.0 60.2 L42.4 57.4 L34.8 60.2 L27.2 57.4 L19.6 60.2 L12.0 57.4 Q22.45 43.7 31 32 Z" fill={`url(#${id}-fir)`} />
      <path d="M31 32 Q39.55 43.7 50 57 L50.0 60.2 L42.4 57.4 L34.8 60.2 L27.2 57.4 L19.6 60.2 L12.0 57.4 Q22.45 43.7 31 32 Z" fill={`url(#${id}-needles)`} />
      <path d="M31 36 Q38.65 45.9 48 57 L48.0 60.2 L41.2 57.4 L34.4 60.2 L27.6 57.4 L20.8 60.2 L14.0 57.4 Q23.35 45.9 31 36 Z" fill="#0f2a1b" opacity="0.28" />
      <path d="M31 44 Q41.8 56.6 55 71 L55.0 74.2 L48.1 71.4 L41.3 74.2 L34.4 71.4 L27.6 74.2 L20.7 71.4 L13.9 74.2 L7.0 71.4 Q20.2 56.6 31 44 Z" fill={`url(#${id}-fir)`} />
      <path d="M31 44 Q41.8 56.6 55 71 L55.0 74.2 L48.1 71.4 L41.3 74.2 L34.4 71.4 L27.6 74.2 L20.7 71.4 L13.9 74.2 L7.0 71.4 Q20.2 56.6 31 44 Z" fill={`url(#${id}-needles)`} />
      <path d="M31 48 Q40.9 58.8 53 71 L53.0 71.4 L45.7 74.2 L38.3 71.4 L31.0 74.2 L23.7 71.4 L16.3 74.2 L9.0 71.4 Q21.1 58.8 31 48 Z" fill="#0f2a1b" opacity="0.28" />
      <path d="M31 56 Q44.05 69.5 60 85 L60.0 88.2 L53.6 85.4 L47.1 88.2 L40.7 85.4 L34.2 88.2 L27.8 85.4 L21.3 88.2 L14.9 85.4 L8.4 88.2 L2.0 85.4 Q17.95 69.5 31 56 Z" fill={`url(#${id}-fir)`} />
      <path d="M31 56 Q44.05 69.5 60 85 L60.0 88.2 L53.6 85.4 L47.1 88.2 L40.7 85.4 L34.2 88.2 L27.8 85.4 L21.3 88.2 L14.9 85.4 L8.4 88.2 L2.0 85.4 Q17.95 69.5 31 56 Z" fill={`url(#${id}-needles)`} />
      <path d="M31 60 Q43.15 71.7 58 85 L58.0 85.4 L51.2 88.2 L44.5 85.4 L37.8 88.2 L31.0 85.4 L24.2 88.2 L17.5 85.4 L10.8 88.2 L4.0 85.4 Q18.85 71.7 31 60 Z" fill="#0f2a1b" opacity="0.28" />
      {/* luces cálidas */}
      {bulbs.map(([x, y], i) => (
        <g key={`b${i}`} className="xmas-bulb" style={{ animationDelay: `${i * 0.41}s` }}>
          <circle cx={x} cy={y} r="4.2" fill={`url(#${id}-glow)`} />
          <circle cx={x} cy={y} r="0.9" fill="#fff8e0" />
        </g>
      ))}
      {/* bolas */}
      {balls.map(([x, y, c], i) => (
        <g key={`o${i}`}>
          <rect x={x - 0.7} y={y - 3.4} width="1.4" height="1.2" fill="#c9b26a" />
          <circle cx={x} cy={y} r="2.5" fill={`url(#${id}-${c})`} />
        </g>
      ))}
      {/* estrella */}
      <circle cx="31" cy="7" r="6" fill={`url(#${id}-glow)`} />
      <path d="M31 1.2 L32.7 5.4 L37.2 5.6 L33.7 8.4 L34.9 12.8 L31 10.3 L27.1 12.8 L28.3 8.4 L24.8 5.6 L29.3 5.4 Z" fill={`url(#${id}-star)`} stroke="#7a5310" strokeWidth="0.4" />
      {/* maceta de cestería */}
      <path d="M19 89 L43 89 L40.5 99 L21.5 99 Z" fill={`url(#${id}-pot)`} />
      {[91.5, 94, 96.5].map((y) => <path key={y} d={`M${19.6 + (y - 89) * 0.25} ${y} L${42.4 - (y - 89) * 0.25} ${y}`} stroke="#3e2712" strokeWidth="0.5" opacity="0.6" />)}
      <rect x="18" y="88" width="26" height="2.4" rx="1" fill="#b98c58" />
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
