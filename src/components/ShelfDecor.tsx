import type { Season } from "@/components/SeasonalBackground";

/**
 * Adornos para poner entre los libros de la estantería (dibujos propios).
 * Todos se apoyan en la balda: el viewBox termina justo en la base del objeto.
 */

const shadow = "drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)]";

function Candles() {
  return (
    <svg width="44" height="86" viewBox="0 0 44 86" className={shadow} aria-hidden>
      <defs>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffd88a" stopOpacity="0.55" /><stop offset="1" stopColor="#ffd88a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="13" cy="26" r="14" fill="url(#glow)" />
      <circle cx="31" cy="40" r="12" fill="url(#glow)" />
      <rect x="6" y="34" width="14" height="50" rx="2" fill="#efe4cf" />
      <rect x="6" y="34" width="5" height="50" fill="#fff" opacity="0.35" />
      <rect x="25" y="47" width="12" height="37" rx="2" fill="#e5d5b8" />
      <path d="M13 34 L13 29" stroke="#3a2a1a" strokeWidth="1.2" />
      <path d="M31 47 L31 42" stroke="#3a2a1a" strokeWidth="1.2" />
      <path d="M13 29 C10 25 12 20 13 17 C14 20 16 25 13 29 Z" fill="#ffb648" />
      <path d="M31 42 C28.5 38.5 30 34 31 31.5 C32 34 33.5 38.5 31 42 Z" fill="#ffb648" />
      <rect x="2" y="82" width="40" height="4" rx="2" fill="#6b4a2e" />
    </svg>
  );
}

function Mug() {
  return (
    <svg width="46" height="62" viewBox="0 0 46 62" className={shadow} aria-hidden>
      <path d="M14 18 C10 12 18 9 14 2" stroke="#d8d2c6" strokeWidth="2" fill="none" opacity="0.5" />
      <path d="M22 18 C18 12 26 9 22 2" stroke="#d8d2c6" strokeWidth="2" fill="none" opacity="0.35" />
      <path d="M32 32 C42 32 42 48 32 48" stroke="#b55a3c" strokeWidth="4" fill="none" />
      <rect x="4" y="22" width="30" height="38" rx="5" fill="#c8664a" />
      <rect x="4" y="22" width="8" height="38" rx="4" fill="#fff" opacity="0.15" />
      <rect x="4" y="22" width="30" height="5" rx="2" fill="#a24e35" />
    </svg>
  );
}

function StackedBooks() {
  return (
    <svg width="58" height="44" viewBox="0 0 58 44" className={shadow} aria-hidden>
      <rect x="2" y="30" width="54" height="13" rx="2" fill="#2f4a36" />
      <rect x="52" y="31" width="3" height="11" fill="#efe6d2" />
      <rect x="6" y="18" width="46" height="12" rx="2" fill="#7a2e22" />
      <rect x="48" y="19" width="3" height="10" fill="#efe6d2" />
      <rect x="4" y="7" width="48" height="11" rx="2" fill="#1f3a4d" />
      <rect x="48" y="8" width="3" height="9" fill="#efe6d2" />
      <rect x="10" y="11" width="22" height="2" fill="#d8b46a" opacity="0.8" />
      <rect x="12" y="23" width="18" height="2" fill="#d8b46a" opacity="0.8" />
      <circle cx="40" cy="4" r="3.5" fill="#d8b46a" />
    </svg>
  );
}

function Cat() {
  return (
    <svg width="40" height="70" viewBox="0 0 40 70" className={shadow} aria-hidden>
      <path d="M30 66 C40 64 40 50 32 50" stroke="#e9e4da" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M8 68 C4 50 8 34 14 30 L26 30 C32 34 34 50 30 68 Z" fill="#f1ece2" />
      <circle cx="20" cy="22" r="11" fill="#f1ece2" />
      <path d="M10 16 L11 4 L18 12 Z" fill="#f1ece2" />
      <path d="M30 16 L29 4 L22 12 Z" fill="#f1ece2" />
      <path d="M12 14 L12.5 7 L16.5 12 Z" fill="#e6b9a6" />
      <path d="M28 14 L27.5 7 L23.5 12 Z" fill="#e6b9a6" />
      <path d="M15 22 Q16.5 24 18 22" stroke="#3a3030" strokeWidth="1.2" fill="none" />
      <path d="M22 22 Q23.5 24 25 22" stroke="#3a3030" strokeWidth="1.2" fill="none" />
      <path d="M19 26 L21 26 L20 27.2 Z" fill="#d49a8a" />
      <rect x="6" y="66" width="28" height="3" rx="1.5" fill="#d8d0c2" />
    </svg>
  );
}

