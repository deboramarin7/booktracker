-- Permite valoraciones con un decimal (0,0 a 5,0), p. ej. 4,3.
ALTER TABLE public.books
  ALTER COLUMN rating TYPE numeric(2,1) USING rating::numeric(2,1);

ALTER TABLE public.book_rereads
  ALTER COLUMN rating TYPE numeric(2,1) USING rating::numeric(2,1);
