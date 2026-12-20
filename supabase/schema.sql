-- Run in the Supabase SQL editor. Safe to reapply over the original Pay & Play schema.
begin;

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  price int not null default 199,
  upi_id text not null default '',
  whatsapp text not null default '',
  hold_minutes int not null default 10,
  window_days int not null default 14
);
insert into public.settings (id) values (1) on conflict (id) do nothing;
alter table public.settings
  add column if not exists support_email text not null default '',
  add column if not exists qr_url text not null default '',
  add column if not exists available boolean not null default true,
  add column if not exists stream_ip text not null default '',
  add column if not exists stream_pin text not null default '',
  add column if not exists instructions text not null default '',
  add column if not exists buffer_minutes int not null default 0;

-- Customer, UTR and payment status belong to one booking, with no public listing.
create table if not exists public.bookings (
  id text primary key default 'PP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24)),
  name text not null, email text not null, phone text not null,
  amount int not null check (amount > 0), hours int not null check (hours between 1 and 24),
  starts_at timestamptz not null, expires_at timestamptz not null,
  status text not null default 'awaiting'
    check (status in ('awaiting','pending','confirmed','rejected','cancelled','completed')),
  utr text unique, created_at timestamptz not null default now()
);
alter table public.bookings alter column id set default
  'PP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24));
create index if not exists bookings_awaiting on public.bookings (expires_at) where status = 'awaiting';

-- One console. A null booking_id means the owner blocked the hour.
create table if not exists public.slots (
  starts_at timestamptz primary key,
  booking_id text references public.bookings(id)
);
create index if not exists slots_by_booking on public.slots (booking_id);
alter table public.settings enable row level security;
alter table public.bookings enable row level security;
alter table public.slots enable row level security;

create or replace function public.release_expired() returns void
language sql set search_path = public as $$
  update bookings set status = 'cancelled' where status = 'awaiting' and expires_at <= now();
  delete from slots using bookings
    where slots.booking_id = bookings.id and bookings.status in ('cancelled','rejected');
$$;

-- Upgrade the old five-argument RPC. A price change requires a new quote.
drop function if exists public.reserve(text, text, text, timestamptz, integer);
create or replace function public.reserve(
  p_name text, p_email text, p_phone text, p_start timestamptz, p_hours int, p_price int
) returns public.bookings language plpgsql set search_path = public as $$
declare
  s settings;
  b bookings;
  session_end timestamptz := p_start + make_interval(hours => p_hours);
  deadline timestamptz;
begin
  -- Serialize the buffer check with other reservations and settings edits.
  select * into strict s from settings where id = 1 for update;
  perform release_expired();
  deadline := date_trunc('day', now(), 'Asia/Kolkata') + make_interval(hours => 24 * s.window_days);
  if not s.available or s.price is distinct from p_price or s.price <= 0
    or s.upi_id in ('', 'yourname@upi') or s.hold_minutes < 1
    or p_hours is null or p_hours not between 1 and 24 or p_start is null
    or p_start <= now() or session_end > deadline
    or p_start <> date_trunc('hour', p_start, 'Asia/Kolkata')
    or session_end > date_trunc('day', p_start, 'Asia/Kolkata') + interval '24 hours'
  then raise exception 'Invalid reservation'; end if;
  if s.buffer_minutes > 0 and exists (
    select 1 from slots where booking_id is not null
      and starts_at < session_end + make_interval(mins => s.buffer_minutes)
      and starts_at + interval '1 hour' > p_start - make_interval(mins => s.buffer_minutes)
  ) then raise exception 'Insufficient buffer' using errcode = '23505'; end if;

  insert into bookings (name, email, phone, amount, hours, starts_at, expires_at)
    values (p_name, p_email, p_phone, s.price * p_hours, p_hours, p_start,
      least(p_start, now() + make_interval(mins => s.hold_minutes)))
    returning * into b;
  -- An occupied hour fails the entire transaction, including the booking.
  insert into slots (starts_at, booking_id)
    select p_start + make_interval(hours => i), b.id from generate_series(0, p_hours - 1) i;
  return b;
end $$;

revoke execute on function public.reserve, public.release_expired from public, anon, authenticated;
grant execute on function public.reserve, public.release_expired to service_role;
grant select, insert, update, delete on public.settings, public.bookings, public.slots to service_role;
commit;
