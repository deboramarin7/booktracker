import type { ReadingStatus } from "@/hooks/useBooks";

export const GENRES = [
  "Aventuras",
"Autoayuda",
"Autobiografía y memorias",
"Biografía",
"Ciencia ficción",
"Contemporáneo",
"Crimen real",
"Distopía",
"Divulgación",
"Ensayo",
"Erótica",
"Fantasía",
"Ficción",
"Histórica",
"Humor",
"Misterio",
"Novela negra",
"Policíaca",
"Poesía",
"Realismo mágico",
"Romántica",
"Romantasy",
"Sport Romance",
"Terror",
"Teatro",
"Thriller",
];

export const FORMATS = ["Físico", "Digital", "Audiolibro"];
export const SOURCES = ["Comprado", "Gratis", "Regalo", "Biblioteca", "Otro"];

export const STATUSES: { value: ReadingStatus; label: string }[] = [
  { value: "want-to-read", label: "Quiero leer" },
  { value: "reading", label: "Leyendo" },
  { value: "paused", label: "En pausa" },
  { value: "finished", label: "Terminado" },
  { value: "abandoned", label: "Abandonado" },
];

export const STATUS_LABELS: Record<string, string> = {
  "want-to-read": "Quiero leer",
  reading: "Leyendo",
  paused: "En pausa",
  finished: "Terminado",
  abandoned: "Abandonado",
};

// Color classes for genres — using soft, desaturated tones
export const GENRE_COLORS: Record<string, string> = {
  "Contemporáneo": "bg-[hsl(200,45%,45%)] text-[hsl(0,0%,100%)]",
  "Fantasía": "bg-[hsl(270,40%,50%)] text-[hsl(0,0%,100%)]",
  "Ficción": "bg-[hsl(30,55%,50%)] text-[hsl(0,0%,100%)]",
  "Romántica": "bg-[hsl(340,50%,55%)] text-[hsl(0,0%,100%)]",
  "Romantasy": "bg-[hsl(300,35%,50%)] text-[hsl(0,0%,100%)]",
  "Sport Romance": "bg-[hsl(15,55%,50%)] text-[hsl(0,0%,100%)]",
  "Thriller": "bg-[hsl(0,0%,30%)] text-[hsl(0,0%,100%)]",
};

// Color classes for statuses
export const STATUS_COLORS: Record<string, string> = {
  "want-to-read": "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
  reading: "bg-primary text-primary-foreground",
  finished: "bg-finished text-finished-foreground",
  paused: "bg-primary/15 text-primary",
  abandoned: "bg-muted text-muted-foreground",
};

// Color classes for formats
export const FORMAT_COLORS: Record<string, string> = {
  "Físico": "bg-[hsl(25,50%,50%)] text-[hsl(0,0%,100%)]",
  "Digital": "bg-[hsl(195,45%,45%)] text-[hsl(0,0%,100%)]",
};
