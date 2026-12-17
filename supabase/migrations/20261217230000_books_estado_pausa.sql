-- Nuevo estado "En pausa" para los libros que dejas para más adelante sin perder la página ni la fecha de inicio.
alter table public.books drop constraint if exists books_status_check;
alter table public.books
  add constraint books_status_check
  check (status in ('want-to-read', 'reading', 'paused', 'finished', 'abandoned'));
