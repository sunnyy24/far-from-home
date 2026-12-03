-- ============================================================
-- FAR FROM HOME - Phase 2 Database Schema (Student Essentials)
-- ============================================================
-- Safely extends Phase 1 without destructive changes:
--   1. Expands arrival_checklist_items categories (accommodation, transportation)
--   2. Creates guides (Welcome Hub & Essential Services)
--   3. Creates food_items (Food Discovery)
--   4. Creates cultural_guides (Traditions & Local Etiquette)
--   5. Creates saved_guides (Persistent Bookmarks across Phase 2 modules)

-- ------------------------------------------------------------
-- 1. Expand arrival_checklist_items categories
-- ------------------------------------------------------------
alter table public.arrival_checklist_items
  drop constraint if exists arrival_checklist_items_category_check;

alter table public.arrival_checklist_items
  add constraint arrival_checklist_items_category_check
  check (
    category in (
      'before_arrival',
      'first_day',
      'first_week',
      'documentation',
      'accommodation',
      'transportation'
    )
  );

-- ------------------------------------------------------------
-- 2. Guides (Welcome Hub & Essential Services)
-- ------------------------------------------------------------
create table if not exists public.guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  module text not null check (module in ('welcome_hub', 'essential_services')),
  country_id uuid references public.countries (id) on delete set null,
  category text not null check (
    category in (
      'university_life',
      'accommodation_prep',
      'transportation_prep',
      'banking',
      'sim_cards',
      'transportation',
      'accommodation',
      'documentation',
      'healthcare',
      'local_services',
      'emergency_contacts'
    )
  ),
  language text not null default 'English' check (language in ('English', 'Hindi', 'French', 'German')),
  title text not null,
  description text not null,
  steps jsonb not null default '[]'::jsonb,
  useful_links jsonb not null default '[]'::jsonb,
  is_demo_content boolean not null default true,
  verification_note text not null default 'Illustrative demo guide — verify exact fees, rules, and numbers with your university international office or official local authorities.',
  last_updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_guides_module on public.guides (module);
create index if not exists idx_guides_country on public.guides (country_id);
create index if not exists idx_guides_category on public.guides (category);

create trigger set_guides_updated_at
  before update on public.guides
  for each row execute function public.handle_updated_at();

alter table public.guides enable row level security;

create policy "Guides are readable by everyone"
  on public.guides for select
  using (true);

-- ------------------------------------------------------------
-- 3. Food Items (Food & Culture Discovery)
-- ------------------------------------------------------------
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  country_id uuid not null references public.countries (id) on delete cascade,
  name text not null,
  category text not null check (
    category in ('campus_meals', 'staples', 'street_food', 'breakfast', 'beverages')
  ),
  language text not null default 'English' check (language in ('English', 'Hindi', 'French', 'German')),
  description text not null,
  dietary_tags text[] not null default '{}',
  spice_level text not null default 'medium' check (spice_level in ('mild', 'medium', 'spicy')),
  image_url text,
  tips text not null default '',
  is_demo_content boolean not null default true,
  last_updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_food_items_country on public.food_items (country_id);
create index if not exists idx_food_items_category on public.food_items (category);
create index if not exists idx_food_items_dietary on public.food_items using gin (dietary_tags);

create trigger set_food_items_updated_at
  before update on public.food_items
  for each row execute function public.handle_updated_at();

alter table public.food_items enable row level security;

create policy "Food items are readable by everyone"
  on public.food_items for select
  using (true);

-- ------------------------------------------------------------
-- 4. Cultural Guides (Traditions & Local Etiquette)
-- ------------------------------------------------------------
create table if not exists public.cultural_guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  country_id uuid not null references public.countries (id) on delete cascade,
  category text not null check (
    category in ('traditions', 'etiquette', 'dining_customs', 'campus_culture')
  ),
  language text not null default 'English' check (language in ('English', 'Hindi', 'French', 'German')),
  title text not null,
  summary text not null,
  dos text[] not null default '{}',
  donts text[] not null default '{}',
  is_demo_content boolean not null default true,
  last_updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cultural_guides_country on public.cultural_guides (country_id);

create trigger set_cultural_guides_updated_at
  before update on public.cultural_guides
  for each row execute function public.handle_updated_at();

alter table public.cultural_guides enable row level security;

create policy "Cultural guides are readable by everyone"
  on public.cultural_guides for select
  using (true);

-- ------------------------------------------------------------
-- 5. Saved Guides / Bookmarks (Per-user Persistent Bookmarks)
-- ------------------------------------------------------------
create table if not exists public.saved_guides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_type text not null check (item_type in ('guide', 'food_item', 'cultural_guide')),
  item_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, item_type, item_id)
);

create index if not exists idx_saved_guides_user on public.saved_guides (user_id);

alter table public.saved_guides enable row level security;

create policy "Users manage own saved bookmarks"
  on public.saved_guides for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

