import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useBooksContext } from "@/components/BooksContext";
import { getBookYear } from "@/lib/dateUtils";
import { useRereads } from "@/hooks/useRereads";

/**
 * Felicitación especial el 24 y el 25 de diciembre y el 31 (Nochevieja).
 * Sale una vez por día y dispositivo, con confeti, y se cierra sola o con la X.
 */
const GREETINGS: Record<string, { emoji: string; title: (name: string) => string; text: string }> = {
  "12-24": { emoji: "⭐", title: (n) => `¡Feliz Nochebuena${n ? `, ${n}` : ""}!`, text: "Que esta noche haya luces, buena compañía y un ratito para leer antes de dormir." },
  "12-25": { emoji: "🎄", title: (n) => `¡Feliz Navidad${n ? `, ${n}` : ""}!`, text: "Que Papá Noel te haya dejado algún libro bajo el árbol." },
  "12-31": { emoji: "🥂", title: (n) => `¡Feliz Nochevieja${n ? `, ${n}` : ""}!`, text: "Gracias por cada página de este año. Que el próximo venga cargado de historias." },
};

export function HolidayGreeting({ name }: { name: string }) {
  const { books } = useBooksContext();
  const { rereads } = useRereads();
  const now = new Date();
  const key = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const greeting = GREETINGS[key];
  const storage = `booktracker-greeted-${now.getFullYear()}-${key}`;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!greeting) return;
    // Con ?felicitacion en la dirección se vuelve a enseñar (para probarla).
    const force = new URLSearchParams(window.location.search).has("felicitacion");
    try {
      if (localStorage.getItem(storage) && !force) return;
      localStorage.setItem(storage, "1");
    } catch { /* sin almacenamiento: se muestra igualmente */ }
    setOpen(true);
    const t = window.setTimeout(() => setOpen(false), 12000);
    return () => window.clearTimeout(t);
  }, [greeting, storage]);

  if (!greeting || !open) return null;

  // Igual que en el Dashboard: libros terminados este año + relecturas terminadas este año.
  const yearRereads = rereads.filter((r) => r.finishedAt && Number(r.finishedAt.slice(0, 4)) === now.getFullYear()).length;
  const finished = books.filter((b) => b.status === "finished" && getBookYear(b) === now.getFullYear()).length + yearRereads;
  const extra = key === "12-31" && finished > 0
    ? `Este año has terminado ${finished} ${finished === 1 ? "libro" : "libros"}${yearRereads ? ` (${yearRereads} ${yearRereads === 1 ? "relectura" : "relecturas"})` : ""}. 📚`
    : null;
  const palette = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4dabff", "#ff8a3d", "#e86bff"];

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={greeting.title(name)} onClick={() => setOpen(false)}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Sin desenfoque de fondo y con menos confeti: en el móvil, el desenfoque sobre una página larga
            llena de portadas puede agotar la memoria gráfica y dejar la pantalla en blanco. */}
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className="advent-fall absolute select-none"
            style={{
              left: `${(i * 37 + 5) % 100}%`,
              top: "-5%",
              color: palette[i % palette.length],
              fontSize: 8 + ((i * 7) % 10),
              animationDuration: `${3 + ((i * 11) % 30) / 10}s`,
              animationDelay: `${((i * 13) % 25) / 10}s`,
              ["--dx" as string]: `${((i * 41) % 120) - 60}px`,
            }}
          >
            {["■", "●", "▲", "◆"][i % 4]}
          </span>
        ))}
      </div>
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 p-7 text-center shadow-2xl" style={{ background: "linear-gradient(160deg, #3a1420, #0f2c1e)" }} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="absolute right-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
        <span className="advent-pop text-6xl">{greeting.emoji}</span>
        <p className="mt-3 font-display text-2xl font-semibold text-white">{greeting.title(name)}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/75">{greeting.text}</p>
        {extra && <p className="mt-3 rounded-2xl bg-white/10 px-3 py-2 text-sm font-medium text-white">{extra}</p>}
      </div>
    </div>
  );
}
