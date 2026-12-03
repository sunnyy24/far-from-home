export type UserRole =
  | 'student'
  | 'moderator'
  | 'support_staff'
  | 'admin'
  | 'super_admin'

export type AccountStatus = 'active' | 'suspended' | 'pending_verification'

export type ProfileVisibility = 'public' | 'university' | 'connections_only' | 'private'

export type ChecklistCategory =
  | 'before_arrival'
  | 'first_day'
  | 'first_week'
  | 'documentation'
  | 'accommodation'
  | 'transportation'

export type SupportedContentLanguage = 'English' | 'Hindi' | 'French' | 'German'

export type GuideModule = 'welcome_hub' | 'essential_services'

export type GuideCategory =
  | 'university_life'
  | 'accommodation_prep'
  | 'transportation_prep'
  | 'banking'
  | 'sim_cards'
  | 'transportation'
  | 'accommodation'
  | 'documentation'
  | 'healthcare'
  | 'local_services'
  | 'emergency_contacts'

export interface GuideUsefulLink {
  label: string
  url: string
}

export interface ResourceGuide {
  id: string
  slug: string
  module: GuideModule
  countryId: string | null
  category: GuideCategory
  language: SupportedContentLanguage
  title: string
  description: string
  steps: string[]
  usefulLinks: GuideUsefulLink[]
  isDemoContent: boolean
  verificationNote: string
  lastUpdatedAt: string
}

export type FoodCategory =
  | 'campus_meals'
  | 'staples'
  | 'street_food'
  | 'breakfast'
  | 'beverages'

export interface FoodItem {
  id: string
  slug: string
  countryId: string
  name: string
  category: FoodCategory
  language: SupportedContentLanguage
  description: string
  dietaryTags: string[]
  spiceLevel: 'mild' | 'medium' | 'spicy'
  imageUrl: string
  tips: string
  isDemoContent: boolean
  lastUpdatedAt: string
}

export type CulturalCategory =
  | 'traditions'
  | 'etiquette'
  | 'dining_customs'
  | 'campus_culture'

export interface CulturalGuide {
  id: string
  slug: string
  countryId: string
  category: CulturalCategory
  language: SupportedContentLanguage
  title: string
  summary: string
  dos: string[]
  donts: string[]
  isDemoContent: boolean
  lastUpdatedAt: string
}

export type BookmarkItemType = 'guide' | 'food_item' | 'cultural_guide'

export interface SavedBookmark {
  id: string
  userId: string
  itemType: BookmarkItemType
  itemId: string
  createdAt: string
}

// ============================================================
// Phase 3 Types — Community Connect, Language, Support
// ============================================================

export interface DiscoverableStudent {
  id: string
  firstName: string
  fullName: string
  avatarUrl: string | null
  homeCountryId: string | null
  destinationCountryId: string | null
  universityId: string | null
  customUniversityName?: string
  course: string
  preferredLanguage: string
  interests: string[]
  bio: string
  allowBuddyRequests: boolean
  profileVisibility: ProfileVisibility
  profileCompletionPercent?: number
}

export interface BuddyMatchSuggestion {
  student: DiscoverableStudent
  reasons: string[]
  sharedInterests: string[]
}

export type ConnectionRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'

export interface ConnectionRequest {
  id: string
  senderId: string
  receiverId: string
  status: ConnectionRequestStatus
  message: string
  createdAt: string
  updatedAt: string
}

export interface StudentConnection {
  id: string
  userA: string
  userB: string
  createdAt: string
}

export interface BlockedUserRecord {
  id: string
  blockerId: string
  blockedId: string
  reason: string
  createdAt: string
}

export interface CommunityGroup {
  id: string
  slug: string
  name: string
  description: string
  category: string
  countryId: string | null
  universityId: string | null
  isPrivate: boolean
  isDemoContent: boolean
  createdBy: string | null
  createdAt: string
}

export interface CommunityMember {
  id: string
  communityId: string
  userId: string
  displayName: string
  avatarUrl: string | null
  role: 'member' | 'moderator'
  joinedAt: string
}

export interface CommunityPost {
  id: string
  communityId: string
  authorId: string
  authorName: string
  authorAvatarUrl: string | null
  title: string
  content: string
  likeUserIds: string[]
  isHidden: boolean
  isDemoContent: boolean
  createdAt: string
}

export interface CommunityComment {
  id: string
  postId: string
  authorId: string
  authorName: string
  authorAvatarUrl: string | null
  content: string
  isHidden: boolean
  createdAt: string
}

