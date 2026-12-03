import { useEffect, useMemo, useState } from "react";
import { Gift, Lock } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useBooksContext } from "@/components/BooksContext";
import { useAuth } from "@/hooks/useAuth";
import { getBookYear } from "@/lib/dateUtils";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

// La tabla del adviento aún no está en los tipos generados.
const db = supabase as unknown as SupabaseClient;

/** El calendario solo se muestra en diciembre. */
export const isAdventMonth = (date = new Date()) => date.getMonth() === 11;

type Anim = "snow" | "stars" | "gifts" | "confetti" | "book" | "cocoa" | "candle" | "tree" | "hearts";

interface AdventDay {
  text: string;
  author?: string;
  anim: Anim;
  emoji: string;
}

// Frases propias de Book Tracker y algunas citas clásicas (de dominio público).
const DAYS: AdventDay[] = [
  { text: "Diciembre empieza como los buenos libros: con ganas de pasar la página.", anim: "snow", emoji: "❄️" },
  { text: "El que lee mucho y anda mucho, ve mucho y sabe mucho.", author: "Miguel de Cervantes", anim: "book", emoji: "📖" },
  { text: "Una manta, una taza caliente y un capítulo más. Esa es toda la receta.", anim: "cocoa", emoji: "☕" },
  { text: "Cada libro terminado es un regalo que te hiciste a ti misma.", anim: "gifts", emoji: "🎁" },
  { text: "No hay fragata como un libro para llevarnos a tierras lejanas.", author: "Emily Dickinson", anim: "stars", emoji: "⛵" },
  { text: "Hoy toca leer aunque sea una página. Las rachas también se escriben despacio.", anim: "candle", emoji: "🕯️" },
  { text: "Las historias que más nos abrigan son las que leemos en invierno.", anim: "snow", emoji: "🧣" },
  { text: "La lectura de todos los buenos libros es como una conversación con las mejores mentes de los siglos pasados.", author: "René Descartes", anim: "stars", emoji: "✨" },
  { text: "Si un libro te ha hecho feliz este año, cuéntaselo a alguien. Así se multiplica.", anim: "hearts", emoji: "💌" },
  { text: "Leer en diciembre es decorar la cabeza con luces.", anim: "tree", emoji: "🎄" },
  { text: "Una casa sin libros es como un cuerpo sin alma.", author: "Cicerón", anim: "book", emoji: "🏠" },
  { text: "Esa saga que tienes pendiente te está esperando con una taza de chocolate.", anim: "cocoa", emoji: "🍫" },
  { text: "Hoy, a mitad de camino hacia Navidad, celébrate: cada página cuenta.", anim: "confetti", emoji: "🎉" },
  { text: "Los libros no se acaban: se quedan a vivir dentro de quien los lee.", anim: "hearts", emoji: "💛" },
  { text: "No hay mejor plan para una tarde fría que perderse en otro mundo.", anim: "snow", emoji: "🌨️" },
  { text: "Apaga notificaciones, enciende la lámpara y abre el libro. Hoy mandas tú.", anim: "candle", emoji: "💡" },
  { text: "Tu Wish List es la carta a los Reyes más bonita que existe.", anim: "gifts", emoji: "👑" },
  { text: "Leer es la única forma de viajar en el tiempo sin moverte del sofá.", anim: "stars", emoji: "🌙" },
  { text: "¡No hay disfrute como la lectura!", author: "Jane Austen, Orgullo y prejuicio", anim: "book", emoji: "🌹" },
  { text: "Un libro bien elegido es el mejor regalo: no se rompe y se abre muchas veces.", anim: "gifts", emoji: "🎀" },
  { text: "Hoy es el día más corto del año: más noche, más lectura.", anim: "stars", emoji: "🌌" },
  { text: "Las mejores tradiciones navideñas incluyen un libro bajo el árbol.", anim: "tree", emoji: "🎄" },
  { text: "Lee algo que te haga sonreír. El drama puede esperar a enero.", anim: "confetti", emoji: "😊" },
  { text: "Nochebuena: noche de familia, de luces… y de leer un ratito antes de dormir.", anim: "candle", emoji: "⭐" },
  { text: "¡Feliz Navidad! Gracias por cada página de este año.", anim: "confetti", emoji: "🎅" },
];

// Orden «desordenado» de las casillas, como en los calendarios de verdad (siempre el mismo).
const ORDER = [7, 15, 1, 22, 11, 4, 18, 25, 9, 13, 2, 20, 6, 16, 23, 10, 3, 19, 12, 24, 5, 14, 21, 8, 17];
const DOOR_COLORS = ["#b3263a", "#1f6b45", "#c8952e", "#22466e", "#7a2a55"];

