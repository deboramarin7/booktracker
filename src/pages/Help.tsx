import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import {
  BookOpen,
  Search,
  BookMarked,
  TrendingUp,
  Info,
  ChevronDown,
  ChevronUp,
  Star,
  Calendar,
  Trophy,
  LayoutGrid,
  Heart,
  CalendarCheck,
  UserRound,
  UsersRound,
  Gift,
} from "lucide-react";

interface Section {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  steps: { title: string; text: string }[];
  tips?: string[];
}

const sections: Section[] = [
  {
    id: "biblioteca",
    icon: <BookOpen className="h-5 w-5" />,
    title: "Mi perfil: tu biblioteca",
    description: "El corazón de la app. «Mi perfil» es tu página principal: arriba tu foto, tu nombre y la línea «libros · seguidores · siguiendo», tu frase, lo que estás leyendo y tu objetivo del año; debajo, en la pestaña «Libros», los que has terminado y los que dejaste a medias.",
    steps: [
      {
        title: "Añadir un libro",
        text: "Pulsa «Añadir libro». Busca por título, autor o ISBN: la búsqueda mira en Open Library y en Google Books y rellena sola el título, el autor, la portada, las páginas y la saga. Con el botón del código de barras, junto al buscador, puedes apuntar la cámara del móvil a la contraportada: lee el ISBN y, si encuentra un solo libro, lo rellena directamente (la primera vez el navegador te pedirá permiso para usar la cámara). Si no aparece, rellénalo a mano. Si ya lo tienes en la biblioteca o en la Wish List, te avisa."
      },
      {
        title: "Elige cómo lo añades",
        text: "«Estoy leyendo» lo guarda para que sigas tu progreso, «Ya lo terminé» te deja poner fechas y valoración, y «Quiero leerlo» lo manda directamente a tu Wish List."
      },
      {
        title: "Valorar por aspectos",
        text: "Además de las estrellas, al terminar o editar un libro puedes abrir «Valorar por aspectos» y puntuar de 1 a 5 la trama, los personajes, la escritura, el ritmo y la ambientación. Es opcional: puntúa solo los que quieras. Se ven en la ficha del libro (con «Cambiar» para corregirlos) y en el Dashboard, en «Lo que más valoras»."
      },
      {
        title: "Lo que estás leyendo",
        text: "Los libros que estás leyendo salen en la franja «Leyendo ahora», justo encima del objetivo anual. Ahí apuntas la página por la que vas, ves el porcentaje y pulsas «Terminado» al acabarlo. En «Más», o pulsando la portada, abres su ficha. La lista de abajo muestra los terminados y los abandonados; los que pausas van a la Wish List."
      },
      {
        title: "Cronómetro de lectura",
        text: "En la franja «Leyendo ahora», pulsa «Leer» cuando te pongas a leer. Puedes moverte por la web: abajo verás una pastilla con el tiempo. Al terminar, pulsa el cronómetro, escribe por qué página vas y se guarda todo: la página, el día en Hábitos y la sesión. Con tus sesiones calcula tu ritmo (páginas por hora) y te dice cuánto te queda para terminar el libro."
      },
      {
        title: "Ponerlo en pausa",
        text: "Si dejas un libro para más adelante, ábrelo y pulsa «Pausar: lo guardo en la Wish List». Sale de «Leyendo ahora» y pasa a la pestaña «En pausa» de la Wish List, guardando la página por la que ibas y la fecha en que lo empezaste. Cuando quieras seguir, pulsa «Retomar» y vuelve a «Leyendo ahora»."
      },
      {
        title: "La ficha del libro",
        text: "Pulsa una portada para abrir su ficha: datos, qué número de lectura fue en su año (por ejemplo «tu lectura nº 5 de 2026»; las relecturas también cuentan), tu reseña, tus relecturas y botones para editar, marcarlo como abandonado, devolverlo a la Wish List, empezar una relectura o eliminarlo. Con las flechas del teclado pasas al libro anterior o siguiente."
      },
      {
        title: "Tres formas de verla",
        text: "Arriba a la izquierda de la lista eliges la vista: portadas, detallada (con más datos de cada libro) o lomos, como una estantería."
      },
      {
        title: "Año, mes, orden y filtros",
        text: "Elige el año y el mes que quieres ver, cambia el orden (leídos o añadidos recientemente, título, autor o mejor valorados) y abre «Filtros» para ver solo un estado, un género o un formato."
      },
      {
        title: "Objetivo anual",
        text: "Pulsa el lápiz de la barra del objetivo para decir cuántos libros quieres leer este año. Cuentan los libros terminados y las relecturas, y verás a qué ritmo tienes que ir para llegar. Si lo superas, el porcentaje pasa del 100 %. Del 26 al 31 de diciembre te pregunta por el objetivo del año siguiente, con una sugerencia según lo que has leído."
      },
      {
        title: "¿Vienes de Goodreads?",
        text: "En Ajustes → Cuenta → «Importar libros» (y, si tu perfil está vacío, en «Importar desde Goodreads» de los primeros pasos). En Goodreads ve a «My Books» → «Import and export» → «Export Library», descarga el archivo .csv y súbelo: los leídos pasan a tu biblioteca con su fecha, su nota y su saga, lo que estás leyendo a «Leyendo ahora» y tu lista «to-read» a la Wish List. Los libros que ya tienes se saltan, para no duplicarlos."
      },
      {
        title: "Descargar tus datos",
        text: "En Ajustes → Cuenta, «Descargar mis datos» te baja un Excel con todo: libros, Wish List, relecturas, objetivos, días de lectura y tu perfil."
      },
      {
        title: "Sin conexión",
        text: "Si te quedas sin internet (en el metro, en un avión…), la web se sigue abriendo con tus libros tal y como los viste la última vez. Puedes apuntar páginas, terminar libros o valorarlos: arriba verás un aviso con los cambios pendientes, y se guardan solos en cuanto vuelve la conexión. Lo que necesita internet (buscar libros nuevos, subir fotos, entrar con tu cuenta) tendrá que esperar."
      }
    ],
    tips: [
      "Los libros abandonados y los que están en pausa no cuentan para tu objetivo, pero siguen guardados con sus fechas.",
      "Una relectura aparece como una lectura más, con su propia fecha y su propia valoración."
    ]
  },
  {
    id: "autores",
    icon: <BookMarked className="h-5 w-5" />,
    title: "Autores y Sagas",
    description: "Tus libros agrupados por las voces y los universos que más lees.",
    steps: [
      {
        title: "Autores",
        text: "Cada autora o autor aparece con sus libros, cuántos has leído y tu valoración media. Los libros escritos a cuatro manos cuentan para cada autor."
      },
      {
        title: "Sagas",
        text: "Cada saga muestra sus tomos en orden, cuáles has leído y cuáles te faltan, con una barra de progreso."
      },
      {
        title: "Buscar y ordenar",
        text: "El buscador encuentra autores, sagas o títulos. También puedes elegir un año y ordenar por más leídos, mejor valorados o de la A a la Z."
      }
    ],
    tips: [
      "Para que un libro se agrupe bien, rellena «Saga» y el número de tomo al añadirlo. La búsqueda suele rellenarlo sola."
    ]
  },
  {
    id: "wishlist",
    icon: <Heart className="h-5 w-5" />,
    title: "Wish List",
    description: "Los libros que quieres leer, con sus portadas, su prioridad y en qué punto estás con cada uno.",
    steps: [
      {
        title: "Añadir un deseo",
        text: "En tu perfil, pulsa «Añadir libro» y elige «Quiero leerlo»: el libro irá directamente a tu Wish List."
      },
      {
        title: "Estado y prioridad",
        text: "Cada libro tiene un estado (Comprado, Buscar, En biblioteca o En kindle) y una prioridad de 1 a 5 corazones. Los de 5 corazones son tus «Must read»."
      },
      {
        title: "Filtros rápidos",
        text: "Arriba puedes ver solo los que ya tienes, los que te faltan por conseguir, los Must read o el «Siguiente en tu saga»: el próximo tomo de las sagas que estás leyendo."
      },
      {
        title: "Libros en pausa",
        text: "Si pausas un libro que estabas leyendo, aparece en la pestaña «En pausa» con la página por la que ibas. Desde ahí puedes retomarlo, y vuelve a «Leyendo ahora», o abandonarlo."
      },
      {
        title: "¿Qué leo ahora?",
        text: "Si no sabes qué empezar, este botón te propone uno, dando preferencia a los que ya tienes, a los Must read y a los siguientes de tus sagas."
      },
      {
        title: "Empezar a leer",
        text: "Abre el libro y pulsa «Empezar a leer»: aparece en la tarjeta «Leyendo ahora» de tu perfil y sale de la Wish List."
      }
    ],
    tips: [
      "Cambia a la vista «Por sagas» para ver juntos los tomos que te faltan de cada saga."
    ]
  },
  {
    id: "estanteria",
    icon: <LayoutGrid className="h-5 w-5" />,
    title: "Estantería",
    description: "Tus libros terminados colocados en una estantería de madera, en portadas o en lomos.",
    steps: [
      {
        title: "Ordénala a tu gusto",
        text: "Arrastra los libros para cambiarlos de sitio (en el móvil, mantén pulsado y arrastra). El orden se guarda en tu cuenta, así que lo verás igual en cualquier dispositivo."
      },
      {
        title: "Agrupar por saga",
        text: "Pulsa «Agrupar por saga» para colocar juntos los tomos de cada saga, del primero al último. Mientras está activado no se puede arrastrar."
      },
      {
        title: "Por años",
        text: "Elige un año para ver la estantería de ese año, o «Todos» para verla completa."
      },
      {
        title: "Portadas o lomos",
        text: "En «Lomos» cada libro se ve de canto, pintado con los colores de su portada y más o menos gordo según sus páginas. Entre los libros hay adornos, y el de la primera balda cambia con la estación."
      }
    ],
    tips: [
      "Solo aparecen los libros terminados y las relecturas.",
      "Los libros sin portada se muestran con un lomo de color y el título."
    ]
  },
  {
    id: "habitos",
    icon: <Calendar className="h-5 w-5" />,
    title: "Hábitos",
    description: "Marca los días que lees y mira cómo se va construyendo tu constancia.",
    steps: [
      {
        title: "Ritmo de lectura",
        text: "Pulsa cualquier día para marcar o desmarcar que leíste. Verás tus rachas, la media de días al mes y tu consistencia."
      },
      {
        title: "Calendario de libros",
        text: "Muestra mes a mes qué libros empezaste, terminaste o estabas leyendo cada día. Pasa el ratón (o toca) un día para ver el detalle."
      }
    ],
    tips: [
      "Los días que marcas aquí son los que cuentan para los logros de constancia, como «Semana en Llamas» o «Centenario»."
    ]
  },
  {
    id: "logros",
    icon: <Trophy className="h-5 w-5" />,
    title: "Logros",
    description: "Pequeñas victorias que se desbloquean solas con tus libros y tus días de lectura.",
    steps: [
      {
        title: "Logros automáticos",
        text: "Hay tres familias: Constancia (rachas y días leídos), Volumen (libros y páginas del año, contando también las relecturas) y Exploración (géneros, autores, sagas y formatos). Se calculan solos para el año que elijas."
      },
      {
        title: "Bingo lector",
        text: "En la pestaña «Bingo lector» tienes un cartón de 16 casillas para el año: un tocho, una relectura, una voz nueva, uno de un tirón, uno de alguien que ya habías leído… Se marcan solas al terminar libros (cada libro vale para una sola casilla) y en cada una sale la portada del libro que la cumplió. Completar una línea (fila, columna o diagonal) y el cartón entero también son logros. Cada año el cartón cambia: entran casillas nuevas como «Lectura de verano», «Segundo tomo» o «No ficción», y puedes ver los de años anteriores eligiendo el año."
      },
      {
        title: "Tu próximo logro",
        text: "Arriba verás el logro que tienes más cerca de conseguir y cuánto te falta."
      },
      {
        title: "Logros personales",
        text: "Pulsa «Crear logro» para inventar el tuyo: libros de un género, de una autora o autor, de una saga, en un formato, de más de N páginas o libros en total. El progreso se calcula solo con los libros que terminas ese año."
      }
    ],
    tips: [
      "Pulsa una categoría (Constancia, Volumen…) para ver solo esos logros.",
      "Pon tu cumpleaños en el perfil para poder conseguir «Lectura de cumpleaños».",
      "En Navidad aparece el logro de temporada «Lectura bajo el árbol»: termina un libro entre el 24 de diciembre y el 6 de enero."
    ]
  },
  {
    id: "retos",
    icon: <CalendarCheck className="h-5 w-5" />,
    title: "Retos",
    description: "Una meta de libros para cada mes, para avanzar paso a paso.",
    steps: [
      {
        title: "Pon tu meta",
        text: "Toca el número de un mes para cambiar su meta, o usa «Misma meta para todos». Si tienes objetivo anual, te propone repartirlo entre los 12 meses."
      },
      {
        title: "Qué cuenta",
        text: "Cuentan los libros y las relecturas que terminas ese mes. Cada mes muestra sus portadas y si cumpliste la meta o cuántos te faltaron."
      }
    ],
    tips: [
      "Si cumples la meta de todos los meses que tienen reto, desbloqueas el logro «Mes a Mes»."
    ]
  },
  {
    id: "dashboard",
    icon: <TrendingUp className="h-5 w-5" />,
    title: "Dashboard",
    description: "Tu año lector en números y gráficos.",
    steps: [
      {
        title: "Resumen del año",
        text: "Libros, páginas, físicos y digitales, ritmo y la comparación con el año anterior (en verde si sube, en rojo si baja). Elige el año arriba y, si quieres, un mes: todo el Dashboard se ajusta a ese mes y lo compara con el mismo mes del año anterior."
      },
      {
        title: "Tus gustos y cómo lees",
        text: "Géneros, autores y sagas que más te han acompañado, cómo puntúas, en qué formato lees y tu ritmo mes a mes. En «Lo que más valoras» ves la media de cada aspecto si valoras tus libros por aspectos. El gasto suma el precio de tus libros comprados en la fecha en que los terminaste o, si pusiste «Fecha de compra» en la ficha, en la fecha en que los compraste."
      },
      {
        title: "El libro del año",
        text: "Elige tu favorito de cada mes; de ahí salen las semifinales, la final y tu libro del año."
      },
      {
        title: "Compartir",
        text: "El botón de compartir crea una imagen en formato historia para que la publiques donde quieras. Con «Todo el año» es el resumen del año; si eliges un mes, es «Mi <mes> en libros»: las portadas de lo que leíste, páginas, días leyendo, tu favorito y tu género del mes. Los primeros días de cada mes, en tu perfil te avisamos de que ya está listo el del mes anterior."
      },
      {
        title: "Tu año lector",
        text: "Un resumen animado de tu año, pantalla a pantalla: libros y páginas, tu mes más lector, tu género, tu autora o autor del año, tus récords, tus 5 estrellas y tu libro del año. El del año en curso se desbloquea el 26 de diciembre; los de años anteriores se pueden ver siempre. Toca a la derecha para avanzar y a la izquierda para volver."
      }
    ],
  },
  {
    id: "lectores",
    icon: <UsersRound className="h-5 w-5" />,
    title: "Lectores",
    description: "En tu perfil, la pestaña «Lectores» tiene tus seguidores, a quién sigues, las solicitudes y el buscador de lectores.",
    steps: [
      {
        title: "Elige tu @usuario",
        text: "Lo eliges al registrarte (si tu cuenta es de antes, te lo pedirá tu perfil). Es como te encontrarán; también se verán tu nombre, tu foto y tu frase del perfil. Puedes cambiarlo en Ajustes, debajo de tu nombre."
      },
      {
        title: "Busca y sigue",
        text: "Busca por @usuario o por nombre y pulsa «Seguir». Se envía una solicitud: hasta que la otra persona la acepte, no ves sus libros."
      },
      {
        title: "Acepta solicitudes",
        text: "Cuando alguien quiere seguirte, verás un número rojo sobre tu foto, abajo en el menú. En tu perfil puedes aceptar o rechazar la solicitud, y también quitar a un seguidor cuando quieras."
      },
      {
        title: "Lo que tenéis en común",
        text: "En el perfil de alguien a quien sigues verás cuántos libros habéis terminado las dos personas, con la nota de cada una, y cuáles de tu Wish List ha leído ya. Con «En común» filtras su lista. Tu Wish List no la ve nadie: la comparación se hace solo en tu pantalla."
      },
      {
        title: "Qué ven de ti",
        text: "Solo tus libros terminados: portada, título, autor, saga, género, valoración, fecha y tu reseña. Nunca tu Wish List, lo que estás leyendo, precios, estadísticas ni las reseñas que marques como privadas."
      },
      {
        title: "Reseñas privadas",
        text: "Si una reseña es solo para ti, al añadir o editar el libro activa «Reseña privada»: quien te sigue verá el libro, pero no la reseña."
      }
    ],
    tips: [
      "Debajo de tu nombre ves cuántos te siguen y a cuántos sigues; pulsa las cifras para ver la lista. El botón del ojo, junto a «Añadir libro», te enseña tu perfil tal como lo ven tus seguidores."
    ]
  },
  {
    id: "navidad",
    icon: <Gift className="h-5 w-5" />,
    title: "Navidad en Book Tracker",
    description: "Del 1 de diciembre al 6 de enero la web se viste de fiesta.",
    steps: [
      {
        title: "Calendario de adviento",
        text: "En diciembre aparece «Adviento» en el menú: 24 casillas, una por día hasta Nochebuena. Al abrir cada una sale la portada de un libro con una de sus frases, y la casilla se queda con esa portada. Las de días que aún no han llegado están cerradas. Las que abres se guardan en tu cuenta. Pasada Nochebuena, cuando ya has abierto las 24, desaparece del menú hasta el diciembre siguiente."
      },
      {
        title: "Decoración",
        text: "Luces y copos de nieve en las cabeceras, una estantería con nieve, acebo, guirnaldas y arbolito, y un gorrito de Papá Noel en el logo. Se quita sola el 7 de enero, y puedes apagarla antes en Ajustes → Apariencia."
      },
      {
        title: "Felicitaciones",
        text: "El 24, el 25 y el 31 de diciembre, al entrar te recibe una felicitación con confeti. La de Nochevieja te dice cuántos libros has terminado en el año."
      }
    ],
  },
  {
    id: "perfil",
    icon: <UserRound className="h-5 w-5" />,
    title: "Ajustes",
    description: "En tu perfil, el botón de la rueda (junto a «Añadir libro») abre los ajustes para personalizar Book Tracker.",
    steps: [
      {
        title: "Perfil",
        text: "Tu nombre, tu foto, una frase que aparece bajo tu nombre y tu cumpleaños (ese día Book Tracker te felicita)."
      },
      {
        title: "Lectura",
        text: "Tus géneros favoritos (salen los primeros al añadir un libro), el formato y la vista de tus libros que prefieres y tu objetivo anual por defecto."
      },
      {
        title: "Apariencia",
        text: "El color de tu biblioteca, el estilo de los títulos (Editorial, Fantasía o Suave), el modo claro u oscuro, el fondo de temporada (copos en invierno, flores en primavera, helados en verano y hojas en otoño) y, en Navidad, la decoración navideña."
      },
      {
        title: "Cuenta",
        text: "Cambia tu contraseña, descarga todos tus datos en un Excel (libros, Wish List, relecturas, objetivos, días de lectura y perfil) o elimina tu cuenta."
      }
    ],
  },
];

