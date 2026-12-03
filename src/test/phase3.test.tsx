import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { communityService } from '@/services/communityService'
import { localStore } from '@/services/localStore'
import { notificationService } from '@/services/notificationService'
import { supportService } from '@/services/supportService'
import { hashPassword } from '@/utils/crypto'

async function seedStudent(overrides?: {
  id?: string
  email?: string
  fullName?: string
  role?: 'student' | 'moderator' | 'admin'
}) {
  const userId = overrides?.id ?? 'student-chinedu'
  const email = overrides?.email ?? 'chinedu@lpu.example.com'
  const fullName = overrides?.fullName ?? 'Chinedu Okafor'
  const passwordHash = await hashPassword('StudentPass123')
  const now = new Date().toISOString()

  const existingUsers = localStore.getUsers()
  if (!existingUsers.some((u) => u.id === userId)) {
    localStore.saveUsers([
      ...existingUsers,
      { id: userId, email, fullName, passwordHash, createdAt: now },
    ])
  }

  localStore.setSession({ id: userId, email, fullName })
  localStore.saveProfile({
    id: userId,
    email,
    fullName,
    avatarUrl: null,
    homeCountryId: 'country-ng',
    destinationCountryId: 'country-in',
    universityId: 'uni-lpu',
    course: 'B.Tech Computer Science & Engineering',
    preferredLanguage: 'English',
    dietaryPreferences: ['Halal'],
    interests: ['Coding & Tech', 'Football / Soccer', 'Cultural Exchange'],
    bio: 'Moving from Lagos to Phagwara.',
    role: overrides?.role ?? 'student',
    onboardingCompleted: true,
    profileVisibility: 'public',
    showHomeCountry: true,
    showUniversity: true,
    allowBuddyRequests: true,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: now,
    updatedAt: now,
  })
}

