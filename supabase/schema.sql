-- =====================================================================
-- Segundo desayuno en la Comarca · base de datos (Supabase)
--
-- Cómo usarlo:
--   1. ANTES de ejecutarlo, cambia la clave del anfitrión en la última
--      sección (busca CAMBIA-ESTA-CLAVE).
--   2. En Supabase: SQL Editor → New query → pega todo → Run.
--
-- Los invitados nunca leen ni escriben la tabla directamente: solo pueden
-- llamar a las funciones de abajo. Para cambiar o borrar una respuesta hace
-- falta su código secreto (edit_token), que solo tiene quien la envió.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------
create table if not exists public.rsvps (
  id          uuid primary key default gen_random_uuid(),
  edit_token  uuid not null default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  attending   text not null check (attending in ('si', 'no', 'quizas')),
  people      smallint not null default 1 check (people between 0 and 12),
  allergies   text check (char_length(allergies) <= 300),
  costume   text check (char_length(costume) <= 80),
  message     text check (char_length(message) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.host_config (
  id            int primary key default 1 check (id = 1),
  password_hash text not null
);

-- Sin políticas: nadie puede acceder a las tablas desde la web.
alter table public.rsvps enable row level security;
alter table public.host_config enable row level security;
revoke all on public.rsvps, public.host_config from anon, authenticated;

-- ---------------------------------------------------------------------
-- Funciones para los invitados
-- ---------------------------------------------------------------------

-- Apuntarse. Devuelve el id y el código secreto para editar.
create or replace function public.rsvp_submit(
  p_name text, p_attending text, p_people int,
  p_allergies text default null, p_character text default null, p_message text default null
) returns table (rsvp_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from rsvps) >= 400 then
    raise exception 'libro_lleno';
  end if;
  return query
    insert into rsvps (name, attending, people, allergies, costume, message)
    values (
      left(trim(p_name), 80),
      p_attending,
      case when p_attending = 'no' then 0 else greatest(1, least(coalesce(p_people, 1), 12)) end,
      nullif(left(trim(coalesce(p_allergies, '')), 300), ''),
      nullif(left(trim(coalesce(p_character, '')), 80), ''),
      nullif(left(trim(coalesce(p_message, '')), 1000), '')
    )
    returning rsvps.id, rsvps.edit_token;
end $$;

-- Leer la propia respuesta (para mostrarla y editarla).
create or replace function public.rsvp_get(p_id uuid, p_token uuid)
returns table (name text, attending text, people smallint, allergies text, costume text, message text)
language sql stable security definer set search_path = public as $$
  select r.name, r.attending, r.people, r.allergies, r.costume, r.message
  from rsvps r where r.id = p_id and r.edit_token = p_token;
$$;

-- Cambiar la propia respuesta.
create or replace function public.rsvp_update(
  p_id uuid, p_token uuid,
  p_name text, p_attending text, p_people int,
  p_allergies text default null, p_character text default null, p_message text default null
) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update rsvps set
    name       = left(trim(p_name), 80),
    attending  = p_attending,
    people     = case when p_attending = 'no' then 0 else greatest(1, least(coalesce(p_people, 1), 12)) end,
    allergies  = nullif(left(trim(coalesce(p_allergies, '')), 300), ''),
    costume  = nullif(left(trim(coalesce(p_character, '')), 80), ''),
    message    = nullif(left(trim(coalesce(p_message, '')), 1000), ''),
    updated_at = now()
  where id = p_id and edit_token = p_token;
  return found;
end $$;

-- Cancelar (borrar) la propia respuesta.
create or replace function public.rsvp_cancel(p_id uuid, p_token uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from rsvps where id = p_id and edit_token = p_token;
  return found;
end $$;

-- Lista pública de la Compañía: solo nombre, personas y personaje de quien viene.
create or replace function public.company_list()
returns table (name text, people smallint, costume text)
language sql stable security definer set search_path = public as $$
  select r.name, r.people, r.costume from rsvps r
  where r.attending = 'si' order by r.created_at;
$$;

-- ---------------------------------------------------------------------
-- Función para el anfitrión (protegida con clave)
-- ---------------------------------------------------------------------
create or replace function public.host_list(p_password text)
returns table (
  id uuid, name text, attending text, people smallint, allergies text,
  costume text, message text, created_at timestamptz, updated_at timestamptz
)
language plpgsql security definer set search_path = public as $$
declare h text;
begin
  select password_hash into h from host_config where host_config.id = 1;
  if h is null or extensions.crypt(coalesce(p_password, ''), h) <> h then
    perform pg_sleep(1); -- frena a quien intente adivinar la clave
    raise exception 'clave_incorrecta';
  end if;
  return query
    select r.id, r.name, r.attending, r.people, r.allergies, r.costume, r.message, r.created_at, r.updated_at
    from rsvps r order by r.created_at;
end $$;

-- ---------------------------------------------------------------------
-- Permisos: la web (anon) solo puede ejecutar estas funciones
-- ---------------------------------------------------------------------
revoke execute on function
  public.rsvp_submit(text, text, int, text, text, text),
  public.rsvp_get(uuid, uuid),
  public.rsvp_update(uuid, uuid, text, text, int, text, text, text),
  public.rsvp_cancel(uuid, uuid),
  public.company_list(),
  public.host_list(text)
from public;
grant execute on function
  public.rsvp_submit(text, text, int, text, text, text),
  public.rsvp_get(uuid, uuid),
  public.rsvp_update(uuid, uuid, text, text, int, text, text, text),
  public.rsvp_cancel(uuid, uuid),
  public.company_list(),
  public.host_list(text)
to anon, authenticated;

-- ---------------------------------------------------------------------
-- CLAVE DEL ANFITRIÓN: cámbiala antes de ejecutar.
-- (Para cambiarla más adelante, edita solo esta línea y ejecútala sola.)
-- ---------------------------------------------------------------------
insert into public.host_config (id, password_hash)
values (1, extensions.crypt('CAMBIA-ESTA-CLAVE', extensions.gen_salt('bf')))
on conflict (id) do update set password_hash = excluded.password_hash;
