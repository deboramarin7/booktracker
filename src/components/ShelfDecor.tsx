import { useId } from "react";
import type { Season } from "@/components/SeasonalBackground";

/**
 * Adornos para poner entre los libros de la estantería (dibujos propios).
 * Todos se apoyan en la balda: el viewBox termina justo en la base del objeto.
 */

const shadow = "drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)]";

/** Id único por dibujo, para que los degradados de dos copias no se pisen. */
const useSvgId = () => useId().replace(/:/g, "");

function Candles() {
  const id = useSvgId();
  return (
    <svg width="46" height="88" viewBox="0 0 46 88" className={shadow} aria-hidden>
      <defs>
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#ffe3a3" stopOpacity="0.75" /><stop offset="0.4" stopColor="#ffc46b" stopOpacity="0.25" /><stop offset="1" stopColor="#ffb648" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-wax`} x1="0" x2="1"><stop offset="0" stopColor="#fff8ea" /><stop offset="0.55" stopColor="#efe3c9" /><stop offset="1" stopColor="#c9b48d" /></linearGradient>
        <linearGradient id={`${id}-flame`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff6d6" /><stop offset="0.45" stopColor="#ffc24d" /><stop offset="1" stopColor="#e0661f" /></linearGradient>
        <linearGradient id={`${id}-plate`} x1="0" x2="1"><stop offset="0" stopColor="#8a6418" /><stop offset="0.35" stopColor="#f2d27a" /><stop offset="0.7" stopColor="#b8892c" /><stop offset="1" stopColor="#5e3f0e" /></linearGradient>
      </defs>
      <circle cx="14" cy="24" r="16" fill={`url(#${id}-glow)`} />
      <circle cx="32" cy="38" r="13" fill={`url(#${id}-glow)`} />
      {/* vela alta: cera que gotea por el borde */}
      <path d="M6 35 Q14 32.5 22 35 L22 82 L6 82 Z" fill={`url(#${id}-wax)`} />
      <path d="M8.5 35 L8.5 41 Q8.5 43 9.6 43 Q10.7 43 10.7 41 L10.7 34.6 M17 34.4 L17 38.5 Q17 40 18 40 Q19 40 19 38.5 L19 34.8" fill="#fffaf0" />
      <ellipse cx="14" cy="35" rx="8" ry="1.6" fill="#f6ecd6" />
      <path d="M14 35 L14 30" stroke="#2a1d12" strokeWidth="1" strokeLinecap="round" />
      <path d="M14 30.5 C10.8 26.5 12.6 21 14 17.5 C15.4 21 17.2 26.5 14 30.5 Z" fill={`url(#${id}-flame)`} />
      <ellipse cx="14" cy="27.5" rx="1" ry="1.8" fill="#6aa6ff" opacity="0.55" />
      {/* vela baja */}
      <path d="M25 48.5 Q32 46.5 39 48.5 L39 82 L25 82 Z" fill={`url(#${id}-wax)`} />
      <path d="M33.5 48 L33.5 52 Q33.5 53.4 34.5 53.4 Q35.5 53.4 35.5 52 L35.5 48.2" fill="#fffaf0" />
      <ellipse cx="32" cy="48.5" rx="7" ry="1.4" fill="#f6ecd6" />
      <path d="M32 48.5 L32 44" stroke="#2a1d12" strokeWidth="1" strokeLinecap="round" />
      <path d="M32 44.5 C29.4 41 30.9 36.5 32 33.6 C33.1 36.5 34.6 41 32 44.5 Z" fill={`url(#${id}-flame)`} />
      {/* bandeja dorada */}
      <ellipse cx="23" cy="83.5" rx="21" ry="3.4" fill={`url(#${id}-plate)`} />
      <ellipse cx="23" cy="82.6" rx="17" ry="2" fill="#000" opacity="0.18" />
    </svg>
  );
}

function Mug() {
  const id = useSvgId();
  return (
    <svg width="48" height="64" viewBox="0 0 48 64" className={shadow} aria-hidden>
      <defs>
        <linearGradient id={`${id}-cer`} x1="0" x2="1"><stop offset="0" stopColor="#e07d5d" /><stop offset="0.35" stopColor="#c45f42" /><stop offset="1" stopColor="#7a3220" /></linearGradient>
        <linearGradient id={`${id}-steam`} x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="#f2ede4" stopOpacity="0.55" /><stop offset="1" stopColor="#f2ede4" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}-coffee`} cx="0.4" cy="0.4"><stop offset="0" stopColor="#8a5a36" /><stop offset="1" stopColor="#3b2112" /></radialGradient>
      </defs>
      <path d="M15 20 C10 14 19 10 14 2" stroke={`url(#${id}-steam)`} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M23 21 C18 15 27 11 22 4" stroke={`url(#${id}-steam)`} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* asa */}
      <path d="M33 31 C44 30 44 49 33 48" stroke="#8f3f28" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M33 31 C42 30.5 42 48.5 33 48" stroke="#d9785a" strokeWidth="1.4" fill="none" opacity="0.6" />
      {/* cuerpo */}
      <path d="M4 24 L36 24 L34.5 58 Q34.3 61 31 61 L9 61 Q5.7 61 5.5 58 Z" fill={`url(#${id}-cer)`} />
      <path d="M8 27 L11 27 L10.4 57 L8.6 57 Z" fill="#fff" opacity="0.22" />
      <ellipse cx="20" cy="24" rx="16" ry="3.2" fill="#a84a30" />
      <ellipse cx="20" cy="24.4" rx="13.6" ry="2.3" fill={`url(#${id}-coffee)`} />
      <ellipse cx="20" cy="61" rx="14" ry="1.4" fill="#000" opacity="0.25" />
    </svg>
  );
}

function StackedBooks() {
  const id = useSvgId();
  const book = (y: number, x: number, w: number, h: number, c1: string, c2: string, k: string) => (
    <g key={k}>
      <linearGradient id={`${id}-${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
      <rect x={x} y={y} width={w} height={h} rx="1.6" fill={`url(#${id}-${k})`} />
      {/* páginas */}
      <rect x={x + w - 4} y={y + 1.2} width="3.4" height={h - 2.4} fill="#efe5cf" />
      {[0.3, 0.55, 0.8].map((f) => <rect key={f} x={x + w - 4} y={y + 1.2 + (h - 2.4) * f} width="3.4" height="0.4" fill="#cdbf9f" />)}
      {/* lomo con nervios dorados */}
      <rect x={x + 3} y={y + 1.5} width="1.2" height={h - 3} fill="#d8b46a" opacity="0.85" />
      <rect x={x + 7} y={y + 1.5} width="0.6" height={h - 3} fill="#d8b46a" opacity="0.6" />
      <rect x={x + 10} y={y + h / 2 - 1} width={w * 0.38} height="2" rx="0.5" fill="#d8b46a" opacity="0.75" />
    </g>
  );
  return (
    <svg width="60" height="48" viewBox="0 0 60 48" className={shadow} aria-hidden>
      {book(33, 2, 55, 13, "#3c5e45", "#1f3626", "a")}
      {book(20, 6, 47, 13, "#8f3a2b", "#4e1a12", "b")}
      {book(8, 3, 50, 12, "#2c5068", "#14283a", "c")}
      {/* cinta de punto de libro que asoma */}
      <path d="M30 8 L30 2 L32.4 3.6 L34.8 2 L34.8 8" fill="#b8312f" />
    </svg>
  );
}

function Cat() {
  const id = useSvgId();
  return (
    <svg width="42" height="72" viewBox="0 0 42 72" className={shadow} aria-hidden>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" x2="1"><stop offset="0" stopColor="#5d554e" /><stop offset="0.45" stopColor="#3b3530" /><stop offset="1" stopColor="#1c1917" /></linearGradient>
        <radialGradient id={`${id}-eye`} cx="0.5" cy="0.5"><stop offset="0" stopColor="#f6e27a" /><stop offset="1" stopColor="#b88a1c" /></radialGradient>
      </defs>
      {/* cola que rodea las patas */}
      <path d="M31 68 C42 66 42 50 33 47" stroke="#2a2522" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      {/* cuerpo sentado de perfil a tres cuartos */}
      <path d="M8 70 C3 56 6 40 13 33 L27 32 C34 38 36 55 32 70 Z" fill={`url(#${id}-fur)`} />
      <path d="M14 70 C13 60 15 50 18 44 C20 52 21 61 21 70 Z" fill="#6a625a" opacity="0.5" />
      {/* cabeza */}
      <path d="M9 24 C9 14 31 14 31 24 C31 31 26 35 20 35 C14 35 9 31 9 24 Z" fill={`url(#${id}-fur)`} />
      <path d="M10 18 L11 4.5 L18.5 13.5 Z" fill="#3b3530" />
      <path d="M30 18 L29 4.5 L21.5 13.5 Z" fill="#2a2522" />
      <path d="M12 15.5 L12.6 8.5 L16.4 13 Z" fill="#a27b70" opacity="0.8" />
      <path d="M28 15.5 L27.4 8.5 L23.6 13 Z" fill="#8a6a60" opacity="0.8" />
      {/* ojos */}
      <ellipse cx="15.5" cy="23" rx="2.4" ry="2" fill={`url(#${id}-eye)`} />
      <ellipse cx="24.5" cy="23" rx="2.4" ry="2" fill={`url(#${id}-eye)`} />
      <ellipse cx="15.5" cy="23" rx="0.6" ry="1.7" fill="#111" />
      <ellipse cx="24.5" cy="23" rx="0.6" ry="1.7" fill="#111" />
      <circle cx="16.2" cy="22.2" r="0.45" fill="#fff" />
      <circle cx="25.2" cy="22.2" r="0.45" fill="#fff" />
      {/* hocico y bigotes */}
      <path d="M19 27 L21 27 L20 28.3 Z" fill="#c78c80" />
      <path d="M20 28.3 Q18.6 29.8 17.4 29 M20 28.3 Q21.4 29.8 22.6 29" stroke="#141110" strokeWidth="0.5" fill="none" />
      <path d="M17 27.6 L9 26.4 M17 28.4 L9.5 29.4 M23 27.6 L31 26.4 M23 28.4 L30.5 29.4" stroke="#d9d2c8" strokeWidth="0.35" opacity="0.7" />
      {/* patas */}
      <path d="M13 70 L13 63 Q15.5 61 18 63 L18 70 M22 70 L22 63 Q24.5 61 27 63 L27 70" fill="#4a433d" />
    </svg>
  );
}

function Lantern() {
  const id = useSvgId();
  return (
    <svg width="42" height="86" viewBox="0 0 42 86" className={shadow} aria-hidden>
      <defs>
        <radialGradient id={`${id}-light`} cx="0.5" cy="0.62" r="0.6"><stop offset="0" stopColor="#fff1c2" stopOpacity="0.95" /><stop offset="0.5" stopColor="#ffc461" stopOpacity="0.6" /><stop offset="1" stopColor="#7a4a18" stopOpacity="0.35" /></radialGradient>
        <radialGradient id={`${id}-halo`}><stop offset="0" stopColor="#ffd88a" stopOpacity="0.35" /><stop offset="1" stopColor="#ffd88a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-iron`} x1="0" x2="1"><stop offset="0" stopColor="#5a524a" /><stop offset="0.4" stopColor="#2e2a26" /><stop offset="1" stopColor="#141210" /></linearGradient>
        <linearGradient id={`${id}-flame`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff6d6" /><stop offset="0.5" stopColor="#ffc24d" /><stop offset="1" stopColor="#e0661f" /></linearGradient>
      </defs>
      <circle cx="21" cy="50" r="22" fill={`url(#${id}-halo)`} />
      {/* asa */}
      <path d="M14 12 C14 2 28 2 28 12" stroke={`url(#${id}-iron)`} strokeWidth="2.4" fill="none" />
      {/* tejadillo */}
      <path d="M21 9 L35 18 L7 18 Z" fill={`url(#${id}-iron)`} />
      <rect x="9" y="18" width="24" height="4" fill="#24201c" />
      {/* cristal con vela */}
      <rect x="11" y="22" width="20" height="44" fill={`url(#${id}-light)`} />
      <rect x="18.5" y="49" width="5" height="15" rx="0.8" fill="#f2e7d0" />
      <path d="M21 49 C19 46 20.2 42.5 21 40.5 C21.8 42.5 23 46 21 49 Z" fill={`url(#${id}-flame)`} />
      <rect x="12.5" y="24" width="2.2" height="40" fill="#fff" opacity="0.28" />
      {/* marco */}
      <rect x="11" y="22" width="20" height="44" fill="none" stroke={`url(#${id}-iron)`} strokeWidth="2.4" />
      <path d="M21 22 L21 40 M11 44 L31 44" stroke="#24201c" strokeWidth="1.2" opacity="0.8" />
      {/* base */}
      <path d="M7 66 L35 66 L33 74 L9 74 Z" fill={`url(#${id}-iron)`} />
      <rect x="10" y="74" width="22" height="9" rx="1" fill="#1a1714" />
      <rect x="10" y="74" width="22" height="1.2" fill="#5a524a" opacity="0.6" />
    </svg>
  );
}

/* ——— De temporada ——— */

function TulipVase() {
  const id = useSvgId();
  const tulip = (x: number, y: number, rot: number, c1: string, c2: string, k: string) => (
    <g key={k} transform={`rotate(${rot} ${x} ${y + 8})`}>
      <linearGradient id={`${id}-${k}`} x1="0" x2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
      {/* copa cerrada con tres pétalos en punta */}
      <path d={`M${x - 6} ${y + 3} C${x - 6.5} ${y + 12} ${x + 6.5} ${y + 12} ${x + 6} ${y + 3} L${x + 4.2} ${y - 2.5} L${x + 2} ${y + 1.5} L${x} ${y - 3.5} L${x - 2} ${y + 1.5} L${x - 4.2} ${y - 2.5} Z`} fill={`url(#${id}-${k})`} />
      <path d={`M${x} ${y - 3.5} L${x - 2} ${y + 1.5} C${x - 2.6} ${y + 6} ${x - 1} ${y + 9.5} ${x} ${y + 10.4} C${x + 1} ${y + 9.5} ${x + 2.6} ${y + 6} ${x + 2} ${y + 1.5} Z`} fill="#fff" opacity="0.18" />
    </g>
  );
  return (
    <svg width="48" height="106" viewBox="0 0 48 106" className={shadow} aria-hidden>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" x2="1"><stop offset="0" stopColor="#d9eef7" stopOpacity="0.55" /><stop offset="0.5" stopColor="#9fc4d8" stopOpacity="0.35" /><stop offset="1" stopColor="#5f8aa3" stopOpacity="0.55" /></linearGradient>
        <linearGradient id={`${id}-stem`} x1="0" x2="1"><stop offset="0" stopColor="#6fa35f" /><stop offset="1" stopColor="#365f2e" /></linearGradient>
      </defs>
      {/* tallos y hojas */}
      <path d="M24 72 C23 52 15 40 11 30" stroke="#4f8445" strokeWidth="2" fill="none" />
      <path d="M24 72 L24 22" stroke="#4f8445" strokeWidth="2" />
      <path d="M24 72 C26 54 33 42 37 34" stroke="#4f8445" strokeWidth="2" fill="none" />
      <path d="M23 70 C14 62 12 50 15 42 C19 50 22 58 23 70 Z" fill={`url(#${id}-stem)`} />
      <path d="M25 70 C34 62 36 52 33 44 C29 52 26 60 25 70 Z" fill={`url(#${id}-stem)`} />
      {tulip(10, 22, -14, "#f6a9c4", "#c9567f", "t1")}
      {tulip(24, 13, 0, "#fbd979", "#d99a1e", "t2")}
      {tulip(37, 26, 14, "#f08a76", "#b33a2e", "t3")}
      {/* jarrón de cristal con agua */}
      <path d="M13 68 L35 68 L38 102 Q38 104 36 104 L12 104 Q10 104 10 102 Z" fill={`url(#${id}-glass)`} />
      <path d="M12.3 80 L35.7 80 L37.8 102 Q37.8 103.6 36 103.6 L12 103.6 Q10.2 103.6 10.2 102 Z" fill="#8fc0d8" opacity="0.35" />
      <path d="M15 70 L18 70 L16.6 101 L13 101 Z" fill="#fff" opacity="0.35" />
      <ellipse cx="24" cy="68" rx="11" ry="1.6" fill="none" stroke="#e6f3fb" strokeWidth="0.8" opacity="0.7" />
    </svg>
  );
}

function SunflowerJar() {
  const id = useSvgId();
  return (
    <svg width="50" height="106" viewBox="0 0 50 106" className={shadow} aria-hidden>
      <defs>
        <linearGradient id={`${id}-petal`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#e0a21c" /></linearGradient>
        <radialGradient id={`${id}-seed`} cx="0.45" cy="0.4"><stop offset="0" stopColor="#7a4a22" /><stop offset="1" stopColor="#2e1a0c" /></radialGradient>
        <linearGradient id={`${id}-jar`} x1="0" x2="1"><stop offset="0" stopColor="#e8f1f6" stopOpacity="0.6" /><stop offset="0.5" stopColor="#c3d6e2" stopOpacity="0.35" /><stop offset="1" stopColor="#7d98aa" stopOpacity="0.6" /></linearGradient>
      </defs>
      <path d="M25 72 L25 34" stroke="#4f8445" strokeWidth="2.6" />
      <path d="M25 58 C16 56 12 49 12 44 C19 45 23 50 25 56 Z" fill="#4f8445" />
      <path d="M25 52 C33 50 37 44 37 40 C31 41 27 45 25 50 Z" fill="#3f7037" />
      {/* pétalos en dos coronas */}
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse key={`a${i}`} cx="25" cy="13" rx="3.6" ry="10" fill="#d9951a" transform={`rotate(${i * (360 / 14) + 12} 25 24)`} />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse key={`b${i}`} cx="25" cy="14" rx="3.4" ry="9.5" fill={`url(#${id}-petal)`} transform={`rotate(${i * (360 / 14)} 25 24)`} />
      ))}
      <circle cx="25" cy="24" r="8.5" fill={`url(#${id}-seed)`} />
      {Array.from({ length: 10 }, (_, i) => <circle key={`s${i}`} cx={25 + 4.5 * Math.cos(i * 0.63)} cy={24 + 4.5 * Math.sin(i * 0.63)} r="0.6" fill="#a77a3c" opacity="0.7" />)}
      {/* tarro de cristal con tapa de tela */}
      <rect x="11" y="68" width="28" height="35" rx="5" fill={`url(#${id}-jar)`} />
      <rect x="11.6" y="82" width="26.8" height="20.4" rx="4.4" fill="#9cc6db" opacity="0.3" />
      <rect x="14" y="71" width="3" height="29" rx="1.5" fill="#fff" opacity="0.35" />
      <path d="M9 64 L41 64 L40 70 L10 70 Z" fill="#b98a4e" />
      <path d="M9 64 L41 64" stroke="#8a6232" strokeWidth="1" />
      <path d="M10 70 L40 70" stroke="#e3c48e" strokeWidth="0.8" opacity="0.7" />
    </svg>
  );
}

function Pumpkin() {
  const id = useSvgId();
  return (
    <svg width="60" height="58" viewBox="0 0 60 58" className={shadow} aria-hidden>
      <defs>
        <radialGradient id={`${id}-p`} cx="0.38" cy="0.35" r="0.75"><stop offset="0" stopColor="#ffb562" /><stop offset="0.45" stopColor="#e07a24" /><stop offset="1" stopColor="#8a3f0c" /></radialGradient>
        <linearGradient id={`${id}-stem`} x1="0" x2="1"><stop offset="0" stopColor="#7a5a2e" /><stop offset="1" stopColor="#3e2a12" /></linearGradient>
      </defs>
      {/* tallo y hoja */}
      <path d="M28 16 C27.5 10 30 5 35 3 L36.5 5 C33 7 31.5 11 31.6 16 Z" fill={`url(#${id}-stem)`} />
      <path d="M34 11 C40 5 49 8 47 14 C43 12 38 13 34 11 Z" fill="#4f7a3c" />
      <path d="M34.5 11 C40 9 44 10 46.5 13" stroke="#2e4a22" strokeWidth="0.6" fill="none" />
      {/* gajos */}
      <ellipse cx="15" cy="36" rx="13" ry="18" fill={`url(#${id}-p)`} />
      <ellipse cx="45" cy="36" rx="13" ry="18" fill={`url(#${id}-p)`} />
      <ellipse cx="22.5" cy="36" rx="12" ry="19.5" fill={`url(#${id}-p)`} />
      <ellipse cx="37.5" cy="36" rx="12" ry="19.5" fill={`url(#${id}-p)`} />
      <ellipse cx="30" cy="36" rx="11" ry="20.5" fill={`url(#${id}-p)`} />
      <path d="M30 16 C27 26 27 46 30 56 M30 16 C33 26 33 46 30 56" stroke="#9a4a10" strokeWidth="0.8" fill="none" opacity="0.5" />
      <ellipse cx="24" cy="26" rx="3" ry="6" fill="#fff" opacity="0.18" />
      <ellipse cx="30" cy="56" rx="22" ry="1.6" fill="#000" opacity="0.25" />
    </svg>
  );
}

function SnowGlobe() {
  // Bola de cristal con reflejos, un abeto nevado dentro y base de madera torneada con aro dorado.
  const id = useId().replace(/:/g, "");
  const flakes: [number, number, number][] = [[13, 15, 0.9], [33, 12, 0.7], [37, 24, 0.8], [11, 27, 0.6], [20, 9, 0.6], [29, 19, 0.5], [16, 21, 0.7], [39, 17, 0.5], [24, 14, 0.4]];
  return (
    <svg width="48" height="66" viewBox="0 0 48 66" className={shadow} aria-hidden>
      <defs>
        <radialGradient id={`${id}-glass`} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#1c2f45" stopOpacity="0.55" /><stop offset="0.75" stopColor="#3a5b7a" stopOpacity="0.45" /><stop offset="1" stopColor="#c9e4f5" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={`${id}-fir`} x1="0" x2="1"><stop offset="0" stopColor="#4c8a5c" /><stop offset="0.5" stopColor="#2a5e3c" /><stop offset="1" stopColor="#143826" /></linearGradient>
        <linearGradient id={`${id}-snow`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9d8e4" /></linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" x2="1"><stop offset="0" stopColor="#7a4a26" /><stop offset="0.35" stopColor="#5a321a" /><stop offset="1" stopColor="#2a160a" /></linearGradient>
        <linearGradient id={`${id}-brass`} x1="0" x2="1"><stop offset="0" stopColor="#8a6418" /><stop offset="0.3" stopColor="#f2d27a" /><stop offset="0.6" stopColor="#c79a35" /><stop offset="1" stopColor="#6e4a10" /></linearGradient>
        <clipPath id={`${id}-clip`}><circle cx="24" cy="25" r="20" /></clipPath>
      </defs>
      <circle cx="24" cy="25" r="20" fill={`url(#${id}-glass)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {/* abeto nevado */}
        <rect x="22.8" y="35" width="2.4" height="4" fill="#3d2412" />
        <path d="M24 9 Q27 15 31 22 L28.5 21.5 L33 29 L29.5 28.5 L35 36 L13 36 L18.5 28.5 L15 29 L19.5 21.5 L17 22 Q21 15 24 9 Z" fill={`url(#${id}-fir)`} />
        <path d="M17.6 22 Q21 20.8 24 22.2 Q27 20.8 30.4 22 M15.4 29 Q19.5 27.6 24 29.2 Q28.5 27.6 32.6 29 M13.4 36 Q18.5 34.4 24 36.2 Q29.5 34.4 34.6 36" stroke="#f4f8fb" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.9" />
        {/* suelo nevado */}
        <path d="M2 38 Q14 33 24 36 Q34 33 46 38 L46 46 L2 46 Z" fill={`url(#${id}-snow)`} />
        {flakes.map(([x, y, o]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.85" fill="#fff" opacity={o} />)}
      </g>
      {/* reflejos del cristal */}
      <path d="M10.5 15 A16 16 0 0 1 21 7.2" stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.55" />
      <path d="M36.5 33 A16 16 0 0 1 31 39.5" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.25" />
      <circle cx="24" cy="25" r="20" fill="none" stroke="#e6f3fb" strokeWidth="0.8" opacity="0.55" />
      {/* base de madera con aro dorado */}
      <path d="M9 43.5 L39 43.5 L41.5 58 Q24 61 6.5 58 Z" fill={`url(#${id}-wood)`} />
      <path d="M12 47.5 L36 47.5" stroke="#000" strokeWidth="0.6" opacity="0.25" />
      <rect x="8" y="41.5" width="32" height="3.2" rx="1.4" fill={`url(#${id}-brass)`} />
      <path d="M5.5 58 Q24 61.5 42.5 58 L43 62 Q24 66 5 62 Z" fill="#24130a" />
    </svg>
  );
}

const SEASONAL: Record<Season, () => JSX.Element> = { winter: SnowGlobe, spring: TulipVase, summer: SunflowerJar, autumn: Pumpkin };
const EVERYDAY = [Candles, StackedBooks, Mug, Cat, Lantern];

/** Ancho que se reserva en cada balda para el adorno. */
export const DECOR_SLOT = 62;

/** Adorno para una balda: la primera lleva el de la estación; el resto van alternando. */
export function ShelfDecor({ row, season, maxHeight }: { row: number; season: Season; maxHeight: number }) {
  const Piece = row === 0 ? SEASONAL[season] : EVERYDAY[(row - 1) % EVERYDAY.length];
  return (
    <div className="pointer-events-none flex shrink-0 items-end justify-center overflow-hidden" style={{ width: DECOR_SLOT - 6, maxHeight }}>
      <Piece />
    </div>
  );
}