function storageKey(userId: string | undefined, year: number) {
  return `booktracker-advent-${userId ?? "anon"}-${year}`;
}

export default function Advent() {
  const { user } = useAuth();
  const { books } = useBooksContext();
  const now = new Date();
  const year = now.getFullYear();
  const today = isAdventMonth(now) ? now.getDate() : 0;
  const key = storageKey(user?.id, year);

  const [opened, setOpened] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  });
  const [showDay, setShowDay] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(opened)); } catch { /* sin almacenamiento */ }
  }, [key, opened]);

  // Las casillas se guardan en la cuenta: se juntan con las de este dispositivo
  // (y las que solo estaban aquí se suben).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    db.from("advent_opened").select("day").eq("user_id", user.id).eq("year", year).then(({ data, error }) => {
      if (cancelled || error) return;
      const remote = ((data as { day: number }[]) ?? []).map((r) => r.day);
      setOpened((local) => {
        const missing = local.filter((d) => !remote.includes(d));
        if (missing.length) {
          db.from("advent_opened").upsert(missing.map((day) => ({ user_id: user.id, year, day })), { ignoreDuplicates: true }).then(() => undefined);
        }
        return [...new Set([...local, ...remote])];
      });
    });
    return () => { cancelled = true; };
  }, [user, year]);

  const finishedThisYear = useMemo(
    () => books.filter((b) => b.status === "finished" && getBookYear(b) === year).length,
    [books, year]
  );

  const open = (day: number) => {
    if (day > today) {
      setShake(day);
      window.setTimeout(() => setShake(null), 500);
      return;
    }
    if (!opened.includes(day)) {
      setOpened((prev) => [...prev, day]);
      if (user) db.from("advent_opened").upsert({ user_id: user.id, year, day }, { ignoreDuplicates: true }).then(() => undefined);
    }
    // Deja ver cómo se abre la puertecita antes de mostrar la sorpresa.
    window.setTimeout(() => setShowDay(day), opened.includes(day) ? 0 : 650);
  };

  const pending = Math.max(0, Math.min(today, 25) - opened.filter((d) => d <= today).length);
  const current = showDay ? DAYS[showDay - 1] : null;
  const christmasText =
    showDay === 25 && finishedThisYear > 0
      ? `Este año has terminado ${finishedThisYear} ${finishedThisYear === 1 ? "libro" : "libros"}. ¡Qué bonito viaje!`
      : null;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={355}
        icon={Gift}
        eyebrow="Cuenta atrás lectora"
        title="Calendario de adviento"
        description={
          !isAdventMonth(now)
            ? "El calendario vuelve en diciembre."
            : today > 25
            ? "¡Ya pasó la Navidad! Puedes volver a abrir tus casillas cuando quieras."
            : pending > 0
            ? `Tienes ${pending === 1 ? "1 casilla" : `${pending} casillas`} por abrir. Cada día, una frase y una pequeña sorpresa.`
            : "Ya has abierto la casilla de hoy. ¡Mañana hay otra!"
        }
      />

      <div className="relative overflow-hidden rounded-3xl border border-border/40 p-4 sm:p-6"
        style={{ background: "radial-gradient(circle at 20% 0%, rgba(200,60,70,0.18), transparent 50%), radial-gradient(circle at 90% 100%, rgba(40,120,80,0.18), transparent 50%), hsl(var(--card))" }}>
        <div className="mx-auto grid max-w-2xl grid-cols-5 gap-2 sm:gap-3">
          {ORDER.map((day, i) => {
            const isOpen = opened.includes(day);
            const locked = day > today;
            const isToday = day === today && !isOpen;
            const color = DOOR_COLORS[i % DOOR_COLORS.length];
            return (
              <button
                key={day}
                type="button"
                onClick={() => open(day)}
                aria-label={locked ? `Día ${day}: aún no se puede abrir` : isOpen ? `Día ${day}: ver otra vez` : `Abrir el día ${day}`}
                className={cn("advent-door-wrap group relative aspect-square [perspective:700px]", day === 25 && "sm:col-span-1", shake === day && "advent-shake")}
              >
                {/* Interior: se ve al abrir la puerta */}
                <div className="absolute inset-0 grid place-items-center rounded-xl border border-white/10 bg-black/40 text-2xl sm:text-3xl">
                  <span>{DAYS[day - 1].emoji}</span>
                </div>
                {/* Puerta */}
                <div
                  className={cn(
                    "advent-door absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-white/15 shadow-lg transition-transform duration-700 [transform-origin:left] [backface-visibility:hidden]",
                    isOpen && "[transform:rotateY(-105deg)]",
                    !locked && !isOpen && "group-hover:[transform:rotateY(-12deg)]",
                    isToday && "ring-2 ring-[#ffd23f] ring-offset-2 ring-offset-transparent",
                  )}
                  style={{ background: `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 70%, black))` }}
                >
                  <span className="pointer-events-none absolute inset-1.5 rounded-lg border border-dashed border-white/25" aria-hidden="true" />
                  <span className={cn("font-display font-bold text-white drop-shadow", day === 25 ? "text-2xl sm:text-4xl" : "text-xl sm:text-3xl")}>{day}</span>
                  {locked ? (
                    <Lock className="mt-0.5 h-3 w-3 text-white/60" />
                  ) : isToday ? (
                    <span className="mt-0.5 rounded-full bg-[#ffd23f] px-1.5 py-0.5 text-[9px] font-bold text-[#3a2412]">¡Hoy!</span>
                  ) : null}
                  <span className="absolute right-1.5 top-1 hidden text-xs opacity-80 sm:inline" aria-hidden="true">{day === 25 ? "⭐" : i % 3 === 0 ? "❄" : i % 3 === 1 ? "✦" : "•"}</span>
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Las casillas que abres se guardan en tu cuenta.</p>
      </div>

      <Dialog open={!!current} onOpenChange={(v) => !v && setShowDay(null)}>
        <DialogContent className="max-w-md overflow-hidden rounded-3xl p-0">
          {current && showDay && (
            <div className="relative">
              <div className="relative h-48 overflow-hidden" style={{ background: "linear-gradient(160deg, #24121a, #0e2a1d)" }}>
                <AdventAnimation kind={current.anim} emoji={current.emoji} />
                <span className="absolute left-4 top-3 font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/70">{showDay} de diciembre</span>
              </div>
              <div className="space-y-3 p-6 text-center">
                <DialogTitle className="sr-only">Día {showDay} del calendario de adviento</DialogTitle>
                <DialogDescription asChild>
                  <blockquote className="font-display text-xl leading-snug text-foreground">«{current.text}»</blockquote>
                </DialogDescription>
                {current.author && <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{current.author}</p>}
                {christmasText && <p className="rounded-2xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">{christmasText}</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Animación de cada casilla (dibujada con CSS y emojis, sin imágenes externas). */
function AdventAnimation({ kind, emoji }: { kind: Anim; emoji: string }) {
  const n = (count: number) => Array.from({ length: count }, (_, i) => i);
  const particles: Record<Anim, { items: string[]; cls: string; count: number }> = {
    snow: { items: ["❄", "❅", "❆", "•"], cls: "advent-fall text-white/80", count: 24 },
    stars: { items: ["✦", "✧", "★", "✨"], cls: "advent-twinkle text-[#ffd23f]", count: 22 },
    gifts: { items: ["🎁", "🎀", "✨"], cls: "advent-rise", count: 12 },
    confetti: { items: ["■", "●", "▲", "◆"], cls: "advent-burst", count: 36 },
    book: { items: ["✨", "✦", "·", "📄"], cls: "advent-rise text-[#ffd23f]", count: 18 },
    cocoa: { items: ["〰", "~", "∿"], cls: "advent-steam text-white/50", count: 9 },
    candle: { items: ["✦", "·", "✧"], cls: "advent-twinkle text-[#ffcf6b]", count: 16 },
    tree: { items: ["●", "●", "★", "●"], cls: "advent-twinkle", count: 20 },
    hearts: { items: ["♥", "💛", "♥", "💌"], cls: "advent-rise text-[#ff6b8b]", count: 16 },
  };
  const p = particles[kind];
  const palette = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4dabff", "#ff8a3d", "#e86bff"];
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {n(p.count).map((i) => (
        <span
          key={i}
          className={cn("absolute select-none", p.cls)}
          style={{
            left: `${(i * 37 + 7) % 100}%`,
            top: kind === "snow" ? "-10%" : kind === "confetti" ? "50%" : kind === "stars" || kind === "candle" || kind === "tree" ? `${(i * 53 + 11) % 90}%` : "100%",
            fontSize: 10 + ((i * 7) % 14),
            color: kind === "confetti" || kind === "tree" ? palette[i % palette.length] : undefined,
            animationDelay: `${((i * 13) % 20) / 10}s`,
            animationDuration: `${2.4 + ((i * 7) % 18) / 10}s`,
            ["--dx" as string]: `${((i * 41) % 200) - 100}px`,
            ["--dy" as string]: `${-40 - ((i * 23) % 120)}px`,
          }}
        >
          {p.items[i % p.items.length]}
        </span>
      ))}
      <span className="absolute inset-0 grid place-items-center">
        <span className="advent-pop text-7xl drop-shadow-[0_8px_20px_rgba(0,0,0,0.5)]">{emoji}</span>
      </span>
    </div>
  );
}
