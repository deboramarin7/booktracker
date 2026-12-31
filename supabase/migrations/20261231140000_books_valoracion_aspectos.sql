-- Valoración opcional por aspectos (trama, personajes, escritura, ritmo, ambientación), de 1 a 5.
alter table public.books add column if not exists aspect_ratings jsonb;
notify pgrst, 'reload schema';
