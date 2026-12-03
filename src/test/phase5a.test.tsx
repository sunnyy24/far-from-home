import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StudentProfile } from '@/types'

type QueryResponse = { data: unknown; error: { message: string } | null }
type QueryRecord = {
  table: string
  action: 'select' | 'insert' | 'update'
  selectColumns?: string
  payload?: Record<string, unknown>
}

const {
  tableResponses,
  executedQueries,
  rpcCalls,
  createMockSupabase,
} = vi.hoisted(() => {
  const responses = new Map<string, QueryResponse>()
  const queries: QueryRecord[] = []
  const rpcs: Array<{ fn: string; args: Record<string, unknown> }> = []

  function makeBuilder(table: string) {
    let action: 'select' | 'insert' | 'update' = 'select'
    let selectColumns: string | undefined
    let payload: Record<string, unknown> | undefined
    let recorded = false

    const recordOnce = () => {
      if (recorded) return
      recorded = true
      queries.push({ table, action, selectColumns, payload })
    }

    const resolve = (): QueryResponse => {
      recordOnce()
      const key = `${table}:${action}`
      return responses.get(key) ?? responses.get(table) ?? { data: [], error: null }
    }

    const builder = {
      select(cols?: string) {
        if (action === 'select') {
          selectColumns = cols
        }
        return builder
      },
      insert(row: Record<string, unknown>) {
        action = 'insert'
        payload = row
        return builder
      },
      update(row: Record<string, unknown>) {
        action = 'update'
        payload = row
        return builder
      },
      eq() {
        return builder
      },
      in() {
        return builder
      },
      order() {
        return builder
      },
      limit() {
        return builder
      },
      single() {
        return Promise.resolve(resolve())
      },
      maybeSingle() {
        return Promise.resolve(resolve())
      },
      then<TResult1 = QueryResponse, TResult2 = never>(
        onfulfilled?: ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) {
        return Promise.resolve(resolve()).then(onfulfilled, onrejected)
      },
    }

    return builder
  }

  return {
    tableResponses: responses,
    executedQueries: queries,
    rpcCalls: rpcs,
    createMockSupabase: () => ({
      from: (table: string) => makeBuilder(table),
      rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => {
        rpcs.push({ fn, args })
        return { data: null, error: null }
      }),
    }),
  }
})

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: createMockSupabase(),
}))

import { adminService } from '@/services/adminService'
import { catalogService } from '@/services/catalogService'
import { communityService } from '@/services/communityService'
import { essentialsService } from '@/services/essentialsService'
import { languageService } from '@/services/languageService'
import { supportService } from '@/services/supportService'

const ADMIN_UUID = '11111111-1111-4111-8111-111111111111'
const COUNTRY_UUID = '22222222-2222-4222-8222-222222222222'
const USER_A_UUID = '33333333-3333-4333-8333-333333333333'
const USER_B_UUID = '44444444-4444-4444-8444-444444444444'

function makeAdminActor(): StudentProfile {
  return {
    id: ADMIN_UUID,
    email: 'admin@farfromhome.org',
    fullName: 'Adaora Admin',
    avatarUrl: null,
    homeCountryId: COUNTRY_UUID,
    destinationCountryId: COUNTRY_UUID,
    universityId: null,
    course: 'Platform Operations',
    preferredLanguage: 'English',
    dietaryPreferences: [],
    interests: [],
    bio: '',
    role: 'admin',
    accountStatus: 'active',
    onboardingCompleted: true,
    profileVisibility: 'private',
    showHomeCountry: false,
    showUniversity: false,
    allowBuddyRequests: false,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  }
}

