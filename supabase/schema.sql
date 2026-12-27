-- ============================================================================
-- The Geneva MUN — Supabase PostgreSQL Schema & Security Policies
-- ============================================================================
-- Run this entire file once in your Supabase Dashboard -> SQL Editor.
-- It creates:
--   1. admin_users          (Allowlist of admin auth user IDs)
--   2. site_settings        (Live toggles: matrix_public, registration_open, Google Form URL)
--   3. country_allocations  (120+ countries & delegate allocations with strict
--                            one-person, one-country unique constraints)
--   4. public_country_matrix (PII-free SQL view exposed ONLY when matrix_public = true)
--   5. page_visits          (Privacy-friendly visitor analytics log)
-- ============================================================================

-- 1. Enable UUID extension if not already enabled
create extension if not exists "pgcrypto";

-- 2. Admin allowlist (only users listed here can access private data/mutations)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function: returns true if the signed-in JWT belongs to an allowlisted admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

-- 3. Site settings (singleton row id = 1)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  matrix_public boolean not null default false,
  registration_open boolean not null default false,
  google_form_url text not null default '',
  google_sheet_csv_url text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.site_settings (id, matrix_public, registration_open, google_form_url, google_sheet_csv_url)
values (1, false, false, '', '')
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

-- Anyone can read public site flags (booleans & public Google Form link only)
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

-- Only allowlisted admins can modify settings
drop policy if exists "Admins can update site settings" on public.site_settings;
create policy "Admins can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Country allocations table (with strict one-person, one-country rules)
create table if not exists public.country_allocations (
  id text primary key,
  country_name text not null,
  country_code text not null,
  committee text not null check (committee in ('DISEC', 'UNHRC', 'UNCSW', 'IP')),
  topic_group text not null,
  region text not null default '',
  bloc text not null default '',
  tier text not null default 'Regional' check (tier in ('Major Power', 'Regional', 'Emerging', 'Observer')),
  rationale text not null default '',
  topics text[] not null default '{}',
  status text not null default 'Available' check (status in ('Available', 'Assigned', 'Waitlist', 'Pending')),
  -- Delegate details (PRIVATE — never exposed in public_country_matrix view)
  delegate_name text,
  delegate_email text,
  delegate_institution text,
  delegate_phone text,
  delegate_experience text,
  notes text,
  assigned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enforce unique country code and country name (no duplicate countries)
create unique index if not exists idx_country_allocations_code_unique
  on public.country_allocations (upper(country_code));

create unique index if not exists idx_country_allocations_name_unique
  on public.country_allocations (lower(country_name));

-- Enforce strict one-person, one-country rule:
-- A given delegate email can hold AT MOST ONE Assigned country at a time.
create unique index if not exists idx_country_allocations_one_delegate_assigned
  on public.country_allocations (lower(delegate_email))
  where status = 'Assigned' and delegate_email is not null and btrim(delegate_email) <> '';

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.status = 'Assigned' and (old is null or old.status is distinct from 'Assigned') then
    new.assigned_at = coalesce(new.assigned_at, now());
  elsif new.status <> 'Assigned' then
    new.assigned_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_country_allocations_updated_at on public.country_allocations;
create trigger trg_country_allocations_updated_at
  before insert or update on public.country_allocations
  for each row execute function public.set_updated_at();

alter table public.country_allocations enable row level security;

-- Admin-only full access on the raw table (contains delegate PII)
drop policy if exists "Admins have full access to country_allocations" on public.country_allocations;
create policy "Admins have full access to country_allocations"
  on public.country_allocations
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. PII-safe public view: returns rows ONLY when site_settings.matrix_public = true
--    NEVER exposes delegate_name, delegate_email, phone, institution, or notes.
create or replace view public.public_country_matrix
with (security_invoker = false)
as
  select
    ca.id,
    ca.country_name,
    ca.country_code,
    ca.committee,
    ca.topic_group,
    ca.region,
    ca.bloc,
    ca.tier,
    ca.rationale,
    ca.topics,
    case
      when ca.status = 'Assigned' then 'Taken'
      else ca.status
    end as status
  from public.country_allocations ca
  where exists (
    select 1 from public.site_settings s
    where s.id = 1 and s.matrix_public = true
  )
  order by ca.committee asc, ca.topic_group asc, ca.country_name asc;

grant select on public.public_country_matrix to anon, authenticated;

-- 6. Visitor analytics table (anonymous insert-only, admin read/delete)
create table if not exists public.page_visits (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  referrer text not null default '',
  device_type text not null default 'Desktop',
  browser text not null default 'Other',
  screen_size text not null default '',
  timezone text not null default '',
  visited_at timestamptz not null default now()
);

create index if not exists idx_page_visits_visited_at
  on public.page_visits (visited_at desc);

alter table public.page_visits enable row level security;

-- Allow anonymous & authenticated visitors to log a visit (no reads allowed!)
drop policy if exists "Anyone can insert page visits" on public.page_visits;
create policy "Anyone can insert page visits"
  on public.page_visits
  for insert
  to anon, authenticated
  with check (char_length(path) <= 300);

-- Only allowlisted admins can read or clear visitor logs
drop policy if exists "Admins can read page visits" on public.page_visits;
create policy "Admins can read page visits"
  on public.page_visits
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can delete page visits" on public.page_visits;
create policy "Admins can delete page visits"
  on public.page_visits
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- AFTER CREATING YOUR ADMIN USER in Supabase Auth -> Users -> Add User:
-- Run this SQL (replacing with your real email address):
--
--   insert into public.admin_users (user_id, email, role)
--   select id, email, 'admin'
--   from auth.users
--   where email = 'geneva.model.un@gmail.com'
--   on conflict (user_id) do nothing;
-- ============================================================================
