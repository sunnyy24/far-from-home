import type {
  AdminEventStatus,
  AdminReportItem,
  ArrivalChecklistItem,
  AuditLogEntry,
  AuthUser,
  BlockedUserRecord,
  CommunityComment,
  CommunityGroup,
  CommunityMember,
  CommunityPost,
  ConnectionRequest,
  ContentReport,
  EventRegistration,
  LanguagePreferences,
  ManagedCommunity,
  ManagedContentItem,
  ManagedEvent,
  NotificationItem,
  PlatformAnnouncement,
  PracticeProgress,
  SavedBookmark,
  StudentConnection,
  StudentProfile,
  SupportTicket,
  SupportTicketMessage,
  TicketInternalNote,
  TicketStatus,
  TicketStatusHistoryEntry,
} from '@/types'

const KEYS = {
  USERS: 'ffh_preview_users_v1',
  SESSION: 'ffh_preview_session_v1',
  PROFILES: 'ffh_preview_profiles_v1',
  CHECKLISTS: 'ffh_preview_checklists_v1',
  NOTIFICATIONS: 'ffh_preview_notifications_v1',
  RESET_TOKENS: 'ffh_preview_reset_tokens_v1',
  BOOKMARKS: 'ffh_preview_bookmarks_v1',
  CONNECTION_REQUESTS: 'ffh_preview_conn_requests_v1',
  CONNECTIONS: 'ffh_preview_connections_v1',
  BLOCKED_USERS: 'ffh_preview_blocked_users_v1',
  COMMUNITIES: 'ffh_preview_communities_v1',
  COMMUNITY_MEMBERS: 'ffh_preview_comm_members_v1',
  COMMUNITY_POSTS: 'ffh_preview_comm_posts_v1',
  COMMUNITY_COMMENTS: 'ffh_preview_comm_comments_v1',
  COMMUNITY_REPORTS: 'ffh_preview_comm_reports_v1',
  EVENT_REGISTRATIONS: 'ffh_preview_event_regs_v1',
  SAVED_PHRASES: 'ffh_preview_saved_phrases_v1',
  LANGUAGE_PREFS: 'ffh_preview_lang_prefs_v1',
  PRACTICE_PROGRESS: 'ffh_preview_practice_v1',
  FAQ_VOTES: 'ffh_preview_faq_votes_v1',
  SUPPORT_TICKETS: 'ffh_preview_tickets_v1',
  TICKET_MESSAGES: 'ffh_preview_ticket_msgs_v1',
  MANAGED_CONTENT: 'ffh_preview_managed_content_v1',
  ADMIN_REPORTS: 'ffh_preview_admin_reports_v1',
  TICKET_INTERNAL_NOTES: 'ffh_preview_ticket_internal_notes_v1',
  TICKET_STATUS_HISTORY: 'ffh_preview_ticket_status_hist_v1',
  TICKET_ASSIGNMENTS: 'ffh_preview_ticket_assignments_v1',
  MANAGED_COMMUNITIES: 'ffh_preview_managed_communities_v1',
  MANAGED_EVENTS: 'ffh_preview_managed_events_v1',
  ANNOUNCEMENTS: 'ffh_preview_announcements_v1',
  AUDIT_LOGS: 'ffh_preview_audit_logs_v1',
} as const

export interface StoredLocalUser {
  id: string
  email: string
  fullName: string
  passwordHash: string
  createdAt: string
}

