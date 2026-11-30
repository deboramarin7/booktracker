-- Orden de la estantería guardado en la cuenta (antes sólo en el navegador).
-- Una fila por persona y pestaña: view = 'all' o el año ('2026', '2025'...).
create table if not exists public.shelf_orders (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  view       text not null,
  book_ids   text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, view)
);

alter table public.shelf_orders enable row level security;

drop policy if exists "Cada persona gestiona el orden de su estantería" on public.shelf_orders;
create policy "Cada persona gestiona el orden de su estantería" on public.shelf_orders
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
