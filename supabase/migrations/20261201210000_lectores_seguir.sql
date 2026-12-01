-- =====================================================================
-- Lectores: seguir a otras personas y ver sus libros leídos y reseñas.
--
-- Privacidad:
--  * Nadie puede leer directamente los libros de otra persona: la tabla
--    books sigue siendo solo de su dueña.
--  * Lo que ven los demás sale únicamente de reader_books(), que devuelve
--    solo libros TERMINADOS y solo unos pocos campos (título, autor,
--    portada, valoración, fecha, saga, género y la reseña si no es privada),
--    y solo si la persona ha ACEPTADO que la sigas.
--  * El perfil de lector (@usuario, nombre, foto, frase) solo existe si
--    la persona elige un @usuario.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Reseña privada por libro
-- ---------------------------------------------------------------------
alter table public.books add column if not exists review_private boolean not null default false;

-- ---------------------------------------------------------------------
-- Perfil de lector
-- ---------------------------------------------------------------------
create table if not exists public.reader_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  display_name text not null default '',
  avatar_url   text not null default '',
  motto        text not null default '',
  updated_at   timestamptz not null default now()
);

alter table public.reader_profiles enable row level security;

drop policy if exists reader_profiles_select on public.reader_profiles;
drop policy if exists reader_profiles_insert on public.reader_profiles;
drop policy if exists reader_profiles_update on public.reader_profiles;
drop policy if exists reader_profiles_delete on public.reader_profiles;
-- Cada persona solo lee y edita su propia fila; los demás la ven a través de las funciones de abajo.
create policy reader_profiles_select on public.reader_profiles for select to authenticated using (auth.uid() = user_id);
create policy reader_profiles_insert on public.reader_profiles for insert to authenticated with check (auth.uid() = user_id);
create policy reader_profiles_update on public.reader_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy reader_profiles_delete on public.reader_profiles for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Seguimientos (con solicitud)
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower_id  uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists follows_following_idx on public.follows (following_id, status);

alter table public.follows enable row level security;

-- ¿Tiene esta persona perfil de lector? (security definer: la tabla solo la lee su dueña)
create or replace function public.has_reader_profile(p_user uuid)
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.reader_profiles where user_id = p_user); $$;
revoke all on function public.has_reader_profile(uuid) from public, anon;
grant execute on function public.has_reader_profile(uuid) to authenticated;

drop policy if exists follows_select on public.follows;
drop policy if exists follows_insert on public.follows;
drop policy if exists follows_update on public.follows;
drop policy if exists follows_delete on public.follows;
-- Solo las dos personas implicadas ven el seguimiento.
create policy follows_select on public.follows for select to authenticated
  using (auth.uid() = follower_id or auth.uid() = following_id);
-- Solo puedes pedir seguir tú, siempre como solicitud pendiente, y a alguien con perfil de lector.
create policy follows_insert on public.follows for insert to authenticated
  with check (
    auth.uid() = follower_id
    and status = 'pending'
    and public.has_reader_profile(follower_id)
    and public.has_reader_profile(following_id)
  );
-- Solo la persona seguida acepta la solicitud.
create policy follows_update on public.follows for update to authenticated
  using (auth.uid() = following_id)
  with check (auth.uid() = following_id and status = 'accepted');
-- Cualquiera de las dos puede deshacerlo (dejar de seguir, cancelar, rechazar o quitar seguidor).
create policy follows_delete on public.follows for delete to authenticated
  using (auth.uid() = follower_id or auth.uid() = following_id);

-- ---------------------------------------------------------------------
-- Funciones de lectura (security definer: devuelven solo lo permitido)
-- ---------------------------------------------------------------------

-- Buscar lectores por @usuario o nombre (mínimo 2 letras, máx. 20 resultados).
create or replace function public.search_readers(q text)
returns table (user_id uuid, username text, display_name text, avatar_url text, follow_status text)
language sql stable security definer set search_path = public
as $$
  select p.user_id, p.username, p.display_name, p.avatar_url,
         (select f.status from public.follows f where f.follower_id = auth.uid() and f.following_id = p.user_id)
  from public.reader_profiles p
  where auth.uid() is not null
    and length(trim(q)) >= 2
    and p.user_id <> auth.uid()
    and (p.username like lower(trim(leading '@' from trim(q))) || '%'
         or p.display_name ilike '%' || trim(q) || '%')
  order by p.username
  limit 20;
$$;

-- Ficha de un lector por @usuario, con contadores y tu relación con él.
create or replace function public.reader_by_username(p_username text)
returns table (
  user_id uuid, username text, display_name text, avatar_url text, motto text,
  books_count bigint, followers_count bigint, following_count bigint,
  follow_status text, follows_me text, is_self boolean
)
language sql stable security definer set search_path = public
as $$
  select p.user_id, p.username, p.display_name, p.avatar_url, p.motto,
         (select count(*) from public.books b where b.user_id = p.user_id and b.status = 'finished'),
         (select count(*) from public.follows f where f.following_id = p.user_id and f.status = 'accepted'),
         (select count(*) from public.follows f where f.follower_id = p.user_id and f.status = 'accepted'),
         (select f.status from public.follows f where f.follower_id = auth.uid() and f.following_id = p.user_id),
         (select f.status from public.follows f where f.follower_id = p.user_id and f.following_id = auth.uid()),
         p.user_id = auth.uid()
  from public.reader_profiles p
  where auth.uid() is not null
    and p.username = lower(trim(leading '@' from trim(p_username)));
$$;

-- Libros terminados de un lector: solo si eres tú o te ha aceptado.
create or replace function public.reader_books(p_user uuid)
returns table (
  id uuid, title text, author text, cover_url text, rating numeric,
  end_date date, saga text, saga_order text, genre text, review text
)
language sql stable security definer set search_path = public
as $$
  select b.id, b.title, b.author, b.cover_url, b.rating, b.end_date,
         case when b.has_saga then b.saga end, case when b.has_saga then b.saga_order end,
         b.genre,
         case when b.review_private then null else nullif(trim(b.notes), '') end
  from public.books b
  where b.user_id = p_user
    and b.status = 'finished'
    and auth.uid() is not null
    and (p_user = auth.uid()
         or exists (select 1 from public.follows f
                    where f.follower_id = auth.uid() and f.following_id = p_user and f.status = 'accepted'))
  order by b.end_date desc nulls last, b.added_at desc;
$$;

-- Tus conexiones: a quién sigues, quién te sigue y solicitudes pendientes.
create or replace function public.my_connections()
returns table (user_id uuid, username text, display_name text, avatar_url text, direction text, status text, created_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select p.user_id, p.username, p.display_name, p.avatar_url, 'following', f.status, f.created_at
  from public.follows f join public.reader_profiles p on p.user_id = f.following_id
  where f.follower_id = auth.uid()
  union all
  select p.user_id, p.username, p.display_name, p.avatar_url, 'follower', f.status, f.created_at
  from public.follows f join public.reader_profiles p on p.user_id = f.follower_id
  where f.following_id = auth.uid()
  order by 7 desc;
$$;

revoke all on function public.search_readers(text)        from public, anon;
revoke all on function public.reader_by_username(text)    from public, anon;
revoke all on function public.reader_books(uuid)          from public, anon;
revoke all on function public.my_connections()            from public, anon;
grant execute on function public.search_readers(text)     to authenticated;
grant execute on function public.reader_by_username(text) to authenticated;
grant execute on function public.reader_books(uuid)       to authenticated;
grant execute on function public.my_connections()         to authenticated;
