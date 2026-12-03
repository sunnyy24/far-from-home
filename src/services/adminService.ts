import {
  SEED_CULTURAL_GUIDES,
  SEED_FOOD_ITEMS,
  SEED_GUIDES,
} from '@/lib/essentialsSeed'
import {
  SEED_COMMUNITIES,
  SEED_COMMUNITY_COMMENTS,
  SEED_COMMUNITY_POSTS,
  SEED_EVENTS,
  SEED_PEER_STUDENTS,
  SEED_PHRASES,
  SEED_SUPPORT_FAQS,
} from '@/lib/phase3Seed'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import { notificationService } from '@/services/notificationService'
import { supportService } from '@/services/supportService'
import type {
  AccountStatus,
  AdminEventStatus,
  AdminReportItem,
  AdminTicketView,
  AuditLogEntry,
  CommunityGroup,
  ContentEntityType,
  ContentStatus,
  Country,
  ManagedCommunity,
  ManagedContentItem,
  ManagedEvent,
  ModerationStatus,
  PlatformAnalyticsSnapshot,
  PlatformAnnouncement,
  StudentProfile,
  SupportedContentLanguage,
  SupportTicketMessage,
  TicketInternalNote,
  TicketStatus,
  TicketStatusHistoryEntry,
  UserRole,
} from '@/types'
import {
  canManageAnnouncements,
  canManageCommunitiesAndEvents,
  canManageContent,
  canManageRoles,
  canManageStudents,
  canManageSupportTickets,
  canModerateCommunity,
  canViewAnalytics,
  canViewAuditLogs,
} from '@/utils/rbac'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const GUIDE_CATEGORIES = new Set([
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
  'emergency_contacts',
])

const FOOD_CATEGORIES = new Set([
  'campus_meals',
  'staples',
  'street_food',
  'breakfast',
  'beverages',
])

const CULTURAL_CATEGORIES = new Set([
  'traditions',
  'etiquette',
  'dining_customs',
  'campus_culture',
])

const VERIFICATION_CATEGORIES = new Set([
  'documentation',
  'healthcare',
  'emergency_contacts',
  'Immigration and documentation',
  'Healthcare',
])

function isValidUuid(value: string | null | undefined): boolean {
  return Boolean(value && UUID_REGEX.test(value))
}

function buildUniqueSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
  return `${base || 'item'}-${crypto.randomUUID().slice(0, 8)}`
}

async function resolveStaffDirectoryNames(userIds: Array<string | null | undefined>): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  if (!isSupabaseConfigured || !supabase) return result

  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => Boolean(id && isValidUuid(id)))),
  )
  if (uniqueIds.length === 0) return result

  // Authorized staff select only safe display identity fields (no email/private fields needed here)
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', uniqueIds)

  if (!error && data) {
    for (const row of data) {
      const fullName = ((row.full_name as string | null) ?? '').trim()
      if (fullName) {
        result.set(row.id as string, fullName)
      }
    }
  }

  return result
}

function mapGuideRowToManaged(row: Record<string, unknown>): ManagedContentItem {
  const category = row.category as string
  return {
    id: row.id as string,
    entityType: row.module === 'welcome_hub' ? 'welcome_guide' : 'service_guide',
    title: row.title as string,
    summary: row.description as string,
    countryId: (row.country_id as string | null) ?? null,
    language: (row.language as SupportedContentLanguage) ?? 'English',
    category,
    status: (row.status as ContentStatus) ?? 'Published',
    isVerified: Boolean(row.is_verified),
    verificationSource: (row.verification_source as string | null) ?? '',
    verifiedAt: (row.verified_at as string | null) ?? null,
    requiresVerificationSource: VERIFICATION_CATEGORIES.has(category),
    updatedAt: (row.last_updated_at as string) ?? (row.updated_at as string),
  }
}

function mapFoodRowToManaged(row: Record<string, unknown>): ManagedContentItem {
  return {
    id: row.id as string,
    entityType: 'food_item',
    title: row.name as string,
    summary: row.description as string,
    countryId: (row.country_id as string | null) ?? null,
    language: (row.language as SupportedContentLanguage) ?? 'English',
    category: row.category as string,
    status: (row.status as ContentStatus) ?? 'Published',
    isVerified: Boolean(row.is_verified),
    verificationSource: (row.verification_source as string | null) ?? '',
    verifiedAt: (row.verified_at as string | null) ?? null,
    requiresVerificationSource: false,
    updatedAt: (row.last_updated_at as string) ?? (row.updated_at as string),
  }
}

function mapCulturalRowToManaged(row: Record<string, unknown>): ManagedContentItem {
  return {
    id: row.id as string,
    entityType: 'cultural_guide',
    title: row.title as string,
    summary: row.summary as string,
    countryId: (row.country_id as string | null) ?? null,
    language: (row.language as SupportedContentLanguage) ?? 'English',
    category: row.category as string,
    status: (row.status as ContentStatus) ?? 'Published',
    isVerified: Boolean(row.is_verified),
    verificationSource: (row.verification_source as string | null) ?? '',
    verifiedAt: (row.verified_at as string | null) ?? null,
    requiresVerificationSource: false,
    updatedAt: (row.last_updated_at as string) ?? (row.updated_at as string),
  }
}

function mapPhraseRowToManaged(row: Record<string, unknown>): ManagedContentItem {
  return {
    id: row.id as string,
    entityType: 'language_phrase',
    title: row.original_text as string,
    summary: row.translated_text as string,
    countryId: null,
    language: (row.target_language as SupportedContentLanguage) ?? 'English',
    category: row.category as string,
    status: (row.status as ContentStatus) ?? 'Published',
    isVerified: Boolean(row.is_verified),
    verificationSource: (row.verification_source as string | null) ?? '',
    verifiedAt: (row.verified_at as string | null) ?? null,
    requiresVerificationSource: false,
    updatedAt: (row.verified_at as string | null) ?? (row.created_at as string),
  }
}

function mapFaqRowToManaged(row: Record<string, unknown>): ManagedContentItem {
  const category = row.category as string
  return {
    id: row.id as string,
    entityType: 'support_faq',
    title: row.question as string,
    summary: row.answer as string,
    countryId: null,
    language: 'English',
    category,
    status: (row.status as ContentStatus) ?? 'Published',
    isVerified: Boolean(row.is_verified),
    verificationSource: (row.verification_source as string | null) ?? '',
    verifiedAt: (row.verified_at as string | null) ?? null,
    requiresVerificationSource: VERIFICATION_CATEGORIES.has(category),
    updatedAt: (row.verified_at as string | null) ?? (row.created_at as string),
  }
}

function mapCommunityRowToManaged(row: Record<string, unknown>): ManagedCommunity {
  return {
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    description: row.description as string,
    category: row.category as string,
    countryId: (row.country_id as string | null) ?? null,
    universityId: (row.university_id as string | null) ?? null,
    isPrivate: Boolean(row.is_private),
    isDemoContent: Boolean(row.is_demo_content),
    createdBy: (row.created_by as string | null) ?? null,
    createdAt: row.created_at as string,
    isArchived: Boolean(row.is_archived),
  }
}

function mapEventRowToManaged(row: Record<string, unknown>): ManagedEvent {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    description: row.description as string,
    category: row.category as string,
    countryId: (row.country_id as string | null) ?? null,
    universityId: (row.university_id as string | null) ?? null,
    location: row.location as string,
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
    capacity: Number(row.capacity ?? 100),
    isDemoContent: Boolean(row.is_demo_content),
    status: (row.status as AdminEventStatus) ?? 'Published',
  }
}

