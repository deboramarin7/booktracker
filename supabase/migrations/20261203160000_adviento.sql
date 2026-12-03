-- Casillas abiertas del calendario de adviento, guardadas en la cuenta
-- (así se ven igual en el móvil y en el ordenador).
create table if not exists public.advent_opened (
  user_id    uuid not null references auth.users(id) on delete cascade,
  year       int  not null,
  day        int  not null check (day between 1 and 25),
  opened_at  timestamptz not null default now(),
  primary key (user_id, year, day)
);

alter table public.advent_opened enable row level security;

drop policy if exists advent_opened_select on public.advent_opened;
drop policy if exists advent_opened_insert on public.advent_opened;
drop policy if exists advent_opened_delete on public.advent_opened;
create policy advent_opened_select on public.advent_opened for select to authenticated using (auth.uid() = user_id);
create policy advent_opened_insert on public.advent_opened for insert to authenticated with check (auth.uid() = user_id);
create policy advent_opened_delete on public.advent_opened for delete to authenticated using (auth.uid() = user_id);