function SectionCard({ section, forceOpen }: { section: Section; forceOpen?: boolean }) {
  const [manualOpen, setOpen] = useState(false);
  const open = forceOpen || manualOpen;

  return (
    <div className="rounded-2xl border border-border/30 bg-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-start justify-between p-4 text-left hover:bg-muted/20 transition-colors sm:items-center sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="hidden p-2 rounded-xl bg-primary/10 text-primary shrink-0 sm:block">
            {section.icon}
          </div>
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 font-display font-semibold text-base text-foreground"><span className="shrink-0 text-primary sm:hidden [&>svg]:h-4 [&>svg]:w-4">{section.icon}</span>{section.title}</h3>
            <p className="text-sm text-muted-foreground">{section.description}</p>
          </div>
        </div>
        {open
          ? <ChevronUp className="mt-1 h-4 w-4 text-muted-foreground shrink-0 ml-3 sm:mt-0" />
          : <ChevronDown className="mt-1 h-4 w-4 text-muted-foreground shrink-0 ml-3 sm:mt-0" />
        }
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-border/20 pt-4 sm:px-5 sm:pb-5">
          {/* Steps */}
          <div className="space-y-3">
            {section.steps.map((step, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{step.title}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{step.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tips */}
          {section.tips && section.tips.length > 0 && (
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide">💡 Consejos</p>
              {section.tips.map((tip, i) => (
                <p key={i} className="text-xs text-muted-foreground">• {tip}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Help() {
  const [search, setSearch] = useState("");
  const [formType, setFormType] = useState("libro");
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formSent, setFormSent] = useState(false);
  const [formSending, setFormSending] = useState(false);
  const [formError, setFormError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSending(true);
    try {
      const res = await fetch("https://formspree.io/f/mwvaewlr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: formType === "libro" ? "Libro no encontrado" : formType === "pregunta" ? "Pregunta" : "Sugerencia",
          nombre: formName,
          email: formEmail,
          mensaje: formMessage,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setFormError(false);
      setFormSent(true);
      setFormName(""); setFormEmail(""); setFormMessage("");
    } catch {
      // Si falla el envío, el formulario se queda con lo escrito para reintentar.
      setFormError(true);
    }
    setFormSending(false);
  };

  const plain = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const query = plain(search.trim());
  const filtered = query
    ? sections.filter((s) =>
        [s.title, s.description, ...s.steps.flatMap((step) => [step.title, step.text]), ...(s.tips ?? [])].some((t) => plain(t).includes(query))
      )
    : sections;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={300}
        icon={Info}
        eyebrow="Tu guía lectora"
        title="Guía de uso"
        description="Todo lo que necesitas saber para sacarle el máximo partido a Book Tracker."
      >
        <div className="space-y-5">
          <label className="flex h-14 items-center gap-3 rounded-2xl border border-border/50 bg-background/60 px-4 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar en la guía..."
              aria-label="Buscar en la guía"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {search && <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-primary hover:underline">Limpiar</button>}
          </label>
          <div className="grid grid-cols-1 gap-3 border-t border-border/40 pt-4 sm:grid-cols-3">
            {[
              { icon: <BookOpen className="h-4 w-4" />, label: "Registra libros", desc: "Leyendo, terminados o en tu Wish List" },
              { icon: <Star className="h-4 w-4" />, label: "Valora y reseña", desc: "Guarda tus opiniones" },
              { icon: <TrendingUp className="h-4 w-4" />, label: "Estadísticas", desc: "Ve tu evolución lectora" },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-2 text-primary">{item.icon}</div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </PageHeader>

      {/* Sections */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No se encontraron resultados para "{search}"
          </div>
        ) : (
          filtered.map(section => (
            <SectionCard key={section.id} section={section} forceOpen={!!search.trim()} />
          ))
        )}
      </div>

      {/* Contact form */}
      <div className="rounded-2xl border border-border/30 bg-card p-5 space-y-4">
        <div>
          <h3 className="font-display font-semibold text-base text-foreground">¿Necesitas ayuda? ✉️</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            ¿No encuentras un libro en el buscador? ¿Tienes alguna sugerencia? Escríbenos.
          </p>
        </div>

        {formSent ? (
          <div className="rounded-xl border border-primary/25 bg-primary/10 p-4 text-center">
            <p className="text-sm font-semibold text-primary">¡Mensaje enviado!</p>
            <p className="text-xs text-muted-foreground mt-1">Te responderemos lo antes posible.</p>
            <button onClick={() => setFormSent(false)} className="mt-2 text-xs text-muted-foreground hover:text-foreground underline">Enviar otro mensaje</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Tipo */}
            <div className="flex flex-wrap gap-2">
              {[
                { value: "libro", label: "📚 Libro no encontrado" },
                { value: "pregunta", label: "❓ Pregunta" },
                { value: "sugerencia", label: "💡 Sugerencia" },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormType(opt.value)}
                  className={`flex-1 whitespace-nowrap py-1.5 px-2 rounded-lg text-xs border transition-colors ${
                    formType === opt.value
                      ? "bg-primary/15 text-primary border-primary/30"
                      : "text-muted-foreground border-border/40 hover:border-border"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Nombre + Email */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Tu nombre"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                required
                className="px-3 py-2 rounded-xl border border-border/40 bg-muted/20 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <input
                type="email"
                placeholder="Tu email"
                value={formEmail}
                onChange={e => setFormEmail(e.target.value)}
                required
                className="px-3 py-2 rounded-xl border border-border/40 bg-muted/20 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Mensaje */}
            <textarea
              placeholder={formType === "libro" ? "Título del libro, autor y editorial si lo sabes..." : "Escribe tu mensaje..."}
              value={formMessage}
              onChange={e => setFormMessage(e.target.value)}
              required
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-border/40 bg-muted/20 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            />

            {formError && <p className="text-xs text-destructive">No se pudo enviar el mensaje. Revisa tu conexión e inténtalo de nuevo.</p>}
            <button
              type="submit"
              disabled={formSending}
              className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {formSending ? "Enviando..." : "Enviar mensaje"}
            </button>
          </form>
        )}
      </div>

      {/* Instagram */}
      <a
        href="https://www.instagram.com/tudiariolector/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-2xl border border-border/30 bg-card p-4 transition-colors hover:border-primary/40"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">Síguenos en Instagram</span>
          <span className="block text-xs text-muted-foreground">@tudiariolector · novedades, recomendaciones y trucos</span>
        </span>
      </a>
    </div>
  );
}
