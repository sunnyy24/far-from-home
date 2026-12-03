-- ============================================================
-- FAR FROM HOME - Phase 3 Database Schema (Student Experience)
-- ============================================================
-- Extends Phase 1 & Phase 2 safely without destructive changes:
--   1. Notification enhancements (dedup_key + expanded categories)
--   2. Community Connect (connections, requests, blocks, communities,
--      members, posts, comments, likes, reports, events, registrations)
--   3. Safe Student Discovery View (never exposes email, enforces visibility & blocks)
--   4. Language & Communication (phrases, saved_phrases, conversations)
--   5. Help & Support (faqs, support_tickets, support_ticket_messages)
--   6. Security-definer Notification Triggers & strict RLS policies

-- ------------------------------------------------------------
-- 1. Notification Enhancements
-- ------------------------------------------------------------
alter table public.notifications
  add column if not exists dedup_key text;

create unique index if not exists idx_notifications_user_dedup
  on public.notifications (user_id, dedup_key)
  where dedup_key is not null;

-- Helper function to check user role safely inside RLS policies
create or replace function public.is_staff_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('moderator', 'admin')
  );
$$;

-- Helper to insert notifications respecting user in_app_notifications preference & dedup_key
create or replace function public.enqueue_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_action_url text default null,
  p_dedup_key text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enabled boolean;
begin
  select in_app_notifications into v_enabled
  from public.profiles
  where id = p_user_id;

  if coalesce(v_enabled, false) is false then
    return;
  end if;

  insert into public.notifications (user_id, type, title, message, action_url, dedup_key)
  values (p_user_id, p_type, p_title, p_message, p_action_url, p_dedup_key)
  on conflict (user_id, dedup_key) where dedup_key is not null do nothing;
end;
$$;

-- ------------------------------------------------------------
-- 2. Blocked Users
-- ------------------------------------------------------------
create table if not exists public.blocked_users (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_blocked_users_blocker on public.blocked_users (blocker_id);
create index if not exists idx_blocked_users_blocked on public.blocked_users (blocked_id);

alter table public.blocked_users enable row level security;

create policy "Users manage own blocked users list"
  on public.blocked_users for all
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

create or replace function public.are_users_blocked(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocked_users
    where (blocker_id = p_a and blocked_id = p_b)
       or (blocker_id = p_b and blocked_id = p_a)
  );
$$;

-- ------------------------------------------------------------
-- 3. Connection Requests & Student Connections
-- ------------------------------------------------------------
create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  message text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (sender_id <> receiver_id)
);

create unique index if not exists idx_connection_requests_active_pair
  on public.connection_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id))
  where status = 'pending';

create index if not exists idx_connection_requests_receiver on public.connection_requests (receiver_id, status);
create index if not exists idx_connection_requests_sender on public.connection_requests (sender_id, status);

create trigger set_connection_requests_updated_at
  before update on public.connection_requests
  for each row execute function public.handle_updated_at();

