import { useEffect, useState } from "react";
import { Gift, Lock } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

// La tabla del adviento aún no está en los tipos generados.
const db = supabase as unknown as SupabaseClient;

/** El calendario solo se muestra en diciembre. */
export const isAdventMonth = (date = new Date()) => date.getMonth() === 11;

interface AdventDay {
  book: string;
  author: string;
  cover: string;
  text: string;
}

// Las 24 frases elegidas por Debi (una por día, del 1 al 24 de diciembre).
const DAYS: AdventDay[] = [
  { book: "Alas de hierro", author: "Rebecca Yarros", cover: "https://covers.openlibrary.org/b/id/15133143-L.jpg",
    text: "Porque el amor, en esencia, es esperanza. La esperanza de un mañana. La esperanza por lo que podría llegar a ser. La esperanza de que alguien a quien se lo has confiado todo lo valore y proteja. El problema es que la esperanza es más difícil de matar que un puto dragón." },
  { book: "Una corte de niebla y furia", author: "Sarah J. Maas", cover: "https://books.google.com/books/content?id=YetFEAAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Por las estrellas que escuchan… y los sueños que se hacen realidad." },
  { book: "Harry Potter y el prisionero de Azkaban", author: "J. K. Rowling", cover: "https://m.media-amazon.com/images/I/81vd2d65h+L.jpg",
    text: "La felicidad se puede hallar hasta en los más oscuros momentos, si somos capaces de usar bien la luz." },
  { book: "Anna Karenina", author: "León Tolstói", cover: "https://books.google.com/books/content?id=_skHEAAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Si buscas la perfección nunca estarás contento." },
  { book: "La Sombra del Viento", author: "Carlos Ruiz Zafón", cover: "https://covers.openlibrary.org/b/id/15156378-L.jpg",
    text: "Cada libro, cada volumen que ves aquí, tiene un alma. El alma de la persona que lo escribió y de aquellos que lo leyeron, vivieron y soñaron con él. Cada vez que un libro cambia de manos, cada vez que alguien baja sus ojos a las páginas, su espíritu crece y se fortalece." },
  { book: "El Alquimista", author: "Paulo Coelho", cover: "https://books.google.com/books/content?id=lZZCzTM_9PUC&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Seas quien seas, hagas lo que hagas, cuando deseas con firmeza alguna cosa es porque este deseo nació en el alma del universo. Es tu misión en la tierra." },
  { book: "Luna Nueva", author: "Stephenie Meyer", cover: "https://covers.openlibrary.org/b/id/15209622-L.jpg",
    text: "El tiempo pasa incluso aunque parezca imposible… pero pasa." },
  { book: "Don Quijote de la Mancha", author: "Miguel de Cervantes", cover: "https://books.google.com/books/content?id=BvYHVB8q1S4C&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Amor y deseo son dos cosas diferentes; que no todo lo que se ama se desea, ni todo lo que se desea se ama." },
  { book: "El Principito", author: "Antoine de Saint-Exupéry", cover: "https://books.google.com/books/content?id=QAwbCgAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Cuando te hayas consolado, te alegrarás de haberme conocido." },
  { book: "Alicia en el País de las Maravillas", author: "Lewis Carroll", cover: "https://books.google.com/books/content?id=9KcZBwAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Sé quién era esta mañana cuando me levanté, pero creo que he debido cambiar varias veces desde entonces." },
  { book: "El Señor de los Anillos", author: "J. R. R. Tolkien", cover: "https://books.google.com/books/content?id=6sRGzwEACAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "No diré: no lloréis. Pues no todas las lágrimas son amargas." },
  { book: "El gran Gatsby", author: "F. Scott Fitzgerald", cover: "https://books.google.com/books/content?id=x9nREQAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Cuando sientas deseos de criticar a alguien, recuerda que no todo el mundo ha tenido las mismas oportunidades que tú tuviste." },
  { book: "La tienda de antigüedades", author: "Charles Dickens", cover: "https://books.google.com/books/content?id=D2yStwAACAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "El sol es débil cuando se eleva primero, y cobra fuerza y coraje a medida que avanza el día." },
  { book: "Harry Potter y el cáliz de fuego", author: "J. K. Rowling", cover: "https://m.media-amazon.com/images/I/81llGKelLvL.jpg",
    text: "Si quieres saber cómo es un hombre, echa un vistazo al modo en que trata a sus inferiores." },
  { book: "El padrino", author: "Mario Puzo", cover: "https://books.google.com/books/content?id=oENKPwAACAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "La amistad lo es todo. La amistad vale más que el talento. Vale más que el Gobierno. La amistad vale casi tanto como la familia. Nunca lo olvides." },
  { book: "La biblioteca de la medianoche", author: "Matt Haig", cover: "https://books.google.com/books/content?id=jFLJ0AEACAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "No tienes que entender la vida. Solo tienes que vivirla." },
  { book: "El club de los poetas muertos", author: "N. H. Kleinbaum", cover: "https://covers.openlibrary.org/b/id/9279160-L.jpg",
    text: "Que tu vida sea extraordinaria." },
  { book: "La vida invisible de Addie LaRue", author: "V. E. Schwab", cover: "https://books.google.com/books/content?id=Y5zQEAAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "A veces, la verdadera inmortalidad consiste en dejar una pequeña huella en la vida de alguien." },
  { book: "Trono de cristal", author: "Sarah J. Maas", cover: "https://books.google.com/books/content?id=EBOVQhj2OAwC&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "Ser valiente no significa no tener miedo, sino encontrar una razón para seguir adelante a pesar de él." },
  { book: "El Hobbit", author: "J. R. R. Tolkien", cover: "https://books.google.com/books/content?id=xi2URRig7jYC&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "La mayor aventura es la que nos espera. Hoy y mañana aún no se han dicho. Las posibilidades, los cambios son todos vuestros por hacer. El molde de su vida en sus manos está para romper." },
  { book: "La hipótesis del amor", author: "Ali Hazelwood", cover: "https://covers.openlibrary.org/b/id/15209643-L.jpg",
    text: "A veces, el amor llega cuando dejamos de intentar comprenderlo todo y nos permitimos sentir." },
  { book: "Érase una vez un corazón roto", author: "Stephanie Garber", cover: "https://covers.openlibrary.org/b/id/15089633-L.jpg",
    text: "Quizá la magia no consista en que todos los cuentos tengan un final feliz, sino en seguir creyendo que el nuestro puede tenerlo." },
  { book: "La casa en el mar más azul", author: "T. J. Klune", cover: "https://books.google.com/books/content?id=4x1_EAAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600",
    text: "El hogar no siempre es un lugar. A veces son las personas junto a las que podemos ser nosotros mismos." },
  { book: "Harry Potter y las reliquias de la Muerte", author: "J. K. Rowling", cover: "https://www.libreriaalberti.com/media/img/portadas/_visd_0000JPG02E3O.jpg",
    text: "Las palabras son, en mi no tan humilde opinión, nuestra fuente inagotable de magia." }
];

// Orden «desordenado» de las casillas, como en los calendarios de verdad (siempre el mismo).
const ORDER = [7, 15, 1, 22, 11, 4, 18, 9, 13, 2, 20, 6, 16, 23, 10, 3, 19, 12, 24, 5, 14, 21, 8, 17];
const DOOR_COLORS = ["#b3263a", "#1f6b45", "#c8952e", "#22466e", "#7a2a55"];

function storageKey(userId: string | undefined, year: number) {
  return `booktracker-advent-${userId ?? "anon"}-${year}`;
}

export default function Advent() {
  const { user } = useAuth();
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

  const pending = Math.max(0, Math.min(today, 24) - opened.filter((d) => d <= today).length);
  const current = showDay ? DAYS[showDay - 1] : null;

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
            : today > 24
            ? "¡Feliz Navidad! Aquí tienes tus 24 portadas para volver a ellas cuando quieras."
            : pending > 0
            ? `Tienes ${pending === 1 ? "1 casilla" : `${pending} casillas`} por abrir. Cada día, un libro y una frase.`
            : "Ya has abierto la casilla de hoy. ¡Mañana hay otra!"
        }
      />

      <div className="relative overflow-hidden rounded-3xl border border-border/40 p-4 sm:p-6"
        style={{ background: "radial-gradient(circle at 20% 0%, rgba(200,60,70,0.18), transparent 50%), radial-gradient(circle at 90% 100%, rgba(40,120,80,0.18), transparent 50%), hsl(var(--card))" }}>
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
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
                className={cn("advent-door-wrap group relative aspect-[3/4] [perspective:700px]", shake === day && "advent-shake")}
              >
                {/* Interior: se ve al abrir la puerta */}
                <div className="absolute inset-0 overflow-hidden rounded-xl border border-white/10 bg-black/40">
                  {isOpen && <img src={DAYS[day - 1].cover} alt={DAYS[day - 1].book} loading="lazy" className="h-full w-full object-cover" />}
                </div>
                {/* Puerta */}
                <div
                  className={cn(
                    "advent-door absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-white/15 shadow-lg transition-transform duration-700 [transform-origin:left] [backface-visibility:hidden]",
                    isOpen && "pointer-events-none opacity-0 [transform:rotateY(-110deg)] [transition:transform_0.7s,opacity_0.3s_0.5s]",
                    !locked && !isOpen && "group-hover:[transform:rotateY(-12deg)]",
                    isToday && "ring-2 ring-[#ffd23f] ring-offset-2 ring-offset-transparent",
                  )}
                  style={{ background: `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 70%, black))` }}
                >
                  <span className="pointer-events-none absolute inset-1.5 rounded-lg border border-dashed border-white/25" aria-hidden="true" />
                  <span className="font-display text-xl font-bold text-white drop-shadow sm:text-3xl">{day}</span>
                  {locked ? (
                    <Lock className="mt-0.5 h-3 w-3 text-white/60" />
                  ) : isToday ? (
                    <span className="mt-0.5 rounded-full bg-[#ffd23f] px-1.5 py-0.5 text-[9px] font-bold text-[#3a2412]">¡Hoy!</span>
                  ) : null}
                  <span className="absolute right-1.5 top-1 hidden text-xs opacity-80 sm:inline" aria-hidden="true">{day === 24 ? "⭐" : i % 3 === 0 ? "❄" : i % 3 === 1 ? "✦" : "•"}</span>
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
              <div className="relative flex justify-center overflow-hidden px-6 pb-4 pt-10" style={{ background: "linear-gradient(160deg, #24121a, #0e2a1d)" }}>
                <AdventSnow />
                <span className="absolute left-4 top-3 font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/70">{showDay} de diciembre</span>
                <div className="advent-pop relative">
                  <div className="absolute -inset-5 rounded-full bg-[#ffd23f]/25 blur-2xl" aria-hidden="true" />
                  <img src={current.cover} alt={`Portada de ${current.book}`} className="relative h-56 w-auto max-w-[160px] rounded-lg object-cover shadow-2xl ring-1 ring-white/20" />
                </div>
              </div>
              <div className="space-y-3 p-6 text-center">
                <DialogTitle className="sr-only">Día {showDay} del calendario de adviento: {current.book}</DialogTitle>
                <DialogDescription asChild>
                  <blockquote className={cn("italic leading-relaxed text-foreground", current.text.length > 160 ? "text-[15px]" : "text-lg")}>«{current.text}»</blockquote>
                </DialogDescription>
                <p className="font-display text-sm font-semibold text-primary">{current.book}<span className="font-sans font-normal text-muted-foreground"> · {current.author}</span></p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Unos copos cayendo detrás de la portada. */
function AdventSnow() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <span
          key={i}
          className="advent-fall absolute select-none text-white/70"
          style={{
            left: `${(i * 37 + 7) % 100}%`,
            top: "-10%",
            fontSize: 8 + ((i * 7) % 10),
            animationDelay: `${((i * 13) % 20) / 10}s`,
            animationDuration: `${3 + ((i * 7) % 18) / 10}s`,
            ["--dx" as string]: `${((i * 41) % 80) - 40}px`,
          }}
        >
          {["❄", "❅", "❆", "•"][i % 4]}
        </span>
      ))}
    </div>
  );
}
