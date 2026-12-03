import {
  SEED_COMMUNITIES,
  SEED_COMMUNITY_COMMENTS,
  SEED_COMMUNITY_POSTS,
  SEED_EVENTS,
  SEED_PEER_STUDENTS,
} from '@/lib/phase3Seed'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import { notificationService } from '@/services/notificationService'
import type {
  BlockedUserRecord,
  BuddyMatchSuggestion,
  CampusEvent,
  CommunityComment,
  CommunityGroup,
  CommunityMember,
  CommunityPost,
  ConnectionRequest,
  ContentReport,
  DiscoverableStudent,
  EventRegistration,
  ReportTargetType,
  StudentConnection,
  StudentProfile,
  University,
} from '@/types'
import { calculateProfileCompletion } from '@/utils/profileCompletion'

interface PublicStudentRow {
  id: string
  first_name: string
  full_name: string
  avatar_url: string | null
  home_country_id: string | null
  destination_country_id: string | null
  university_id: string | null
  course: string
  preferred_language: string
  interests: string[]
  bio: string
  allow_buddy_requests: boolean
  profile_visibility: DiscoverableStudent['profileVisibility']
}

async function resolvePublicDisplayMap(
  userIds: string[],
  currentUserId?: string,
): Promise<Map<string, { fullName: string; avatarUrl: string | null }>> {
  const result = new Map<string, { fullName: string; avatarUrl: string | null }>()
  if (!isSupabaseConfigured || !supabase) return result

  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)))
  if (uniqueIds.length === 0) return result

  // Public student discovery view excludes auth.uid() and never exposes private email fields
  const otherIds = currentUserId ? uniqueIds.filter((id) => id !== currentUserId) : uniqueIds
  if (otherIds.length > 0) {
    const { data, error } = await supabase
      .from('public_student_profiles')
      .select('id, full_name, first_name, avatar_url')
      .in('id', otherIds)

    if (!error && data) {
      for (const row of data) {
        const displayName =
          ((row.full_name as string | null) ?? '').trim() ||
          ((row.first_name as string | null) ?? '').trim()
        if (displayName) {
          result.set(row.id as string, {
            fullName: displayName,
            avatarUrl: (row.avatar_url as string | null) ?? null,
          })
        }
      }
    }
  }

  if (currentUserId && uniqueIds.includes(currentUserId)) {
    const { data: ownProfile, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .eq('id', currentUserId)
      .maybeSingle()

    if (!error && ownProfile) {
      const displayName = ((ownProfile.full_name as string | null) ?? '').trim()
      if (displayName) {
        result.set(ownProfile.id as string, {
          fullName: displayName,
          avatarUrl: (ownProfile.avatar_url as string | null) ?? null,
        })
      }
    }
  }

  return result
}

const DEFAULT_SEED_MEMBERS: CommunityMember[] = [
  {
    id: 'mem-seed-1',
    communityId: 'comm-lpu-intl',
    userId: 'peer-tunde',
    displayName: 'Tunde Adeyemi',
    avatarUrl: null,
    role: 'member',
    joinedAt: '2026-11-10T10:00:00Z',
  },
  {
    id: 'mem-seed-2',
    communityId: 'comm-lpu-intl',
    userId: 'peer-priya',
    displayName: 'Priya Nair',
    avatarUrl: null,
    role: 'moderator',
    joinedAt: '2026-11-10T10:05:00Z',
  },
  {
    id: 'mem-seed-3',
    communityId: 'comm-lpu-intl',
    userId: 'peer-wambui',
    displayName: 'Wambui Kamau',
    avatarUrl: null,
    role: 'member',
    joinedAt: '2026-11-11T09:00:00Z',
  },
  {
    id: 'mem-seed-4',
    communityId: 'comm-ng-india',
    userId: 'peer-tunde',
    displayName: 'Tunde Adeyemi',
    avatarUrl: null,
    role: 'member',
    joinedAt: '2026-11-11T10:00:00Z',
  },
  {
    id: 'mem-seed-5',
    communityId: 'comm-lpu-private',
    userId: 'peer-priya',
    displayName: 'Priya Nair',
    avatarUrl: null,
    role: 'moderator',
    joinedAt: '2026-11-17T10:00:00Z',
  },
]