create table if not exists public.student_connections (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create index if not exists idx_student_connections_a on public.student_connections (user_a);
create index if not exists idx_student_connections_b on public.student_connections (user_b);

alter table public.connection_requests enable row level security;
alter table public.student_connections enable row level security;

create policy "Participants can view own connection requests"
  on public.connection_requests for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Students can send connection requests if not blocked"
  on public.connection_requests for insert
  with check (
    auth.uid() = sender_id
    and sender_id <> receiver_id
    and status = 'pending'
    and not public.are_users_blocked(sender_id, receiver_id)
    and exists (
      select 1 from public.profiles
      where id = receiver_id and allow_buddy_requests = true and profile_visibility <> 'private'
    )
  );

create policy "Sender can cancel or receiver can respond to pending request"
  on public.connection_requests for update
  using (auth.uid() = sender_id or auth.uid() = receiver_id)
  with check (
    (auth.uid() = sender_id and status = 'cancelled')
    or (auth.uid() = receiver_id and status in ('accepted', 'rejected'))
  );

create policy "Users can view own accepted connections"
  on public.student_connections for select
  using (auth.uid() = user_a or auth.uid() = user_b);

create policy "Users can remove own accepted connections"
  on public.student_connections for delete
  using (auth.uid() = user_a or auth.uid() = user_b);

-- Trigger: notify on connection request & create connection on accept
create or replace function public.handle_connection_request_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_name text;
  v_receiver_name text;
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    select coalesce(nullif(split_part(full_name, ' ', 1), ''), 'A student') into v_sender_name
    from public.profiles where id = new.sender_id;

    perform public.enqueue_notification(
      new.receiver_id,
      'community',
      'New connection request',
      v_sender_name || ' sent you a buddy connection request.',
      '/community',
      'conn_req:' || new.id::text
    );
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    insert into public.student_connections (user_a, user_b)
    values (least(new.sender_id, new.receiver_id), greatest(new.sender_id, new.receiver_id))
    on conflict (user_a, user_b) do nothing;

    select coalesce(nullif(split_part(full_name, ' ', 1), ''), 'Your peer') into v_receiver_name
    from public.profiles where id = new.receiver_id;

    perform public.enqueue_notification(
      new.sender_id,
      'community',
      'Connection request accepted',
      v_receiver_name || ' accepted your connection request.',
      '/community',
      'conn_acc:' || new.id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_connection_request_events on public.connection_requests;
create trigger trg_connection_request_events
  after insert or update on public.connection_requests
  for each row execute function public.handle_connection_request_events();

-- ------------------------------------------------------------
-- 4. Safe Public Discovery View (Never Exposes Email)
-- ------------------------------------------------------------
create or replace view public.public_student_profiles
with (security_invoker = false) as
select
  p.id,
  split_part(p.full_name, ' ', 1) as first_name,
  p.full_name,
  p.avatar_url,
  case when p.show_home_country then p.home_country_id else null end as home_country_id,
  p.destination_country_id,
  case when p.show_university then p.university_id else null end as university_id,
  p.course,
  p.preferred_language,
  p.interests,
  p.bio,
  p.allow_buddy_requests,
  p.profile_visibility,
  p.onboarding_completed,
  p.created_at
from public.profiles p
where p.onboarding_completed = true
  and p.profile_visibility <> 'private'
  and auth.uid() is not null
  and p.id <> auth.uid()
  and not public.are_users_blocked(auth.uid(), p.id)
  and (
    p.profile_visibility = 'public'
    or (
      p.profile_visibility = 'university'
      and p.university_id is not null
      and p.university_id = (select me.university_id from public.profiles me where me.id = auth.uid())
    )
    or (
      p.profile_visibility = 'connections_only'
      and exists (
        select 1 from public.student_connections sc
        where sc.user_a = least(auth.uid(), p.id)
          and sc.user_b = greatest(auth.uid(), p.id)
      )
    )
  );

grant select on public.public_student_profiles to authenticated;

-- ------------------------------------------------------------
-- 5. Communities, Members, Posts, Comments, Likes & Reports
-- ------------------------------------------------------------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  category text not null,
  country_id uuid references public.countries (id) on delete set null,
  university_id uuid references public.universities (id) on delete set null,
  is_private boolean not null default false,
  is_demo_content boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger set_communities_updated_at
  before update on public.communities
  for each row execute function public.handle_updated_at();

create table if not exists public.community_members (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'moderator')),
  joined_at timestamptz not null default timezone('utc', now()),
  unique (community_id, user_id)
);

create index if not exists idx_community_members_user on public.community_members (user_id);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  content text not null,
  is_hidden boolean not null default false,
  is_demo_content boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_community_posts_comm on public.community_posts (community_id, created_at desc);

create trigger set_community_posts_updated_at
  before update on public.community_posts
  for each row execute function public.handle_updated_at();

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_community_comments_post on public.community_comments (post_id, created_at asc);

create trigger set_community_comments_updated_at
  before update on public.community_comments
  for each row execute function public.handle_updated_at();

create table if not exists public.community_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (post_id, user_id)
);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'post', 'comment')),
  target_id text not null,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (reporter_id, target_type, target_id)
);

create trigger set_community_reports_updated_at
  before update on public.community_reports
  for each row execute function public.handle_updated_at();

alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_reports enable row level security;

create policy "Authenticated users can browse communities"
  on public.communities for select
  using (auth.role() = 'authenticated');

create policy "Authenticated users can view community memberships"
  on public.community_members for select
  using (auth.role() = 'authenticated');

create policy "Users can join or leave communities for themselves"
  on public.community_members for insert
  with check (auth.uid() = user_id and role = 'member');

create policy "Users can leave communities"
  on public.community_members for delete
  using (auth.uid() = user_id);

create policy "Visible posts readable when not hidden and author not blocked"
  on public.community_posts for select
  using (
    auth.role() = 'authenticated'
    and (is_hidden = false or public.is_staff_user())
    and not public.are_users_blocked(auth.uid(), author_id)
    and (
      exists (select 1 from public.communities c where c.id = community_id and c.is_private = false)
      or exists (
        select 1 from public.community_members m
        where m.community_id = community_posts.community_id and m.user_id = auth.uid()
      )
    )
  );

