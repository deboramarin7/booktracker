-- Permite a cada persona eliminar su propia cuenta y todos sus datos
-- desde Perfil → Cuenta. Se ejecuta con permisos del propietario
-- (security definer) para poder borrar el usuario de auth.users, pero
-- sólo actúa sobre el usuario que la llama (auth.uid()).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'No hay ninguna sesión iniciada';
  end if;

  -- Tablas sin clave foránea a auth.users: se borran a mano.
  -- (Al borrar los libros se borran también sus relecturas y su sitio en colecciones.)
  delete from public.books          where user_id = uid;
  delete from public.wishlist       where user_id = uid;
  delete from public.reading_goals  where user_id = uid;
  delete from public.monthly_goals  where user_id = uid;
  delete from public.reading_habits where user_id = uid;

  -- El resto (colecciones, relecturas, mejores del año, orden de la estantería)
  -- se borra en cascada al eliminar el usuario.
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
