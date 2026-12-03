-- ============================================================
-- FAR FROM HOME - Phase 1 Database Schema & Row Level Security
-- ============================================================
-- This migration establishes the foundational tables for Phase 1:
--   1. countries
--   2. universities
--   3. profiles (linked 1:1 with auth.users)
--   4. arrival_checklist_items (starter checklist progress per student)
--   5. notifications (welcome & onboarding notifications)
-- Plus Storage bucket `avatars` and strict Row Level Security (RLS).

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- Reusable updated_at trigger function
-- ------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 1. Countries
-- ------------------------------------------------------------
create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  region text not null,
  primary_language text not null,
  currency_code text not null,
  is_destination_supported boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_countries_name on public.countries (name);

create trigger set_countries_updated_at
  before update on public.countries
  for each row execute function public.handle_updated_at();

alter table public.countries enable row level security;

create policy "Countries are readable by everyone"
  on public.countries for select
  using (true);

-- ------------------------------------------------------------
-- 2. Universities
-- ------------------------------------------------------------
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries (id) on delete cascade,
  name text not null,
  city text not null,
  state_or_province text,
  website_url text,
  international_office_email text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (country_id, name)
);

create index if not exists idx_universities_country_id on public.universities (country_id);
create index if not exists idx_universities_name on public.universities (name);

create trigger set_universities_updated_at
  before update on public.universities
  for each row execute function public.handle_updated_at();

alter table public.universities enable row level security;

create policy "Universities are readable by everyone"
  on public.universities for select
  using (true);

-- ------------------------------------------------------------
-- 3. Profiles (1:1 with auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  home_country_id uuid references public.countries (id) on delete set null,
  destination_country_id uuid references public.countries (id) on delete set null,
  university_id uuid references public.universities (id) on delete set null,
  course text not null default '',
  preferred_language text not null default 'English',
  dietary_preferences text[] not null default '{}',
  interests text[] not null default '{}',
  bio text not null default '',
  -- Role-based access control (never writable by regular users)
  role text not null default 'student' check (role in ('student', 'moderator', 'admin')),
  -- Onboarding & completion state
  onboarding_completed boolean not null default false,
  -- Privacy preferences
  profile_visibility text not null default 'university' check (profile_visibility in ('public', 'university', 'connections_only', 'private')),
  show_home_country boolean not null default true,
  show_university boolean not null default true,
  allow_buddy_requests boolean not null default true,
  email_notifications boolean not null default true,
  in_app_notifications boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_destination_country on public.profiles (destination_country_id);
create index if not exists idx_profiles_university on public.profiles (university_id);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Prevent non-admin users from escalating their own role
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.role is distinct from old.role then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    ) then
      raise exception 'Unauthorized: cannot modify user role';
    end if;
  end if;
  return new;
end;
$$;

create trigger enforce_profile_role_protection
  before update on public.profiles
  for each row execute function public.protect_profile_role();

alter table public.profiles enable row level security;

-- Users can always read their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Authenticated students can view discoverable profiles (excluding private)
create policy "Authenticated users can view discoverable profiles"
  on public.profiles for select
  using (
    auth.role() = 'authenticated'
    and profile_visibility <> 'private'
  );

-- Users can insert only their own profile with role = 'student'
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'student');

-- Users can update only their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 4. Arrival Checklist Progress (Phase 1 Dashboard Starter)
-- ------------------------------------------------------------
create table if not exists public.arrival_checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_key text not null,
  title text not null,
  category text not null check (category in ('before_arrival', 'first_day', 'first_week', 'documentation')),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, item_key)
);

create index if not exists idx_arrival_checklist_user on public.arrival_checklist_items (user_id);

create trigger set_arrival_checklist_updated_at
  before update on public.arrival_checklist_items
  for each row execute function public.handle_updated_at();

alter table public.arrival_checklist_items enable row level security;

create policy "Users manage own arrival checklist items"
  on public.arrival_checklist_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 5. Notifications (Phase 1 Welcome & Onboarding Alerts)
-- ------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null default 'system',
  title text not null,
  message text not null,
  action_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_read on public.notifications (user_id, is_read);

alter table public.notifications enable row level security;

create policy "Users can view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can insert own welcome notifications"
  on public.notifications for insert
  with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 6. Storage Bucket for Profile Avatars
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Authenticated users can upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