create policy "Members can create posts (mandatory membership for private communities)"
  on public.community_posts for insert
  with check (
    auth.uid() = author_id
    and is_hidden = false
    and (
      exists (select 1 from public.communities c where c.id = community_id and c.is_private = false)
      or exists (
        select 1 from public.community_members m
        where m.community_id = community_posts.community_id and m.user_id = auth.uid()
      )
    )
  );

create policy "Authors or staff can update posts"
  on public.community_posts for update
  using (auth.uid() = author_id or public.is_staff_user());

create policy "Visible comments readable when not blocked"
  on public.community_comments for select
  using (
    auth.role() = 'authenticated'
    and (is_hidden = false or public.is_staff_user())
    and not public.are_users_blocked(auth.uid(), author_id)
  );

create policy "Users can comment (membership required for private communities)"
  on public.community_comments for insert
  with check (
    auth.uid() = author_id
    and is_hidden = false
    and exists (
      select 1 from public.community_posts p
      join public.communities c on c.id = p.community_id
      where p.id = community_comments.post_id
        and not public.are_users_blocked(auth.uid(), p.author_id)
        and (
          c.is_private = false
          or exists (
            select 1 from public.community_members m
            where m.community_id = c.id and m.user_id = auth.uid()
          )
        )
    )
  );

create policy "Users can manage own likes"
  on public.community_likes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Reports: reporter sees own reports; staff sees/updates all; reported user NEVER sees reporter_id
create policy "Users can file reports"
  on public.community_reports for insert
  with check (auth.uid() = reporter_id);

create policy "Reporters and staff can view reports"
  on public.community_reports for select
  using (auth.uid() = reporter_id or public.is_staff_user());

create policy "Only staff can update report moderation status"
  on public.community_reports for update
  using (public.is_staff_user());

-- Notify post author when someone comments
create or replace function public.handle_community_comment_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_author uuid;
  v_post_title text;
  v_commenter_name text;
begin
  select author_id, title into v_post_author, v_post_title
  from public.community_posts where id = new.post_id;

  if v_post_author is not null and v_post_author <> new.author_id then
    select coalesce(nullif(split_part(full_name, ' ', 1), ''), 'A peer') into v_commenter_name
    from public.profiles where id = new.author_id;

    perform public.enqueue_notification(
      v_post_author,
      'community',
      'New reply to your post',
      v_commenter_name || ' commented on "' || left(v_post_title, 48) || '".',
      '/community',
      'comment:' || new.id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_community_comment_notification on public.community_comments;
create trigger trg_community_comment_notification
  after insert on public.community_comments
  for each row execute function public.handle_community_comment_notification();

-- ------------------------------------------------------------
-- 6. Events & Event Registrations
-- ------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  category text not null,
  country_id uuid references public.countries (id) on delete set null,
  university_id uuid references public.universities (id) on delete set null,
  location text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer not null default 100,
  is_demo_content boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger set_events_updated_at
  before update on public.events
  for each row execute function public.handle_updated_at();

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'registered' check (status in ('registered', 'cancelled')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (event_id, user_id)
);

create trigger set_event_registrations_updated_at
  before update on public.event_registrations
  for each row execute function public.handle_updated_at();

alter table public.events enable row level security;
alter table public.event_registrations enable row level security;

create policy "Authenticated users can browse events"
  on public.events for select
  using (auth.role() = 'authenticated');

create policy "Users can view own or public-profile event registrations"
  on public.event_registrations for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = event_registrations.user_id and p.profile_visibility <> 'private'
    )
  );

create policy "Users can manage own event registrations"
  on public.event_registrations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Notify on event registration
create or replace function public.handle_event_registration_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
begin
  if new.status = 'registered' then
    select title into v_title from public.events where id = new.event_id;
    perform public.enqueue_notification(
      new.user_id,
      'community',
      'Event registration confirmed',
      'You are registered for "' || coalesce(v_title, 'Campus Event') || '".',
      '/community',
      'event_reg:' || new.event_id::text || ':' || new.user_id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_event_registration_notification on public.event_registrations;
create trigger trg_event_registration_notification
  after insert or update on public.event_registrations
  for each row execute function public.handle_event_registration_notification();

-- ------------------------------------------------------------
-- 7. Language & Communication (Phrases, Saved Phrases, Conversations)
-- ------------------------------------------------------------
create table if not exists public.language_phrases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  source_language text not null default 'English' check (source_language in ('English', 'Hindi', 'French', 'German')),
  target_language text not null check (target_language in ('English', 'Hindi', 'French', 'German')),
  category text not null,
  original_text text not null,
  translated_text text not null,
  pronunciation text,
  is_demo_content boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_language_phrases_lang_cat on public.language_phrases (target_language, category);

create table if not exists public.saved_phrases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  phrase_id uuid not null references public.language_phrases (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, phrase_id)
);

