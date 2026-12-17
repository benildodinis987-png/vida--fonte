-- VidaFonte: pedidos de senha de consulta.
-- O pedido é criado como pendente. Nenhum pagamento é considerado concluído
-- até existir uma confirmação autenticada da API do operador.
create table if not exists public.consultation_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  facility_name text not null,
  specialty text not null check (specialty in ('Pediatria','Nutrição')),
  appointment_date date not null,
  appointment_time time not null,
  price_mzn numeric(10,2) not null check (price_mzn >= 0),
  payment_method text not null check (payment_method in ('M-Pesa','e-Mola','mKesh')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','cancelled')),
  booking_status text not null default 'requested' check (booking_status in ('requested','confirmed','cancelled','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (appointment_time >= time '07:00' and appointment_time <= time '14:40')
);

create index if not exists consultation_bookings_user_date_idx
  on public.consultation_bookings(user_id, appointment_date desc);
create index if not exists consultation_bookings_child_date_idx
  on public.consultation_bookings(child_id, appointment_date desc);

alter table public.consultation_bookings enable row level security;
revoke all on public.consultation_bookings from anon, authenticated;
grant select, insert on public.consultation_bookings to authenticated;

drop policy if exists "Users create consultation bookings for own children" on public.consultation_bookings;
create policy "Users create consultation bookings for own children"
on public.consultation_bookings
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.child_guardians cg
    where cg.child_id = consultation_bookings.child_id
      and cg.user_id = auth.uid()
  )
);

drop policy if exists "Users read own consultation bookings" on public.consultation_bookings;
create policy "Users read own consultation bookings"
on public.consultation_bookings
for select to authenticated
using (user_id = auth.uid());
