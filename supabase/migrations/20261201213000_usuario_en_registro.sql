-- =====================================================================
-- @usuario en el registro.
--  * username_available(): para avisar en el formulario de registro si el
--    @usuario ya está cogido (solo dice sí o no).
--  * Al crearse la cuenta, si en el registro se eligió un @usuario válido
--    y libre, se crea su perfil de lector automáticamente.
-- =====================================================================

create or replace function public.username_available(p_username text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select lower(trim(leading '@' from trim(p_username))) ~ '^[a-z0-9._]{3,20}$'
     and not exists (
       select 1 from public.reader_profiles
       where username = lower(trim(leading '@' from trim(p_username)))
     );
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

create or replace function public.create_reader_profile_on_signup()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  wanted text := lower(trim(leading '@' from trim(coalesce(new.raw_user_meta_data ->> 'username', ''))));
begin
  if wanted ~ '^[a-z0-9._]{3,20}$' then
    insert into public.reader_profiles (user_id, username, display_name)
    values (new.id, wanted, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
    on conflict do nothing;
  end if;
  return new;
exception when others then
  -- Nunca impedir el registro por el @usuario: si falla, se elige luego en Lectores.
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_reader_profile on auth.users;
create trigger on_auth_user_created_reader_profile
  after insert on auth.users
  for each row execute function public.create_reader_profile_on_signup();
