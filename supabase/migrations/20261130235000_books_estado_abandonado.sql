-- Nuevo estado "abandonado" para los libros que se dejan a medias.
-- Se fija la lista de estados válidos (si existía otra restricción, se sustituye).
alter table public.books drop constraint if exists books_status_check;
alter table public.books
  add constraint books_status_check
  check (status in ('want-to-read', 'reading', 'finished', 'abandoned'));