export type ReportTargetType = 'profile' | 'post' | 'comment'
export type ReportStatus = 'open' | 'reviewed' | 'resolved' | 'dismissed'

export interface ContentReport {
  id: string
  reporterId: string
  targetType: ReportTargetType
  targetId: string
  reason: string
  details: string
  status: ReportStatus
  createdAt: string
}

export interface CampusEvent {
  id: string
  slug: string
  title: string
  description: string
  category: string
  countryId: string | null
  universityId: string | null
  location: string
  startsAt: string
  endsAt: string
  capacity: number
  isDemoContent: boolean
}

export interface EventRegistration {
  id: string
  eventId: string
  userId: string
  displayName: string
  isPublicAttendee: boolean
  status: 'registered' | 'cancelled'
  createdAt: string
}

export type PhraseCategory =
  | 'Greetings'
  | 'Introducing yourself'
  | 'University and classroom'
  | 'Accommodation'
  | 'Food and restaurants'
  | 'Shopping'
  | 'Transportation'
  | 'Healthcare'
  | 'Banking'
  | 'Emergency communication'
  | 'Making friends'

export interface LanguagePhrase {
  id: string
  slug: string
  sourceLanguage: SupportedContentLanguage
  targetLanguage: SupportedContentLanguage
  category: PhraseCategory
  originalText: string
  translatedText: string
  pronunciation: string | null
  isDemoContent: boolean
}

export interface ConversationLine {
  speaker: string
  originalText: string
  translatedText: string
  pronunciation?: string
}

export interface LanguageConversation {
  id: string
  slug: string
  title: string
  situationKey: string
  sourceLanguage: SupportedContentLanguage
  targetLanguage: SupportedContentLanguage
  lines: ConversationLine[]
  isDemoContent: boolean
}

export interface LanguagePreferences {
  nativeLanguage: SupportedContentLanguage
  learningLanguage: SupportedContentLanguage
}

export interface PracticeProgress {
  attempted: number
  correct: number
  completedPhraseIds: string[]
}

export type FaqCategory =
  | 'University admission'
  | 'Immigration and documentation'
  | 'Accommodation'
  | 'Banking'
  | 'Healthcare'
  | 'Transportation'
  | 'Food and culture'
  | 'Campus life'
  | 'Technology and internet'

export interface SupportFaq {
  id: string
  slug: string
  category: FaqCategory
  question: string
  answer: string
  verificationNote: string | null
  helpfulCount: number
  notHelpfulCount: number
}

export type TicketCategory =
  | 'Account and login'
  | 'University documentation'
  | 'Accommodation'
  | 'Banking and finance'
  | 'Healthcare navigation'
  | 'Community safety'
  | 'Technical issue'
  | 'Other'

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export type TicketStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting for Student'
  | 'Resolved'
  | 'Closed'

export interface SupportTicket {
  id: string
  userId: string
  subject: string
  category: TicketCategory
  description: string
  priority: TicketPriority
  status: TicketStatus
  attachmentName: string | null
  createdAt: string
  updatedAt: string
}

export interface SupportTicketMessage {
  id: string
  ticketId: string
  senderId: string
  senderRole: 'student' | 'support'
  senderName: string
  message: string
  createdAt: string
}

// ============================================================
// Phase 4 Types — Admin, Moderation, Content Lifecycle, Audit
// ============================================================

export type ContentStatus = 'Draft' | 'Published' | 'Archived' | 'Needs Review'

export type ContentEntityType =
  | 'welcome_guide'
  | 'service_guide'
  | 'food_item'
  | 'cultural_guide'
  | 'language_phrase'
  | 'support_faq'

export interface ManagedContentItem {
  id: string
  entityType: ContentEntityType
  title: string
  summary: string
  countryId: string | null
  language: SupportedContentLanguage
  category: string
  status: ContentStatus
  isVerified: boolean
  verificationSource: string
  verifiedAt: string | null
  requiresVerificationSource: boolean
  updatedAt: string
}

export type ModerationStatus = 'Pending' | 'Under Review' | 'Action Taken' | 'Dismissed'

export interface AdminReportItem {
  id: string
  targetType: ReportTargetType
  targetId: string
  targetPreview: string
  targetAuthorId?: string
  reason: string
  details: string
  status: ModerationStatus
  assignedModeratorId: string | null
  moderationReason: string
  createdAt: string
  updatedAt: string
}

