-- ============================================================
-- FAR FROM HOME - Phase 4 Admin, Security Hardening & Audit Logs
-- ============================================================
-- Hardens RLS across Phases 1-3 and adds enterprise RBAC,
-- account lifecycle management, content verification workflows,
-- internal support notes, announcements, and immutable audit logs.

-- ------------------------------------------------------------
-- 1. Roles, Account Status & Safe Role Helpers
-- ------------------------------------------------------------
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('student', 'moderator', 'support_staff', 'admin', 'super_admin'));

alter table public.profiles
  add column if not exists account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'pending_verification')),
  add column if not exists suspension_reason text not null default '',
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_by uuid references public.profiles (id) on delete set null,
  add column if not exists last_active_at timestamptz not null default timezone('utc', now());

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_account_status on public.profiles (account_status);

-- Role helper functions (SECURITY DEFINER to avoid recursive RLS evaluation)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'student'
  );
$$;

create or replace function public.has_any_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and account_status = 'active'
      and role = any(p_roles)
  );
$$;

-- Upgrade existing Phase 3 is_staff_user() helper cleanly
create or replace function public.is_staff_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_role(array['moderator', 'support_staff', 'admin', 'super_admin']);
$$;

-- Harden Profiles RLS: regular users can ONLY read their own row on public.profiles;
-- peer discovery MUST go through public.public_student_profiles (which omits email).
drop policy if exists "Authenticated users can view discoverable profiles" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;

create policy "Users view own profile or authorized staff view directory"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.has_any_role(array['moderator', 'support_staff', 'admin', 'super_admin'])
  );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users update own profile or admins manage status/roles"
  on public.profiles for update
  using (
    auth.uid() = id
    or public.has_any_role(array['admin', 'super_admin'])
  )
  with check (
    auth.uid() = id
    or public.has_any_role(array['admin', 'super_admin'])
  );

-- Harden role & suspension protection trigger
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role text;
begin
  -- Allow trusted postgres / service_role migrations or RPCs when auth.uid() is null
  if auth.uid() is null then
    return new;
  end if;

  v_actor_role := public.current_user_role();

  if new.role is distinct from old.role then
    if v_actor_role <> 'super_admin' then
      raise exception 'Unauthorized: only Super Admin can modify user roles';
    end if;
    if new.id = auth.uid() and new.role <> 'super_admin' then
      raise exception 'Safety check: Super Admin cannot self-demote without another Super Admin';
    end if;
  end if;

  if new.account_status is distinct from old.account_status
     or new.suspension_reason is distinct from old.suspension_reason
     or new.suspended_at is distinct from old.suspended_at
     or new.suspended_by is distinct from old.suspended_by then
    if v_actor_role not in ('admin', 'super_admin') then
      raise exception 'Unauthorized: only Admin or Super Admin can modify account status';
    end if;
  end if;

  return new;
end;
$$;

-- Trusted server-side Super Admin provisioning function (service_role / SQL editor only)
create or replace function public.provision_initial_super_admin(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_id uuid;
begin
  if auth.uid() is not null then
    raise exception 'Forbidden: initial Super Admin must be provisioned from trusted server/SQL console';
  end if;

  select id into v_target_id
  from public.profiles
  where lower(email) = lower(trim(p_email))
  limit 1;

  if v_target_id is null then
    raise exception 'No profile found for email %. Ensure the user registered first.', p_email;
  end if;

  update public.profiles
  set role = 'super_admin', account_status = 'active'
  where id = v_target_id;
end;
$$;

revoke all on function public.provision_initial_super_admin(text) from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. Immutable Audit Logs
-- ------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text not null,
  action text not null,
  target_entity text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id);
create index if not exists idx_audit_logs_entity on public.audit_logs (target_entity);

alter table public.audit_logs enable row level security;

-- Only Admin & Super Admin can read audit logs; NO UPDATE or DELETE policies exist (immutable)
create policy "Only Admin and Super Admin can read audit logs"
  on public.audit_logs for select
  using (public.has_any_role(array['admin', 'super_admin']));

create policy "Authorized staff can append audit logs for themselves"
  on public.audit_logs for insert
  with check (
    auth.uid() = actor_id
    and public.has_any_role(array['moderator', 'support_staff', 'admin', 'super_admin'])
  );