function buildInitialManagedContent(): ManagedContentItem[] {
  const guides: ManagedContentItem[] = SEED_GUIDES.map((g) => ({
    id: g.id,
    entityType: g.module === 'welcome_hub' ? 'welcome_guide' : 'service_guide',
    title: g.title,
    summary: g.description,
    countryId: g.countryId,
    language: g.language,
    category: g.category,
    status: 'Published',
    isVerified: false,
    verificationSource: '',
    verifiedAt: null,
    requiresVerificationSource: ['documentation', 'healthcare', 'emergency_contacts'].includes(
      g.category,
    ),
    updatedAt: g.lastUpdatedAt,
  }))

  const foods: ManagedContentItem[] = SEED_FOOD_ITEMS.map((f) => ({
    id: f.id,
    entityType: 'food_item',
    title: f.name,
    summary: f.description,
    countryId: f.countryId,
    language: f.language,
    category: f.category,
    status: 'Published',
    isVerified: false,
    verificationSource: '',
    verifiedAt: null,
    requiresVerificationSource: false,
    updatedAt: f.lastUpdatedAt,
  }))

  const culture: ManagedContentItem[] = SEED_CULTURAL_GUIDES.map((c) => ({
    id: c.id,
    entityType: 'cultural_guide',
    title: c.title,
    summary: c.summary,
    countryId: c.countryId,
    language: c.language,
    category: c.category,
    status: 'Published',
    isVerified: false,
    verificationSource: '',
    verifiedAt: null,
    requiresVerificationSource: false,
    updatedAt: c.lastUpdatedAt,
  }))

  const phrases: ManagedContentItem[] = SEED_PHRASES.map((p) => ({
    id: p.id,
    entityType: 'language_phrase',
    title: p.originalText,
    summary: p.translatedText,
    countryId: null,
    language: p.targetLanguage,
    category: p.category,
    status: 'Published',
    isVerified: false,
    verificationSource: '',
    verifiedAt: null,
    requiresVerificationSource: false,
    updatedAt: '2026-11-15T10:00:00Z',
  }))

  const faqs: ManagedContentItem[] = SEED_SUPPORT_FAQS.map((q) => ({
    id: q.id,
    entityType: 'support_faq',
    title: q.question,
    summary: q.answer,
    countryId: null,
    language: 'English',
    category: q.category,
    status: 'Published',
    isVerified: false,
    verificationSource: '',
    verifiedAt: null,
    requiresVerificationSource: ['Immigration and documentation', 'Healthcare'].includes(
      q.category,
    ),
    updatedAt: '2026-11-15T10:00:00Z',
  }))

  return [...guides, ...foods, ...culture, ...phrases, ...faqs]
}

function buildInitialManagedEvents(): ManagedEvent[] {
  return SEED_EVENTS.map((ev) => ({
    ...ev,
    status: 'Published',
  }))
}

async function recordAudit(params: {
  actor: StudentProfile
  action: string
  targetEntity: string
  targetId: string
  metadata?: Record<string, string | number | boolean | null>
}): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('record_audit_log', {
      p_action: params.action,
      p_target_entity: params.targetEntity,
      p_target_id: params.targetId,
      p_metadata: params.metadata ?? {},
    })
    if (error) throw new Error(error.message)
    return
  }

  localStore.appendAuditLog({
    id: crypto.randomUUID(),
    actorId: params.actor.id,
    actorName: params.actor.fullName || params.actor.email,
    actorRole: params.actor.role,
    action: params.action,
    targetEntity: params.targetEntity,
    targetId: params.targetId,
    metadata: params.metadata ?? {},
    createdAt: new Date().toISOString(),
  })
}

