-- =====================================================================
-- Book Tracker · Esquema real de la base de datos (línea base)
-- =====================================================================
-- Fiel a la base de datos de producción a 30/11/2026. Sustituye a las
-- migraciones antiguas de Lovable (ahora en supabase/migraciones-antiguas),
-- que ya no coincidían con las tablas reales.
--
-- Es idempotente: se puede ejecutar sobre la base de datos actual sin
-- romper nada, o sobre un proyecto de Supabase vacío para recrearla.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Libros
-- ---------------------------------------------------------------------
create table if not exists public.books (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid,
  title       text not null,
  author      text not null,
  cover_url   text,
  has_saga    boolean default false,
  saga        text,
  saga_order  text,
  genre       text,
  format      text,
  source      text,
  price       text,
  status      text default 'reading',
  total_pages integer default 0,
  pages_read  integer default 0,
  start_date  date,
  end_date    date,
  rating      numeric(2,1) default 0,
  notes       text,
  tags        text[],
  synopsis    text,
  added_at    timestamptz default now()
);

-- ---------------------------------------------------------------------
-- Wish List
-- ---------------------------------------------------------------------
create table if not exists public.wishlist (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid,
  title       text not null,
  author      text not null,
  cover_url   text,
  has_saga    boolean default false,
  saga        text,
  saga_order  text,
  genre       text,
  priority    integer default 3,
  status      text default 'Buscar',
  total_pages integer default 0,
  notes       text not null default '',
  synopsis    text,
  added_at    timestamptz default now()
);

-- ---------------------------------------------------------------------
-- Relecturas terminadas y en curso
-- ---------------------------------------------------------------------
create table if not exists public.book_rereads (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  book_id     uuid not null references public.books(id) on delete cascade,
  started_at  date,
  finished_at date not null default current_date,
  pages_read  integer not null default 0 check (pages_read >= 0),
  rating      numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  notes       text,
  created_at  timestamptz not null default now()
);
create index if not exists book_rereads_user_finished_at_idx
  on public.book_rereads (user_id, finished_at desc);

create table if not exists public.active_rereads (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  book_id     uuid not null references public.books(id) on delete cascade,
  started_at  date not null default current_date,
  pages_read  integer not null default 0 check (pages_read >= 0),
  created_at  timestamptz not null default now()
);
create unique index if not exists active_rereads_user_book_unique
  on public.active_rereads (user_id, book_id);

-- ---------------------------------------------------------------------
-- Mejores del año
-- ---------------------------------------------------------------------
create table if not exists public.book_of_year_selections (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  year          integer not null,
  monthly_picks jsonb not null default '{}',
  semifinalists jsonb not null default '[]',
  finalists     jsonb not null default '[]',
  winner_id     text,
  updated_at    timestamptz not null default now(),
  unique (user_id, year)
);

-- ---------------------------------------------------------------------
-- Colecciones
-- ---------------------------------------------------------------------
create table if not exists public.collections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) >= 1 and char_length(name) <= 80),
  description text not null default '',
  emoji       text not null default '✦',
  color       text not null default '#14b8a6',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.collection_books (
  collection_id uuid not null references public.collections(id) on delete cascade,
  book_id       uuid not null references public.books(id) on delete cascade,
  added_at      timestamptz not null default now(),
  primary key (collection_id, book_id)
);

-- ---------------------------------------------------------------------
-- Objetivos y hábitos
-- ---------------------------------------------------------------------
create table if not exists public.reading_goals (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null default gen_random_uuid(),
  year    integer,
  goal    integer
);

create table if not exists public.monthly_goals (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  month   text,
  goal    integer,
  constraint unique_user_month unique (user_id, month)
);

create table if not exists public.reading_habits (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid,
  date    date,
  constraint reading_habits_user_date_unique unique (user_id, date)
);

-- ---------------------------------------------------------------------
-- Seguridad (RLS): cada persona sólo ve y toca sus propios datos
-- ---------------------------------------------------------------------
alter table public.books                   enable row level security;
alter table public.wishlist                enable row level security;
alter table public.book_rereads            enable row level security;
alter table public.active_rereads          enable row level security;
alter table public.book_of_year_selections enable row level security;
alter table public.collections             enable row level security;
alter table public.collection_books        enable row level security;
alter table public.reading_goals           enable row level security;
alter table public.monthly_goals           enable row level security;
alter table public.reading_habits          enable row level security;

-- books
drop policy if exists books_select on public.books;
drop policy if exists books_insert on public.books;
drop policy if exists books_update on public.books;
drop policy if exists books_delete on public.books;
create policy books_select on public.books for select to authenticated using (auth.uid() = user_id);
create policy books_insert on public.books for insert to authenticated with check (auth.uid() = user_id);
create policy books_update on public.books for update to authenticated using (auth.uid() = user_id);
create policy books_delete on public.books for delete to authenticated using (auth.uid() = user_id);

-- wishlist
drop policy if exists wishlist_select on public.wishlist;
drop policy if exists wishlist_insert on public.wishlist;
drop policy if exists wishlist_update on public.wishlist;
drop policy if exists wishlist_delete on public.wishlist;
create policy wishlist_select on public.wishlist for select to authenticated using (auth.uid() = user_id);
create policy wishlist_insert on public.wishlist for insert to authenticated with check (auth.uid() = user_id);
create policy wishlist_update on public.wishlist for update to authenticated using (auth.uid() = user_id);
create policy wishlist_delete on public.wishlist for delete to authenticated using (auth.uid() = user_id);

-- reading_habits
drop policy if exists reading_habits_select on public.reading_habits;
drop policy if exists reading_habits_insert on public.reading_habits;
drop policy if exists reading_habits_update on public.reading_habits;
drop policy if exists reading_habits_delete on public.reading_habits;
create policy reading_habits_select on public.reading_habits for select to authenticated using (auth.uid() = user_id);
create policy reading_habits_insert on public.reading_habits for insert to authenticated with check (auth.uid() = user_id);
create policy reading_habits_update on public.reading_habits for update to authenticated using (auth.uid() = user_id);
create policy reading_habits_delete on public.reading_habits for delete to authenticated using (auth.uid() = user_id);

-- Tablas con una sola política para todo
drop policy if exists "Cada persona gestiona sus relecturas" on public.book_rereads;
create policy "Cada persona gestiona sus relecturas" on public.book_rereads
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Cada persona gestiona su relectura activa" on public.active_rereads;
create policy "Cada persona gestiona su relectura activa" on public.active_rereads
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own book of year selections" on public.book_of_year_selections;
create policy "Users manage their own book of year selections" on public.book_of_year_selections
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their collections" on public.collections;
create policy "Users manage their collections" on public.collections
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage books in their collections" on public.collection_books;
create policy "Users manage books in their collections" on public.collection_books
  for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_books.collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.collections c where c.id = collection_books.collection_id and c.user_id = auth.uid()));

drop policy if exists "Cada persona gestiona sus objetivos anuales" on public.reading_goals;
create policy "Cada persona gestiona sus objetivos anuales" on public.reading_goals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Cada persona gestiona sus objetivos mensuales" on public.monthly_goals;
create policy "Cada persona gestiona sus objetivos mensuales" on public.monthly_goals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Fotos de perfil (Storage)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Public avatar access" on storage.objects;
drop policy if exists "Users can upload their own avatar" on storage.objects;
drop policy if exists "Users can update their own avatar" on storage.objects;
drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Public avatar access" on storage.objects
  for select to public using (bucket_id = 'avatars');
create policy "Users can upload their own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users can update their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users can delete their own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