function mapPublicStudentRow(row: PublicStudentRow): DiscoverableStudent {
  return {
    id: row.id,
    firstName: row.first_name || row.full_name.split(' ')[0] || 'Student',
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    homeCountryId: row.home_country_id,
    destinationCountryId: row.destination_country_id,
    universityId: row.university_id,
    course: row.course ?? '',
    preferredLanguage: row.preferred_language ?? 'English',
    interests: row.interests ?? [],
    bio: row.bio ?? '',
    allowBuddyRequests: row.allow_buddy_requests,
    profileVisibility: row.profile_visibility,
  }
}

function getAllPreviewPeers(currentUserId: string): DiscoverableStudent[] {
  const registeredProfiles = Object.values(localStore.getProfiles())
  const dynamicPeers: DiscoverableStudent[] = registeredProfiles
    .filter((p) => p.id !== currentUserId && p.onboardingCompleted)
    .map((p) => ({
      id: p.id,
      firstName: p.fullName.split(' ')[0] || 'Student',
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      homeCountryId: p.showHomeCountry ? p.homeCountryId : null,
      destinationCountryId: p.destinationCountryId,
      universityId: p.showUniversity ? p.universityId : null,
      customUniversityName: p.showUniversity ? p.customUniversityName : undefined,
      course: p.course,
      preferredLanguage: p.preferredLanguage,
      interests: p.interests,
      bio: p.bio,
      allowBuddyRequests: p.allowBuddyRequests,
      profileVisibility: p.profileVisibility,
      profileCompletionPercent: calculateProfileCompletion(p).percentage,
    }))

  const dynamicIds = new Set(dynamicPeers.map((p) => p.id))
  return [...dynamicPeers, ...SEED_PEER_STUDENTS.filter((p) => !dynamicIds.has(p.id))]
}

function areBlockedLocally(userA: string, userB: string): boolean {
  return localStore
    .getBlockedUsers()
    .some(
      (b) =>
        (b.blockerId === userA && b.blockedId === userB) ||
        (b.blockerId === userB && b.blockedId === userA),
    )
}

function areConnectedLocally(userA: string, userB: string): boolean {
  const [low, high] = userA < userB ? [userA, userB] : [userB, userA]
  return localStore.getConnections().some((c) => c.userA === low && c.userB === high)
}

