# 📚 Book Tracker

**Tu diario de lectura** · [mybooktracker.net](https://mybooktracker.net)

Web personal para registrar lo que lees: biblioteca por años, estantería con
portadas, sagas y autores, wish list, relecturas, hábitos de lectura, logros
y un dashboard con estadísticas y una tarjeta para compartir el año lector.

---

## Qué hay dentro

| Página | Ruta | Para qué sirve |
| --- | --- | --- |
| Biblioteca | `/biblioteca` | Libros por año y mes, lecturas en curso, objetivo anual, relecturas |
| Autores y Sagas | `/autores-sagas` | Libros agrupados por autor/a y por saga |
| Wish List | `/wishlist` | Libros que quieres leer, con prioridad y estado |
| Colecciones | `/colecciones` | Agrupaciones libres de libros |
| Estantería | `/estanterias` | Portadas por año, ordenables arrastrando (el orden se guarda en la cuenta) |
| Hábitos | `/reading-habits` | Calendario de días leídos y rachas |
| Logros | `/logros` | Logros por año y logros personalizados («Tus retos») |
| Retos | `/retos` | Meta de libros para cada mes |
| Dashboard | `/dashboard` | Estadísticas del año, elección de «El libro del año» y tarjeta para compartir |
| Ayuda | `/ayuda` | Guía de uso |

Valoraciones de 0 a 5 con un decimal (p. ej. 4,3).

## Tecnología

- **React 18 + TypeScript + Vite**, estilos con **Tailwind** y componentes de **shadcn/ui**.
- **Supabase**: base de datos (Postgres), inicio de sesión, fotos de perfil (Storage)
  y la función `search-books` que busca libros y portadas en Google Books.
- **Netlify**: publica la web automáticamente.
- El proyecto empezó en Lovable; ahora se mantiene directamente en este repositorio.

## Estructura

```
src/
  pages/            Una página por ruta (se cargan bajo demanda)
  components/       Componentes propios (diálogos, tarjetas, estrellas…)
  components/ui/    Componentes base de shadcn/ui
  hooks/            Acceso a datos: useBooks, useWishlist, useRereads, useShelfOrders…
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
Netlify ejecuta `npm run build` y sirve la carpeta `dist` (ver `netlify.toml`).
Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están configuradas
en Netlify → *Site configuration* → *Environment variables*.

Antes de compilar, `scripts/update-sw-version.js` cambia la versión de la caché
del service worker para que los navegadores recojan la versión nueva.

## Base de datos (Supabase)

Proyecto: `unpoiewhxciisrxymuev`.

Tablas principales: `books`, `wishlist`, `book_rereads`, `active_rereads`,
`reading_goals`, `monthly_goals`, `reading_habits`, `collections`,
`collection_books`, `book_of_year_selections`, `shelf_orders` y `custom_achievements`.
Todas tienen RLS: cada persona sólo ve y modifica sus propios datos.

El esquema completo está en `supabase/migrations/`:

- `20261130190000_esquema_real.sql`: copia fiel de la base de datos a 30/11/2026
  (tablas, restricciones, índices, seguridad y Storage de avatares).
- `20261130190100_shelf_orders.sql`: orden de la estantería guardado en la cuenta.
- `20261130210000_delete_my_account.sql`: función para que cada persona elimine su cuenta.
- `20261130220000_custom_achievements.sql`: logros personalizados.

### Cómo hacer un cambio en la base de datos

1. Crea un archivo nuevo en `supabase/migrations/` con la fecha y hora delante,
   por ejemplo `20270115120000_nueva_columna.sql`, con el SQL del cambio.
2. Ejecuta ese SQL en Supabase → *SQL Editor*.
3. Actualiza `src/integrations/supabase/types.ts` para que el código conozca
   las columnas nuevas.
4. Haz commit de todo junto.

Así el repositorio siempre refleja la base de datos real y se puede recrear
desde cero ejecutando las migraciones en orden.

### Edge Function `search-books`

Su código está en `supabase/functions/search-books/`. No la publica Netlify:
si se cambia, hay que desplegarla en Supabase (con la CLI:
`supabase functions deploy search-books`).
