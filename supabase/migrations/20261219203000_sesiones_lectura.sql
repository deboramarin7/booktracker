-- Sesiones del cronómetro de lectura: cuánto rato leíste y cuántas páginas avanzaste.
-- Con ellas se calcula tu ritmo (páginas por hora) y cuánto te falta para terminar un libro.
create table if not exists public.reading_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  book_id     uuid references public.books(id) on delete set null,
  started_at  timestamptz not null,
  ended_at    timestamptz not null,
  minutes     int not null check (minutes >= 0),
  pages       int not null default 0 check (pages >= 0),
  created_at  timestamptz not null default now()
);

create index if not exists reading_sessions_user_idx on public.reading_sessions (user_id, started_at desc);

alter table public.reading_sessions enable row level security;

drop policy if exists reading_sessions_select on public.reading_sessions;
drop policy if exists reading_sessions_insert on public.reading_sessions;
drop policy if exists reading_sessions_delete on public.reading_sessions;
create policy reading_sessions_select on public.reading_sessions for select to authenticated using (auth.uid() = user_id);
create policy reading_sessions_insert on public.reading_sessions for insert to authenticated with check (auth.uid() = user_id);
create policy reading_sessions_delete on public.reading_sessions for delete to authenticated using (auth.uid() = user_id);
