create table if not exists public.ops_assistance_couriers (
  tgr_id text primary key,
  orion_name text not null,
  system_name text not null,
  zone text not null
);

insert into public.ops_assistance_couriers (tgr_id, orion_name, system_name, zone) values
  ('TGRFL044', 'BANKING [FL01]', 'LEGUTI FL01', 'TGR493'),
  ('TGRFL045', 'BANKING [FL02]', 'LEGUTI FL02', 'TGR493'),
  ('TGRFL046', 'BANKING [FL03]', 'LEGUTI FL03', 'TGR493'),
  ('TGRFL047', 'BANKING [FL04]', 'LEGUTI FL04', 'TGR493'),
  ('TGRFL048', 'BANKING [FL05]', 'LEGUTI FL05', 'TGR493')
on conflict (tgr_id) do nothing;

create table if not exists public.ops_assistance_deliveries (
  work_date date not null,
  tgr_id text not null references public.ops_assistance_couriers(tgr_id),
  nik text not null,
  worker_name text not null,
  successful integer not null check (successful between 1 and 100000),
  leader text not null,
  recorded_by text not null,
  rate integer not null default 1800 check (rate > 0),
  primary key (work_date, tgr_id)
);

alter table public.ops_assistance_couriers enable row level security;
alter table public.ops_assistance_deliveries enable row level security;
revoke all on public.ops_assistance_couriers, public.ops_assistance_deliveries from anon, authenticated;
grant select on public.ops_assistance_couriers to service_role;
grant select, insert on public.ops_assistance_deliveries to service_role;