describe('Phase 5A: Supabase Mode Integrity, Persistence, Display Names & UUID Safety', () => {
  beforeEach(() => {
    tableResponses.clear()
    executedQueries.length = 0
    rpcCalls.length = 0
  })

  it('never silently falls back to seed arrays and propagates database errors in Supabase mode', async () => {
    // Empty DB responses must return empty arrays, not SEED_* constants
    tableResponses.set('countries:select', { data: [], error: null })
    tableResponses.set('universities:select', { data: [], error: null })
    tableResponses.set('guides:select', { data: [], error: null })
    tableResponses.set('food_items:select', { data: [], error: null })
    tableResponses.set('cultural_guides:select', { data: [], error: null })
    tableResponses.set('language_phrases:select', { data: [], error: null })
    tableResponses.set('language_conversations:select', { data: [], error: null })
    tableResponses.set('support_faqs:select', { data: [], error: null })

    expect(await catalogService.getCountries()).toEqual([])
    expect(await catalogService.getUniversities()).toEqual([])
    expect(await essentialsService.getGuides()).toEqual([])
    expect(await essentialsService.getFoodItems()).toEqual([])
    expect(await essentialsService.getCulturalGuides()).toEqual([])
    expect(await languageService.getPhrases()).toEqual([])
    expect(await languageService.getConversations()).toEqual([])
    expect(await supportService.getFaqs()).toEqual([])

    // Errors must propagate instead of silently returning local demo content
    tableResponses.set('countries:select', {
      data: null,
      error: { message: 'connection refused' },
    })
    tableResponses.set('guides:select', {
      data: null,
      error: { message: 'guides query timeout' },
    })
    tableResponses.set('language_phrases:select', {
      data: null,
      error: { message: 'rls failure' },
    })
    tableResponses.set('support_faqs:select', {
      data: null,
      error: { message: 'faqs unavailable' },
    })

    await expect(catalogService.getCountries()).rejects.toThrow(/connection refused/i)
    await expect(essentialsService.getGuides()).rejects.toThrow(/guides query timeout/i)
    await expect(languageService.getPhrases()).rejects.toThrow(/rls failure/i)
    await expect(supportService.getFaqs()).rejects.toThrow(/faqs unavailable/i)
  })

  it('persists admin content, status changes, communities, and events in Supabase and logs audits', async () => {
    const admin = makeAdminActor()

    // Reject stale Local Preview non-UUID country IDs before hitting DB
    await expect(
      adminService.saveContentItem({
        actor: admin,
        item: {
          entityType: 'service_guide',
          title: 'Campus Banking Guide',
          summary: 'Step-by-step instructions.',
          countryId: 'country-in',
          language: 'English',
          category: 'banking',
          status: 'Draft',
          isVerified: false,
          verificationSource: '',
        },
      }),
    ).rejects.toThrow(/valid database UUID/i)

    // Require destination country UUID for food_items & cultural_guides (NOT NULL FK in Postgres)
    await expect(
      adminService.saveContentItem({
        actor: admin,
        item: {
          entityType: 'food_item',
          title: 'Campus Thali',
          summary: 'Fresh vegetarian platter.',
          countryId: null,
          language: 'English',
          category: 'campus_meals',
          status: 'Draft',
          isVerified: false,
          verificationSource: '',
        },
      }),
    ).rejects.toThrow(/destination country is required/i)

    const guideId = '55555555-5555-4555-8555-555555555555'
    tableResponses.set('guides:insert', {
      data: {
        id: guideId,
        module: 'essential_services',
        country_id: COUNTRY_UUID,
        category: 'banking',
        language: 'English',
        title: 'Opening a Student Bank Account',
        description: 'Official requirements checklist.',
        status: 'Draft',
        is_verified: false,
        verification_source: null,
        verified_at: null,
        last_updated_at: '2026-12-03T10:00:00Z',
      },
      error: null,
    })

    const savedGuide = await adminService.saveContentItem({
      actor: admin,
      item: {
        entityType: 'service_guide',
        title: 'Opening a Student Bank Account',
        summary: 'Official requirements checklist.',
        countryId: COUNTRY_UUID,
        language: 'English',
        category: 'banking',
        status: 'Draft',
        isVerified: false,
        verificationSource: '',
      },
    })

    expect(savedGuide.id).toBe(guideId)
    expect(savedGuide.status).toBe('Draft')
    expect(executedQueries.some((q) => q.table === 'guides' && q.action === 'insert')).toBe(true)
    expect(rpcCalls[0]?.fn).toBe('record_audit_log')

    // Publish status update persists to guides table
    tableResponses.set('guides:update', {
      data: {
        id: guideId,
        module: 'essential_services',
        country_id: COUNTRY_UUID,
        category: 'banking',
        language: 'English',
        title: 'Opening a Student Bank Account',
        description: 'Official requirements checklist.',
        status: 'Published',
        is_verified: false,
        verification_source: null,
        verified_at: null,
        last_updated_at: '2026-12-03T11:00:00Z',
      },
      error: null,
    })

    const published = await adminService.updateContentStatus({
      actor: admin,
      itemId: guideId,
      status: 'Published',
      entityType: 'service_guide',
    })
    expect(published.status).toBe('Published')
    expect(executedQueries.some((q) => q.table === 'guides' && q.action === 'update')).toBe(true)

    // Communities and Events persist to Supabase
    const communityId = '66666666-6666-4666-8666-666666666666'
    tableResponses.set('communities:insert', {
      data: {
        id: communityId,
        slug: 'african-scholars-lpu',
        name: 'African Scholars at LPU',
        description: 'Peer arrival and study support.',
        category: 'Regional',
        country_id: null,
        university_id: null,
        is_private: false,
        is_demo_content: false,
        is_archived: false,
        created_by: ADMIN_UUID,
        created_at: '2026-12-03T12:00:00Z',
      },
      error: null,
    })

    const createdCommunity = await adminService.saveCommunityAsAdmin({
      actor: admin,
      name: 'African Scholars at LPU',
      description: 'Peer arrival and study support.',
      category: 'Regional',
      isPrivate: false,
      isArchived: false,
    })
    expect(createdCommunity.id).toBe(communityId)
    expect(createdCommunity.name).toBe('African Scholars at LPU')
    expect(executedQueries.some((q) => q.table === 'communities' && q.action === 'insert')).toBe(
      true,
    )

    const eventId = '77777777-7777-4777-8777-777777777777'
    tableResponses.set('events:insert', {
      data: {
        id: eventId,
        slug: 'international-welcome-mixer',
        title: 'International Welcome Mixer',
        description: 'Campus orientation tea.',
        category: 'Orientation',
        country_id: null,
        university_id: null,
        location: 'Student Union Hall',
        starts_at: '2026-12-20T15:00:00Z',
        ends_at: '2026-12-20T17:00:00Z',
        capacity: 120,
        status: 'Published',
        is_demo_content: false,
      },
      error: null,
    })

    const createdEvent = await adminService.saveEventAsAdmin({
      actor: admin,
      title: 'International Welcome Mixer',
      description: 'Campus orientation tea.',
      category: 'Orientation',
      location: 'Student Union Hall',
      startsAt: '2026-12-20T15:00:00Z',
      capacity: 120,
      status: 'Published',
    })
    expect(createdEvent.id).toBe(eventId)
    expect(createdEvent.status).toBe('Published')
    expect(executedQueries.some((q) => q.table === 'events' && q.action === 'insert')).toBe(true)
  })

  it('resolves safe student display names from public_student_profiles and staff directory names without exposing emails', async () => {
    tableResponses.set('communities:select', {
      data: [
        {
          id: 'c-1',
          slug: 'study-group',
          name: 'Study Group',
          description: 'Academic circle',
          category: 'Academics',
          country_id: COUNTRY_UUID,
          university_id: null,
          is_private: false,
          is_demo_content: false,
          created_by: USER_B_UUID,
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('community_members:select', {
      data: [
        {
          id: 'm-1',
          community_id: 'c-1',
          user_id: USER_B_UUID,
          role: 'member',
          joined_at: '2026-12-01T01:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('community_posts:select', {
      data: [
        {
          id: 'p-1',
          community_id: 'c-1',
          author_id: USER_A_UUID,
          title: 'Campus Wi-Fi Setup',
          content: 'Steps at IT Helpdesk',
          is_hidden: false,
          is_demo_content: false,
          created_at: '2026-12-02T01:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('community_comments:select', {
      data: [
        {
          id: 'cm-1',
          post_id: 'p-1',
          author_id: USER_B_UUID,
          content: 'Thanks for sharing!',
          is_hidden: false,
          created_at: '2026-12-02T02:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('community_likes:select', { data: [], error: null })

    // public_student_profiles provides safe display names for peers (never private emails)
    tableResponses.set('public_student_profiles:select', {
      data: [
        {
          id: USER_B_UUID,
          first_name: 'Tunde',
          full_name: 'Tunde Adeyemi',
          avatar_url: 'https://cdn.example.com/tunde.png',
        },
      ],
      error: null,
    })
    // Current user resolves own name safely from profiles without selecting email
    tableResponses.set('profiles:select', {
      data: {
        id: USER_A_UUID,
        full_name: 'Chidi Okafor',
        avatar_url: null,
      },
      error: null,
    })

    const commData = await communityService.getCommunitiesData(USER_A_UUID)
    expect(commData.members[0]?.displayName).toBe('Tunde Adeyemi')
    expect(commData.members[0]?.avatarUrl).toBe('https://cdn.example.com/tunde.png')
    expect(commData.posts[0]?.authorName).toBe('Chidi Okafor')
    expect(commData.comments[0]?.authorName).toBe('Tunde Adeyemi')

    // Ensure none of the community profile lookups selected email
    const profileLookups = executedQueries.filter(
      (q) =>
        (q.table === 'public_student_profiles' || q.table === 'profiles') &&
        q.action === 'select',
    )
    expect(profileLookups.length).toBeGreaterThanOrEqual(2)
    for (const q of profileLookups) {
      expect(q.selectColumns ?? '').not.toMatch(/email/i)
    }

    // Event registrations also resolve display names from public_student_profiles
    tableResponses.set('events:select', {
      data: [
        {
          id: 'ev-1',
          slug: 'welcome-tea',
          title: 'Welcome Tea',
          description: 'Meet classmates',
          category: 'Social',
          country_id: COUNTRY_UUID,
          university_id: null,
          location: 'Atrium',
          starts_at: '2026-12-10T10:00:00Z',
          ends_at: '2026-12-10T12:00:00Z',
          capacity: 50,
          is_demo_content: false,
        },
      ],
      error: null,
    })
    tableResponses.set('event_registrations:select', {
      data: [
        {
          id: 'reg-1',
          event_id: 'ev-1',
          user_id: USER_B_UUID,
          status: 'registered',
          created_at: '2026-12-03T08:00:00Z',
        },
      ],
      error: null,
    })

    const evData = await communityService.getEventsData(USER_A_UUID)
    expect(evData.registrations[0]?.displayName).toBe('Tunde Adeyemi')

    // Staff views resolve ticket student names & audit actor names safely
    const admin = makeAdminActor()
    tableResponses.set('support_tickets:select', {
      data: [
        {
          id: 'tk-1',
          user_id: USER_A_UUID,
          subject: 'FRRO extension query',
          category: 'Immigration and documentation',
          description: 'Need guidance on renewal',
          priority: 'high',
          status: 'Open',
          attachment_name: null,
          assigned_staff_id: null,
          resolved_at: null,
          created_at: '2026-12-03T09:00:00Z',
          updated_at: '2026-12-03T09:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('audit_logs:select', {
      data: [
        {
          id: 'log-1',
          actor_id: ADMIN_UUID,
          actor_role: 'admin',
          action: 'content.published',
          target_entity: 'service_guide',
          target_id: '55555555-5555-4555-8555-555555555555',
          metadata: {},
          created_at: '2026-12-03T11:00:00Z',
        },
      ],
      error: null,
    })
    tableResponses.set('profiles:select', {
      data: [
        { id: USER_A_UUID, full_name: 'Chidi Okafor' },
        { id: ADMIN_UUID, full_name: 'Adaora Admin' },
      ],
      error: null,
    })

    const tickets = await adminService.getAllTicketsForStaff(admin)
    expect(tickets[0]?.studentName).toBe('Chidi Okafor')

    const logs = await adminService.getAuditLogs(admin)
    expect(logs[0]?.actorName).toBe('Adaora Admin')
  })
})