export interface TicketInternalNote {
  id: string
  ticketId: string
  authorId: string
  authorName: string
  note: string
  createdAt: string
}

export interface TicketStatusHistoryEntry {
  id: string
  ticketId: string
  changedBy: string
  fromStatus: TicketStatus | null
  toStatus: TicketStatus
  createdAt: string
}

export interface AdminTicketView extends SupportTicket {
  studentName: string
  assignedStaffId: string | null
  resolvedAt: string | null
}

export type AdminEventStatus = 'Draft' | 'Published' | 'Cancelled'

export interface ManagedEvent extends CampusEvent {
  status: AdminEventStatus
}

export interface ManagedCommunity extends CommunityGroup {
  isArchived: boolean
}

export interface PlatformAnnouncement {
  id: string
  title: string
  message: string
  targetCountryId: string | null
  targetUniversityId: string | null
  actionUrl: string
  status: 'Draft' | 'Sent'
  recipientsCount: number
  createdBy: string | null
  sentAt: string | null
  createdAt: string
}

export interface AuditLogEntry {
  id: string
  actorId: string
  actorName: string
  actorRole: UserRole | 'system'
  action: string
  targetEntity: string
  targetId: string
  metadata: Record<string, string | number | boolean | null>
  createdAt: string
}

export interface PlatformAnalyticsSnapshot {
  isDemoData: boolean
  totalStudents: number
  activeStudents7d: number
  suspendedStudents: number
  totalCommunities: number
  totalEvents: number
  openTickets: number
  pendingReports: number
  destinationDistribution: Array<{ label: string; count: number }>
  homeDistribution: Array<{ label: string; count: number }>
  registrationTrend: Array<{ label: string; count: number }>
  ticketStatusDistribution: Array<{ label: string; count: number }>
  moduleUsage: Array<{ label: string; count: number }>
  eventParticipation: Array<{ label: string; count: number }>
}

export interface Country {
  id: string
  name: string
  code: string
  region: string
  primaryLanguage: string
  currencyCode: string
  isDestinationSupported: boolean
}

export interface University {
  id: string
  countryId: string
  name: string
  city: string
  stateOrProvince?: string
  websiteUrl?: string
  internationalOfficeEmail?: string
}

export interface StudentProfile {
  id: string
  email: string
  fullName: string
  avatarUrl: string | null
  homeCountryId: string | null
  destinationCountryId: string | null
  universityId: string | null
  customUniversityName?: string
  course: string
  preferredLanguage: string
  dietaryPreferences: string[]
  interests: string[]
  bio: string
  role: UserRole
  accountStatus?: AccountStatus
  suspensionReason?: string
  suspendedAt?: string | null
  lastActiveAt?: string
  onboardingCompleted: boolean
  profileVisibility: ProfileVisibility
  showHomeCountry: boolean
  showUniversity: boolean
  allowBuddyRequests: boolean
  emailNotifications: boolean
  inAppNotifications: boolean
  createdAt: string
  updatedAt: string
}

export interface ArrivalChecklistItem {
  id: string
  userId: string
  itemKey: string
  title: string
  category: ChecklistCategory
  isCompleted: boolean
  completedAt: string | null
}

export interface NotificationItem {
  id: string
  userId: string
  type: 'welcome' | 'checklist' | 'system' | 'community' | 'support' | 'language'
  title: string
  message: string
  actionUrl?: string
  dedupKey?: string
  isRead: boolean
  createdAt: string
}

export interface AuthUser {
  id: string
  email: string
  fullName: string
}

export interface OnboardingPayload {
  fullName: string
  homeCountryId: string
  destinationCountryId: string
  universityId: string
  customUniversityName?: string
  course: string
  preferredLanguage: string
  dietaryPreferences: string[]
  interests: string[]
  bio?: string
  avatarUrl?: string | null
}

export interface ProfileSettingsPayload {
  fullName: string
  homeCountryId: string
  destinationCountryId: string
  universityId: string
  customUniversityName?: string
  course: string
  preferredLanguage: string
  dietaryPreferences: string[]
  interests: string[]
  bio: string
  avatarUrl: string | null
}

export interface PrivacySettingsPayload {
  profileVisibility: ProfileVisibility
  showHomeCountry: boolean
  showUniversity: boolean
  allowBuddyRequests: boolean
  emailNotifications: boolean
  inAppNotifications: boolean
}

