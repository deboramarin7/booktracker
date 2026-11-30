# Migraciones antiguas (sólo como historial)

Estas migraciones son de cuando el proyecto estaba en Lovable y **ya no coinciden
con la base de datos real** (por ejemplo, crean tablas `shelves` y `shelf_books`
que no existen, y no incluyen relecturas, colecciones, objetivos, etc.).

No se deben ejecutar. El esquema vigente está en `supabase/migrations/`:

- `20261130190000_esquema_real.sql`: línea base, copia fiel de la base de datos a 30/11/2026.
- `20261130190100_shelf_orders.sql`: orden de la estantería guardado en la cuenta.

A partir de ahora, cada cambio en la base de datos va en un archivo nuevo dentro de
`supabase/migrations/`, con fecha y hora delante del nombre.