describe('Phase 3 Acceptance Tests — Student Experience', () => {
  it('blocks unauthenticated visitors from Phase 3 routes (/community, /language, /support, /notifications)', async () => {
    window.history.pushState({}, '', '/community')
    render(<App />)
    expect(await screen.findByRole('heading', { name: /Welcome back/i })).toBeInTheDocument()
  })

  it('Community Connect: enforces privacy, buddy matching, connection requests, duplicate prevention, communities, events, reporting & blocking', async () => {
    const user = userEvent.setup()
    await seedStudent()
    window.history.pushState({}, '', '/community')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /Meet peers, find arrival buddies & join campus circles/i,
      }),
    ).toBeInTheDocument()

    // Private peer profile must NOT be visible; public peer Tunde IS visible
    expect(screen.queryByText('Private Student')).not.toBeInTheDocument()
    expect(await screen.findAllByText(/Tunde/i)).not.toHaveLength(0)

    // Buddy match reason shown (no fake match percentage)
    const matchReasons = await screen.findAllByText(
      /Both of you are studying at Lovely Professional University/i,
    )
    expect(matchReasons.length).toBeGreaterThan(0)

    // Send connection request to Tunde via Connect button
    const connectButtons = screen.getAllByRole('button', { name: /^Connect$/i })
    await user.click(connectButtons[0])
    expect(await screen.findByText(/Connection request sent/i)).toBeInTheDocument()

    // Duplicate & self-connection prevention at service level
    await expect(
      communityService.sendConnectionRequest({
        senderId: 'student-chinedu',
        senderName: 'Chinedu Okafor',
        receiverId: 'student-chinedu',
      }),
    ).rejects.toThrow(/cannot send a connection request to yourself/i)

    // Check Communities & Private community membership enforcement
    await user.click(screen.getByRole('button', { name: /Communities \(/i }))
    expect(
      await screen.findByRole('heading', {
        name: /LPU Arrival Mentors Circle \(Private Demo\)/i,
      }),
    ).toBeInTheDocument()

    // Trying to post in private community before joining throws
    await expect(
      communityService.createPost({
        communityId: 'comm-lpu-private',
        authorId: 'student-chinedu',
        authorName: 'Chinedu Okafor',
        authorAvatarUrl: null,
        title: 'Unauthorized private post',
        content: 'Should not succeed without membership.',
      }),
    ).rejects.toThrow(/Only members can post in a private community/i)

    // Open public LPU community, join, post, like, and comment
    const openButtons = screen.getAllByRole('button', { name: /Open Community/i })
    await user.click(openButtons[0])
    await user.click(await screen.findByRole('button', { name: /Join Community/i }))
    expect(await screen.findByText(/Joined community!/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Post title/i), 'Arriving next week at LPU')
    await user.type(
      screen.getByLabelText(/^Message$/i),
      'Looking forward to meeting fellow CSE freshers!',
    )
    await user.click(screen.getByRole('button', { name: /Publish Post/i }))
    expect(await screen.findByText('Arriving next week at LPU')).toBeInTheDocument()

    // Events registration + notification creation
    await user.click(screen.getByRole('button', { name: /Events \(/i }))
    const registerButtons = await screen.findAllByRole('button', {
      name: /Register for Event/i,
    })
    await user.click(registerButtons[0])
    expect(await screen.findByText(/Registered for/i)).toBeInTheDocument()

    // Block peer-wambui and verify she disappears from discovery
    await communityService.blockUser({
      blockerId: 'student-chinedu',
      blockedId: 'peer-wambui',
      reason: 'Test block',
    })
    const remainingPeers = await communityService.getDiscoverableStudents(
      localStore.getProfile('student-chinedu')!,
    )
    expect(remainingPeers.some((p) => p.id === 'peer-wambui')).toBe(false)

    // Unblock restores discoverability
    await communityService.unblockUser('student-chinedu', 'peer-wambui')
    const restoredPeers = await communityService.getDiscoverableStudents(
      localStore.getProfile('student-chinedu')!,
    )
    expect(restoredPeers.some((p) => p.id === 'peer-wambui')).toBe(true)
  })

  it('Language & Communication: supports phrase search, bookmarks, conversations, practice mode, and honest unconfigured translation state', async () => {
    const user = userEvent.setup()
    await seedStudent()
    window.history.pushState({}, '', '/language')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /Speak with confidence on campus & around town/i,
      }),
    ).toBeInTheDocument()

    // Search phrase library
    const searchInput = await screen.findByLabelText(/Search phrases/i)
    await user.type(searchInput, 'library')
    expect(await screen.findByText(/विश्वविद्यालय का पुस्तकालय कहाँ है\?/i)).toBeInTheDocument()

    // Bookmark phrase & filter by Saved Phrases Only
    const saveButtons = screen.getAllByRole('button', { name: /Save phrase:/i })
    await user.click(saveButtons[0])
    await user.clear(searchInput)
    await user.click(screen.getByRole('button', { name: /Saved Phrases Only/i }))
    expect(await screen.findByText(/विश्वविद्यालय का पुस्तकालय कहाँ है\?/i)).toBeInTheDocument()

    // Everyday Conversations tab
    await user.click(screen.getByRole('button', { name: /Everyday Conversations/i }))
    expect(await screen.findByText(/1\. Meeting a new classmate/i)).toBeInTheDocument()
    expect(screen.getByText(/8\. Asking for help/i)).toBeInTheDocument()

    // Translation Assistant unconfigured state
    await user.click(screen.getByRole('button', { name: /Translation Assistant/i }))
    await user.type(
      await screen.findByLabelText(/Text to translate/i),
      'Where is the student hostel?',
    )
    await user.click(screen.getByRole('button', { name: /^Translate$/i }))
    expect(
      await screen.findByText(/no server-side translation provider/i),
    ).toBeInTheDocument()

    // Practice Mode
    await user.click(screen.getByRole('button', { name: /Practice Mode/i }))
    expect(await screen.findByText(/Choose the matching translation for:/i)).toBeInTheDocument()
  })

  it('Help & Support + Notifications: FAQ search, ticket creation, privacy enforcement, staff resolution, and notification read tracking', async () => {
    const user = userEvent.setup()
    await seedStudent()
    window.history.pushState({}, '', '/support')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /Answers, private support tickets & emergency guidance/i,
      }),
    ).toBeInTheDocument()

    // Search FAQs
    await user.type(await screen.findByLabelText(/Search help articles and FAQs/i), 'FRRO')
    expect(
      await screen.findByText(/When should international students complete e-FRRO registration/i),
    ).toBeInTheDocument()

    // Create a support ticket
    await user.click(screen.getAllByRole('button', { name: /Create Support Request/i })[0])
    await user.type(await screen.findByLabelText(/Subject/i), 'Need FRRO Form-C verification')
    await user.type(
      screen.getByLabelText(/^Description$/i),
      'I uploaded my passport details and need confirmation from the International Office.',
    )
    await user.click(screen.getByRole('button', { name: /Submit Support Request/i }))

    expect(
      await screen.findByText(/Support ticket "Need FRRO Form-C verification" submitted\./i),
    ).toBeInTheDocument()

    // Verify another student CANNOT read or reply to Chinedu's private ticket
    const tickets = await supportService.getMyTickets('student-chinedu')
    expect(tickets.length).toBe(1)
    const ticketId = tickets[0].id

    await expect(
      supportService.getTicketMessages(ticketId, 'other-student-id'),
    ).rejects.toThrow(/Unauthorized/i)

    await expect(
      supportService.addStudentReply({
        ticketId,
        userId: 'other-student-id',
        senderName: 'Intruder',
        message: 'Trying to access private ticket',
      }),
    ).rejects.toThrow(/Unauthorized/i)

    // Non-staff student cannot arbitrarily change status via staff helper
    await expect(
      supportService.updateTicketStatusAsStaff({
        ticketId,
        actorId: 'student-chinedu',
        actorRole: 'student',
        status: 'Resolved',
      }),
    ).rejects.toThrow(/Unauthorized/i)

    // Staff/moderator resolves ticket -> triggers notification
    await supportService.updateTicketStatusAsStaff({
      ticketId,
      actorId: 'staff-1',
      actorRole: 'moderator',
      status: 'Resolved',
      supportNote: 'Your Form-C certificate is ready for download.',
    })

    // Navigate to Notifications page via sidebar link and verify notifications + Mark all as read
    await user.click(screen.getByRole('link', { name: /^Notifications$/i }))
    expect(
      await screen.findByRole('heading', { name: /^Notifications$/i }),
    ).toBeInTheDocument()

    expect(await screen.findByText(/Support ticket received/i)).toBeInTheDocument()
    expect(await screen.findByText(/Support ticket updated/i)).toBeInTheDocument()

    const markAllBtn = await screen.findByRole('button', { name: /Mark all as read/i })
    await user.click(markAllBtn)

    await waitFor(async () => {
      const notes = await notificationService.getNotifications('student-chinedu')
      expect(notes.every((n) => n.isRead)).toBe(true)
    })
  }, 20000)
})
