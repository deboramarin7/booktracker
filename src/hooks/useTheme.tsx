import { createContext, useContext, useState, useEffect, useCallback, type ReactNode, useMemo } from "react";

export interface ThemeColors {
  "--background": string;
  "--foreground": string;
  "--primary": string;
  "--primary-foreground": string;
  "--surface": string;
  "--card": string;
  "--card-foreground": string;
  "--border": string;
  "--muted": string;
  "--muted-foreground": string;
  "--accent": string;
  "--accent-foreground": string;
  "--popover": string;
  "--popover-foreground": string;
  "--secondary": string;
  "--secondary-foreground": string;
  "--destructive": string;
  "--destructive-foreground": string;
  "--input": string;
  "--ring": string;
  "--radius": string;
  "--shelf-wood": string;
  "--shelf-shadow": string;
  "--book-shadow": string;
  [key: string]: string;
}

/** Colores por defecto para quien aún no ha personalizado nada. */
const DEFAULT_ACCENT = "#14B8A6";
const DEFAULT_BG = "#0f172a";

export interface ThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  light: ThemeColors;
  dark: ThemeColors;
}

function hexToHSL(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function generateCustomTheme(accentHex: string, bgHex: string): ThemeDefinition {
  const accent = hexToHSL(accentHex);
  const bg = hexToHSL(bgHex);



  const fgDark = hslToHex(bg.h, Math.max(bg.s - 20, 5), 90);
  const fgLightMode = hslToHex(bg.h, Math.min(bg.s, 20), 10);

  return {
    id: "custom",
    name: "Personalizado",
    emoji: "\ud83c\udfa8",
    light: {
      "--background": hslToHex(bg.h, Math.max(bg.s - 20, 5), 97),
      "--foreground": fgLightMode,
      "--primary": accentHex,
      "--primary-foreground": "#FFFFFF",
      "--surface": hslToHex(bg.h, Math.max(bg.s - 15, 5), 95),
      "--card": hslToHex(bg.h, Math.max(bg.s - 15, 5), 95),
      "--card-foreground": fgLightMode,
      "--border": hslToHex(bg.h, Math.max(bg.s - 20, 5), 88),
      "--muted": hslToHex(bg.h, Math.max(bg.s - 20, 5), 88),
      "--muted-foreground": hslToHex(bg.h, Math.max(bg.s - 10, 10), 35), // contraste suficiente (WCAG AA) sobre las tarjetas
      "--accent": hslToHex(accent.h, Math.min(accent.s + 10, 100), 40),
      "--accent-foreground": "#FFFFFF",
      "--popover": hslToHex(bg.h, Math.max(bg.s - 15, 5), 95),
      "--popover-foreground": fgLightMode,
      "--secondary": hslToHex(bg.h, Math.max(bg.s - 20, 5), 88),
      "--secondary-foreground": fgLightMode,
      "--destructive": "#DC2626",
      "--destructive-foreground": "#FFFFFF",
      "--input": hslToHex(bg.h, Math.max(bg.s - 20, 5), 88),
      "--ring": accentHex,
      "--radius": "0.75rem",
      "--shelf-wood": "transparent",
      "--shelf-shadow": "transparent",
      "--book-shadow": "rgba(0,0,0,0.15)",
    },
    dark: {
      "--background": hslToHex(bg.h, Math.max(bg.s - 10, 8), Math.min(bg.l, 8)),
      "--foreground": fgDark,
      "--primary": hslToHex(accent.h, Math.min(accent.s + 5, 90), 60),
      "--primary-foreground": hslToHex(bg.h, Math.max(bg.s - 10, 8), 6),
      "--surface": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 4, 12)),
      "--card": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 4, 12)),
      "--card-foreground": fgDark,
      "--border": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 10, 18)),
      "--muted": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 10, 18)),
      "--muted-foreground": hslToHex(bg.h, Math.max(bg.s - 5, 10), 63), // contraste suficiente (WCAG AA) sobre las tarjetas
      "--accent": hslToHex(accent.h, Math.min(accent.s + 10, 100), 55),
      "--accent-foreground": hslToHex(bg.h, Math.max(bg.s - 10, 8), 6),
      "--popover": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 4, 12)),
      "--popover-foreground": fgDark,
      "--secondary": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 10, 18)),
      "--secondary-foreground": fgDark,
      "--destructive": "#DC2626",
      "--destructive-foreground": "#FFFFFF",
      "--input": hslToHex(bg.h, Math.max(bg.s - 5, 8), Math.min(bg.l + 10, 18)),
      "--ring": hslToHex(accent.h, Math.min(accent.s + 5, 90), 60),
      "--radius": "0.75rem",
      "--shelf-wood": "transparent",
      "--shelf-shadow": "transparent",
      "--book-shadow": "rgba(0,0,0,0.3)",
    },
  };
}

interface ThemeContextType {
  dark: boolean;
  setDark: (d: boolean) => void;
  customAccent: string;
  setCustomAccent: (color: string) => void;
  customBg: string;
  setCustomBg: (color: string) => void;
  titleStyle: string; setTitleStyle: (style: string) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be inside ThemeProvider");
  return ctx;
}

function applyVars(vars: Record<string, string>) {
  const root = document.documentElement;
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  // La barra superior del móvil (y de la app instalada) toma el fondo del tema.
  const background = vars["--background"];
  if (background) {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = background;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDarkState] = useState(() => {
    const saved = localStorage.getItem("booktracker-dark");
    if (saved !== null) return saved === "true";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [customAccent, setCustomAccentState] = useState(
    () => localStorage.getItem("booktracker-custom-accent") || DEFAULT_ACCENT
  );

  const [customBg, setCustomBgState] = useState(
    () => localStorage.getItem("booktracker-custom-bg") || DEFAULT_BG
  );
  const [titleStyle, setTitleStyleState] = useState(() => localStorage.getItem("booktracker-title-style") || "editorial");

  const setDark = useCallback((d: boolean) => {
    setDarkState(d);
    document.documentElement.classList.toggle("dark", d);
    localStorage.setItem("booktracker-dark", String(d));
  }, []);

  const setCustomAccent = useCallback((color: string) => {
    setCustomAccentState(color);
    localStorage.setItem("booktracker-custom-accent", color);
  }, []);

  const setCustomBg = useCallback((color: string) => {
    setCustomBgState(color);
    localStorage.setItem("booktracker-custom-bg", color);
  }, []);
  const setTitleStyle = useCallback((style: string) => { setTitleStyleState(style); localStorage.setItem("booktracker-title-style", style); }, []);

  const theme = useMemo(() => generateCustomTheme(customAccent, customBg), [customAccent, customBg]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    applyVars(dark ? theme.dark : theme.light);
    document.documentElement.setAttribute("data-title-style", titleStyle);
  }, [dark, theme, titleStyle]);

  return (
    <ThemeContext.Provider
      value={{ dark, setDark, customAccent, setCustomAccent, customBg, setCustomBg, titleStyle, setTitleStyle }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
