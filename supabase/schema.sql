-- Base de datos compartida por Hábitos y Gimnasio.
-- Se puede ejecutar más de una vez sin perder datos.
-- Cada persona tiene una fila por app con todos sus datos en formato JSON.

create table if not exists public.app_data (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  app        text        not null check (app in ('habitos', 'gimnasio')),
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 5000000),
  version    integer     not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, app)
);

-- Row Level Security: cada usuario solo puede ver y cambiar sus propias filas.
alter table public.app_data enable row level security;

drop policy if exists "leer lo propio"    on public.app_data;
drop policy if exists "crear lo propio"   on public.app_data;
drop policy if exists "cambiar lo propio" on public.app_data;

create policy "leer lo propio" on public.app_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear lo propio" on public.app_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cambiar lo propio" on public.app_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Solo los permisos justos; quien no ha iniciado sesión no puede hacer nada.
revoke all on public.app_data from anon, authenticated;
grant select, insert, update on public.app_data to authenticated;

create or replace function public.app_data_fecha() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists app_data_fecha on public.app_data;
create trigger app_data_fecha before update on public.app_data
  for each row execute function public.app_data_fecha();