export interface StoredResetToken {
  token: string
  userId: string
  email: string
  expiresAt: number
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export const localStore = {
  getUsers(): StoredLocalUser[] {
    return readJson<StoredLocalUser[]>(KEYS.USERS, [])
  },
  saveUsers(users: StoredLocalUser[]): void {
    writeJson(KEYS.USERS, users)
  },

  getSession(): AuthUser | null {
    return readJson<AuthUser | null>(KEYS.SESSION, null)
  },
  setSession(user: AuthUser | null): void {
    if (!user) {
      localStorage.removeItem(KEYS.SESSION)
    } else {
      writeJson(KEYS.SESSION, user)
    }
  },

  getProfiles(): Record<string, StudentProfile> {
    return readJson<Record<string, StudentProfile>>(KEYS.PROFILES, {})
  },
  getProfile(userId: string): StudentProfile | null {
    const all = this.getProfiles()
    return all[userId] ?? null
  },
  saveProfile(profile: StudentProfile): void {
    const all = this.getProfiles()
    all[profile.id] = profile
    writeJson(KEYS.PROFILES, all)
  },

  getChecklist(userId: string): ArrivalChecklistItem[] {
    const all = readJson<Record<string, ArrivalChecklistItem[]>>(KEYS.CHECKLISTS, {})
    return all[userId] ?? []
  },
  saveChecklist(userId: string, items: ArrivalChecklistItem[]): void {
    const all = readJson<Record<string, ArrivalChecklistItem[]>>(KEYS.CHECKLISTS, {})
    all[userId] = items
    writeJson(KEYS.CHECKLISTS, all)
  },

  getNotifications(userId: string): NotificationItem[] {
    const all = readJson<Record<string, NotificationItem[]>>(KEYS.NOTIFICATIONS, {})
    return all[userId] ?? []
  },
  saveNotifications(userId: string, items: NotificationItem[]): void {
    const all = readJson<Record<string, NotificationItem[]>>(KEYS.NOTIFICATIONS, {})
    all[userId] = items
    writeJson(KEYS.NOTIFICATIONS, all)
  },

  getResetTokens(): StoredResetToken[] {
    return readJson<StoredResetToken[]>(KEYS.RESET_TOKENS, [])
  },
  saveResetTokens(tokens: StoredResetToken[]): void {
    writeJson(KEYS.RESET_TOKENS, tokens)
  },

  getBookmarks(userId: string): SavedBookmark[] {
    const all = readJson<Record<string, SavedBookmark[]>>(KEYS.BOOKMARKS, {})
    return all[userId] ?? []
  },
  saveBookmarks(userId: string, bookmarks: SavedBookmark[]): void {
    const all = readJson<Record<string, SavedBookmark[]>>(KEYS.BOOKMARKS, {})
    all[userId] = bookmarks
    writeJson(KEYS.BOOKMARKS, all)
  },

  // Phase 3 Preview Store Methods
  getConnectionRequests(): ConnectionRequest[] {
    return readJson<ConnectionRequest[]>(KEYS.CONNECTION_REQUESTS, [])
  },
  saveConnectionRequests(requests: ConnectionRequest[]): void {
    writeJson(KEYS.CONNECTION_REQUESTS, requests)
  },

  getConnections(): StudentConnection[] {
    return readJson<StudentConnection[]>(KEYS.CONNECTIONS, [])
  },
  saveConnections(connections: StudentConnection[]): void {
    writeJson(KEYS.CONNECTIONS, connections)
  },

  getBlockedUsers(): BlockedUserRecord[] {
    return readJson<BlockedUserRecord[]>(KEYS.BLOCKED_USERS, [])
  },
  saveBlockedUsers(blocks: BlockedUserRecord[]): void {
    writeJson(KEYS.BLOCKED_USERS, blocks)
  },

  getCommunities(fallback: CommunityGroup[]): CommunityGroup[] {
    const existing = readJson<CommunityGroup[] | null>(KEYS.COMMUNITIES, null)
    if (!existing) {
      writeJson(KEYS.COMMUNITIES, fallback)
      return fallback
    }
    return existing
  },
  saveCommunities(items: CommunityGroup[]): void {
    writeJson(KEYS.COMMUNITIES, items)
  },

  getCommunityMembers(fallback: CommunityMember[]): CommunityMember[] {
    const existing = readJson<CommunityMember[] | null>(KEYS.COMMUNITY_MEMBERS, null)
    if (!existing) {
      writeJson(KEYS.COMMUNITY_MEMBERS, fallback)
      return fallback
    }
    return existing
  },
  saveCommunityMembers(items: CommunityMember[]): void {
    writeJson(KEYS.COMMUNITY_MEMBERS, items)
  },

  getCommunityPosts(fallback: CommunityPost[]): CommunityPost[] {
    const existing = readJson<CommunityPost[] | null>(KEYS.COMMUNITY_POSTS, null)
    if (!existing) {
      writeJson(KEYS.COMMUNITY_POSTS, fallback)
      return fallback
    }
    return existing
  },
  saveCommunityPosts(items: CommunityPost[]): void {
    writeJson(KEYS.COMMUNITY_POSTS, items)
  },

  getCommunityComments(fallback: CommunityComment[]): CommunityComment[] {
    const existing = readJson<CommunityComment[] | null>(KEYS.COMMUNITY_COMMENTS, null)
    if (!existing) {
      writeJson(KEYS.COMMUNITY_COMMENTS, fallback)
      return fallback
    }
    return existing
  },
  saveCommunityComments(items: CommunityComment[]): void {
    writeJson(KEYS.COMMUNITY_COMMENTS, items)
  },

  getReports(): ContentReport[] {
    return readJson<ContentReport[]>(KEYS.COMMUNITY_REPORTS, [])
  },
  saveReports(items: ContentReport[]): void {
    writeJson(KEYS.COMMUNITY_REPORTS, items)
  },

  getEventRegistrations(): EventRegistration[] {
    return readJson<EventRegistration[]>(KEYS.EVENT_REGISTRATIONS, [])
  },
  saveEventRegistrations(items: EventRegistration[]): void {
    writeJson(KEYS.EVENT_REGISTRATIONS, items)
  },

  getSavedPhraseIds(userId: string): string[] {
    const all = readJson<Record<string, string[]>>(KEYS.SAVED_PHRASES, {})
    return all[userId] ?? []
  },
  saveSavedPhraseIds(userId: string, ids: string[]): void {
    const all = readJson<Record<string, string[]>>(KEYS.SAVED_PHRASES, {})
    all[userId] = ids
    writeJson(KEYS.SAVED_PHRASES, all)
  },

  getLanguagePreferences(userId: string): LanguagePreferences {
    const all = readJson<Record<string, LanguagePreferences>>(KEYS.LANGUAGE_PREFS, {})
    return all[userId] ?? { nativeLanguage: 'English', learningLanguage: 'Hindi' }
  },
  saveLanguagePreferences(userId: string, prefs: LanguagePreferences): void {
    const all = readJson<Record<string, LanguagePreferences>>(KEYS.LANGUAGE_PREFS, {})
    all[userId] = prefs
    writeJson(KEYS.LANGUAGE_PREFS, all)
  },

  getPracticeProgress(userId: string): PracticeProgress {
    const all = readJson<Record<string, PracticeProgress>>(KEYS.PRACTICE_PROGRESS, {})
    return all[userId] ?? { attempted: 0, correct: 0, completedPhraseIds: [] }
  },
  savePracticeProgress(userId: string, progress: PracticeProgress): void {
    const all = readJson<Record<string, PracticeProgress>>(KEYS.PRACTICE_PROGRESS, {})
    all[userId] = progress
    writeJson(KEYS.PRACTICE_PROGRESS, all)
  },

  getFaqVotes(userId: string): Record<string, 'helpful' | 'not_helpful'> {
    const all = readJson<Record<string, Record<string, 'helpful' | 'not_helpful'>>>(
      KEYS.FAQ_VOTES,
      {},
    )
    return all[userId] ?? {}
  },
  saveFaqVotes(userId: string, votes: Record<string, 'helpful' | 'not_helpful'>): void {
    const all = readJson<Record<string, Record<string, 'helpful' | 'not_helpful'>>>(
      KEYS.FAQ_VOTES,
      {},
    )
    all[userId] = votes
    writeJson(KEYS.FAQ_VOTES, all)
  },

  getSupportTickets(): SupportTicket[] {
    return readJson<SupportTicket[]>(KEYS.SUPPORT_TICKETS, [])
  },
  saveSupportTickets(items: SupportTicket[]): void {
    writeJson(KEYS.SUPPORT_TICKETS, items)
  },

  getTicketMessages(): SupportTicketMessage[] {
    return readJson<SupportTicketMessage[]>(KEYS.TICKET_MESSAGES, [])
  },
  saveTicketMessages(items: SupportTicketMessage[]): void {
    writeJson(KEYS.TICKET_MESSAGES, items)
  },

  // Phase 4 Admin & Audit Store Methods
  getManagedContent(fallback: ManagedContentItem[]): ManagedContentItem[] {
    const existing = readJson<ManagedContentItem[] | null>(KEYS.MANAGED_CONTENT, null)
    if (!existing) {
      writeJson(KEYS.MANAGED_CONTENT, fallback)
      return fallback
    }
    return existing
  },
  saveManagedContent(items: ManagedContentItem[]): void {
    writeJson(KEYS.MANAGED_CONTENT, items)
  },

  getAdminReportsMeta(): Record<string, Partial<AdminReportItem>> {
    return readJson<Record<string, Partial<AdminReportItem>>>(KEYS.ADMIN_REPORTS, {})
  },
  saveAdminReportsMeta(meta: Record<string, Partial<AdminReportItem>>): void {
    writeJson(KEYS.ADMIN_REPORTS, meta)
  },

  getTicketInternalNotes(): TicketInternalNote[] {
    return readJson<TicketInternalNote[]>(KEYS.TICKET_INTERNAL_NOTES, [])
  },
  saveTicketInternalNotes(items: TicketInternalNote[]): void {
    writeJson(KEYS.TICKET_INTERNAL_NOTES, items)
  },

  getTicketStatusHistory(): TicketStatusHistoryEntry[] {
    return readJson<TicketStatusHistoryEntry[]>(KEYS.TICKET_STATUS_HISTORY, [])
  },
  appendTicketStatusHistory(entry: TicketStatusHistoryEntry): void {
    const current = this.getTicketStatusHistory()
    writeJson(KEYS.TICKET_STATUS_HISTORY, [...current, entry])
  },

  getTicketAssignments(): Record<string, { assignedStaffId: string | null; resolvedAt: string | null }> {
    return readJson<
      Record<string, { assignedStaffId: string | null; resolvedAt: string | null }>
    >(KEYS.TICKET_ASSIGNMENTS, {})
  },
  saveTicketAssignments(
    map: Record<string, { assignedStaffId: string | null; resolvedAt: string | null }>,
  ): void {
    writeJson(KEYS.TICKET_ASSIGNMENTS, map)
  },

  getManagedCommunityFlags(): Record<string, boolean> {
    return readJson<Record<string, boolean>>(KEYS.MANAGED_COMMUNITIES, {})
  },
  saveManagedCommunityFlags(flags: Record<string, boolean>): void {
    writeJson(KEYS.MANAGED_COMMUNITIES, flags)
  },

  getManagedEvents(fallback: ManagedEvent[]): ManagedEvent[] {
    const existing = readJson<ManagedEvent[] | null>(KEYS.MANAGED_EVENTS, null)
    if (!existing) {
      writeJson(KEYS.MANAGED_EVENTS, fallback)
      return fallback
    }
    return existing
  },
  saveManagedEvents(items: ManagedEvent[]): void {
    writeJson(KEYS.MANAGED_EVENTS, items)
  },

  getAnnouncements(): PlatformAnnouncement[] {
    return readJson<PlatformAnnouncement[]>(KEYS.ANNOUNCEMENTS, [])
  },
  saveAnnouncements(items: PlatformAnnouncement[]): void {
    writeJson(KEYS.ANNOUNCEMENTS, items)
  },

  getAuditLogs(): AuditLogEntry[] {
    return readJson<AuditLogEntry[]>(KEYS.AUDIT_LOGS, [])
  },
  appendAuditLog(entry: AuditLogEntry): void {
    const current = this.getAuditLogs()
    writeJson(KEYS.AUDIT_LOGS, [entry, ...current])
  },
}

// Re-export helper type usage check
export type { AdminEventStatus, ManagedCommunity, TicketStatus }

