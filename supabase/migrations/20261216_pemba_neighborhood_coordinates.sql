-- Corrigir coordenadas de bairros de Pemba: usar pontos dos bairros, não o centro do posto.
-- Coordenadas de referência baseadas em OpenStreetMap/Mapcarta.
-- Remover pontos anteriores com diferenças de maiúsculas/minúsculas para evitar duplicados no JOIN.
delete from public.institutional_locality_points
where lower(trim(province))='cabo delgado'
  and lower(trim(district))='cidade de pemba'
  and lower(trim(locality)) in ('ingonane','natite','paquite','paquitequete','alto gingone','alto jingone');

insert into public.institutional_locality_points
  (province,district,locality,latitude,longitude,active)
values
  ('Cabo Delgado','Cidade De Pemba','Ingonane',-12.95544,40.50210,true),
  ('Cabo Delgado','Cidade De Pemba','Natite',-12.95919,40.50761,true),
  ('Cabo Delgado','Cidade De Pemba','Paquitequete',-12.96239,40.48407,true),
  ('Cabo Delgado','Cidade De Pemba','Alto Gingone',-12.98767,40.52917,true)
on conflict (province,district,locality) do update set
  latitude=excluded.latitude,
  longitude=excluded.longitude,
  active=true;

-- Corrigir também as crianças já registadas nesses bairros.
update public.children
set latitude = case lower(trim(locality))
    when 'ingonane' then -12.95544
    when 'natite' then -12.95919
    when 'paquite' then -12.96239
    when 'paquitequete' then -12.96239
    when 'alto gingone' then -12.98767
    when 'alto jingone' then -12.98767
    else latitude
  end,
  longitude = case lower(trim(locality))
    when 'ingonane' then 40.50210
    when 'natite' then 40.50761
    when 'paquite' then 40.48407
    when 'paquitequete' then 40.48407
    when 'alto gingone' then 40.52917
    when 'alto jingone' then 40.52917
    else longitude
  end,
  locality = case
    when lower(trim(locality))='paquite' then 'Paquitequete'
    when lower(trim(locality))='alto jingone' then 'Alto Gingone'
    else locality
  end,
  neighborhood = case
    when lower(trim(locality))='paquite' then 'Paquitequete'
    when lower(trim(locality))='alto jingone' then 'Alto Gingone'
    else neighborhood
  end
where lower(trim(coalesce(province,'')))='cabo delgado'
  and lower(trim(coalesce(district,''))) in ('cidade de pemba','cidade de pemba')
  and lower(trim(coalesce(locality,''))) in
    ('ingonane','natite','paquite','paquitequete','alto gingone','alto jingone');

-- Manter os pontos sincronizados quando a localização de uma criança for corrigida.
create or replace function public.sync_child_locality_point()
returns trigger language plpgsql security definer set search_path=public
as $$
declare loc text;
begin
  loc=coalesce(nullif(trim(new.locality),''),nullif(trim(new.neighborhood),''));
  if loc is not null and new.province is not null and new.district is not null
     and new.latitude is not null and new.longitude is not null then
    insert into public.institutional_locality_points
      (province,district,locality,latitude,longitude,active)
    values(new.province,new.district,loc,new.latitude,new.longitude,true)
    on conflict(province,district,locality) do update
      set latitude=excluded.latitude,
          longitude=excluded.longitude,
          active=true;
  end if;
  return new;
end;
$$;
