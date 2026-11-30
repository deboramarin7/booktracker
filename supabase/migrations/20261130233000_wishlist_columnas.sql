-- Wish List: la saga, el género, el estado, el formato, la procedencia, el precio
-- y las etiquetas se guardaban como texto JSON dentro de "notes". Se pasan a sus
-- columnas y "notes" queda libre para notas de verdad.
-- La copia del texto original se queda en notes_backup por si hiciera falta.

alter table public.wishlist
  add column if not exists format       text,
  add column if not exists source       text,
  add column if not exists price        text,
  add column if not exists tags         text[] not null default '{}',
  add column if not exists notes_backup text;

-- Convierte el texto en JSON sin romperse si alguna nota no lo es.
create or replace function pg_temp.try_jsonb(value text) returns jsonb
language plpgsql as $$
begin
  return value::jsonb;
exception when others then
  return null;
end;
$$;

update public.wishlist
set notes_backup = notes
where notes_backup is null and notes like '{%';

update public.wishlist w
set has_saga   = coalesce((s.j->>'hasSaga')::boolean, false),
    saga       = nullif(s.j->>'saga', ''),
    saga_order = nullif(s.j->>'sagaOrder', ''),
    genre      = nullif(s.j->>'genre', ''),
    status     = coalesce(nullif(s.j->>'wishStatus', ''), 'Buscar'),
    format     = nullif(s.j->>'format', ''),
    source     = nullif(s.j->>'source', ''),
    price      = nullif(s.j->>'price', ''),
    tags       = case when jsonb_typeof(s.j->'tags') = 'array'
                      then array(select jsonb_array_elements_text(s.j->'tags'))
                      else '{}' end,
    notes      = ''
from (
  select id, pg_temp.try_jsonb(notes) as j
  from public.wishlist
  where notes like '{%'
) s
where w.id = s.id and s.j is not null and jsonb_typeof(s.j) = 'object';