export const communityService = {
  async getDiscoverableStudents(
    currentProfile: StudentProfile,
  ): Promise<DiscoverableStudent[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('public_student_profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw new Error(error.message)
      return ((data as PublicStudentRow[] | null) ?? []).map(mapPublicStudentRow)
    }

    const peers = getAllPreviewPeers(currentProfile.id)
    return peers.filter((peer) => {
      if (peer.id === currentProfile.id) return false
      if (peer.profileVisibility === 'private') return false
      if (areBlockedLocally(currentProfile.id, peer.id)) return false

      if (peer.profileVisibility === 'university') {
        if (!currentProfile.universityId || peer.universityId !== currentProfile.universityId) {
          return false
        }
      }
      if (peer.profileVisibility === 'connections_only') {
        if (!areConnectedLocally(currentProfile.id, peer.id)) return false
      }
      return true
    })
  },

  computeBuddyMatches(
    currentProfile: StudentProfile,
    peers: DiscoverableStudent[],
    universities: University[],
  ): BuddyMatchSuggestion[] {
    const uniNameMap = new Map(universities.map((u) => [u.id, u.name]))
    const myCourseWords = new Set(
      currentProfile.course
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 3),
    )

    return peers
      .filter((peer) => peer.allowBuddyRequests)
      .map((peer) => {
        const reasons: string[] = []
        let weight = 0

        const sameUniversity =
          Boolean(currentProfile.universityId) &&
          peer.universityId === currentProfile.universityId
        if (sameUniversity && peer.universityId) {
          const uniName = uniNameMap.get(peer.universityId) || 'the same university'
          reasons.push(`Both of you are studying at ${uniName}.`)
          weight += 4
        }

        if (
          currentProfile.destinationCountryId &&
          peer.destinationCountryId === currentProfile.destinationCountryId
        ) {
          if (!sameUniversity) {
            reasons.push('Same destination country.')
          }
          weight += 2
        }

        const sharedInterests = peer.interests.filter((interest) =>
          currentProfile.interests.includes(interest),
        )
        if (sharedInterests.length > 0) {
          reasons.push(`Shared interests: ${sharedInterests.slice(0, 3).join(', ')}.`)
          weight += sharedInterests.length * 2
        }

        const peerCourseWords = peer.course
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => w.length >= 3)
        const overlappingCourse = peerCourseWords.some((w) => myCourseWords.has(w))
        if (overlappingCourse) {
          reasons.push('Similar study area or degree program.')
          weight += 2
        }

        if (
          currentProfile.preferredLanguage &&
          peer.preferredLanguage === currentProfile.preferredLanguage
        ) {
          reasons.push(`Language compatibility: ${peer.preferredLanguage}.`)
          weight += 1
        }

        return {
          student: peer,
          reasons,
          sharedInterests,
          weight,
        }
      })
      .filter((entry) => entry.reasons.length > 0)
      .sort((a, b) => b.weight - a.weight)
      .map(({ student, reasons, sharedInterests }) => ({
        student,
        reasons,
        sharedInterests,
      }))
  },

  async getConnectionState(userId: string): Promise<{
    requests: ConnectionRequest[]
    connections: StudentConnection[]
  }> {
    if (isSupabaseConfigured && supabase) {
      const [reqRes, connRes] = await Promise.all([
        supabase
          .from('connection_requests')
          .select('*')
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order('created_at', { ascending: false }),
        supabase
          .from('student_connections')
          .select('*')
          .or(`user_a.eq.${userId},user_b.eq.${userId}`),
      ])

      if (reqRes.error) throw new Error(reqRes.error.message)
      if (connRes.error) throw new Error(connRes.error.message)

      const requests: ConnectionRequest[] = (reqRes.data ?? []).map((r) => ({
        id: r.id as string,
        senderId: r.sender_id as string,
        receiverId: r.receiver_id as string,
        status: r.status as ConnectionRequest['status'],
        message: (r.message as string) ?? '',
        createdAt: r.created_at as string,
        updatedAt: r.updated_at as string,
      }))

      const connections: StudentConnection[] = (connRes.data ?? []).map((c) => ({
        id: c.id as string,
        userA: c.user_a as string,
        userB: c.user_b as string,
        createdAt: c.created_at as string,
      }))

      return { requests, connections }
    }

    const requests = localStore
      .getConnectionRequests()
      .filter((r) => r.senderId === userId || r.receiverId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const connections = localStore
      .getConnections()
      .filter((c) => c.userA === userId || c.userB === userId)

    return { requests, connections }
  },

  async sendConnectionRequest(params: {
    senderId: string
    senderName: string
    receiverId: string
    message?: string
  }): Promise<ConnectionRequest> {
    if (params.senderId === params.receiverId) {
      throw new Error('You cannot send a connection request to yourself.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('connection_requests')
        .insert({
          sender_id: params.senderId,
          receiver_id: params.receiverId,
          status: 'pending',
          message: params.message?.trim() ?? '',
        })
        .select('*')
        .single()

      if (error) {
        if (error.code === '23505') {
          throw new Error('A pending connection request already exists with this student.')
        }
        throw new Error(error.message)
      }

      return {
        id: data.id as string,
        senderId: data.sender_id as string,
        receiverId: data.receiver_id as string,
        status: data.status as ConnectionRequest['status'],
        message: (data.message as string) ?? '',
        createdAt: data.created_at as string,
        updatedAt: data.updated_at as string,
      }
    }

    if (areBlockedLocally(params.senderId, params.receiverId)) {
      throw new Error('You cannot connect with a blocked user.')
    }
    if (areConnectedLocally(params.senderId, params.receiverId)) {
      throw new Error('You are already connected with this student.')
    }

    const existing = localStore.getConnectionRequests()
    const duplicatePending = existing.some(
      (r) =>
        r.status === 'pending' &&
        ((r.senderId === params.senderId && r.receiverId === params.receiverId) ||
          (r.senderId === params.receiverId && r.receiverId === params.senderId)),
    )
    if (duplicatePending) {
      throw new Error('A pending connection request already exists with this student.')
    }

    const now = new Date().toISOString()
    const created: ConnectionRequest = {
      id: crypto.randomUUID(),
      senderId: params.senderId,
      receiverId: params.receiverId,
      status: 'pending',
      message: params.message?.trim() ?? '',
      createdAt: now,
      updatedAt: now,
    }
    localStore.saveConnectionRequests([created, ...existing])

    await notificationService.createLocalOrOwnNotification({
      userId: params.receiverId,
      type: 'community',
      title: 'New connection request',
      message: `${params.senderName.split(' ')[0] || 'A student'} sent you a buddy connection request.`,
      actionUrl: '/community',
      dedupKey: `conn_req:${created.id}`,
    })

    return created
  },

  async respondToConnectionRequest(params: {
    requestId: string
    responderId: string
    responderName: string
    decision: 'accepted' | 'rejected'
  }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('connection_requests')
        .update({ status: params.decision })
        .eq('id', params.requestId)
        .eq('receiver_id', params.responderId)
      if (error) throw new Error(error.message)
      return
    }

    const requests = localStore.getConnectionRequests()
    const target = requests.find((r) => r.id === params.requestId)
    if (!target || target.receiverId !== params.responderId) {
      throw new Error('Connection request not found.')
    }
    if (target.status !== 'pending') {
      throw new Error('This request has already been processed.')
    }

    const updatedRequests = requests.map((r) =>
      r.id === params.requestId
        ? { ...r, status: params.decision, updatedAt: new Date().toISOString() }
        : r,
    )
    localStore.saveConnectionRequests(updatedRequests)

    if (params.decision === 'accepted') {
      const [userA, userB] =
        target.senderId < target.receiverId
          ? [target.senderId, target.receiverId]
          : [target.receiverId, target.senderId]

      const connections = localStore.getConnections()
      if (!connections.some((c) => c.userA === userA && c.userB === userB)) {
        localStore.saveConnections([
          {
            id: crypto.randomUUID(),
            userA,
            userB,
            createdAt: new Date().toISOString(),
          },
          ...connections,
        ])
      }

      await notificationService.createLocalOrOwnNotification({
        userId: target.senderId,
        type: 'community',
        title: 'Connection request accepted',
        message: `${params.responderName.split(' ')[0] || 'Your peer'} accepted your connection request.`,
        actionUrl: '/community',
        dedupKey: `conn_acc:${target.id}`,
      })
    }
  },

  async cancelConnectionRequest(requestId: string, senderId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('connection_requests')
        .update({ status: 'cancelled' })
        .eq('id', requestId)
        .eq('sender_id', senderId)
      if (error) throw new Error(error.message)
      return
    }

    const requests = localStore.getConnectionRequests()
    localStore.saveConnectionRequests(
      requests.map((r) =>
        r.id === requestId && r.senderId === senderId
          ? { ...r, status: 'cancelled', updatedAt: new Date().toISOString() }
          : r,
      ),
    )
  },

  async removeConnection(connectionId: string, userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('student_connections')
        .delete()
        .eq('id', connectionId)
        .or(`user_a.eq.${userId},user_b.eq.${userId}`)
      if (error) throw new Error(error.message)
      return
    }

    const connections = localStore.getConnections()
    localStore.saveConnections(
      connections.filter(
        (c) => !(c.id === connectionId && (c.userA === userId || c.userB === userId)),
      ),
    )
  },

  async getCommunitiesData(currentUserId: string): Promise<{
    communities: CommunityGroup[]
    members: CommunityMember[]
    posts: CommunityPost[]
    comments: CommunityComment[]
  }> {
    if (isSupabaseConfigured && supabase) {
      const [commRes, memRes, postRes, commtRes] = await Promise.all([
        supabase.from('communities').select('*').order('name', { ascending: true }),
        supabase.from('community_members').select('*'),
        supabase.from('community_posts').select('*').order('created_at', { ascending: false }),
        supabase.from('community_comments').select('*').order('created_at', { ascending: true }),
      ])
      if (commRes.error) throw new Error(commRes.error.message)
      if (memRes.error) throw new Error(memRes.error.message)
      if (postRes.error) throw new Error(postRes.error.message)
      if (commtRes.error) throw new Error(commtRes.error.message)

      const likeRes = await supabase.from('community_likes').select('post_id, user_id')
      if (likeRes.error) throw new Error(likeRes.error.message)

      const likesByPost = new Map<string, string[]>()
      for (const row of likeRes.data ?? []) {
        const list = likesByPost.get(row.post_id as string) ?? []
        list.push(row.user_id as string)
        likesByPost.set(row.post_id as string, list)
      }

      const memberRows = memRes.data ?? []
      const postRows = postRes.data ?? []
      const commentRows = commtRes.data ?? []

      const displayMap = await resolvePublicDisplayMap(
        [
          ...memberRows.map((m) => m.user_id as string),
          ...postRows.map((p) => p.author_id as string),
          ...commentRows.map((cm) => cm.author_id as string),
        ],
        currentUserId,
      )

      const communities: CommunityGroup[] = (commRes.data ?? []).map((c) => ({
        id: c.id as string,
        slug: c.slug as string,
        name: c.name as string,
        description: c.description as string,
        category: c.category as string,
        countryId: (c.country_id as string | null) ?? null,
        universityId: (c.university_id as string | null) ?? null,
        isPrivate: Boolean(c.is_private),
        isDemoContent: Boolean(c.is_demo_content),
        createdBy: (c.created_by as string | null) ?? null,
        createdAt: c.created_at as string,
      }))

      const members: CommunityMember[] = memberRows.map((m) => {
        const resolved = displayMap.get(m.user_id as string)
        return {
          id: m.id as string,
          communityId: m.community_id as string,
          userId: m.user_id as string,
          displayName: resolved?.fullName || 'Community Member',
          avatarUrl: resolved?.avatarUrl ?? null,
          role: m.role as 'member' | 'moderator',
          joinedAt: m.joined_at as string,
        }
      })

      const posts: CommunityPost[] = postRows.map((p) => {
        const resolved = displayMap.get(p.author_id as string)
        return {
          id: p.id as string,
          communityId: p.community_id as string,
          authorId: p.author_id as string,
          authorName: resolved?.fullName || 'Community Member',
          authorAvatarUrl: resolved?.avatarUrl ?? null,
          title: p.title as string,
          content: p.content as string,
          likeUserIds: likesByPost.get(p.id as string) ?? [],
          isHidden: Boolean(p.is_hidden),
          isDemoContent: Boolean(p.is_demo_content),
          createdAt: p.created_at as string,
        }
      })

      const comments: CommunityComment[] = commentRows.map((cm) => {
        const resolved = displayMap.get(cm.author_id as string)
        return {
          id: cm.id as string,
          postId: cm.post_id as string,
          authorId: cm.author_id as string,
          authorName: resolved?.fullName || 'Community Member',
          authorAvatarUrl: resolved?.avatarUrl ?? null,
          content: cm.content as string,
          isHidden: Boolean(cm.is_hidden),
          createdAt: cm.created_at as string,
        }
      })

      return { communities, members, posts, comments }
    }

    const communities = localStore.getCommunities(SEED_COMMUNITIES)
    const members = localStore.getCommunityMembers(DEFAULT_SEED_MEMBERS)
    const allPosts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
    const allComments = localStore.getCommunityComments(SEED_COMMUNITY_COMMENTS)

    // Filter out hidden content and content from blocked users
    const memberSet = new Set(
      members.filter((m) => m.userId === currentUserId).map((m) => m.communityId),
    )
    const privateCommunityIds = new Set(
      communities.filter((c) => c.isPrivate).map((c) => c.id),
    )

    const posts = allPosts.filter((post) => {
      if (post.isHidden) return false
      if (areBlockedLocally(currentUserId, post.authorId)) return false
      if (privateCommunityIds.has(post.communityId) && !memberSet.has(post.communityId)) {
        return false
      }
      return true
    })

    const visiblePostIds = new Set(posts.map((p) => p.id))
    const comments = allComments.filter(
      (c) =>
        !c.isHidden &&
        visiblePostIds.has(c.postId) &&
        !areBlockedLocally(currentUserId, c.authorId),
    )

    return { communities, members, posts, comments }
  },

  async joinCommunity(params: {
    communityId: string
    userId: string
    displayName: string
    avatarUrl: string | null
  }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('community_members').insert({
        community_id: params.communityId,
        user_id: params.userId,
        role: 'member',
      })
      if (error && error.code !== '23505') throw new Error(error.message)
      return
    }

    const members = localStore.getCommunityMembers(DEFAULT_SEED_MEMBERS)
    if (
      members.some(
        (m) => m.communityId === params.communityId && m.userId === params.userId,
      )
    ) {
      return
    }
    localStore.saveCommunityMembers([
      ...members,
      {
        id: crypto.randomUUID(),
        communityId: params.communityId,
        userId: params.userId,
        displayName: params.displayName,
        avatarUrl: params.avatarUrl,
        role: 'member',
        joinedAt: new Date().toISOString(),
      },
    ])
  },

  async leaveCommunity(communityId: string, userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('community_members')
        .delete()
        .eq('community_id', communityId)
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
      return
    }

    const members = localStore.getCommunityMembers(DEFAULT_SEED_MEMBERS)
    localStore.saveCommunityMembers(
      members.filter((m) => !(m.communityId === communityId && m.userId === userId)),
    )
  },

  async createPost(params: {
    communityId: string
    authorId: string
    authorName: string
    authorAvatarUrl: string | null
    title: string
    content: string
  }): Promise<CommunityPost> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          community_id: params.communityId,
          author_id: params.authorId,
          title: params.title.trim(),
          content: params.content.trim(),
        })
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return {
        id: data.id as string,
        communityId: data.community_id as string,
        authorId: data.author_id as string,
        authorName: params.authorName,
        authorAvatarUrl: params.authorAvatarUrl,
        title: data.title as string,
        content: data.content as string,
        likeUserIds: [],
        isHidden: false,
        isDemoContent: false,
        createdAt: data.created_at as string,
      }
    }

    const communities = localStore.getCommunities(SEED_COMMUNITIES)
    const targetCommunity = communities.find((c) => c.id === params.communityId)
    if (!targetCommunity) throw new Error('Community not found.')

    const members = localStore.getCommunityMembers(DEFAULT_SEED_MEMBERS)
    const isMember = members.some(
      (m) => m.communityId === params.communityId && m.userId === params.authorId,
    )
    if (targetCommunity.isPrivate && !isMember) {
      throw new Error('Only members can post in a private community.')
    }

    const posts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
    const created: CommunityPost = {
      id: crypto.randomUUID(),
      communityId: params.communityId,
      authorId: params.authorId,
      authorName: params.authorName,
      authorAvatarUrl: params.authorAvatarUrl,
      title: params.title.trim(),
      content: params.content.trim(),
      likeUserIds: [],
      isHidden: false,
      isDemoContent: false,
      createdAt: new Date().toISOString(),
    }
    localStore.saveCommunityPosts([created, ...posts])
    return created
  },

  async togglePostLike(postId: string, userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { data: existing } = await supabase
        .from('community_likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle()

      if (existing) {
        const { error } = await supabase.from('community_likes').delete().eq('id', existing.id)
        if (error) throw new Error(error.message)
      } else {
        const { error } = await supabase
          .from('community_likes')
          .insert({ post_id: postId, user_id: userId })
        if (error) throw new Error(error.message)
      }
      return
    }

    const posts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
    localStore.saveCommunityPosts(
      posts.map((p) => {
        if (p.id !== postId) return p
        const liked = p.likeUserIds.includes(userId)
        return {
          ...p,
          likeUserIds: liked
            ? p.likeUserIds.filter((id) => id !== userId)
            : [...p.likeUserIds, userId],
        }
      }),
    )
  },

  async addComment(params: {
    postId: string
    authorId: string
    authorName: string
    authorAvatarUrl: string | null
    content: string
  }): Promise<CommunityComment> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('community_comments')
        .insert({
          post_id: params.postId,
          author_id: params.authorId,
          content: params.content.trim(),
        })
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return {
        id: data.id as string,
        postId: data.post_id as string,
        authorId: data.author_id as string,
        authorName: params.authorName,
        authorAvatarUrl: params.authorAvatarUrl,
        content: data.content as string,
        isHidden: false,
        createdAt: data.created_at as string,
      }
    }

    const posts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
    const post = posts.find((p) => p.id === params.postId)
    if (!post) throw new Error('Post not found.')

    const communities = localStore.getCommunities(SEED_COMMUNITIES)
    const community = communities.find((c) => c.id === post.communityId)
    if (community?.isPrivate) {
      const members = localStore.getCommunityMembers(DEFAULT_SEED_MEMBERS)
      const isMember = members.some(
        (m) => m.communityId === community.id && m.userId === params.authorId,
      )
      if (!isMember) {
        throw new Error('Only members can comment in a private community.')
      }
    }

    const comments = localStore.getCommunityComments(SEED_COMMUNITY_COMMENTS)
    const created: CommunityComment = {
      id: crypto.randomUUID(),
      postId: params.postId,
      authorId: params.authorId,
      authorName: params.authorName,
      authorAvatarUrl: params.authorAvatarUrl,
      content: params.content.trim(),
      isHidden: false,
      createdAt: new Date().toISOString(),
    }
    localStore.saveCommunityComments([...comments, created])

    if (post.authorId !== params.authorId) {
      await notificationService.createLocalOrOwnNotification({
        userId: post.authorId,
        type: 'community',
        title: 'New reply to your post',
        message: `${params.authorName.split(' ')[0] || 'A peer'} commented on "${post.title}".`,
        actionUrl: '/community',
        dedupKey: `comment:${created.id}`,
      })
    }

    return created
  },

  async getEventsData(currentUserId?: string): Promise<{
    events: CampusEvent[]
    registrations: EventRegistration[]
  }> {
    if (isSupabaseConfigured && supabase) {
      const [evRes, regRes] = await Promise.all([
        supabase.from('events').select('*').order('starts_at', { ascending: true }),
        supabase.from('event_registrations').select('*').eq('status', 'registered'),
      ])
      if (evRes.error) throw new Error(evRes.error.message)
      if (regRes.error) throw new Error(regRes.error.message)

      const regRows = regRes.data ?? []
      const displayMap = await resolvePublicDisplayMap(
        regRows.map((r) => r.user_id as string),
        currentUserId,
      )

      const events: CampusEvent[] = (evRes.data ?? []).map((e) => ({
        id: e.id as string,
        slug: e.slug as string,
        title: e.title as string,
        description: e.description as string,
        category: e.category as string,
        countryId: (e.country_id as string | null) ?? null,
        universityId: (e.university_id as string | null) ?? null,
        location: e.location as string,
        startsAt: e.starts_at as string,
        endsAt: e.ends_at as string,
        capacity: Number(e.capacity ?? 100),
        isDemoContent: Boolean(e.is_demo_content),
      }))

      const registrations: EventRegistration[] = regRows.map((r) => ({
        id: r.id as string,
        eventId: r.event_id as string,
        userId: r.user_id as string,
        displayName: displayMap.get(r.user_id as string)?.fullName || 'Attendee',
        isPublicAttendee: true,
        status: r.status as 'registered' | 'cancelled',
        createdAt: r.created_at as string,
      }))

      return { events, registrations }
    }

    const registrations = localStore
      .getEventRegistrations()
      .filter((r) => r.status === 'registered')
    return { events: SEED_EVENTS, registrations }
  },

  async registerForEvent(params: {
    event: CampusEvent
    userId: string
    displayName: string
    isPublicAttendee: boolean
  }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('event_registrations').upsert(
        {
          event_id: params.event.id,
          user_id: params.userId,
          status: 'registered',
        },
        { onConflict: 'event_id,user_id' },
      )
      if (error) throw new Error(error.message)
      return
    }

    const regs = localStore.getEventRegistrations()
    const existing = regs.find(
      (r) => r.eventId === params.event.id && r.userId === params.userId,
    )
    const now = new Date().toISOString()

    if (existing) {
      localStore.saveEventRegistrations(
        regs.map((r) =>
          r.id === existing.id
            ? {
                ...r,
                status: 'registered',
                displayName: params.displayName,
                isPublicAttendee: params.isPublicAttendee,
              }
            : r,
        ),
      )
    } else {
      localStore.saveEventRegistrations([
        ...regs,
        {
          id: crypto.randomUUID(),
          eventId: params.event.id,
          userId: params.userId,
          displayName: params.displayName,
          isPublicAttendee: params.isPublicAttendee,
          status: 'registered',
          createdAt: now,
        },
      ])
    }

    await notificationService.createLocalOrOwnNotification({
      userId: params.userId,
      type: 'community',
      title: 'Event registration confirmed',
      message: `You are registered for "${params.event.title}".`,
      actionUrl: '/community',
      dedupKey: `event_reg:${params.event.id}:${params.userId}`,
    })
  },

  async cancelEventRegistration(eventId: string, userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('event_registrations')
        .update({ status: 'cancelled' })
        .eq('event_id', eventId)
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
      return
    }

    const regs = localStore.getEventRegistrations()
    localStore.saveEventRegistrations(
      regs.map((r) =>
        r.eventId === eventId && r.userId === userId ? { ...r, status: 'cancelled' } : r,
      ),
    )
  },

  async getBlockedUsers(userId: string): Promise<BlockedUserRecord[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('blocked_users')
        .select('*')
        .eq('blocker_id', userId)
      if (error) throw new Error(error.message)
      return (data ?? []).map((b) => ({
        id: b.id as string,
        blockerId: b.blocker_id as string,
        blockedId: b.blocked_id as string,
        reason: (b.reason as string) ?? '',
        createdAt: b.created_at as string,
      }))
    }

    return localStore.getBlockedUsers().filter((b) => b.blockerId === userId)
  },

  async blockUser(params: {
    blockerId: string
    blockedId: string
    reason?: string
  }): Promise<void> {
    if (params.blockerId === params.blockedId) {
      throw new Error('You cannot block yourself.')
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('blocked_users').insert({
        blocker_id: params.blockerId,
        blocked_id: params.blockedId,
        reason: params.reason?.trim() ?? '',
      })
      if (error && error.code !== '23505') throw new Error(error.message)
      return
    }

    const blocks = localStore.getBlockedUsers()
    if (
      !blocks.some(
        (b) => b.blockerId === params.blockerId && b.blockedId === params.blockedId,
      )
    ) {
      localStore.saveBlockedUsers([
        {
          id: crypto.randomUUID(),
          blockerId: params.blockerId,
          blockedId: params.blockedId,
          reason: params.reason?.trim() ?? '',
          createdAt: new Date().toISOString(),
        },
        ...blocks,
      ])
    }

    // Cancel any pending requests & remove existing connections between blocked users
    const requests = localStore.getConnectionRequests().map((r) => {
      if (
        r.status === 'pending' &&
        ((r.senderId === params.blockerId && r.receiverId === params.blockedId) ||
          (r.senderId === params.blockedId && r.receiverId === params.blockerId))
      ) {
        return { ...r, status: 'cancelled' as const }
      }
      return r
    })
    localStore.saveConnectionRequests(requests)

    const [low, high] =
      params.blockerId < params.blockedId
        ? [params.blockerId, params.blockedId]
        : [params.blockedId, params.blockerId]
    localStore.saveConnections(
      localStore.getConnections().filter((c) => !(c.userA === low && c.userB === high)),
    )
  },

  async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('blocked_users')
        .delete()
        .eq('blocker_id', blockerId)
        .eq('blocked_id', blockedId)
      if (error) throw new Error(error.message)
      return
    }

    localStore.saveBlockedUsers(
      localStore
        .getBlockedUsers()
        .filter((b) => !(b.blockerId === blockerId && b.blockedId === blockedId)),
    )
  },

  async submitReport(params: {
    reporterId: string
    targetType: ReportTargetType
    targetId: string
    reason: string
    details?: string
  }): Promise<ContentReport> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('community_reports')
        .insert({
          reporter_id: params.reporterId,
          target_type: params.targetType,
          target_id: params.targetId,
          reason: params.reason,
          details: params.details?.trim() ?? '',
        })
        .select('*')
        .single()
      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already reported this item.')
        }
        throw new Error(error.message)
      }
      return {
        id: data.id as string,
        reporterId: data.reporter_id as string,
        targetType: data.target_type as ReportTargetType,
        targetId: data.target_id as string,
        reason: data.reason as string,
        details: (data.details as string) ?? '',
        status: data.status as ContentReport['status'],
        createdAt: data.created_at as string,
      }
    }

    const existing = localStore.getReports()
    if (
      existing.some(
        (r) =>
          r.reporterId === params.reporterId &&
          r.targetType === params.targetType &&
          r.targetId === params.targetId,
      )
    ) {
      throw new Error('You have already reported this item.')
    }

    const created: ContentReport = {
      id: crypto.randomUUID(),
      reporterId: params.reporterId,
      targetType: params.targetType,
      targetId: params.targetId,
      reason: params.reason,
      details: params.details?.trim() ?? '',
      status: 'open',
      createdAt: new Date().toISOString(),
    }
    localStore.saveReports([created, ...existing])
    return created
  },

  async getOwnReports(userId: string): Promise<ContentReport[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('community_reports')
        .select('*')
        .eq('reporter_id', userId)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []).map((r) => ({
        id: r.id as string,
        reporterId: r.reporter_id as string,
        targetType: r.target_type as ReportTargetType,
        targetId: r.target_id as string,
        reason: r.reason as string,
        details: (r.details as string) ?? '',
        status: r.status as ContentReport['status'],
        createdAt: r.created_at as string,
      }))
    }

    return localStore.getReports().filter((r) => r.reporterId === userId)
  },
}

