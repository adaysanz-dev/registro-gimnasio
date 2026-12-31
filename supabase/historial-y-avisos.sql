-- Segunda parte: versiones anteriores y recordatorios. Se ejecuta una sola vez, después de schema.sql.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Historial: guarda cómo estaban los datos al empezar cada día (últimos 30 días).
create table public.app_data_historial (
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null,
  dia date not null,
  data jsonb not null,
  primary key (user_id, app, dia)
);
alter table public.app_data_historial enable row level security;
create policy "leer mi historial" on public.app_data_historial
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.app_data_historial from anon, authenticated;
grant select on public.app_data_historial to authenticated;

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create function privado.guardar_historial() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.data is distinct from new.data then
    insert into public.app_data_historial (user_id, app, dia, data)
      values (old.user_id, old.app, current_date, old.data) on conflict do nothing;
    delete from public.app_data_historial
      where user_id = old.user_id and app = old.app and dia < current_date - 30;
  end if;
  return new;
end $$;
revoke all on function privado.guardar_historial() from public, anon, authenticated;
create trigger app_data_historial before update on public.app_data
  for each row execute function privado.guardar_historial();

-- Avisos: a qué móvil y a qué horas hay que mandar recordatorios.
create table public.avisos (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  app text not null check (app in ('habitos', 'gimnasio')),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  horas text[] not null check (cardinality(horas) between 1 and 4 and array_to_string(horas, ',', '-') ~ '^(([01][0-9]|2[0-3]):[0-5][0-9],?)+$'),
  tz text not null,
  ultimo text
);
create index avisos_user_id on public.avisos (user_id);
alter table public.avisos enable row level security;
create policy "ver mis avisos" on public.avisos for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear mis avisos" on public.avisos for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cambiar mis avisos" on public.avisos for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "quitar mis avisos" on public.avisos for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.avisos from anon, authenticated;
grant select, insert, update, delete on public.avisos to authenticated;

create function public.avisos_validar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then
    raise exception 'Zona horaria no válida';
  end if;
  return new;
end $$;
revoke all on function public.avisos_validar() from public, anon, authenticated;
create trigger avisos_validar before insert or update of tz on public.avisos
  for each row execute function public.avisos_validar();

-- Claves de envío: solo las puede leer la función del servidor.
create table privado.config (clave text primary key, valor text not null);
insert into privado.config values ('secreto', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

create function public.avisos_config() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_object_agg(clave, valor) from privado.config $$;
create function public.avisos_guardar_claves(publica text, privada text) returns void
language sql security definer set search_path = '' as $$
  insert into privado.config values ('publica', publica), ('privada', privada) on conflict do nothing $$;
revoke all on function public.avisos_config() from public, anon, authenticated;
revoke all on function public.avisos_guardar_claves(text, text) from public, anon, authenticated;
grant execute on function public.avisos_config() to service_role;
grant execute on function public.avisos_guardar_claves(text, text) to service_role;
grant select, delete on public.avisos to service_role;
grant select on public.app_data to service_role;

-- Cada minuto se mira si a alguien le toca un aviso; solo entonces se llama al servidor.
create function privado.enviar_avisos() returns void
language plpgsql set search_path = '' as $$
declare lista text[];
begin
  with t as (
    update public.avisos a set ultimo = to_char(now() at time zone a.tz, 'YYYY-MM-DD HH24:MI')
    where to_char(now() at time zone a.tz, 'HH24:MI') = any (a.horas)
      and a.ultimo is distinct from to_char(now() at time zone a.tz, 'YYYY-MM-DD HH24:MI')
    returning a.endpoint)
  select array_agg(endpoint) into lista from t;
  if lista is not null then
    perform net.http_post(
      url := 'https://vgatcfsqavmhyrkdwloc.supabase.co/functions/v1/avisos',
      body := jsonb_build_object('endpoints', lista),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-secreto', (select valor from privado.config where clave = 'secreto')),
      timeout_milliseconds := 20000);
  end if;
end $$;
revoke all on function privado.enviar_avisos() from public, anon, authenticated;

select cron.schedule('avisos', '* * * * *', 'select privado.enviar_avisos()');
select cron.schedule('limpiar-registro', '15 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