function Lantern() {
  return (
    <svg width="40" height="84" viewBox="0 0 40 84" className={shadow} aria-hidden>
      <defs><radialGradient id="lglow" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stopColor="#ffd88a" stopOpacity="0.9" /><stop offset="1" stopColor="#ffb648" stopOpacity="0.15" /></radialGradient></defs>
      <path d="M14 10 C14 2 26 2 26 10" stroke="#2a2a2a" strokeWidth="2.5" fill="none" />
      <path d="M8 14 L32 14 L28 22 L12 22 Z" fill="#2c2c2c" />
      <rect x="10" y="22" width="20" height="46" fill="url(#lglow)" />
      <rect x="10" y="22" width="20" height="46" fill="none" stroke="#2c2c2c" strokeWidth="2.5" />
      <path d="M20 22 L20 68 M10 45 L30 45" stroke="#2c2c2c" strokeWidth="1.5" />
      <rect x="6" y="68" width="28" height="7" rx="1" fill="#2c2c2c" />
      <rect x="9" y="75" width="22" height="7" rx="1" fill="#1f1f1f" />
    </svg>
  );
}

/* ——— De temporada ——— */

function TulipVase() {
  return (
    <svg width="46" height="104" viewBox="0 0 46 104" className={shadow} aria-hidden>
      <path d="M23 70 C22 50 14 38 10 28" stroke="#4f8445" strokeWidth="2.5" fill="none" />
      <path d="M23 70 L23 22" stroke="#4f8445" strokeWidth="2.5" />
      <path d="M23 70 C25 52 32 40 36 32" stroke="#4f8445" strokeWidth="2.5" fill="none" />
      <path d="M5 30 C4 20 8 16 10 22 C12 16 16 20 15 30 Q10 34 5 30 Z" fill="#e88fb0" />
      <path d="M18 24 C17 12 21 8 23 15 C25 8 29 12 28 24 Q23 28 18 24 Z" fill="#f2c14e" />
      <path d="M31 34 C30 24 34 20 36 26 C38 20 42 24 41 34 Q36 38 31 34 Z" fill="#e2675a" />
      <path d="M12 68 L34 68 L37 102 L9 102 Z" fill="#9fc4d8" opacity="0.85" />
      <path d="M14 70 L18 70 L17 100 L12 100 Z" fill="#fff" opacity="0.3" />
    </svg>
  );
}

function SunflowerJar() {
  return (
    <svg width="48" height="104" viewBox="0 0 48 104" className={shadow} aria-hidden>
      <path d="M24 70 L24 32" stroke="#4f8445" strokeWidth="3" />
      <path d="M24 56 C16 54 12 48 12 44 C18 44 22 48 24 54" fill="#5e9150" />
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={i} cx="24" cy="14" rx="4" ry="10" fill="#f2c14e" transform={`rotate(${i * 30} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="8" fill="#6b3f1d" />
      <rect x="10" y="66" width="28" height="36" rx="5" fill="#d9e6ef" opacity="0.8" />
      <rect x="8" y="64" width="32" height="6" rx="2" fill="#b98a4e" />
    </svg>
  );
}

function Pumpkin() {
  return (
    <svg width="58" height="56" viewBox="0 0 58 56" className={shadow} aria-hidden>
      <path d="M29 14 C29 8 32 4 36 3" stroke="#5a4020" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M33 10 C40 6 46 10 44 14 C40 12 36 12 33 10 Z" fill="#5e9150" />
      <ellipse cx="17" cy="35" rx="14" ry="19" fill="#d9772b" />
      <ellipse cx="41" cy="35" rx="14" ry="19" fill="#d9772b" />
      <ellipse cx="29" cy="35" rx="13" ry="20" fill="#ea8a35" />
      <path d="M29 16 L29 54" stroke="#c4651f" strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
}

function SnowGlobe() {
  return (
    <svg width="48" height="62" viewBox="0 0 48 62" className={shadow} aria-hidden>
      <circle cx="24" cy="26" r="21" fill="#cfe6f2" opacity="0.35" />
      <circle cx="24" cy="26" r="21" fill="none" stroke="#e9f4fa" strokeWidth="1.5" opacity="0.8" />
      <path d="M24 12 L33 32 L15 32 Z" fill="#2f6b45" />
      <path d="M24 8 L30 22 L18 22 Z" fill="#3b7f52" />
      <rect x="22" y="32" width="4" height="5" fill="#6b4a2e" />
      <ellipse cx="24" cy="40" rx="17" ry="4" fill="#ffffff" opacity="0.9" />
      {[[12, 16], [34, 14], [30, 30], [16, 34], [20, 20]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#fff" />)}
      <path d="M7 44 L41 44 L37 60 L11 60 Z" fill="#7a2e22" />
      <rect x="7" y="44" width="34" height="4" fill="#d8b46a" />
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
