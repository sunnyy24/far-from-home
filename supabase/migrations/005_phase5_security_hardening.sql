-- ============================================================
-- FAR FROM HOME - Phase 5A Security Hardening (Suspended Account RLS)
-- ============================================================
-- Purpose:
--   Enforce server-side database restrictions so suspended accounts
--   (profiles.account_status <> 'active') cannot perform student write
--   operations across checklists, saved bookmarks/phrases, notifications,
--   peer connections, blocks, communities, posts, comments, likes, reports,
--   event registrations, support tickets, or profile updates.
--
--   Preserves read access on own profile/notifications so suspended users
--   still see their account suspension status screen cleanly, and preserves
--   all active moderator / support_staff / admin / super_admin capabilities
--   (public.has_any_role(...) already requires account_status = 'active').

-- ------------------------------------------------------------
-- 1. Active Account Helper Function
-- ------------------------------------------------------------
create or replace function public.is_active_user()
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
  );
$$;

grant execute on function public.is_active_user() to authenticated;

-- ------------------------------------------------------------
-- 2. Harden Profiles & Avatars Write Policies
-- ------------------------------------------------------------
drop policy if exists "Users update own profile or admins manage status/roles" on public.profiles;
create policy "Users update own profile or admins manage status/roles"
  on public.profiles for update
  using (
    (auth.uid() = id and public.is_active_user())
    or public.has_any_role(array['admin', 'super_admin'])
  )
  with check (
    (auth.uid() = id and public.is_active_user())
    or public.has_any_role(array['admin', 'super_admin'])
  );

drop policy if exists "Authenticated users can upload own avatar" on storage.objects;
create policy "Authenticated users can upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and public.is_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and public.is_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and public.is_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------
-- 3. Harden Checklists, Bookmarks, Saved Phrases & Notifications
-- ------------------------------------------------------------
drop policy if exists "Users manage own arrival checklist items" on public.arrival_checklist_items;
create policy "Users can view own arrival checklist items"
  on public.arrival_checklist_items for select
  using (auth.uid() = user_id);
create policy "Active users can insert own arrival checklist items"
  on public.arrival_checklist_items for insert
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can update own arrival checklist items"
  on public.arrival_checklist_items for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can delete own arrival checklist items"
  on public.arrival_checklist_items for delete
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users manage own saved bookmarks" on public.saved_guides;
create policy "Users can view own saved bookmarks"
  on public.saved_guides for select
  using (auth.uid() = user_id);
create policy "Active users can insert own saved bookmarks"
  on public.saved_guides for insert
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can delete own saved bookmarks"
  on public.saved_guides for delete
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users manage own saved phrases" on public.saved_phrases;
create policy "Users can view own saved phrases"
  on public.saved_phrases for select
  using (auth.uid() = user_id);
create policy "Active users can insert own saved phrases"
  on public.saved_phrases for insert
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can delete own saved phrases"
  on public.saved_phrases for delete
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users can insert own welcome notifications" on public.notifications;
create policy "Users can insert own welcome notifications"
  on public.notifications for insert
  with check (auth.uid() = user_id and public.is_active_user());

-- ------------------------------------------------------------
-- 4. Harden Blocked Users & Peer Connections
-- ------------------------------------------------------------
drop policy if exists "Users manage own blocked users list" on public.blocked_users;
create policy "Users can view own blocked users list"
  on public.blocked_users for select
  using (auth.uid() = blocker_id);
create policy "Active users can block peers"
  on public.blocked_users for insert
  with check (auth.uid() = blocker_id and public.is_active_user());
create policy "Active users can unblock peers"
  on public.blocked_users for delete
  using (auth.uid() = blocker_id and public.is_active_user());

drop policy if exists "Students can send connection requests if not blocked" on public.connection_requests;
create policy "Students can send connection requests if not blocked"
  on public.connection_requests for insert
  with check (
    auth.uid() = sender_id
    and public.is_active_user()
    and sender_id <> receiver_id
    and status = 'pending'
    and not public.are_users_blocked(sender_id, receiver_id)
    and exists (
      select 1 from public.profiles
      where id = receiver_id
        and account_status = 'active'
        and allow_buddy_requests = true
        and profile_visibility <> 'private'
    )
  );

