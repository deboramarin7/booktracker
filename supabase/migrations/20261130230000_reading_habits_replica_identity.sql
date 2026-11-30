-- reading_habits está publicada para Realtime pero no tiene "replica identity"
-- (en la base real le falta la clave primaria). Postgres rechaza así cualquier
-- borrado o actualización: desmarcar un día en Hábitos fallaba siempre.
alter table public.reading_habits replica identity full;