create table if not exists public.language_conversations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  situation_key text not null,
  source_language text not null default 'English',
  target_language text not null check (target_language in ('English', 'Hindi', 'French', 'German')),
  lines jsonb not null default '[]'::jsonb,
  is_demo_content boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.language_phrases enable row level security;
alter table public.saved_phrases enable row level security;
alter table public.language_conversations enable row level security;

create policy "Language phrases readable by everyone"
  on public.language_phrases for select
  using (true);

create policy "Language conversations readable by everyone"
  on public.language_conversations for select
  using (true);

create policy "Users manage own saved phrases"
  on public.saved_phrases for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 8. Help & Support (FAQs, Support Tickets, Ticket Messages)
-- ------------------------------------------------------------
create table if not exists public.support_faqs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null,
  question text not null,
  answer text not null,
  verification_note text,
  helpful_count integer not null default 0,
  not_helpful_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null,
  category text not null,
  description text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'Open' check (
    status in ('Open', 'In Progress', 'Waiting for Student', 'Resolved', 'Closed')
  ),
  attachment_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_support_tickets_user on public.support_tickets (user_id, created_at desc);

create trigger set_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.handle_updated_at();

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  sender_role text not null default 'student' check (sender_role in ('student', 'support')),
  message text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_support_ticket_messages_ticket on public.support_ticket_messages (ticket_id, created_at asc);

alter table public.support_faqs enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_ticket_messages enable row level security;

create policy "Support FAQs readable by everyone"
  on public.support_faqs for select
  using (true);

create policy "Students view own tickets; staff view all"
  on public.support_tickets for select
  using (auth.uid() = user_id or public.is_staff_user());

create policy "Students create own tickets with Open status"
  on public.support_tickets for insert
  with check (auth.uid() = user_id and status = 'Open');

create policy "Students can close own resolved tickets; staff can update any status"
  on public.support_tickets for update
  using (auth.uid() = user_id or public.is_staff_user())
  with check (
    public.is_staff_user()
    or (auth.uid() = user_id and status = 'Closed')
  );

create policy "Ticket messages accessible only to ticket owner or staff"
  on public.support_ticket_messages for select
  using (
    public.is_staff_user()
    or exists (
      select 1 from public.support_tickets t
      where t.id = support_ticket_messages.ticket_id and t.user_id = auth.uid()
    )
  );

create policy "Ticket owner or staff can reply to ticket"
  on public.support_ticket_messages for insert
  with check (
    auth.uid() = sender_id
    and (
      (
        sender_role = 'student'
        and exists (
          select 1 from public.support_tickets t
          where t.id = support_ticket_messages.ticket_id and t.user_id = auth.uid()
        )
      )
      or (sender_role = 'support' and public.is_staff_user())
    )
  );

-- Notification triggers for support tickets
create or replace function public.handle_support_ticket_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.enqueue_notification(
      new.user_id,
      'support',
      'Support ticket received',
      'We received your ticket "' || left(new.subject, 50) || '" (Status: ' || new.status || ').',
      '/support',
      'ticket_new:' || new.id::text
    );
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform public.enqueue_notification(
      new.user_id,
      'support',
      'Support ticket updated',
      'Ticket "' || left(new.subject, 45) || '" changed status to ' || new.status || '.',
      '/support',
      'ticket_status:' || new.id::text || ':' || new.status
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_support_ticket_notifications on public.support_tickets;
create trigger trg_support_ticket_notifications
  after insert or update on public.support_tickets
  for each row execute function public.handle_support_ticket_notifications();

create or replace function public.handle_support_reply_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_subject text;
begin
  if new.sender_role = 'support' then
    select user_id, subject into v_owner, v_subject
    from public.support_tickets where id = new.ticket_id;

    if v_owner is not null then
      perform public.enqueue_notification(
        v_owner,
        'support',
        'New reply on support ticket',
        'Support replied to "' || left(v_subject, 45) || '".',
        '/support',
        'ticket_msg:' || new.id::text
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_support_reply_notification on public.support_ticket_messages;
create trigger trg_support_reply_notification
  after insert on public.support_ticket_messages
  for each row execute function public.handle_support_reply_notification();

