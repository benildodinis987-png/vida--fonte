-- VidaFonte: painel institucional com dados agregados.
-- Criar contas no Supabase Auth Dashboard e autorizar explicitamente nesta tabela.
create table if not exists public.institutional_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  institution_name text not null,
  access_level text not null default 'viewer' check (access_level in ('viewer','manager')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.institutional_access enable row level security;
revoke all on public.institutional_access from anon, authenticated;
grant select on public.institutional_access to authenticated;
drop policy if exists "institution user reads own access" on public.institutional_access;
create policy "institution user reads own access" on public.institutional_access for select to authenticated using (user_id = auth.uid());

create table if not exists public.institutional_reports (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  institution_name text not null,
  period_type text not null check (period_type in ('monthly','annual')),
  period_start date not null,
  period_end date not null,
  report_data jsonb not null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);
alter table public.institutional_reports enable row level security;
revoke all on public.institutional_reports from anon, authenticated;
grant select on public.institutional_reports to authenticated;
drop policy if exists "institution reads own reports" on public.institutional_reports;
create policy "institution reads own reports" on public.institutional_reports for select to authenticated
using (owner_user_id = auth.uid() and exists(select 1 from public.institutional_access a where a.user_id=auth.uid() and a.active));

-- Coordenadas inseridas/verificadas pelo administrador. Nunca inferir localização a partir do nome.
create table if not exists public.institutional_locality_points (
  id uuid primary key default gen_random_uuid(),
  province text not null,
  district text not null,
  locality text not null,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  active boolean not null default true,
  unique(province,district,locality)
);

-- Coordenadas verificadas dos bairros de Pemba (OpenStreetMap).
-- Os totais de crianças são calculados dinamicamente a partir de public.children.
insert into public.institutional_locality_points
  (province,district,locality,latitude,longitude,active)
values
  ('Cabo Delgado','Cidade de Pemba','Ingonane',-12.95544,40.50210,true),
  ('Cabo Delgado','Cidade de Pemba','Natite',-12.95919,40.50761,true)
on conflict (province,district,locality) do update set
  latitude=excluded.latitude,
  longitude=excluded.longitude,
  active=true;
alter table public.institutional_locality_points enable row level security;
revoke all on public.institutional_locality_points from anon, authenticated;

create or replace function public.institutional_check_access()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.institutional_access where user_id=auth.uid() and active=true); $$;
revoke all on function public.institutional_check_access() from public, anon;
grant execute on function public.institutional_check_access() to authenticated;

create or replace function public.institutional_dashboard(p_start date default current_date - 30, p_end date default current_date)
returns jsonb language plpgsql stable security definer set search_path=public
as $$
declare result jsonb;
begin
 if auth.uid() is null or not public.institutional_check_access() then raise exception 'Acesso institucional não autorizado'; end if;
 if p_start is null or p_end is null or p_end < p_start then raise exception 'Período inválido'; end if;
 with eligible as (
   select c.id,c.date_of_birth,c.neighborhood
   from public.children c
   where c.date_of_birth <= current_date and c.date_of_birth > (current_date - interval '10 years')::date
 ), latest as (
   select distinct on (gm.child_id) gm.child_id,gm.weight_kg,gm.measured_at
   from public.growth_measurements gm join eligible e on e.id=gm.child_id
   order by gm.child_id,gm.measured_at desc,gm.created_at desc
 ), previous as (
   select distinct on (gm.child_id) gm.child_id,gm.weight_kg
   from public.growth_measurements gm join eligible e on e.id=gm.child_id
   join latest l on l.child_id=gm.child_id and gm.measured_at<l.measured_at
   order by gm.child_id,gm.measured_at desc,gm.created_at desc
 ), drops as (
   select l.child_id from latest l join previous p using(child_id) where l.weight_kg < p.weight_kg
 ), locality_stats as (
   select coalesce(nullif(trim(e.neighborhood),''),'Localidade não indicada') locality,
          count(*)::int children_count,
          count(d.child_id)::int weight_drop_count,
          case when count(*)=0 then 0 else round(100.0*count(d.child_id)/count(*),1) end weight_drop_rate
   from eligible e left join drops d on d.child_id=e.id
   group by coalesce(nullif(trim(e.neighborhood),''),'Localidade não indicada')
 ), mapped as (
   select ls.*,lp.province,lp.district,lp.latitude,lp.longitude
   from locality_stats ls left join public.institutional_locality_points lp
   on lower(lp.locality)=lower(ls.locality) and lp.active=true
 )
 select jsonb_build_object(
   'institution',(select institution_name from public.institutional_access where user_id=auth.uid()),
   'summary',jsonb_build_object(
     'children_total',(select count(*) from eligible),
     'children_new',(select count(*) from eligible e join public.children c on c.id=e.id where c.created_at::date between p_start and p_end),
     'guardians_total',(select count(distinct cg.user_id) from public.child_guardians cg join eligible e on e.id=cg.child_id),
     'measurements_period',(select count(*) from public.growth_measurements gm join eligible e on e.id=gm.child_id where gm.measured_at between p_start and p_end),
     'weight_drop_children',(select count(*) from drops),
     -- Ainda não existe tabela de tarefas de saúde no esquema atual.
     'tasks_overdue',0,
     'tasks_completed',0
   ),
   'localities',(select coalesce(jsonb_agg(jsonb_build_object('locality',locality,'province',province,'district',district,'latitude',latitude,'longitude',longitude,'children_count',children_count,'weight_drop_count',weight_drop_count,'weight_drop_rate',weight_drop_rate) order by children_count desc),'[]'::jsonb) from mapped)
 ) into result;
 return result;
end; $$;
revoke all on function public.institutional_dashboard(date,date) from public,anon;
grant execute on function public.institutional_dashboard(date,date) to authenticated;

create or replace function public.institutional_save_report(p_period_type text,p_period_start date,p_period_end date,p_report_data jsonb)
returns uuid language plpgsql security definer set search_path=public
as $$
declare rid uuid; iname text;
begin
 if auth.uid() is null or not public.institutional_check_access() then raise exception 'Acesso institucional não autorizado'; end if;
 if p_period_type not in ('monthly','annual') or p_period_start is null or p_period_end is null or p_period_end<p_period_start then raise exception 'Período inválido'; end if;
 if p_report_data is null or jsonb_typeof(p_report_data)<>'object' then raise exception 'Relatório inválido'; end if;
 select institution_name into iname from public.institutional_access where user_id=auth.uid() and active=true;
 insert into public.institutional_reports(owner_user_id,institution_name,period_type,period_start,period_end,report_data)
 values(auth.uid(),iname,p_period_type,p_period_start,p_period_end,p_report_data) returning id into rid;
 return rid;
end; $$;
revoke all on function public.institutional_save_report(text,date,date,jsonb) from public,anon;
grant execute on function public.institutional_save_report(text,date,date,jsonb) to authenticated;
