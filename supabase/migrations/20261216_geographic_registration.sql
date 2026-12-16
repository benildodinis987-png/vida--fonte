-- VidaFonte: cadastro geográfico administrativo
-- Referência administrativa: Open Admin Data (CC-BY-4.0), baseada em divisões nacionais.
alter table public.children
  add column if not exists province text,
  add column if not exists district text,
  add column if not exists administrative_post text,
  add column if not exists locality text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.children
  drop constraint if exists children_geo_coordinates_check;
alter table public.children
  add constraint children_geo_coordinates_check check (
    (latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)
  );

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
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Sessão não iniciada'; end if;
  if not exists (
    select 1 from public.child_guardians
    where child_id = p_child_id and user_id = auth.uid()
  ) then raise exception 'Sem autorização para alterar esta criança'; end if;
  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Latitude e longitude devem ser fornecidas em conjunto';
  end if;
  update public.children
  set province = nullif(trim(p_province),''),
      district = nullif(trim(p_district),''),
      administrative_post = nullif(trim(p_administrative_post),''),
      locality = nullif(trim(p_locality),''),
      neighborhood = nullif(trim(p_neighborhood),''),
      latitude = p_latitude,
      longitude = p_longitude
  where id = p_child_id;
  return true;
end;
$$;
revoke all on function public.save_child_geography(uuid,text,text,text,text,text,double precision,double precision) from public, anon;
grant execute on function public.save_child_geography(uuid,text,text,text,text,text,double precision,double precision) to authenticated;

comment on column public.children.latitude is 'Coordenada aproximada do posto/localidade, nunca apresentada como morada da criança.';
comment on column public.children.longitude is 'Coordenada aproximada do posto/localidade, nunca apresentada como morada da criança.';
