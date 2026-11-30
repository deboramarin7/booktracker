-- Logros personalizados: cada persona crea sus propios retos y la web
-- calcula el progreso con los libros terminados de ese año.
create table if not exists public.custom_achievements (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 60),
  emoji      text not null default '🏅',
  -- Qué se cuenta: libros de un género, autor/a, formato, etiqueta o saga,
  -- libros de más de N páginas, o libros en total.
  rule_type  text not null check (rule_type in ('genre', 'author', 'format', 'tag', 'saga', 'pages_over', 'books')),
  rule_value text not null default '',
  target     integer not null check (target between 1 and 1000),
  year       integer not null,
  created_at timestamptz not null default now()
);

create index if not exists custom_achievements_user_year_idx
  on public.custom_achievements (user_id, year);

alter table public.custom_achievements enable row level security;

drop policy if exists "Cada persona gestiona sus logros personalizados" on public.custom_achievements;
create policy "Cada persona gestiona sus logros personalizados" on public.custom_achievements
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
