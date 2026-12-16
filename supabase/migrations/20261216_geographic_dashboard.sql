-- Completar o registo geográfico e ligar automaticamente os registos ao mapa.
alter table public.children add column if not exists neighborhood_detail text;

create or replace function public.save_child_geography(
  p_child_id uuid,
  p_province text,
  p_district text,
  p_administrative_post text,
  p_locality text,
  p_neighborhood text,
  p_latitude double precision default null,
  p_longitude double precision default null
) returns boolean
language plpgsql security definer set search_path=public
as $$
begin
  if auth.uid() is null then raise exception 'Sessão não iniciada'; end if;
  if not exists(select 1 from public.child_guardians where child_id=p_child_id and user_id=auth.uid()) then
    raise exception 'Sem autorização para alterar esta criança';
  end if;
  if (p_latitude is null) <> (p_longitude is null) then raise exception 'Latitude e longitude devem ser fornecidas em conjunto'; end if;
  update public.children set
    province=nullif(trim(p_province),''),
    district=nullif(trim(p_district),''),
    administrative_post=nullif(trim(p_administrative_post),''),
    locality=nullif(trim(p_locality),''),
    neighborhood=nullif(trim(p_locality),''),
    neighborhood_detail=nullif(trim(p_neighborhood),''),
    latitude=p_latitude, longitude=p_longitude
  where id=p_child_id;
  return true;
end;
$$;
revoke all on function public.save_child_geography(uuid,text,text,text,text,text,double precision,double precision) from public,anon;
grant execute on function public.save_child_geography(uuid,text,text,text,text,text,double precision,double precision) to authenticated;

create or replace function public.sync_child_locality_point()
returns trigger language plpgsql security definer set search_path=public
as $$
declare loc text;
begin
  loc=coalesce(nullif(trim(new.locality),''),nullif(trim(new.neighborhood),''));
  if loc is not null and new.province is not null and new.district is not null and new.latitude is not null and new.longitude is not null then
    insert into public.institutional_locality_points(province,district,locality,latitude,longitude,active)
    values(new.province,new.district,loc,new.latitude,new.longitude,true)
    on conflict(province,district,locality) do update set active=true;
  end if;
  return new;
end;
$$;
drop trigger if exists children_sync_locality_point on public.children;
create trigger children_sync_locality_point after insert or update of province,district,locality,neighborhood,latitude,longitude
on public.children for each row execute function public.sync_child_locality_point();

create or replace function public.institutional_dashboard(p_start date default current_date-30,p_end date default current_date)
returns jsonb language plpgsql stable security definer set search_path=public
as $$
declare result jsonb;
begin
 if auth.uid() is null or not public.institutional_check_access() then raise exception 'Acesso institucional não autorizado'; end if;
 if p_start is null or p_end is null or p_end<p_start then raise exception 'Período inválido'; end if;
 with eligible as (
   select c.id,c.date_of_birth,c.neighborhood,c.locality,c.province,c.district
   from public.children c
   where c.date_of_birth<=current_date and c.date_of_birth>(current_date-interval '10 years')::date
 ), latest as (
   select distinct on(gm.child_id) gm.child_id,gm.weight_kg,gm.measured_at
   from public.growth_measurements gm join eligible e on e.id=gm.child_id
   order by gm.child_id,gm.measured_at desc,gm.created_at desc
 ), previous as (
   select distinct on(gm.child_id) gm.child_id,gm.weight_kg
   from public.growth_measurements gm join eligible e on e.id=gm.child_id
   join latest l on l.child_id=gm.child_id and gm.measured_at<l.measured_at
   order by gm.child_id,gm.measured_at desc,gm.created_at desc
 ), drops as (
   select l.child_id from latest l join previous p using(child_id) where l.weight_kg<p.weight_kg
 ), locality_stats as (
   select coalesce(nullif(trim(e.locality),''),nullif(trim(e.neighborhood),''),'Localidade não indicada') locality,
     e.province,e.district,count(*)::int children_count,count(d.child_id)::int weight_drop_count,
     case when count(*)=0 then 0 else round(100.0*count(d.child_id)/count(*),1) end weight_drop_rate
   from eligible e left join drops d on d.child_id=e.id
   group by 1,e.province,e.district
 ), mapped as (
   select ls.*,lp.latitude,lp.longitude
   from locality_stats ls left join public.institutional_locality_points lp
   on lower(lp.locality)=lower(ls.locality)
   and lower(lp.province)=lower(coalesce(ls.province,''))
   and lower(lp.district)=lower(coalesce(ls.district,''))
   and lp.active=true
 )
 select jsonb_build_object(
  'institution',(select institution_name from public.institutional_access where user_id=auth.uid()),
  'summary',jsonb_build_object(
   'children_total',(select count(*) from eligible),
   'children_new',(select count(*) from eligible e join public.children c on c.id=e.id where c.created_at::date between p_start and p_end),
   'guardians_total',(select count(distinct cg.user_id) from public.child_guardians cg join eligible e on e.id=cg.child_id),
   'measurements_period',(select count(*) from public.growth_measurements gm join eligible e on e.id=gm.child_id where gm.measured_at between p_start and p_end),
   'weight_drop_children',(select count(*) from drops),'tasks_overdue',0,'tasks_completed',0
  ),
  'localities',(select coalesce(jsonb_agg(jsonb_build_object('locality',locality,'province',province,'district',district,'latitude',latitude,'longitude',longitude,'children_count',children_count,'weight_drop_count',weight_drop_count,'weight_drop_rate',weight_drop_rate) order by children_count desc),'[]'::jsonb) from mapped)
 ) into result;
 return result;
end;
$$;
revoke all on function public.institutional_dashboard(date,date) from public,anon;
grant execute on function public.institutional_dashboard(date,date) to authenticated;
