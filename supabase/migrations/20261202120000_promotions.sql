create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  eligibility text not null,
  benefits text[] not null default '{}',
  image_url text,
  start_date date not null,
  end_date date not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'active', 'ended')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint promotions_valid_date_range check (end_date >= start_date)
);

create index if not exists promotions_status_dates_idx
  on public.promotions (status, start_date, end_date);

alter table public.promotions enable row level security;

revoke all on public.promotions from anon, authenticated;
grant all on public.promotions to service_role;