drop policy if exists "Sender can cancel or receiver can respond to pending request" on public.connection_requests;
create policy "Sender can cancel or receiver can respond to pending request"
  on public.connection_requests for update
  using ((auth.uid() = sender_id or auth.uid() = receiver_id) and public.is_active_user())
  with check (
    public.is_active_user()
    and (
      (auth.uid() = sender_id and status = 'cancelled')
      or (auth.uid() = receiver_id and status in ('accepted', 'rejected'))
    )
  );

drop policy if exists "Users can remove own accepted connections" on public.student_connections;
create policy "Users can remove own accepted connections"
  on public.student_connections for delete
  using ((auth.uid() = user_a or auth.uid() = user_b) and public.is_active_user());

-- ------------------------------------------------------------
-- 5. Harden Communities, Posts, Comments, Likes, Reports & Events
-- ------------------------------------------------------------
drop policy if exists "Users can join or leave communities for themselves" on public.community_members;
create policy "Users can join or leave communities for themselves"
  on public.community_members for insert
  with check (auth.uid() = user_id and role = 'member' and public.is_active_user());

drop policy if exists "Users can leave communities" on public.community_members;
create policy "Users can leave communities"
  on public.community_members for delete
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Members can create posts (mandatory membership for private communities)" on public.community_posts;
create policy "Members can create posts (mandatory membership for private communities)"
  on public.community_posts for insert
  with check (
    auth.uid() = author_id
    and public.is_active_user()
    and is_hidden = false
    and (
      exists (
        select 1 from public.communities c
        where c.id = community_id and c.is_private = false and c.is_archived = false
      )
      or exists (
        select 1 from public.community_members m
        join public.communities c on c.id = m.community_id
        where m.community_id = community_posts.community_id
          and m.user_id = auth.uid()
          and c.is_archived = false
      )
    )
  );

drop policy if exists "Authors or staff can update posts" on public.community_posts;
create policy "Authors or staff can update posts"
  on public.community_posts for update
  using (
    (auth.uid() = author_id and public.is_active_user())
    or public.is_staff_user()
  );

drop policy if exists "Users can comment (membership required for private communities)" on public.community_comments;
create policy "Users can comment (membership required for private communities)"
  on public.community_comments for insert
  with check (
    auth.uid() = author_id
    and public.is_active_user()
    and is_hidden = false
    and exists (
      select 1 from public.community_posts p
      join public.communities c on c.id = p.community_id
      where p.id = community_comments.post_id
        and c.is_archived = false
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

drop policy if exists "Users can manage own likes" on public.community_likes;
create policy "Users can view own likes"
  on public.community_likes for select
  using (auth.uid() = user_id);
create policy "Active users can add likes"
  on public.community_likes for insert
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can remove likes"
  on public.community_likes for delete
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users can file reports" on public.community_reports;
create policy "Users can file reports"
  on public.community_reports for insert
  with check (auth.uid() = reporter_id and public.is_active_user());

drop policy if exists "Users can manage own event registrations" on public.event_registrations;
create policy "Active users can register for events"
  on public.event_registrations for insert
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can update own event registrations"
  on public.event_registrations for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (auth.uid() = user_id and public.is_active_user());
create policy "Active users can delete own event registrations"
  on public.event_registrations for delete
  using (auth.uid() = user_id and public.is_active_user());

-- ------------------------------------------------------------
-- 6. Harden Support Tickets & Messages Write Policies
-- ------------------------------------------------------------
drop policy if exists "Students create own tickets with Open status" on public.support_tickets;
create policy "Students create own tickets with Open status"
  on public.support_tickets for insert
  with check (auth.uid() = user_id and status = 'Open' and public.is_active_user());

drop policy if exists "Students close own resolved tickets; support staff and admins update" on public.support_tickets;
create policy "Students close own resolved tickets; support staff and admins update"
  on public.support_tickets for update
  using (
    (auth.uid() = user_id and public.is_active_user())
    or public.has_any_role(array['support_staff', 'admin', 'super_admin'])
  )
  with check (
    public.has_any_role(array['support_staff', 'admin', 'super_admin'])
    or (auth.uid() = user_id and public.is_active_user() and status = 'Closed')
  );

drop policy if exists "Ticket owner or support staff/admins can reply" on public.support_ticket_messages;
create policy "Ticket owner or support staff/admins can reply"
  on public.support_ticket_messages for insert
  with check (
    auth.uid() = sender_id
    and (
      (
        sender_role = 'student'
        and public.is_active_user()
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

