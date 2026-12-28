# 📚 Book Tracker

**Tu diario de lectura** · [mybooktracker.net](https://mybooktracker.net)

Web personal para registrar lo que lees: biblioteca por años, estantería con
portadas, sagas y autores, wish list, relecturas, cronómetro y hábitos de lectura,
logros, otros lectores a los que seguir y un dashboard con estadísticas y una
tarjeta para compartir el año lector.

---

## Qué hay dentro

| Página | Ruta | Para qué sirve |
| --- | --- | --- |
| Mi perfil | `/perfil` | Tu biblioteca: libros por año y mes, lecturas en curso, cronómetro, objetivo anual, relecturas (`/biblioteca` redirige aquí) |
| Lectores | `/perfil?tab=lectores` | Buscar y seguir a otras personas, solicitudes pendientes (`/lectores` redirige aquí) |
| Perfil de un lector | `/lectores/:username` | Libros terminados y reseñas no privadas de alguien que ha aceptado que le sigas |
| Autores y Sagas | `/autores-sagas` | Libros agrupados por autor/a y por saga |
| Wish List | `/wishlist` | Libros que quieres leer, con prioridad y estado |
| Estantería | `/estanterias` | Portadas por año, ordenables arrastrando (el orden se guarda en la cuenta) |
| Hábitos | `/reading-habits` | Ritmo de lectura, días leídos, rachas y calendario de libros |
| Logros | `/logros` | Logros por año, logros personalizados y bingo lector |
| Retos | `/retos` | Meta de libros para cada mes |
| Dashboard | `/dashboard` | Estadísticas del año, elección de «El libro del año» y tarjeta para compartir |
| Adviento | `/adviento` | Calendario de adviento (sale en el menú en diciembre) |
| Ayuda | `/ayuda` | Guía de uso |

Valoraciones de 0 a 5 con un decimal (p. ej. 4,3).

## Tecnología

- **React 18 + TypeScript + Vite**, estilos con **Tailwind** y componentes de **shadcn/ui**.
- **Supabase**: base de datos (Postgres), inicio de sesión, fotos de perfil (Storage)
  y la función `search-books`, que busca libros y portadas en Google Books y Open Library.
- **Netlify**: publica la web automáticamente.
- El proyecto empezó en Lovable; ahora se mantiene directamente en este repositorio.

## Estructura

```
src/
  pages/            Una página por ruta (se cargan bajo demanda)
  components/       Componentes propios (diálogos, tarjetas, estrellas…)
  components/ui/    Componentes base de shadcn/ui
  test/             Tests, con una base de datos simulada
  hooks/            Acceso a datos: useBooks, useWishlist, useReaders, useReadingTimer…
  lib/              Utilidades (fechas, valoraciones, constantes)
  integrations/supabase/
    client.ts       Cliente de Supabase
    types.ts        Tipos de las tablas (mantener al día si cambia la base de datos)
supabase/
  migrations/       Esquema de la base de datos (ver más abajo)
  migraciones-antiguas/  Historial de Lovable, no se usa
  functions/search-books/  Edge Function de búsqueda de libros (Deno)
public/             Iconos, imagen del login, service worker (sw.js), _redirects
```

## Trabajar en local

Necesitas Node 18 o superior.

```bash
npm install
npm run dev        # http://localhost:8080
```

Crea un archivo `.env` (no se sube al repo) con los datos del proyecto de Supabase:

```
VITE_SUPABASE_URL=https://unpoiewhxciisrxymuev.supabase.co
VITE_SUPABASE_ANON_KEY=<clave anon / publishable del proyecto>
```

La clave está en Supabase → *Project Settings* → *API*.

Otros comandos:

```bash
npm run build      # compila la web en dist/
npm run lint       # revisa el código
npm test           # tests
```

## Publicar

Cada commit en la rama `main` se publica solo en Netlify (unos 2 minutos).
Netlify ejecuta `npm test && npm run build` y sirve la carpeta `dist` (ver `netlify.toml`).
Si falla un test, no se publica y la web sigue con la versión anterior.
Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están configuradas
en Netlify → *Site configuration* → *Environment variables*.

Antes de compilar, `scripts/update-sw-version.js` cambia la versión de la caché
del service worker para que los navegadores recojan la versión nueva.

## Base de datos (Supabase)

Proyecto: `unpoiewhxciisrxymuev`.

| Tabla | Qué guarda |
| --- | --- |
| `books` | Los libros, con estado, fechas, valoración, reseña y precio |
| `wishlist` | Libros que quieres leer |
| `book_rereads` / `active_rereads` | Relecturas terminadas / en curso |
| `reading_goals` / `monthly_goals` | Objetivo anual / metas mensuales |
| `reading_habits` | Días leídos |
| `reading_sessions` | Sesiones del cronómetro (minutos y páginas) |
| `shelf_orders` | Orden de la estantería |
| `book_of_year_selections` | «El libro del año» |
| `custom_achievements` | Logros personalizados |
| `reader_profiles` | Perfil de lector (@usuario, nombre, foto, frase) |
| `follows` | Quién sigue a quién (pendiente o aceptado) |
| `advent_opened` | Casillas abiertas del calendario de adviento |

El nombre, el cumpleaños y las preferencias se guardan en los datos de la cuenta
(Supabase Auth), no en una tabla.

### Seguridad

Todas las tablas tienen RLS: cada persona sólo accede a sus propios datos (en
`follows`, a los seguimientos en los que participa). Lo que se ve de otros
lectores sale de funciones SQL: `reader_books()` devuelve sólo los libros
terminados, sin las reseñas privadas, y sólo si esa persona te ha aceptado.

### Migraciones

El esquema completo está en `supabase/migrations/`. El punto de partida es
`20261130190000_esquema_real.sql`, copia de la base de datos a 30/11/2026; los
demás archivos son los cambios posteriores, en orden de fecha.

Al subir un archivo nuevo a `main`, el workflow `base-de-datos.yml` avisa al repositorio
privado `booktracker-backups`, que hace una copia de seguridad y lo ejecuta en Supabase.
Necesita el secreto `BACKUPS_TOKEN`: un token de GitHub que solo puede lanzar los
workflows de ese repositorio. Cuando caduque hay que renovarlo.

### Cómo hacer un cambio en la base de datos

1. Crea un archivo nuevo en `supabase/migrations/` con la fecha y hora delante,
   por ejemplo `20270115120000_nueva_columna.sql`, con el SQL del cambio.
2. Actualiza `src/integrations/supabase/types.ts` para que el código conozca
   las columnas nuevas.
3. Haz commit de todo junto: el SQL se ejecuta solo. Comprueba que sale en verde en
   `booktracker-backups` → *Actions*.

No lo ejecutes también a mano, y no edites un archivo ya ejecutado: crea otro nuevo.

Así el repositorio siempre refleja la base de datos real y se puede recrear
desde cero ejecutando las migraciones en orden.

### Edge Function `search-books`

Su código está en `supabase/functions/search-books/`. No la publica Netlify:
si se cambia, hay que desplegarla en Supabase (con la CLI:
`supabase functions deploy search-books`).

Opcional: el secreto `GOOGLE_BOOKS_API_KEY` (Supabase → *Edge Functions* → *Secrets*)
evita depender del cupo anónimo de Google Books.
