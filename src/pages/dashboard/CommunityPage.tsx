import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  CalendarDays,
  Check,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Avatar, EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { CommunityFeedPanel } from '@/components/community/CommunityFeedPanel'
import { ReportModal } from '@/components/community/ReportModal'
import { StudentProfileModal } from '@/components/community/StudentProfileModal'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { INTEREST_OPTIONS } from '@/lib/constants'
import { SEED_PEER_STUDENTS } from '@/lib/phase3Seed'
import { isSupabaseConfigured } from '@/lib/supabase'
import { communityService } from '@/services/communityService'
import type {
  BlockedUserRecord,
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
} from '@/types'
import { cn } from '@/utils/cn'
import type {
  CommunityCommentFormValues,
  CommunityPostFormValues,
  ContentReportFormValues,
} from '@/utils/validation'

type CommunityTab = 'discover' | 'connections' | 'communities' | 'events' | 'safety'

const PAGE_SIZE = 6

export function CommunityPage() {
  const { user, profile, countries, universities } = useAuth()
  const [activeTab, setActiveTab] = useState<CommunityTab>('discover')

  // Discovery Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [homeCountryFilter, setHomeCountryFilter] = useState('all')
  const [destinationFilter, setDestinationFilter] = useState('all')
  const [universityFilter, setUniversityFilter] = useState('all')
  const [interestFilter, setInterestFilter] = useState('all')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Domain State
  const [peers, setPeers] = useState<DiscoverableStudent[]>([])
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [connections, setConnections] = useState<StudentConnection[]>([])
  const [communities, setCommunities] = useState<CommunityGroup[]>([])
  const [members, setMembers] = useState<CommunityMember[]>([])
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [registrations, setRegistrations] = useState<EventRegistration[]>([])
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([])
  const [reports, setReports] = useState<ContentReport[]>([])

  // Interactive Selection & Feedback
  const [selectedStudent, setSelectedStudent] = useState<DiscoverableStudent | null>(null)
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType
    id: string
    label: string
  } | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const loadAll = useCallback(async () => {
    if (!user || !profile) return
    setIsLoading(true)
    setError(null)
    try {
      const [
        discoverable,
        connState,
        commData,
        eventsData,
        blocks,
        ownReports,
      ] = await Promise.all([
        communityService.getDiscoverableStudents(profile),
        communityService.getConnectionState(user.id),
        communityService.getCommunitiesData(user.id),
        communityService.getEventsData(user.id),
        communityService.getBlockedUsers(user.id),
        communityService.getOwnReports(user.id),
      ])

      setPeers(discoverable)
      setRequests(connState.requests)
      setConnections(connState.connections)
      setCommunities(commData.communities)
      setMembers(commData.members)
      setPosts(commData.posts)
      setComments(commData.comments)
      setEvents(eventsData.events)
      setRegistrations(eventsData.registrations)
      setBlockedUsers(blocks)
      setReports(ownReports)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Community Connect.')
    } finally {
      setIsLoading(false)
    }
  }, [user, profile])

  useEffect(() => {
    let active = true
    async function init() {
      if (!user || !profile) return
      try {
        const [
          discoverable,
          connState,
          commData,
          eventsData,
          blocks,
          ownReports,
        ] = await Promise.all([
          communityService.getDiscoverableStudents(profile),
          communityService.getConnectionState(user.id),
          communityService.getCommunitiesData(user.id),
          communityService.getEventsData(user.id),
          communityService.getBlockedUsers(user.id),
          communityService.getOwnReports(user.id),
        ])
        if (!active) return
        setPeers(discoverable)
        setRequests(connState.requests)
        setConnections(connState.connections)
        setCommunities(commData.communities)
        setMembers(commData.members)
        setPosts(commData.posts)
        setComments(commData.comments)
        setEvents(eventsData.events)
        setRegistrations(eventsData.registrations)
        setBlockedUsers(blocks)
        setReports(ownReports)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load Community Connect.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [user, profile])

  const getCountryName = useCallback(
    (id: string | null) => countries.find((c) => c.id === id)?.name ?? null,
    [countries],
  )

  const getUniversityName = useCallback(
    (id: string | null, custom?: string) =>
      universities.find((u) => u.id === id)?.name || custom || null,
    [universities],
  )

  const buddyMatches = useMemo(() => {
    if (!profile) return []
    return communityService.computeBuddyMatches(profile, peers, universities).slice(0, 4)
  }, [profile, peers, universities])

  const filteredPeers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return peers.filter((peer) => {
      const homeName = (getCountryName(peer.homeCountryId) ?? '').toLowerCase()
      const destName = (getCountryName(peer.destinationCountryId) ?? '').toLowerCase()
      const uniName = (getUniversityName(peer.universityId, peer.customUniversityName) ?? '').toLowerCase()

      const matchesHome = homeCountryFilter === 'all' || peer.homeCountryId === homeCountryFilter
      const matchesDest =
        destinationFilter === 'all' || peer.destinationCountryId === destinationFilter
      const matchesUni = universityFilter === 'all' || peer.universityId === universityFilter
      const matchesInterest =
        interestFilter === 'all' || peer.interests.includes(interestFilter)
      const matchesSearch =
        !q ||
        peer.fullName.toLowerCase().includes(q) ||
        peer.course.toLowerCase().includes(q) ||
        homeName.includes(q) ||
        destName.includes(q) ||
        uniName.includes(q) ||
        peer.interests.some((i) => i.toLowerCase().includes(q))

      return matchesHome && matchesDest && matchesUni && matchesInterest && matchesSearch
    })
  }, [
    peers,
    searchQuery,
    homeCountryFilter,
    destinationFilter,
    universityFilter,
    interestFilter,
    getCountryName,
    getUniversityName,
  ])

  const getPeerConnectionStatus = (
    peerId: string,
  ): {
    state: 'none' | 'pending_outgoing' | 'pending_incoming' | 'connected'
    requestId?: string
    connectionId?: string
  } => {
    if (!user) return { state: 'none' }
    const conn = connections.find(
      (c) =>
        (c.userA === user.id && c.userB === peerId) ||
        (c.userB === user.id && c.userA === peerId),
    )
    if (conn) return { state: 'connected', connectionId: conn.id }

    const outgoing = requests.find(
      (r) => r.status === 'pending' && r.senderId === user.id && r.receiverId === peerId,
    )
    if (outgoing) return { state: 'pending_outgoing', requestId: outgoing.id }

    const incoming = requests.find(
      (r) => r.status === 'pending' && r.senderId === peerId && r.receiverId === user.id,
    )
    if (incoming) return { state: 'pending_incoming', requestId: incoming.id }

    return { state: 'none' }
  }

  const handleConnect = async (peer: DiscoverableStudent) => {
    if (!user || !profile) return
    setBusyId(peer.id)
    setError(null)
    setFeedback(null)
    try {
      await communityService.sendConnectionRequest({
        senderId: user.id,
        senderName: profile.fullName || user.fullName,
        receiverId: peer.id,
      })
      setFeedback(`Connection request sent to ${peer.firstName}.`)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send connection request.')
    } finally {
      setBusyId(null)
    }
  }

  const handleRespondRequest = async (
    requestId: string,
    decision: 'accepted' | 'rejected',
  ) => {
    if (!user || !profile) return
    setBusyId(requestId)
    setError(null)
    setFeedback(null)
    try {
      await communityService.respondToConnectionRequest({
        requestId,
        responderId: user.id,
        responderName: profile.fullName || user.fullName,
        decision,
      })
      setFeedback(
        decision === 'accepted'
          ? 'Connection accepted! You are now connected.'
          : 'Connection request declined.',
      )
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to respond to request.')
    } finally {
      setBusyId(null)
    }
  }

  const handleCancelRequest = async (requestId: string) => {
    if (!user) return
    setBusyId(requestId)
    setError(null)
    try {
      await communityService.cancelConnectionRequest(requestId, user.id)
      setFeedback('Outgoing connection request cancelled.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel request.')
    } finally {
      setBusyId(null)
    }
  }

  const handleRemoveConnection = async (connectionId: string) => {
    if (!user) return
    setBusyId(connectionId)
    setError(null)
    try {
      await communityService.removeConnection(connectionId, user.id)
      setFeedback('Connection removed.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove connection.')
    } finally {
      setBusyId(null)
    }
  }

  const handleBlockPeer = async (peer: DiscoverableStudent) => {
    if (!user) return
    setBusyId(peer.id)
    setError(null)
    try {
      await communityService.blockUser({
        blockerId: user.id,
        blockedId: peer.id,
        reason: 'Blocked via Community Connect',
      })
      setSelectedStudent(null)
      setFeedback(`${peer.firstName} has been blocked. Their profile and posts are now hidden.`)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to block user.')
    } finally {
      setBusyId(null)
    }
  }

  const handleUnblockUser = async (blockedId: string) => {
    if (!user) return
    setBusyId(blockedId)
    setError(null)
    try {
      await communityService.unblockUser(user.id, blockedId)
      setFeedback('User unblocked.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unblock user.')
    } finally {
      setBusyId(null)
    }
  }

  const handleJoinCommunity = async (communityId: string) => {
    if (!user || !profile) return
    setBusyId(communityId)
    setError(null)
    try {
      await communityService.joinCommunity({
        communityId,
        userId: user.id,
        displayName: profile.fullName || user.fullName,
        avatarUrl: profile.avatarUrl,
      })
      setFeedback('Joined community!')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join community.')
    } finally {
      setBusyId(null)
    }
  }

  const handleLeaveCommunity = async (communityId: string) => {
    if (!user) return
    setBusyId(communityId)
    setError(null)
    try {
      await communityService.leaveCommunity(communityId, user.id)
      setFeedback('Left community.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to leave community.')
    } finally {
      setBusyId(null)
    }
  }

  const handleCreatePost = async (communityId: string, values: CommunityPostFormValues) => {
    if (!user || !profile) return
    await communityService.createPost({
      communityId,
      authorId: user.id,
      authorName: profile.fullName || user.fullName,
      authorAvatarUrl: profile.avatarUrl,
      title: values.title,
      content: values.content,
    })
    setFeedback('Discussion post published!')
    await loadAll()
  }

  const handleToggleLike = async (postId: string) => {
    if (!user) return
    await communityService.togglePostLike(postId, user.id)
    await loadAll()
  }

  const handleAddComment = async (postId: string, values: CommunityCommentFormValues) => {
    if (!user || !profile) return
    await communityService.addComment({
      postId,
      authorId: user.id,
      authorName: profile.fullName || user.fullName,
      authorAvatarUrl: profile.avatarUrl,
      content: values.content,
    })
    await loadAll()
  }

  const handleToggleEventRegistration = async (event: CampusEvent, isRegistered: boolean) => {
    if (!user || !profile) return
    setBusyId(event.id)
    setError(null)
    try {
      if (isRegistered) {
        await communityService.cancelEventRegistration(event.id, user.id)
        setFeedback(`Cancelled registration for ${event.title}.`)
      } else {
        await communityService.registerForEvent({
          event,
          userId: user.id,
          displayName: profile.fullName || user.fullName,
          isPublicAttendee: profile.profileVisibility !== 'private',
        })
        setFeedback(`Registered for ${event.title}!`)
      }
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update event registration.')
    } finally {
      setBusyId(null)
    }
  }

  const handleSubmitReport = async (values: ContentReportFormValues) => {
    if (!user || !reportTarget) return
    await communityService.submitReport({
      reporterId: user.id,
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      reason: values.reason,
      details: values.details,
    })
    setFeedback('Confidential report submitted for moderation review.')
    await loadAll()
  }

  const findPeerName = (peerId: string) => {
    const match =
      peers.find((p) => p.id === peerId) ||
      (!isSupabaseConfigured ? SEED_PEER_STUDENTS.find((p) => p.id === peerId) : undefined)
    if (match?.fullName) return match.fullName

    const memberMatch = members.find((m) => m.userId === peerId)
    if (memberMatch?.displayName && memberMatch.displayName !== 'Community Member') {
      return memberMatch.displayName
    }

    const postMatch = posts.find((p) => p.authorId === peerId)
    if (postMatch?.authorName && postMatch.authorName !== 'Community Member') {
      return postMatch.authorName
    }

    const regMatch = registrations.find((r) => r.userId === peerId)
    if (regMatch?.displayName && regMatch.displayName !== 'Attendee') {
      return regMatch.displayName
    }

    return 'Student Peer'
  }

  const incomingRequests = requests.filter(
    (r) => r.status === 'pending' && r.receiverId === user?.id,
  )
  const outgoingRequests = requests.filter(
    (r) => r.status === 'pending' && r.senderId === user?.id,
  )

  const selectedCommunity = communities.find((c) => c.id === selectedCommunityId) || null
  const selectedModalStatus = selectedStudent
    ? getPeerConnectionStatus(selectedStudent.id)
    : { state: 'none' as const }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Hero Header */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="sand">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Community Connect
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Meet peers, find arrival buddies &amp; join campus circles
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Discover verified students across campuses, send buddy requests, participate in
                interest communities, and RSVP to campus welcome events — with privacy controls built
                in.
              </p>
            </div>
          </div>
        </section>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#202B38]/10 bg-white p-1.5">
          {[
            { id: 'discover' as const, label: `Discover & Buddies (${peers.length})` },
            {
              id: 'connections' as const,
              label: `Connections (${connections.length}) · Pending (${incomingRequests.length + outgoingRequests.length})`,
            },
            { id: 'communities' as const, label: `Communities (${communities.length})` },
            { id: 'events' as const, label: `Events (${events.length})` },
            { id: 'safety' as const, label: `Safety & Blocked (${blockedUsers.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id)
                setSelectedCommunityId(null)
              }}
              className={cn(
                'rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                activeTab === tab.id
                  ? 'bg-[#202B38] text-white'
                  : 'text-[#202B38]/75 hover:bg-[#F7F5F0]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <LoadingState label="Loading Community Connect..." />
        ) : activeTab === 'discover' ? (
          <div className="space-y-8">
            {/* Recommended Buddies */}
            {buddyMatches.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#202B38]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-[#202B38]">
                    Recommended Arrival Buddies
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {buddyMatches.map((match) => {
                    const status = getPeerConnectionStatus(match.student.id)
                    return (
                      <Card key={match.student.id}>
                        <CardContent className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={match.student.avatarUrl}
                                name={match.student.fullName}
                                size="md"
                              />
                              <div>
                                <p className="font-serif text-lg font-semibold text-[#202B38]">
                                  {match.student.firstName}
                                </p>
                                <p className="text-xs text-[#202B38]/70">
                                  {getUniversityName(
                                    match.student.universityId,
                                    match.student.customUniversityName,
                                  ) || getCountryName(match.student.destinationCountryId)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedStudent(match.student)}
                            >
                              View Profile
                            </Button>
                          </div>

                          <ul className="space-y-1 rounded-xl bg-[#A7B8A0]/15 p-3 text-xs text-[#202B38]/85">
                            {match.reasons.map((reason) => (
                              <li key={reason}>• {reason}</li>
                            ))}
                          </ul>

                          <div className="flex items-center justify-end gap-2">
                            {status.state === 'connected' ? (
                              <Badge variant="sage">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                Connected
                              </Badge>
                            ) : status.state === 'pending_outgoing' ? (
                              <Badge variant="sand">Request Pending</Badge>
                            ) : status.state === 'pending_incoming' && status.requestId ? (
                              <Button
                                size="sm"
                                isLoading={busyId === status.requestId}
                                onClick={() => handleRespondRequest(status.requestId!, 'accepted')}
                              >
                                Accept Request
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                isLoading={busyId === match.student.id}
                                onClick={() => handleConnect(match.student)}
                              >
                                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                Connect
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Discovery Search & Filters */}
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#202B38]/10 bg-white p-4 space-y-3">
                <div className="grid gap-3 md:grid-cols-5">
                  <div className="relative md:col-span-2">
                    <label htmlFor="peer-search" className="sr-only">
                      Search students
                    </label>
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                      aria-hidden="true"
                    />
                    <input
                      id="peer-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value)
                        setVisibleCount(PAGE_SIZE)
                      }}
                      placeholder="Search by name, Nigeria, India, LPU, tech..."
                      className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] focus:border-[#202B38] focus:outline-none"
                    />
                  </div>

                  <Select
                    aria-label="Filter by home country"
                    value={homeCountryFilter}
                    onChange={(e) => setHomeCountryFilter(e.target.value)}
                    options={[
                      { value: 'all', label: 'All Home Countries' },
                      ...countries.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />

                  <Select
                    aria-label="Filter by destination country"
                    value={destinationFilter}
                    onChange={(e) => setDestinationFilter(e.target.value)}
                    options={[
                      { value: 'all', label: 'All Destinations' },
                      ...countries.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />

                  <Select
                    aria-label="Filter by university"
                    value={universityFilter}
                    onChange={(e) => setUniversityFilter(e.target.value)}
                    options={[
                      { value: 'all', label: 'All Universities' },
                      ...universities.map((u) => ({ value: u.id, label: u.name })),
                    ]}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="w-full sm:w-64">
                    <Select
                      aria-label="Filter by interest"
                      value={interestFilter}
                      onChange={(e) => setInterestFilter(e.target.value)}
                      options={[
                        { value: 'all', label: 'All Interests' },
                        ...INTEREST_OPTIONS.map((i) => ({ value: i, label: i })),
                      ]}
                    />
                  </div>

                  <p className="text-xs text-[#202B38]/65">
                    Showing {Math.min(visibleCount, filteredPeers.length)} of {filteredPeers.length}{' '}
                    discoverable students (Demo + Local Peers)
                  </p>
                </div>
              </div>

              {filteredPeers.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No students match your filters"
                  description="Try broadening your country, university, or interest filters."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery('')
                        setHomeCountryFilter('all')
                        setDestinationFilter('all')
                        setUniversityFilter('all')
                        setInterestFilter('all')
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredPeers.slice(0, visibleCount).map((peer) => {
                      const status = getPeerConnectionStatus(peer.id)
                      const homeName = getCountryName(peer.homeCountryId)
                      const destName = getCountryName(peer.destinationCountryId)
                      const uniName = getUniversityName(
                        peer.universityId,
                        peer.customUniversityName,
                      )
                      return (
                        <Card key={peer.id} className="flex h-full flex-col justify-between">
                          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <Avatar src={peer.avatarUrl} name={peer.fullName} size="md" />
                                  <div className="min-w-0">
                                    <h3 className="truncate font-serif text-lg font-semibold text-[#202B38]">
                                      {peer.firstName}
                                    </h3>
                                    <p className="truncate text-xs text-[#202B38]/70">
                                      {peer.course || 'Student'}
                                    </p>
                                  </div>
                                </div>
                                {typeof peer.profileCompletionPercent === 'number' && (
                                  <Badge variant="ivory">
                                    {peer.profileCompletionPercent}% profile
                                  </Badge>
                                )}
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                {destName && (
                                  <Badge variant="sand">
                                    {homeName ? `${homeName} → ` : ''}
                                    {destName}
                                  </Badge>
                                )}
                                {uniName && <Badge variant="ivory">{uniName}</Badge>}
                              </div>

                              {peer.bio && (
                                <p className="line-clamp-3 text-xs leading-relaxed text-[#202B38]/75">
                                  {peer.bio}
                                </p>
                              )}

                              {peer.interests.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {peer.interests.slice(0, 3).map((tag) => (
                                    <Badge key={tag} variant="sage" className="text-[11px]">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-[#202B38]/8 pt-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedStudent(peer)}
                              >
                                Profile
                              </Button>

                              {status.state === 'connected' ? (
                                <Badge variant="sage">Connected</Badge>
                              ) : status.state === 'pending_outgoing' ? (
                                <Badge variant="sand">Pending</Badge>
                              ) : status.state === 'pending_incoming' && status.requestId ? (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    handleRespondRequest(status.requestId!, 'accepted')
                                  }
                                >
                                  Accept
                                </Button>
                              ) : peer.allowBuddyRequests ? (
                                <Button
                                  size="sm"
                                  isLoading={busyId === peer.id}
                                  onClick={() => handleConnect(peer)}
                                >
                                  Connect
                                </Button>
                              ) : (
                                <span className="text-[11px] text-[#202B38]/55">
                                  Requests paused
                                </span>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>

                  {visibleCount < filteredPeers.length && (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      >
                        Load More Students
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        ) : activeTab === 'connections' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Incoming */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Incoming Requests ({incomingRequests.length})
                </CardTitle>
                <CardDescription>Students who want to connect with you.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {incomingRequests.length === 0 ? (
                  <EmptyState
                    icon={<UserPlus className="h-5 w-5" />}
                    title="No incoming requests"
                    description="New buddy requests will appear here."
                  />
                ) : (
                  incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="space-y-2.5 rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-4"
                    >
                      <p className="font-semibold text-sm text-[#202B38]">
                        {findPeerName(req.senderId)}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          isLoading={busyId === req.id}
                          onClick={() => handleRespondRequest(req.id, 'accepted')}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={busyId === req.id}
                          onClick={() => handleRespondRequest(req.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Outgoing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Outgoing Requests ({outgoingRequests.length})
                </CardTitle>
                <CardDescription>Requests waiting for a peer response.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {outgoingRequests.length === 0 ? (
                  <EmptyState
                    icon={<UserPlus className="h-5 w-5" />}
                    title="No outgoing requests"
                    description="Connect with peers from the Discover tab."
                  />
                ) : (
                  outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#202B38]">
                          {findPeerName(req.receiverId)}
                        </p>
                        <p className="text-xs text-[#202B38]/65">Pending</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={busyId === req.id}
                        onClick={() => handleCancelRequest(req.id)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Accepted Connections */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Accepted Connections ({connections.length})
                </CardTitle>
                <CardDescription>Your connected student buddies.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {connections.length === 0 ? (
                  <EmptyState
                    icon={<UserCheck className="h-5 w-5" />}
                    title="No connections yet"
                    description="Accept an incoming request or connect with a student buddy."
                  />
                ) : (
                  connections.map((conn) => {
                    const peerId = conn.userA === user?.id ? conn.userB : conn.userA
                    return (
                      <div
                        key={conn.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#A7B8A0]/50 bg-[#A7B8A0]/15 p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#202B38]">
                            {findPeerName(peerId)}
                          </p>
                          <p className="text-xs text-[#202B38]/65">Connected buddy</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          isLoading={busyId === conn.id}
                          onClick={() => handleRemoveConnection(conn.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>
          </div>
        ) : activeTab === 'communities' ? (
          selectedCommunity ? (
            <CommunityFeedPanel
              community={selectedCommunity}
              currentUserId={user?.id || ''}
              members={members.filter((m) => m.communityId === selectedCommunity.id)}
              posts={posts.filter((p) => p.communityId === selectedCommunity.id)}
              comments={comments}
              isMember={members.some(
                (m) => m.communityId === selectedCommunity.id && m.userId === user?.id,
              )}
              isBusyMembership={busyId === selectedCommunity.id}
              onBack={() => setSelectedCommunityId(null)}
              onJoin={() => handleJoinCommunity(selectedCommunity.id)}
              onLeave={() => handleLeaveCommunity(selectedCommunity.id)}
              onCreatePost={(vals) => handleCreatePost(selectedCommunity.id, vals)}
              onToggleLike={handleToggleLike}
              onAddComment={handleAddComment}
              onReport={(type, id, label) => setReportTarget({ type, id, label })}
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {communities.map((comm) => {
                const commMembers = members.filter((m) => m.communityId === comm.id)
                const isMember = commMembers.some((m) => m.userId === user?.id)
                return (
                  <Card key={comm.id} className="flex h-full flex-col justify-between">
                    <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="sand">{comm.category}</Badge>
                          {comm.isPrivate && (
                            <Badge variant="navy">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Private
                            </Badge>
                          )}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#202B38]">
                          {comm.name}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#202B38]/75">
                          {comm.description}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-[#202B38]/8 pt-4">
                        <p className="text-xs font-medium text-[#202B38]/65">
                          {commMembers.length} member{commMembers.length === 1 ? '' : 's'}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedCommunityId(comm.id)}
                          >
                            Open Community
                          </Button>
                          {isMember ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              isLoading={busyId === comm.id}
                              onClick={() => handleLeaveCommunity(comm.id)}
                            >
                              Leave
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              isLoading={busyId === comm.id}
                              onClick={() => handleJoinCommunity(comm.id)}
                            >
                              Join
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )
        ) : activeTab === 'events' ? (
          <div className="space-y-4">
            <Alert variant="info">
              Sample Events Notice: Campus events listed below are illustrative demo events for
              student onboarding and orientation planning.
            </Alert>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => {
                const eventRegs = registrations.filter((r) => r.eventId === event.id)
                const isRegistered = eventRegs.some((r) => r.userId === user?.id)
                const publicAttendees = eventRegs.filter((r) => r.isPublicAttendee)

                return (
                  <Card key={event.id} className="flex h-full flex-col justify-between">
                    <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="sand">{event.category}</Badge>
                          <Badge variant="ivory">Sample Event</Badge>
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#202B38]">
                          {event.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#202B38]/75">
                          {event.description}
                        </p>
                        <div className="space-y-1 rounded-xl bg-[#F7F5F0]/70 p-3 text-xs text-[#202B38]/80">
                          <p className="inline-flex items-center gap-1.5 font-medium">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                            {new Date(event.startsAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                          <p>{event.location}</p>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-[#202B38]/8 pt-4">
                        <p className="text-xs text-[#202B38]/65">
                          {eventRegs.length} / {event.capacity} registered
                          {publicAttendees.length > 0 &&
                            ` · Visible attendees: ${publicAttendees
                              .slice(0, 3)
                              .map((a) => a.displayName.split(' ')[0])
                              .join(', ')}`}
                        </p>
                        <Button
                          variant={isRegistered ? 'outline' : 'primary'}
                          size="sm"
                          className="w-full"
                          isLoading={busyId === event.id}
                          onClick={() => handleToggleEventRegistration(event, isRegistered)}
                        >
                          {isRegistered ? 'Cancel Registration' : 'Register for Event'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        ) : (
          /* Safety & Blocked Users */
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Ban className="h-5 w-5" aria-hidden="true" />
                  Blocked Users ({blockedUsers.length})
                </CardTitle>
                <CardDescription>
                  Blocked users cannot send you requests, and their profiles and posts are hidden.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {blockedUsers.length === 0 ? (
                  <EmptyState
                    icon={<ShieldCheck className="h-5 w-5" />}
                    title="No blocked users"
                    description="You can block any peer from their profile card if needed."
                  />
                ) : (
                  blockedUsers.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#202B38]">
                          {findPeerName(block.blockedId)}
                        </p>
                        <p className="text-xs text-[#202B38]/65">
                          Blocked on{' '}
                          {new Date(block.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={busyId === block.blockedId}
                        onClick={() => handleUnblockUser(block.blockedId)}
                      >
                        Unblock
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  My Confidential Reports ({reports.length})
                </CardTitle>
                <CardDescription>
                  Reports are reviewed privately; your identity is never shown to reported users.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {reports.length === 0 ? (
                  <EmptyState
                    icon={<ShieldCheck className="h-5 w-5" />}
                    title="No reports filed"
                    description="If you spot spam or unsafe behavior on profiles, posts, or comments, use the Report action."
                  />
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-4 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="ivory">{rep.targetType}</Badge>
                        <Badge variant="sand">{rep.status}</Badge>
                      </div>
                      <p className="font-semibold text-[#202B38]">{rep.reason}</p>
                      {rep.details && <p className="text-[#202B38]/75">{rep.details}</p>}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <StudentProfileModal
        student={selectedStudent}
        homeCountryName={selectedStudent ? getCountryName(selectedStudent.homeCountryId) : null}
        destinationCountryName={
          selectedStudent ? getCountryName(selectedStudent.destinationCountryId) : null
        }
        universityName={
          selectedStudent
            ? getUniversityName(selectedStudent.universityId, selectedStudent.customUniversityName)
            : null
        }
        sharedInterests={
          selectedStudent && profile
            ? selectedStudent.interests.filter((i) => profile.interests.includes(i))
            : []
        }
        connectionState={selectedModalStatus.state}
        isBusy={
          Boolean(selectedStudent && busyId === selectedStudent.id) ||
          Boolean(selectedModalStatus.requestId && busyId === selectedModalStatus.requestId)
        }
        onConnect={() => selectedStudent && handleConnect(selectedStudent)}
        onCancelRequest={() =>
          selectedModalStatus.requestId && handleCancelRequest(selectedModalStatus.requestId)
        }
        onAcceptRequest={() =>
          selectedModalStatus.requestId &&
          handleRespondRequest(selectedModalStatus.requestId, 'accepted')
        }
        onReport={() =>
          selectedStudent &&
          setReportTarget({
            type: 'profile',
            id: selectedStudent.id,
            label: selectedStudent.fullName,
          })
        }
        onBlock={() => selectedStudent && handleBlockPeer(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
      />

      <ReportModal
        target={reportTarget}
        onSubmitReport={handleSubmitReport}
        onClose={() => setReportTarget(null)}
      />
    </DashboardShell>
  )
}