create or replace function public.record_audit_log(
  p_action text,
  p_target_entity text,
  p_target_id text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_role text;
begin
  if auth.uid() is null then
    v_role := 'system';
  else
    v_role := public.current_user_role();
    if v_role not in ('moderator', 'support_staff', 'admin', 'super_admin') then
      raise exception 'Unauthorized: students cannot record admin audit entries';
    end if;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, target_id, metadata)
  values (auth.uid(), v_role, p_action, p_target_entity, p_target_id, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_id;

  return v_id;
end;
$$;

-- ------------------------------------------------------------
-- 3. Content Lifecycle, Verification & Admin Write Policies
-- ------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array['guides', 'food_items', 'cultural_guides', 'language_phrases', 'language_conversations', 'support_faqs'] loop
    execute format('alter table public.%I add column if not exists status text not null default ''Published'' check (status in (''Draft'', ''Published'', ''Archived'', ''Needs Review''))', tbl);
    execute format('alter table public.%I add column if not exists is_verified boolean not null default false', tbl);
    execute format('alter table public.%I add column if not exists verification_source text', tbl);
    execute format('alter table public.%I add column if not exists verified_at timestamptz', tbl);
  end loop;
end $$;

-- Enforce verification source on immigration, healthcare & emergency guides when marked verified
create or replace function public.enforce_guide_verification_source()
returns trigger
language plpgsql
as $$
begin
  if new.is_verified = true
     and new.category in ('documentation', 'healthcare', 'emergency_contacts')
     and coalesce(trim(new.verification_source), '') = '' then
    raise exception 'Verification source is required for verified immigration, healthcare, or emergency guidance';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guides_verification_source on public.guides;
create trigger trg_guides_verification_source
  before insert or update on public.guides
  for each row execute function public.enforce_guide_verification_source();

-- Tighten content SELECT policies (students see Published only; admins see all) & allow Admin/Super Admin CRUD
drop policy if exists "Guides are readable by everyone" on public.guides;
create policy "Published guides readable by users; all by admins"
  on public.guides for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage guides"
  on public.guides for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

drop policy if exists "Food items are readable by everyone" on public.food_items;
create policy "Published food items readable by users; all by admins"
  on public.food_items for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage food items"
  on public.food_items for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

drop policy if exists "Cultural guides are readable by everyone" on public.cultural_guides;
create policy "Published cultural guides readable by users; all by admins"
  on public.cultural_guides for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage cultural guides"
  on public.cultural_guides for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

drop policy if exists "Language phrases readable by everyone" on public.language_phrases;
create policy "Published phrases readable by users; all by admins"
  on public.language_phrases for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage language phrases"
  on public.language_phrases for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

drop policy if exists "Language conversations readable by everyone" on public.language_conversations;
create policy "Published conversations readable by users; all by admins"
  on public.language_conversations for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage language conversations"
  on public.language_conversations for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

drop policy if exists "Support FAQs readable by everyone" on public.support_faqs;
create policy "Published FAQs readable by users; all by admins"
  on public.support_faqs for select
  using (status = 'Published' or public.has_any_role(array['admin', 'super_admin']));
create policy "Admins manage support FAQs"
  on public.support_faqs for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

-- ------------------------------------------------------------
-- 4. Moderation, Communities & Events Admin Extensions
-- ------------------------------------------------------------
alter table public.community_reports
  drop constraint if exists community_reports_status_check;

alter table public.community_reports
  add constraint community_reports_status_check
  check (status in ('open', 'reviewed', 'resolved', 'dismissed', 'Pending', 'Under Review', 'Action Taken', 'Dismissed'));

alter table public.community_reports
  add column if not exists assigned_moderator_id uuid references public.profiles (id) on delete set null,
  add column if not exists moderation_reason text not null default '';

drop policy if exists "Reporters and staff can view reports" on public.community_reports;
create policy "Reporters view own reports; moderators and admins view all"
  on public.community_reports for select
  using (
    auth.uid() = reporter_id
    or public.has_any_role(array['moderator', 'admin', 'super_admin'])
  );

drop policy if exists "Only staff can update report moderation status" on public.community_reports;
create policy "Only moderators and admins can update reports"
  on public.community_reports for update
  using (public.has_any_role(array['moderator', 'admin', 'super_admin']))
  with check (public.has_any_role(array['moderator', 'admin', 'super_admin']));

alter table public.communities
  add column if not exists is_archived boolean not null default false;

create policy "Admins manage communities"
  on public.communities for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

alter table public.events
  add column if not exists status text not null default 'Published'
    check (status in ('Draft', 'Published', 'Cancelled'));

drop policy if exists "Authenticated users can browse events" on public.events;
create policy "Published events readable by users; all by admins"
  on public.events for select
  using (
    (auth.role() = 'authenticated' and status in ('Published', 'Cancelled'))
    or public.has_any_role(array['admin', 'super_admin'])
  );

create policy "Admins manage events"
  on public.events for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

-- ------------------------------------------------------------
-- 5. Support Ticket Administration & Private Internal Notes
-- ------------------------------------------------------------
alter table public.support_tickets
  add column if not exists assigned_staff_id uuid references public.profiles (id) on delete set null,
  add column if not exists resolved_at timestamptz;

create table if not exists public.support_ticket_internal_notes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  note text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ticket_internal_notes_ticket
  on public.support_ticket_internal_notes (ticket_id, created_at asc);

alter table public.support_ticket_internal_notes enable row level security;

-- CRITICAL: Students must NEVER see internal staff notes
create policy "Only support staff and admins can read or write internal ticket notes"
  on public.support_ticket_internal_notes for all
  using (public.has_any_role(array['support_staff', 'admin', 'super_admin']))
  with check (
    auth.uid() = author_id
    and public.has_any_role(array['support_staff', 'admin', 'super_admin'])
  );

create table if not exists public.support_ticket_status_history (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  changed_by uuid references public.profiles (id) on delete set null,
  from_status text,
  to_status text not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.support_ticket_status_history enable row level security;

create policy "Support staff and ticket owners can view status history"
  on public.support_ticket_status_history for select
  using (
    public.has_any_role(array['support_staff', 'admin', 'super_admin'])
    or exists (
      select 1 from public.support_tickets t
      where t.id = support_ticket_status_history.ticket_id and t.user_id = auth.uid()
    )
  );

-- Tighten support_tickets & messages for Support Staff + Admin + Super Admin
drop policy if exists "Students view own tickets; staff view all" on public.support_tickets;
create policy "Students view own tickets; support staff and admins view all"
  on public.support_tickets for select
  using (
    auth.uid() = user_id
    or public.has_any_role(array['support_staff', 'admin', 'super_admin'])
  );

drop policy if exists "Students can close own resolved tickets; staff can update any status" on public.support_tickets;
create policy "Students close own resolved tickets; support staff and admins update"
  on public.support_tickets for update
  using (
    auth.uid() = user_id
    or public.has_any_role(array['support_staff', 'admin', 'super_admin'])
  )
  with check (
    public.has_any_role(array['support_staff', 'admin', 'super_admin'])
    or (auth.uid() = user_id and status = 'Closed')
  );

drop policy if exists "Ticket messages accessible only to ticket owner or staff" on public.support_ticket_messages;
create policy "Ticket messages accessible to owner, support staff, and admins"
  on public.support_ticket_messages for select
  using (
    public.has_any_role(array['support_staff', 'admin', 'super_admin'])
    or exists (
      select 1 from public.support_tickets t
      where t.id = support_ticket_messages.ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Ticket owner or staff can reply to ticket" on public.support_ticket_messages;
create policy "Ticket owner or support staff/admins can reply"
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
      or (
        sender_role = 'support'
        and public.has_any_role(array['support_staff', 'admin', 'super_admin'])
      )
    )
  );

-- ------------------------------------------------------------
-- 6. Platform Announcements (Targeted In-App Delivery)
-- ------------------------------------------------------------
create table if not exists public.platform_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  target_country_id uuid references public.countries (id) on delete set null,
  target_university_id uuid references public.universities (id) on delete set null,
  action_url text default '/notifications',
  status text not null default 'Sent' check (status in ('Draft', 'Sent')),
  recipients_count integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.platform_announcements enable row level security;

create policy "Admins manage platform announcements"
  on public.platform_announcements for all
  using (public.has_any_role(array['admin', 'super_admin']))
  with check (public.has_any_role(array['admin', 'super_admin']));

create or replace function public.send_platform_announcement(
  p_title text,
  p_message text,
  p_target_country_id uuid default null,
  p_target_university_id uuid default null,
  p_action_url text default '/notifications'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ann_id uuid;
  v_count integer := 0;
  v_recipient record;
begin
  if not public.has_any_role(array['admin', 'super_admin']) then
    raise exception 'Unauthorized: only Admin or Super Admin can send platform announcements';
  end if;

  insert into public.platform_announcements (
    title, message, target_country_id, target_university_id, action_url, status, created_by, sent_at
  )
  values (
    p_title, p_message, p_target_country_id, p_target_university_id, coalesce(p_action_url, '/notifications'), 'Sent', auth.uid(), timezone('utc', now())
  )
  returning id into v_ann_id;

  for v_recipient in
    select id from public.profiles
    where account_status = 'active'
      and in_app_notifications = true
      and (p_target_country_id is null or destination_country_id = p_target_country_id)
      and (p_target_university_id is null or university_id = p_target_university_id)
  loop
    perform public.enqueue_notification(
      v_recipient.id,
      'system',
      p_title,
      p_message,
      coalesce(p_action_url, '/notifications'),
      'ann:' || v_ann_id::text || ':' || v_recipient.id::text
    );
    v_count := v_count + 1;
  end loop;

  update public.platform_announcements
  set recipients_count = v_count
  where id = v_ann_id;

  perform public.record_audit_log(
    'announcement.sent',
    'platform_announcement',
    v_ann_id::text,
    jsonb_build_object('recipients_count', v_count, 'target_country_id', p_target_country_id, 'target_university_id', p_target_university_id)
  );

  return v_ann_id;
end;
$$;

-- Refresh safe discovery view to exclude suspended users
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
  and p.account_status = 'active'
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