function getPreviewStudentProfiles(): StudentProfile[] {
  const stored = Object.values(localStore.getProfiles())
  const storedIds = new Set(stored.map((p) => p.id))
  const demoPeersAsProfiles: StudentProfile[] = SEED_PEER_STUDENTS.filter(
    (p) => !storedIds.has(p.id),
  ).map((peer) => ({
    id: peer.id,
    email: `${peer.firstName.toLowerCase()}@demo.farfromhome.local`,
    fullName: peer.fullName,
    avatarUrl: peer.avatarUrl,
    homeCountryId: peer.homeCountryId,
    destinationCountryId: peer.destinationCountryId,
    universityId: peer.universityId,
    course: peer.course,
    preferredLanguage: peer.preferredLanguage,
    dietaryPreferences: [],
    interests: peer.interests,
    bio: peer.bio,
    role: 'student',
    accountStatus: 'active',
    suspensionReason: '',
    suspendedAt: null,
    lastActiveAt: '2026-12-01T10:00:00Z',
    onboardingCompleted: true,
    profileVisibility: peer.profileVisibility,
    showHomeCountry: true,
    showUniversity: true,
    allowBuddyRequests: peer.allowBuddyRequests,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: '2026-11-18T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  }))

  return [...stored, ...demoPeersAsProfiles]
}

export const adminService = {
  // ---------------- STUDENTS & ROLES ----------------
  async getStudentsDirectory(actor: StudentProfile): Promise<StudentProfile[]> {
    if (!canManageStudents(actor.role) && !canModerateCommunity(actor.role) && !canManageRoles(actor.role)) {
      throw new Error('Unauthorized: insufficient permissions to view student directory.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)

      return (data ?? []).map((row) => ({
        id: row.id as string,
        email: row.email as string,
        fullName: (row.full_name as string) ?? '',
        avatarUrl: (row.avatar_url as string | null) ?? null,
        homeCountryId: (row.home_country_id as string | null) ?? null,
        destinationCountryId: (row.destination_country_id as string | null) ?? null,
        universityId: (row.university_id as string | null) ?? null,
        course: (row.course as string) ?? '',
        preferredLanguage: (row.preferred_language as string) ?? 'English',
        dietaryPreferences: (row.dietary_preferences as string[]) ?? [],
        interests: (row.interests as string[]) ?? [],
        bio: (row.bio as string) ?? '',
        role: row.role as UserRole,
        accountStatus: (row.account_status as AccountStatus) ?? 'active',
        suspensionReason: (row.suspension_reason as string) ?? '',
        suspendedAt: (row.suspended_at as string | null) ?? null,
        lastActiveAt: (row.last_active_at as string) ?? (row.updated_at as string),
        onboardingCompleted: Boolean(row.onboarding_completed),
        profileVisibility: row.profile_visibility as StudentProfile['profileVisibility'],
        showHomeCountry: Boolean(row.show_home_country),
        showUniversity: Boolean(row.show_university),
        allowBuddyRequests: Boolean(row.allow_buddy_requests),
        emailNotifications: Boolean(row.email_notifications),
        inAppNotifications: Boolean(row.in_app_notifications),
        createdAt: row.created_at as string,
        updatedAt: row.updated_at as string,
      }))
    }

    return getPreviewStudentProfiles()
  },

  async setAccountStatus(params: {
    actor: StudentProfile
    targetUserId: string
    status: AccountStatus
    reason: string
  }): Promise<void> {
    if (!canManageStudents(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can suspend or reactivate accounts.')
    }
    if (params.actor.id === params.targetUserId) {
      throw new Error('Safety check: you cannot suspend your own account.')
    }

    const cleanReason = params.reason.trim()
    if (params.status === 'suspended' && cleanReason.length < 5) {
      throw new Error('A clear administrative reason is required to suspend an account.')
    }

    const now = new Date().toISOString()

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({
          account_status: params.status,
          suspension_reason: params.status === 'suspended' ? cleanReason : '',
          suspended_at: params.status === 'suspended' ? now : null,
          suspended_by: params.status === 'suspended' ? params.actor.id : null,
        })
        .eq('id', params.targetUserId)
      if (error) throw new Error(error.message)
    } else {
      const target = getPreviewStudentProfiles().find((p) => p.id === params.targetUserId)
      if (!target) throw new Error('Student profile not found.')
      localStore.saveProfile({
        ...target,
        accountStatus: params.status,
        suspensionReason: params.status === 'suspended' ? cleanReason : '',
        suspendedAt: params.status === 'suspended' ? now : null,
        updatedAt: now,
      })
    }

    await recordAudit({
      actor: params.actor,
      action: params.status === 'suspended' ? 'account.suspended' : 'account.reactivated',
      targetEntity: 'profile',
      targetId: params.targetUserId,
      metadata: { status: params.status, reason: cleanReason },
    })
  },

  async updateUserRole(params: {
    actor: StudentProfile
    targetUserId: string
    newRole: UserRole
  }): Promise<void> {
    if (!canManageRoles(params.actor.role)) {
      throw new Error('Unauthorized: only Super Admin can assign administrative roles.')
    }
    if (params.actor.id === params.targetUserId && params.newRole !== 'super_admin') {
      throw new Error('Safety check: Super Admin cannot self-demote.')
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({ role: params.newRole })
        .eq('id', params.targetUserId)
      if (error) throw new Error(error.message)
    } else {
      const target = getPreviewStudentProfiles().find((p) => p.id === params.targetUserId)
      if (!target) throw new Error('User profile not found.')
      localStore.saveProfile({
        ...target,
        role: params.newRole,
        updatedAt: new Date().toISOString(),
      })
    }

    await recordAudit({
      actor: params.actor,
      action: 'role.updated',
      targetEntity: 'profile',
      targetId: params.targetUserId,
      metadata: { newRole: params.newRole },
    })
  },

  // ---------------- CONTENT MANAGEMENT ----------------
  async getManagedContent(actor: StudentProfile): Promise<ManagedContentItem[]> {
    if (!canManageContent(actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can manage platform content.')
    }

    if (isSupabaseConfigured && supabase) {
      const [guidesRes, foodsRes, culturalRes, phrasesRes, faqsRes] = await Promise.all([
        supabase.from('guides').select('*').order('last_updated_at', { ascending: false }),
        supabase.from('food_items').select('*').order('name', { ascending: true }),
        supabase.from('cultural_guides').select('*').order('title', { ascending: true }),
        supabase.from('language_phrases').select('*').order('category', { ascending: true }),
        supabase.from('support_faqs').select('*').order('category', { ascending: true }),
      ])

      if (guidesRes.error) throw new Error(`Failed to load guides: ${guidesRes.error.message}`)
      if (foodsRes.error) throw new Error(`Failed to load food items: ${foodsRes.error.message}`)
      if (culturalRes.error) throw new Error(`Failed to load cultural guides: ${culturalRes.error.message}`)
      if (phrasesRes.error) throw new Error(`Failed to load language phrases: ${phrasesRes.error.message}`)
      if (faqsRes.error) throw new Error(`Failed to load support FAQs: ${faqsRes.error.message}`)

      const items: ManagedContentItem[] = [
        ...((guidesRes.data ?? []) as Record<string, unknown>[]).map(mapGuideRowToManaged),
        ...((foodsRes.data ?? []) as Record<string, unknown>[]).map(mapFoodRowToManaged),
        ...((culturalRes.data ?? []) as Record<string, unknown>[]).map(mapCulturalRowToManaged),
        ...((phrasesRes.data ?? []) as Record<string, unknown>[]).map(mapPhraseRowToManaged),
        ...((faqsRes.data ?? []) as Record<string, unknown>[]).map(mapFaqRowToManaged),
      ]

      return items.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
    }

    return localStore.getManagedContent(buildInitialManagedContent())
  },

  async saveContentItem(params: {
    actor: StudentProfile
    item: Omit<ManagedContentItem, 'id' | 'updatedAt' | 'verifiedAt' | 'requiresVerificationSource'> & {
      id?: string
    }
  }): Promise<ManagedContentItem> {
    if (!canManageContent(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can edit content.')
    }

    const requiresVerification = VERIFICATION_CATEGORIES.has(params.item.category)
    if (params.item.isVerified && requiresVerification && !params.item.verificationSource.trim()) {
      throw new Error(
        'Verification source is required for verified immigration, healthcare, or emergency guidance.',
      )
    }

    const now = new Date().toISOString()

    if (isSupabaseConfigured && supabase) {
      if (params.item.countryId && !isValidUuid(params.item.countryId)) {
        throw new Error('Invalid country selection: expected a valid database UUID.')
      }

      const verifiedAt = params.item.isVerified ? now : null
      const verificationSource = params.item.verificationSource.trim() || null
      const category = params.item.category.trim()
      const title = params.item.title.trim()
      const summary = params.item.summary.trim()
      const isEdit = Boolean(params.item.id)
      let saved: ManagedContentItem

      if (params.item.entityType === 'welcome_guide' || params.item.entityType === 'service_guide') {
        if (!GUIDE_CATEGORIES.has(category)) {
          throw new Error(
            `Guide category must be one of: ${Array.from(GUIDE_CATEGORIES).join(', ')}.`,
          )
        }
        const moduleName = params.item.entityType === 'welcome_guide' ? 'welcome_hub' : 'essential_services'
        const payload = {
          module: moduleName,
          country_id: params.item.countryId || null,
          category,
          language: params.item.language,
          title,
          description: summary,
          status: params.item.status,
          is_verified: params.item.isVerified,
          verification_source: verificationSource,
          verified_at: verifiedAt,
          last_updated_at: now,
        }
        const query = isEdit
          ? supabase.from('guides').update(payload).eq('id', params.item.id!).select('*').single()
          : supabase
              .from('guides')
              .insert({
                ...payload,
                slug: buildUniqueSlug(title),
                steps: [],
                useful_links: [],
                is_demo_content: false,
              })
              .select('*')
              .single()

        const { data, error } = await query
        if (error) throw new Error(`Failed to save guide: ${error.message}`)
        saved = mapGuideRowToManaged(data as Record<string, unknown>)
      } else if (params.item.entityType === 'food_item') {
        if (!params.item.countryId) {
          throw new Error('A destination country is required for Food Items.')
        }
        if (!FOOD_CATEGORIES.has(category)) {
          throw new Error(
            `Food category must be one of: ${Array.from(FOOD_CATEGORIES).join(', ')}.`,
          )
        }
        const payload = {
          country_id: params.item.countryId,
          category,
          language: params.item.language,
          name: title,
          description: summary,
          status: params.item.status,
          is_verified: params.item.isVerified,
          verification_source: verificationSource,
          verified_at: verifiedAt,
          last_updated_at: now,
        }
        const query = isEdit
          ? supabase.from('food_items').update(payload).eq('id', params.item.id!).select('*').single()
          : supabase
              .from('food_items')
              .insert({
                ...payload,
                slug: buildUniqueSlug(title),
                dietary_tags: [],
                spice_level: 'medium',
                tips: '',
                is_demo_content: false,
              })
              .select('*')
              .single()

        const { data, error } = await query
        if (error) throw new Error(`Failed to save food item: ${error.message}`)
        saved = mapFoodRowToManaged(data as Record<string, unknown>)
      } else if (params.item.entityType === 'cultural_guide') {
        if (!params.item.countryId) {
          throw new Error('A destination country is required for Cultural Guides.')
        }
        if (!CULTURAL_CATEGORIES.has(category)) {
          throw new Error(
            `Cultural guide category must be one of: ${Array.from(CULTURAL_CATEGORIES).join(', ')}.`,
          )
        }
        const payload = {
          country_id: params.item.countryId,
          category,
          language: params.item.language,
          title,
          summary,
          status: params.item.status,
          is_verified: params.item.isVerified,
          verification_source: verificationSource,
          verified_at: verifiedAt,
          last_updated_at: now,
        }
        const query = isEdit
          ? supabase.from('cultural_guides').update(payload).eq('id', params.item.id!).select('*').single()
          : supabase
              .from('cultural_guides')
              .insert({
                ...payload,
                slug: buildUniqueSlug(title),
                dos: [],
                donts: [],
                is_demo_content: false,
              })
              .select('*')
              .single()

        const { data, error } = await query
        if (error) throw new Error(`Failed to save cultural guide: ${error.message}`)
        saved = mapCulturalRowToManaged(data as Record<string, unknown>)
      } else if (params.item.entityType === 'language_phrase') {
        const payload = {
          source_language: 'English',
          target_language: params.item.language,
          category,
          original_text: title,
          translated_text: summary,
          status: params.item.status,
          is_verified: params.item.isVerified,
          verification_source: verificationSource,
          verified_at: verifiedAt,
        }
        const query = isEdit
          ? supabase.from('language_phrases').update(payload).eq('id', params.item.id!).select('*').single()
          : supabase
              .from('language_phrases')
              .insert({
                ...payload,
                slug: buildUniqueSlug(title),
                pronunciation: null,
                is_demo_content: false,
              })
              .select('*')
              .single()

        const { data, error } = await query
        if (error) throw new Error(`Failed to save language phrase: ${error.message}`)
        saved = mapPhraseRowToManaged(data as Record<string, unknown>)
      } else {
        const payload = {
          category,
          question: title,
          answer: summary,
          verification_note: verificationSource,
          status: params.item.status,
          is_verified: params.item.isVerified,
          verification_source: verificationSource,
          verified_at: verifiedAt,
        }
        const query = isEdit
          ? supabase.from('support_faqs').update(payload).eq('id', params.item.id!).select('*').single()
          : supabase
              .from('support_faqs')
              .insert({
                ...payload,
                slug: buildUniqueSlug(title),
              })
              .select('*')
              .single()

        const { data, error } = await query
        if (error) throw new Error(`Failed to save support FAQ: ${error.message}`)
        saved = mapFaqRowToManaged(data as Record<string, unknown>)
      }

      await recordAudit({
        actor: params.actor,
        action: isEdit ? 'content.updated' : 'content.created',
        targetEntity: saved.entityType,
        targetId: saved.id,
        metadata: { status: saved.status, isVerified: saved.isVerified },
      })

      return saved
    }

    const items = localStore.getManagedContent(buildInitialManagedContent())
    const existing = params.item.id ? items.find((i) => i.id === params.item.id) : null

    const saved: ManagedContentItem = {
      id: existing?.id ?? crypto.randomUUID(),
      entityType: params.item.entityType,
      title: params.item.title.trim(),
      summary: params.item.summary.trim(),
      countryId: params.item.countryId || null,
      language: params.item.language,
      category: params.item.category,
      status: params.item.status,
      isVerified: params.item.isVerified,
      verificationSource: params.item.verificationSource.trim(),
      verifiedAt: params.item.isVerified ? existing?.verifiedAt ?? now : null,
      requiresVerificationSource: requiresVerification,
      updatedAt: now,
    }

    const next = existing
      ? items.map((i) => (i.id === existing.id ? saved : i))
      : [saved, ...items]
    localStore.saveManagedContent(next)

    await recordAudit({
      actor: params.actor,
      action: existing ? 'content.updated' : 'content.created',
      targetEntity: saved.entityType,
      targetId: saved.id,
      metadata: { status: saved.status, isVerified: saved.isVerified },
    })

    return saved
  },

  async updateContentStatus(params: {
    actor: StudentProfile
    itemId: string
    status: ContentStatus
    entityType?: ContentEntityType
  }): Promise<ManagedContentItem> {
    if (!canManageContent(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can change content status.')
    }

    if (isSupabaseConfigured && supabase) {
      const tableConfigs: Array<{
        table: 'guides' | 'food_items' | 'cultural_guides' | 'language_phrases' | 'support_faqs'
        hasLastUpdated: boolean
        mapper: (row: Record<string, unknown>) => ManagedContentItem
        types: ContentEntityType[]
      }> = [
        {
          table: 'guides',
          hasLastUpdated: true,
          mapper: mapGuideRowToManaged,
          types: ['welcome_guide', 'service_guide'],
        },
        {
          table: 'food_items',
          hasLastUpdated: true,
          mapper: mapFoodRowToManaged,
          types: ['food_item'],
        },
        {
          table: 'cultural_guides',
          hasLastUpdated: true,
          mapper: mapCulturalRowToManaged,
          types: ['cultural_guide'],
        },
        {
          table: 'language_phrases',
          hasLastUpdated: false,
          mapper: mapPhraseRowToManaged,
          types: ['language_phrase'],
        },
        {
          table: 'support_faqs',
          hasLastUpdated: false,
          mapper: mapFaqRowToManaged,
          types: ['support_faq'],
        },
      ]

      const candidates = params.entityType
        ? tableConfigs.filter((c) => c.types.includes(params.entityType!))
        : tableConfigs

      let updated: ManagedContentItem | null = null
      for (const cfg of candidates) {
        const updatePayload: Record<string, unknown> = cfg.hasLastUpdated
          ? { status: params.status, last_updated_at: new Date().toISOString() }
          : { status: params.status }

        const { data, error } = await supabase
          .from(cfg.table)
          .update(updatePayload)
          .eq('id', params.itemId)
          .select('*')
          .maybeSingle()

        if (error) {
          throw new Error(`Failed to update content status: ${error.message}`)
        }
        if (data) {
          updated = cfg.mapper(data as Record<string, unknown>)
          break
        }
      }

      if (!updated) {
        throw new Error('Content item not found.')
      }

      await recordAudit({
        actor: params.actor,
        action:
          params.status === 'Published'
            ? 'content.published'
            : params.status === 'Archived'
              ? 'content.archived'
              : 'content.status_changed',
        targetEntity: updated.entityType,
        targetId: updated.id,
        metadata: { status: params.status },
      })

      return updated
    }

    const items = localStore.getManagedContent(buildInitialManagedContent())
    const target = items.find((i) => i.id === params.itemId)
    if (!target) throw new Error('Content item not found.')

    const updated: ManagedContentItem = {
      ...target,
      status: params.status,
      updatedAt: new Date().toISOString(),
    }
    localStore.saveManagedContent(items.map((i) => (i.id === target.id ? updated : i)))

    await recordAudit({
      actor: params.actor,
      action:
        params.status === 'Published'
          ? 'content.published'
          : params.status === 'Archived'
            ? 'content.archived'
            : 'content.status_changed',
      targetEntity: updated.entityType,
      targetId: updated.id,
      metadata: { status: params.status },
    })

    return updated
  },

  // ---------------- COMMUNITY MODERATION ----------------
  async getModerationQueue(actor: StudentProfile): Promise<AdminReportItem[]> {
    if (!canModerateCommunity(actor.role)) {
      throw new Error('Unauthorized: moderator or admin role required.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('community_reports')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)

      const rows = data ?? []
      const profileTargetIds = rows
        .filter((r) => r.target_type === 'profile')
        .map((r) => r.target_id as string)
      const targetNameMap = await resolveStaffDirectoryNames(profileTargetIds)

      return rows.map((r) => {
        const targetType = r.target_type as AdminReportItem['targetType']
        const targetId = r.target_id as string
        const resolvedName = targetType === 'profile' ? targetNameMap.get(targetId) : undefined
        return {
          id: r.id as string,
          targetType,
          targetId,
          targetPreview: resolvedName
            ? `Student profile: ${resolvedName}`
            : `${targetType} #${String(targetId).slice(0, 8)}`,
          targetAuthorId: targetType === 'profile' ? targetId : undefined,
          reason: r.reason as string,
          details: (r.details as string) ?? '',
          status:
            r.status === 'open'
              ? 'Pending'
              : r.status === 'reviewed'
                ? 'Under Review'
                : r.status === 'resolved'
                  ? 'Action Taken'
                  : (r.status as ModerationStatus),
          assignedModeratorId: (r.assigned_moderator_id as string | null) ?? null,
          moderationReason: (r.moderation_reason as string) ?? '',
          createdAt: r.created_at as string,
          updatedAt: r.updated_at as string,
        }
      })
    }

    const rawReports = localStore.getReports()
    const metaMap = localStore.getAdminReportsMeta()
    const posts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
    const comments = localStore.getCommunityComments(SEED_COMMUNITY_COMMENTS)
    const profiles = getPreviewStudentProfiles()

    return rawReports.map((rep) => {
      const meta = metaMap[rep.id]
      let targetPreview = `${rep.targetType} (${rep.targetId})`
      let targetAuthorId: string | undefined

      if (rep.targetType === 'post') {
        const post = posts.find((p) => p.id === rep.targetId)
        if (post) {
          targetPreview = `${post.title} — ${post.content.slice(0, 120)}`
          targetAuthorId = post.authorId
        }
      } else if (rep.targetType === 'comment') {
        const comment = comments.find((c) => c.id === rep.targetId)
        if (comment) {
          targetPreview = comment.content
          targetAuthorId = comment.authorId
        }
      } else {
        const peer = profiles.find((p) => p.id === rep.targetId)
        if (peer) {
          targetPreview = `${peer.fullName} — ${peer.bio || peer.course}`
          targetAuthorId = peer.id
        }
      }

      const defaultStatus: ModerationStatus =
        rep.status === 'open'
          ? 'Pending'
          : rep.status === 'reviewed'
            ? 'Under Review'
            : rep.status === 'resolved'
              ? 'Action Taken'
              : 'Dismissed'

      return {
        id: rep.id,
        targetType: rep.targetType,
        targetId: rep.targetId,
        targetPreview,
        targetAuthorId,
        reason: rep.reason,
        details: rep.details,
        status: meta?.status ?? defaultStatus,
        assignedModeratorId: meta?.assignedModeratorId ?? null,
        moderationReason: meta?.moderationReason ?? '',
        createdAt: rep.createdAt,
        updatedAt: meta?.updatedAt ?? rep.createdAt,
      }
    })
  },

  async moderateReport(params: {
    actor: StudentProfile
    reportId: string
    status: ModerationStatus
    moderationReason: string
    hideTargetContent?: boolean
    assignModeratorId?: string | null
  }): Promise<void> {
    if (!canModerateCommunity(params.actor.role)) {
      throw new Error('Unauthorized: only moderators or admins can act on reports.')
    }

    const now = new Date().toISOString()

    if (isSupabaseConfigured && supabase) {
      const { data: rep, error } = await supabase
        .from('community_reports')
        .update({
          status: params.status,
          moderation_reason: params.moderationReason.trim(),
          assigned_moderator_id: params.assignModeratorId ?? params.actor.id,
          reviewed_by: params.actor.id,
        })
        .eq('id', params.reportId)
        .select('*')
        .single()
      if (error) throw new Error(error.message)

      if (params.hideTargetContent && rep) {
        if (rep.target_type === 'post') {
          await supabase
            .from('community_posts')
            .update({ is_hidden: true })
            .eq('id', rep.target_id)
        } else if (rep.target_type === 'comment') {
          await supabase
            .from('community_comments')
            .update({ is_hidden: true })
            .eq('id', rep.target_id)
        }
      }
    } else {
      const reports = localStore.getReports()
      const target = reports.find((r) => r.id === params.reportId)
      if (!target) throw new Error('Moderation report not found.')

      const meta = localStore.getAdminReportsMeta()
      meta[params.reportId] = {
        status: params.status,
        moderationReason: params.moderationReason.trim(),
        assignedModeratorId: params.assignModeratorId ?? params.actor.id,
        updatedAt: now,
      }
      localStore.saveAdminReportsMeta(meta)

      if (params.hideTargetContent) {
        if (target.targetType === 'post') {
          const posts = localStore.getCommunityPosts(SEED_COMMUNITY_POSTS)
          localStore.saveCommunityPosts(
            posts.map((p) => (p.id === target.targetId ? { ...p, isHidden: true } : p)),
          )
        } else if (target.targetType === 'comment') {
          const comments = localStore.getCommunityComments(SEED_COMMUNITY_COMMENTS)
          localStore.saveCommunityComments(
            comments.map((c) => (c.id === target.targetId ? { ...c, isHidden: true } : c)),
          )
        }
      }
    }

    await recordAudit({
      actor: params.actor,
      action: params.hideTargetContent ? 'moderation.content_hidden' : 'moderation.updated',
      targetEntity: 'community_report',
      targetId: params.reportId,
      metadata: {
        status: params.status,
        reason: params.moderationReason.trim(),
        hideContent: Boolean(params.hideTargetContent),
      },
    })
  },

  // ---------------- SUPPORT TICKET ADMIN ----------------
  async getAllTicketsForStaff(actor: StudentProfile): Promise<AdminTicketView[]> {
    if (!canManageSupportTickets(actor.role)) {
      throw new Error('Unauthorized: support staff or admin role required.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)

      const rows = data ?? []
      const studentNameMap = await resolveStaffDirectoryNames(
        rows.map((t) => t.user_id as string),
      )

      return rows.map((t) => ({
        id: t.id as string,
        userId: t.user_id as string,
        studentName: studentNameMap.get(t.user_id as string) || 'Student',
        subject: t.subject as string,
        category: t.category as AdminTicketView['category'],
        description: t.description as string,
        priority: t.priority as AdminTicketView['priority'],
        status: t.status as TicketStatus,
        attachmentName: (t.attachment_name as string | null) ?? null,
        assignedStaffId: (t.assigned_staff_id as string | null) ?? null,
        resolvedAt: (t.resolved_at as string | null) ?? null,
        createdAt: t.created_at as string,
        updatedAt: t.updated_at as string,
      }))
    }

    const profiles = getPreviewStudentProfiles()
    const assignments = localStore.getTicketAssignments()
    return localStore
      .getSupportTickets()
      .map((t) => {
        const owner = profiles.find((p) => p.id === t.userId)
        const meta = assignments[t.id]
        return {
          ...t,
          studentName: owner?.fullName || 'Student',
          assignedStaffId: meta?.assignedStaffId ?? null,
          resolvedAt: meta?.resolvedAt ?? null,
        }
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  },

  async getTicketDetailsForStaff(params: {
    actor: StudentProfile
    ticketId: string
  }): Promise<{
    messages: SupportTicketMessage[]
    internalNotes: TicketInternalNote[]
    statusHistory: TicketStatusHistoryEntry[]
  }> {
    if (!canManageSupportTickets(params.actor.role)) {
      throw new Error('Unauthorized: support staff or admin role required.')
    }

    if (isSupabaseConfigured && supabase) {
      const [msgsRes, notesRes, histRes] = await Promise.all([
        supabase
          .from('support_ticket_messages')
          .select('*')
          .eq('ticket_id', params.ticketId)
          .order('created_at', { ascending: true }),
        supabase
          .from('support_ticket_internal_notes')
          .select('*')
          .eq('ticket_id', params.ticketId)
          .order('created_at', { ascending: true }),
        supabase
          .from('support_ticket_status_history')
          .select('*')
          .eq('ticket_id', params.ticketId)
          .order('created_at', { ascending: true }),
      ])
      if (msgsRes.error) throw new Error(msgsRes.error.message)
      if (notesRes.error) throw new Error(notesRes.error.message)
      if (histRes.error) throw new Error(histRes.error.message)

      const msgs = msgsRes.data ?? []
      const notes = notesRes.data ?? []
      const history = histRes.data ?? []

      const participantNames = await resolveStaffDirectoryNames([
        ...msgs.map((m) => m.sender_id as string),
        ...notes.map((n) => n.author_id as string),
        ...history.map((h) => h.changed_by as string | null),
      ])

      return {
        messages: msgs.map((m) => ({
          id: m.id as string,
          ticketId: m.ticket_id as string,
          senderId: m.sender_id as string,
          senderRole: m.sender_role as 'student' | 'support',
          senderName:
            participantNames.get(m.sender_id as string) ||
            (m.sender_role === 'support' ? 'Support Staff' : 'Student'),
          message: m.message as string,
          createdAt: m.created_at as string,
        })),
        internalNotes: notes.map((n) => ({
          id: n.id as string,
          ticketId: n.ticket_id as string,
          authorId: n.author_id as string,
          authorName: participantNames.get(n.author_id as string) || 'Staff Member',
          note: n.note as string,
          createdAt: n.created_at as string,
        })),
        statusHistory: history.map((h) => {
          const changedById = (h.changed_by as string | null) ?? null
          return {
            id: h.id as string,
            ticketId: h.ticket_id as string,
            changedBy: changedById ? participantNames.get(changedById) || changedById : 'System',
            fromStatus: (h.from_status as TicketStatus | null) ?? null,
            toStatus: h.to_status as TicketStatus,
            createdAt: h.created_at as string,
          }
        }),
      }
    }

    return {
      messages: localStore
        .getTicketMessages()
        .filter((m) => m.ticketId === params.ticketId),
      internalNotes: localStore
        .getTicketInternalNotes()
        .filter((n) => n.ticketId === params.ticketId),
      statusHistory: localStore
        .getTicketStatusHistory()
        .filter((h) => h.ticketId === params.ticketId),
    }
  },

  async updateTicketAsStaff(params: {
    actor: StudentProfile
    ticketId: string
    status?: TicketStatus
    assignedStaffId?: string | null
    publicReply?: string
    internalNote?: string
  }): Promise<void> {
    if (!canManageSupportTickets(params.actor.role)) {
      throw new Error('Unauthorized: only support staff or admins can manage tickets.')
    }

    const now = new Date().toISOString()

    if (params.status) {
      const existingTickets = await this.getAllTicketsForStaff(params.actor)
      const prevTicket = existingTickets.find((t) => t.id === params.ticketId)
      const prevStatus = prevTicket?.status ?? null

      await supportService.updateTicketStatusAsStaff({
        ticketId: params.ticketId,
        actorId: params.actor.id,
        actorRole: params.actor.role === 'support_staff' ? 'moderator' : params.actor.role === 'super_admin' ? 'admin' : params.actor.role,
        status: params.status,
        supportNote: params.publicReply,
      })

      if (!isSupabaseConfigured) {
        const assignments = localStore.getTicketAssignments()
        assignments[params.ticketId] = {
          assignedStaffId:
            params.assignedStaffId !== undefined
              ? params.assignedStaffId
              : assignments[params.ticketId]?.assignedStaffId ?? null,
          resolvedAt: params.status === 'Resolved' ? now : assignments[params.ticketId]?.resolvedAt ?? null,
        }
        localStore.saveTicketAssignments(assignments)
        localStore.appendTicketStatusHistory({
          id: crypto.randomUUID(),
          ticketId: params.ticketId,
          changedBy: params.actor.fullName || 'Support Staff',
          fromStatus: prevStatus,
          toStatus: params.status,
          createdAt: now,
        })
      } else if (supabase) {
        await supabase.from('support_ticket_status_history').insert({
          ticket_id: params.ticketId,
          changed_by: params.actor.id,
          from_status: prevStatus,
          to_status: params.status,
        })
      }

      await recordAudit({
        actor: params.actor,
        action: 'ticket.status_updated',
        targetEntity: 'support_ticket',
        targetId: params.ticketId,
        metadata: { from: prevStatus, to: params.status },
      })
    } else if (params.publicReply?.trim()) {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('support_ticket_messages').insert({
          ticket_id: params.ticketId,
          sender_id: params.actor.id,
          sender_role: 'support',
          message: params.publicReply.trim(),
        })
        if (error) throw new Error(error.message)
      } else {
        localStore.saveTicketMessages([
          ...localStore.getTicketMessages(),
          {
            id: crypto.randomUUID(),
            ticketId: params.ticketId,
            senderId: params.actor.id,
            senderRole: 'support',
            senderName: params.actor.fullName || 'Student Support Team',
            message: params.publicReply.trim(),
            createdAt: now,
          },
        ])
      }
    }

    if (params.assignedStaffId !== undefined) {
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from('support_tickets')
          .update({ assigned_staff_id: params.assignedStaffId })
          .eq('id', params.ticketId)
      } else {
        const assignments = localStore.getTicketAssignments()
        assignments[params.ticketId] = {
          assignedStaffId: params.assignedStaffId,
          resolvedAt: assignments[params.ticketId]?.resolvedAt ?? null,
        }
        localStore.saveTicketAssignments(assignments)
      }
      await recordAudit({
        actor: params.actor,
        action: 'ticket.assigned',
        targetEntity: 'support_ticket',
        targetId: params.ticketId,
        metadata: { assignedStaffId: params.assignedStaffId },
      })
    }

    if (params.internalNote?.trim()) {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('support_ticket_internal_notes').insert({
          ticket_id: params.ticketId,
          author_id: params.actor.id,
          note: params.internalNote.trim(),
        })
        if (error) throw new Error(error.message)
      } else {
        localStore.saveTicketInternalNotes([
          ...localStore.getTicketInternalNotes(),
          {
            id: crypto.randomUUID(),
            ticketId: params.ticketId,
            authorId: params.actor.id,
            authorName: params.actor.fullName || 'Staff',
            note: params.internalNote.trim(),
            createdAt: now,
          },
        ])
      }
    }
  },

  // ---------------- COMMUNITIES & EVENTS ADMIN ----------------
  async getManagedCommunitiesAndEvents(actor: StudentProfile): Promise<{
    communities: ManagedCommunity[]
    events: ManagedEvent[]
  }> {
    if (!canManageCommunitiesAndEvents(actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can manage communities & events.')
    }

    if (isSupabaseConfigured && supabase) {
      const [commRes, evRes] = await Promise.all([
        supabase.from('communities').select('*').order('name', { ascending: true }),
        supabase.from('events').select('*').order('starts_at', { ascending: true }),
      ])
      if (commRes.error) throw new Error(`Failed to load communities: ${commRes.error.message}`)
      if (evRes.error) throw new Error(`Failed to load events: ${evRes.error.message}`)

      return {
        communities: ((commRes.data ?? []) as Record<string, unknown>[]).map(
          mapCommunityRowToManaged,
        ),
        events: ((evRes.data ?? []) as Record<string, unknown>[]).map(mapEventRowToManaged),
      }
    }

    const flags = localStore.getManagedCommunityFlags()
    const communities: ManagedCommunity[] = localStore
      .getCommunities(SEED_COMMUNITIES)
      .map((c) => ({ ...c, isArchived: Boolean(flags[c.id]) }))
    const events = localStore.getManagedEvents(buildInitialManagedEvents())

    return { communities, events }
  },

  async saveCommunityAsAdmin(params: {
    actor: StudentProfile
    id?: string
    name: string
    description: string
    category: string
    isPrivate: boolean
    isArchived?: boolean
  }): Promise<ManagedCommunity> {
    if (!canManageCommunitiesAndEvents(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can manage communities.')
    }

    if (isSupabaseConfigured && supabase) {
      const isEdit = Boolean(params.id)
      const payload = {
        name: params.name.trim(),
        description: params.description.trim(),
        category: params.category.trim(),
        is_private: params.isPrivate,
        ...(params.isArchived !== undefined ? { is_archived: params.isArchived } : {}),
      }

      const query = isEdit
        ? supabase.from('communities').update(payload).eq('id', params.id!).select('*').single()
        : supabase
            .from('communities')
            .insert({
              ...payload,
              slug: buildUniqueSlug(params.name),
              is_archived: Boolean(params.isArchived),
              is_demo_content: false,
              created_by: params.actor.id,
            })
            .select('*')
            .single()

      const { data, error } = await query
      if (error) throw new Error(`Failed to save community: ${error.message}`)
      const saved = mapCommunityRowToManaged(data as Record<string, unknown>)

      await recordAudit({
        actor: params.actor,
        action: isEdit ? 'community.updated' : 'community.created',
        targetEntity: 'community',
        targetId: saved.id,
        metadata: { isPrivate: saved.isPrivate, isArchived: saved.isArchived },
      })

      return saved
    }

    const communities = localStore.getCommunities(SEED_COMMUNITIES)
    const existing = params.id ? communities.find((c) => c.id === params.id) : null
    const now = new Date().toISOString()

    const savedGroup: CommunityGroup = {
      id: existing?.id ?? crypto.randomUUID(),
      slug:
        existing?.slug ??
        params.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
      name: params.name.trim(),
      description: params.description.trim(),
      category: params.category.trim(),
      countryId: existing?.countryId ?? null,
      universityId: existing?.universityId ?? null,
      isPrivate: params.isPrivate,
      isDemoContent: existing?.isDemoContent ?? false,
      createdBy: existing?.createdBy ?? params.actor.id,
      createdAt: existing?.createdAt ?? now,
    }

    localStore.saveCommunities(
      existing
        ? communities.map((c) => (c.id === existing.id ? savedGroup : c))
        : [savedGroup, ...communities],
    )

    const flags = localStore.getManagedCommunityFlags()
    if (params.isArchived !== undefined) {
      flags[savedGroup.id] = params.isArchived
      localStore.saveManagedCommunityFlags(flags)
    }

    await recordAudit({
      actor: params.actor,
      action: existing ? 'community.updated' : 'community.created',
      targetEntity: 'community',
      targetId: savedGroup.id,
      metadata: { isPrivate: savedGroup.isPrivate, isArchived: Boolean(flags[savedGroup.id]) },
    })

    return { ...savedGroup, isArchived: Boolean(flags[savedGroup.id]) }
  },

  async saveEventAsAdmin(params: {
    actor: StudentProfile
    id?: string
    title: string
    description: string
    category: string
    location: string
    startsAt: string
    capacity: number
    status: AdminEventStatus
  }): Promise<ManagedEvent> {
    if (!canManageCommunitiesAndEvents(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can manage events.')
    }

    const startIso = new Date(params.startsAt).toISOString()
    const endIso = new Date(new Date(params.startsAt).getTime() + 2 * 60 * 60 * 1000).toISOString()

    if (isSupabaseConfigured && supabase) {
      const isEdit = Boolean(params.id)
      const payload = {
        title: params.title.trim(),
        description: params.description.trim(),
        category: params.category.trim(),
        location: params.location.trim(),
        starts_at: startIso,
        ends_at: endIso,
        capacity: params.capacity,
        status: params.status,
      }

      const query = isEdit
        ? supabase.from('events').update(payload).eq('id', params.id!).select('*').single()
        : supabase
            .from('events')
            .insert({
              ...payload,
              slug: buildUniqueSlug(params.title),
              is_demo_content: false,
            })
            .select('*')
            .single()

      const { data, error } = await query
      if (error) throw new Error(`Failed to save event: ${error.message}`)
      const saved = mapEventRowToManaged(data as Record<string, unknown>)

      await recordAudit({
        actor: params.actor,
        action: isEdit ? 'event.updated' : 'event.created',
        targetEntity: 'event',
        targetId: saved.id,
        metadata: { status: saved.status, capacity: saved.capacity },
      })

      return saved
    }

    const events = localStore.getManagedEvents(buildInitialManagedEvents())
    const existing = params.id ? events.find((e) => e.id === params.id) : null

    const saved: ManagedEvent = {
      id: existing?.id ?? crypto.randomUUID(),
      slug:
        existing?.slug ??
        params.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category.trim(),
      countryId: existing?.countryId ?? null,
      universityId: existing?.universityId ?? null,
      location: params.location.trim(),
      startsAt: startIso,
      endsAt: endIso,
      capacity: params.capacity,
      status: params.status,
      isDemoContent: existing?.isDemoContent ?? false,
    }

    localStore.saveManagedEvents(
      existing ? events.map((e) => (e.id === existing.id ? saved : e)) : [saved, ...events],
    )

    await recordAudit({
      actor: params.actor,
      action: existing ? 'event.updated' : 'event.created',
      targetEntity: 'event',
      targetId: saved.id,
      metadata: { status: saved.status, capacity: saved.capacity },
    })

    return saved
  },

  // ---------------- ANNOUNCEMENTS ----------------
  async getAnnouncements(actor: StudentProfile): Promise<PlatformAnnouncement[]> {
    if (!canManageAnnouncements(actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can view announcements.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('platform_announcements')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)

      return (data ?? []).map((a) => ({
        id: a.id as string,
        title: a.title as string,
        message: a.message as string,
        targetCountryId: (a.target_country_id as string | null) ?? null,
        targetUniversityId: (a.target_university_id as string | null) ?? null,
        actionUrl: (a.action_url as string) ?? '/notifications',
        status: a.status as 'Draft' | 'Sent',
        recipientsCount: Number(a.recipients_count ?? 0),
        createdBy: (a.created_by as string | null) ?? null,
        sentAt: (a.sent_at as string | null) ?? null,
        createdAt: a.created_at as string,
      }))
    }

    return localStore.getAnnouncements()
  },

  async sendAnnouncement(params: {
    actor: StudentProfile
    title: string
    message: string
    targetCountryId?: string | null
    targetUniversityId?: string | null
    actionUrl?: string
  }): Promise<PlatformAnnouncement> {
    if (!canManageAnnouncements(params.actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can send announcements.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('send_platform_announcement', {
        p_title: params.title.trim(),
        p_message: params.message.trim(),
        p_target_country_id: params.targetCountryId || null,
        p_target_university_id: params.targetUniversityId || null,
        p_action_url: params.actionUrl?.trim() || '/notifications',
      })
      if (error) throw new Error(error.message)
      const list = await this.getAnnouncements(params.actor)
      const found = list.find((item) => item.id === data)
      if (!found) {
        throw new Error('Announcement was dispatched but could not be reloaded from the database.')
      }
      return found
    }

    const now = new Date().toISOString()
    const annId = crypto.randomUUID()
    const allProfiles = Object.values(localStore.getProfiles())

    const recipients = allProfiles.filter(
      (p) =>
        (p.accountStatus ?? 'active') === 'active' &&
        p.inAppNotifications &&
        (!params.targetCountryId || p.destinationCountryId === params.targetCountryId) &&
        (!params.targetUniversityId || p.universityId === params.targetUniversityId),
    )

    for (const recipient of recipients) {
      await notificationService.createLocalOrOwnNotification({
        userId: recipient.id,
        type: 'system',
        title: params.title.trim(),
        message: params.message.trim(),
        actionUrl: params.actionUrl?.trim() || '/notifications',
        dedupKey: `ann:${annId}:${recipient.id}`,
      })
    }

    const created: PlatformAnnouncement = {
      id: annId,
      title: params.title.trim(),
      message: params.message.trim(),
      targetCountryId: params.targetCountryId || null,
      targetUniversityId: params.targetUniversityId || null,
      actionUrl: params.actionUrl?.trim() || '/notifications',
      status: 'Sent',
      recipientsCount: recipients.length,
      createdBy: params.actor.id,
      sentAt: now,
      createdAt: now,
    }

    localStore.saveAnnouncements([created, ...localStore.getAnnouncements()])

    await recordAudit({
      actor: params.actor,
      action: 'announcement.sent',
      targetEntity: 'platform_announcement',
      targetId: created.id,
      metadata: {
        recipientsCount: created.recipientsCount,
        targetCountryId: created.targetCountryId,
      },
    })

    return created
  },

  // ---------------- ANALYTICS & AUDIT LOGS ----------------
  async getAnalyticsSnapshot(params: {
    actor: StudentProfile
    countries: Country[]
    countryFilter?: string
  }): Promise<PlatformAnalyticsSnapshot> {
    if (
      !canViewAnalytics(params.actor.role) &&
      !canModerateCommunity(params.actor.role) &&
      !canManageSupportTickets(params.actor.role)
    ) {
      throw new Error('Unauthorized: staff or admin role required.')
    }

    const countryNameMap = new Map(params.countries.map((c) => [c.id, c.name]))
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000

    if (isSupabaseConfigured && supabase) {
      let profQuery = supabase
        .from('profiles')
        .select('id, home_country_id, destination_country_id, account_status, last_active_at, updated_at, created_at')
      if (params.countryFilter && params.countryFilter !== 'all') {
        profQuery = profQuery.eq('destination_country_id', params.countryFilter)
      }

      const [profRes, ticketRes, eventRes, regRes, commRes, reportRes, postRes] =
        await Promise.all([
          profQuery,
          supabase.from('support_tickets').select('id, status'),
          supabase.from('events').select('id, title'),
          supabase.from('event_registrations').select('event_id').eq('status', 'registered'),
          supabase.from('communities').select('id'),
          supabase.from('community_reports').select('id, status'),
          supabase.from('community_posts').select('id'),
        ])

      if (profRes.error) throw new Error(profRes.error.message)
      if (ticketRes.error) throw new Error(ticketRes.error.message)
      if (eventRes.error) throw new Error(eventRes.error.message)
      if (regRes.error) throw new Error(regRes.error.message)
      if (commRes.error) throw new Error(commRes.error.message)
      if (reportRes.error) throw new Error(reportRes.error.message)
      if (postRes.error) throw new Error(postRes.error.message)

      const profilesData = profRes.data ?? []
      const ticketsData = ticketRes.data ?? []
      const eventsData = eventRes.data ?? []
      const regsData = regRes.data ?? []
      const communitiesData = commRes.data ?? []
      const reportsData = reportRes.data ?? []
      const postsData = postRes.data ?? []

      const destCounts = new Map<string, number>()
      const homeCounts = new Map<string, number>()
      for (const s of profilesData) {
        const dId = s.destination_country_id as string | null
        const hId = s.home_country_id as string | null
        const dName = (dId && countryNameMap.get(dId)) || 'Unspecified'
        const hName = (hId && countryNameMap.get(hId)) || 'Unspecified'
        destCounts.set(dName, (destCounts.get(dName) ?? 0) + 1)
        homeCounts.set(hName, (homeCounts.get(hName) ?? 0) + 1)
      }

      const ticketStatusCounts = new Map<string, number>()
      for (const t of ticketsData) {
        const st = t.status as string
        ticketStatusCounts.set(st, (ticketStatusCounts.get(st) ?? 0) + 1)
      }

      return {
        isDemoData: false,
        totalStudents: profilesData.length,
        activeStudents7d: profilesData.filter(
          (s) =>
            (s.account_status as string) === 'active' &&
            new Date((s.last_active_at as string) || (s.updated_at as string)).getTime() >=
              sevenDaysAgo,
        ).length,
        suspendedStudents: profilesData.filter(
          (s) => (s.account_status as string) === 'suspended',
        ).length,
        totalCommunities: communitiesData.length,
        totalEvents: eventsData.length,
        openTickets: ticketsData.filter(
          (t) => t.status === 'Open' || t.status === 'In Progress',
        ).length,
        pendingReports: reportsData.filter((r) =>
          ['open', 'reviewed', 'Pending', 'Under Review'].includes(r.status as string),
        ).length,
        destinationDistribution: Array.from(destCounts.entries()).map(([label, count]) => ({
          label,
          count,
        })),
        homeDistribution: Array.from(homeCounts.entries()).map(([label, count]) => ({
          label,
          count,
        })),
        registrationTrend: [
          { label: 'Total Registered', count: profilesData.length },
        ],
        ticketStatusDistribution: Array.from(ticketStatusCounts.entries()).map(
          ([label, count]) => ({ label, count }),
        ),
        moduleUsage: [
          { label: 'Community Posts', count: postsData.length },
          { label: 'Support Tickets', count: ticketsData.length },
          { label: 'Event Registrations', count: regsData.length },
        ],
        eventParticipation: eventsData.slice(0, 5).map((ev) => ({
          label: String(ev.title),
          count: regsData.filter((r) => r.event_id === ev.id).length,
        })),
      }
    }

    const students = getPreviewStudentProfiles().filter(
      (s) => !params.countryFilter || params.countryFilter === 'all' || s.destinationCountryId === params.countryFilter,
    )

    const destCounts = new Map<string, number>()
    const homeCounts = new Map<string, number>()

    for (const s of students) {
      const dName = (s.destinationCountryId && countryNameMap.get(s.destinationCountryId)) || 'Unspecified'
      destCounts.set(dName, (destCounts.get(dName) ?? 0) + 1)

      const hName = (s.homeCountryId && countryNameMap.get(s.homeCountryId)) || 'Unspecified'
      homeCounts.set(hName, (homeCounts.get(hName) ?? 0) + 1)
    }

    const tickets = localStore.getSupportTickets()
    const ticketStatusCounts = new Map<string, number>()
    for (const t of tickets) {
      ticketStatusCounts.set(t.status, (ticketStatusCounts.get(t.status) ?? 0) + 1)
    }

    const events = localStore.getManagedEvents(buildInitialManagedEvents())
    const regs = localStore.getEventRegistrations().filter((r) => r.status === 'registered')
    const communities = localStore.getCommunities(SEED_COMMUNITIES)
    const reports = localStore.getReports()
    const reportsMeta = localStore.getAdminReportsMeta()

    const pendingReports = reports.filter((r) => {
      const status = reportsMeta[r.id]?.status ?? (r.status === 'open' ? 'Pending' : 'Action Taken')
      return status === 'Pending' || status === 'Under Review'
    }).length

    return {
      isDemoData: !isSupabaseConfigured,
      totalStudents: students.length,
      activeStudents7d: students.filter(
        (s) =>
          (s.accountStatus ?? 'active') === 'active' &&
          new Date(s.lastActiveAt || s.updatedAt).getTime() >= sevenDaysAgo,
      ).length,
      suspendedStudents: students.filter((s) => s.accountStatus === 'suspended').length,
      totalCommunities: communities.length,
      totalEvents: events.length,
      openTickets: tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length,
      pendingReports,
      destinationDistribution: Array.from(destCounts.entries()).map(([label, count]) => ({
        label,
        count,
      })),
      homeDistribution: Array.from(homeCounts.entries()).map(([label, count]) => ({
        label,
        count,
      })),
      registrationTrend: [
        { label: 'Week 1', count: Math.max(1, Math.floor(students.length * 0.4)) },
        { label: 'Week 2', count: Math.max(1, Math.ceil(students.length * 0.6)) },
      ],
      ticketStatusDistribution: Array.from(ticketStatusCounts.entries()).map(([label, count]) => ({
        label,
        count,
      })),
      moduleUsage: [
        { label: 'Checklists', count: Object.keys(localStore.getProfiles()).length },
        { label: 'Community Posts', count: localStore.getCommunityPosts(SEED_COMMUNITY_POSTS).length },
        { label: 'Support Tickets', count: tickets.length },
      ],
      eventParticipation: events.slice(0, 5).map((ev) => ({
        label: ev.title.replace(' (Sample Event)', ''),
        count: regs.filter((r) => r.eventId === ev.id).length,
      })),
    }
  },

  async getAuditLogs(actor: StudentProfile): Promise<AuditLogEntry[]> {
    if (!canViewAuditLogs(actor.role)) {
      throw new Error('Unauthorized: only Admin or Super Admin can inspect audit logs.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
      if (error) throw new Error(error.message)

      const rows = data ?? []
      const actorNameMap = await resolveStaffDirectoryNames(
        rows.map((row) => (row.actor_id as string | null) ?? null),
      )

      return rows.map((row) => {
        const actorId = (row.actor_id as string | null) ?? null
        return {
          id: row.id as string,
          actorId: actorId ?? 'system',
          actorName: actorId ? actorNameMap.get(actorId) || actorId : 'System',
          actorRole: row.actor_role as AuditLogEntry['actorRole'],
          action: row.action as string,
          targetEntity: row.target_entity as string,
          targetId: row.target_id as string,
          metadata: (row.metadata as AuditLogEntry['metadata']) ?? {},
          createdAt: row.created_at as string,
        }
      })
    }

    return localStore.getAuditLogs()
  },
}
