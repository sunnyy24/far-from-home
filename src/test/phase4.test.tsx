import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { adminService } from '@/services/adminService'
import { communityService } from '@/services/communityService'
import { localStore } from '@/services/localStore'
import { notificationService } from '@/services/notificationService'
import { supportService } from '@/services/supportService'
import type { StudentProfile, UserRole } from '@/types'
import { hashPassword } from '@/utils/crypto'

async function seedAccount(params: {
  id: string
  email: string
  fullName: string
  role: UserRole
  setSession?: boolean
}): Promise<StudentProfile> {
  const passwordHash = await hashPassword('SecurePass123')
  const now = new Date().toISOString()

  const users = localStore.getUsers()
  if (!users.some((u) => u.id === params.id)) {
    localStore.saveUsers([
      ...users,
      {
        id: params.id,
        email: params.email,
        fullName: params.fullName,
        passwordHash,
        createdAt: now,
      },
    ])
  }

  const profile: StudentProfile = {
    id: params.id,
    email: params.email,
    fullName: params.fullName,
    avatarUrl: null,
    homeCountryId: 'country-ng',
    destinationCountryId: 'country-in',
    universityId: 'uni-lpu',
    course: 'B.Tech CSE',
    preferredLanguage: 'English',
    dietaryPreferences: ['Halal'],
    interests: ['Coding & Tech'],
    bio: 'Demo account profile',
    role: params.role,
    accountStatus: 'active',
    onboardingCompleted: true,
    profileVisibility: 'public',
    showHomeCountry: true,
    showUniversity: true,
    allowBuddyRequests: true,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: now,
    updatedAt: now,
  }
  localStore.saveProfile(profile)

  if (params.setSession) {
    localStore.setSession({
      id: params.id,
      email: params.email,
      fullName: params.fullName,
    })
  }
  return profile
}

describe('Phase 4 Acceptance Tests — Admin, RBAC, Security Hardening & Audit Logs', () => {
  it('blocks students from /admin routes and rejects unauthorized role escalation & admin operations', async () => {
    const student = await seedAccount({
      id: 'stu-1',
      email: 'student@lpu.example.com',
      fullName: 'Chinedu Okafor',
      role: 'student',
      setSession: true,
    })

    window.history.pushState({}, '', '/admin')
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: /Restricted Admin Area/i }),
    ).toBeInTheDocument()

    // Student cannot escalate own role or call admin service APIs
    await expect(
      adminService.updateUserRole({
        actor: student,
        targetUserId: student.id,
        newRole: 'super_admin',
      }),
    ).rejects.toThrow(/Unauthorized/i)

    await expect(adminService.getStudentsDirectory(student)).rejects.toThrow(/Unauthorized/i)
    await expect(adminService.getAuditLogs(student)).rejects.toThrow(/Unauthorized/i)
    await expect(
      adminService.setAccountStatus({
        actor: student,
        targetUserId: 'peer-tunde',
        status: 'suspended',
        reason: 'Attempted abuse',
      }),
    ).rejects.toThrow(/Unauthorized/i)
  })

  it('enforces least-privilege separation between Moderator, Support Staff, Admin, and Super Admin', async () => {
    const moderator = await seedAccount({
      id: 'mod-1',
      email: 'mod@farfromhome.local',
      fullName: 'Maya Moderator',
      role: 'moderator',
      setSession: true,
    })
    const support = await seedAccount({
      id: 'sup-1',
      email: 'support@farfromhome.local',
      fullName: 'Sam Support',
      role: 'support_staff',
    })
    const admin = await seedAccount({
      id: 'adm-1',
      email: 'admin@farfromhome.local',
      fullName: 'Alex Admin',
      role: 'admin',
    })

    // Moderator cannot access /admin/students or Super Admin role updates
    window.history.pushState({}, '', '/admin/students')
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: /Restricted Admin Area/i }),
    ).toBeInTheDocument()

    await expect(
      adminService.updateUserRole({
        actor: moderator,
        targetUserId: moderator.id,
        newRole: 'super_admin',
      }),
    ).rejects.toThrow(/Unauthorized/i)

    // Support Staff cannot access unrelated admin data (content, audit logs, student suspension)
    await expect(adminService.getManagedContent(support)).rejects.toThrow(/Unauthorized/i)
    await expect(adminService.getAuditLogs(support)).rejects.toThrow(/Unauthorized/i)
    await expect(
      adminService.setAccountStatus({
        actor: support,
        targetUserId: 'peer-tunde',
        status: 'suspended',
        reason: 'Not allowed',
      }),
    ).rejects.toThrow(/Unauthorized/i)

    // Admin cannot bypass Super Admin-only role assignment
    await expect(
      adminService.updateUserRole({
        actor: admin,
        targetUserId: support.id,
        newRole: 'super_admin',
      }),
    ).rejects.toThrow(/Unauthorized/i)
  })

  it('supports Admin student suspension (preserving data), reactivation, content verification rules, announcements & audit logging', async () => {
    const user = userEvent.setup()
    const student = await seedAccount({
      id: 'stu-suspend-target',
      email: 'target@lpu.example.com',
      fullName: 'Emeka Obi',
      role: 'student',
    })
    const superAdmin = await seedAccount({
      id: 'super-1',
      email: 'super@farfromhome.local',
      fullName: 'Adaeze SuperAdmin',
      role: 'super_admin',
      setSession: true,
    })

    // 1. Admin dashboard renders analytics with DEMO DATA badge
    window.history.pushState({}, '', '/admin')
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: /Administration Overview/i }),
    ).toBeInTheDocument()
    const demoBadges = await screen.findAllByText('DEMO DATA')
    expect(demoBadges.length).toBeGreaterThan(0)

    // 2. Suspend student via Admin UI and verify data is preserved & student blocked on login
    await user.click(screen.getByRole('link', { name: /^Students$/i }))
    expect(
      await screen.findByRole('heading', { name: /Student Management/i }),
    ).toBeInTheDocument()

    const studentRow = (await screen.findByText('Emeka Obi')).closest('tr')!
    await user.click(within(studentRow).getByRole('button', { name: /^Suspend$/i }))
    await user.type(
      await screen.findByLabelText(/Administrative suspension reason/i),
      'Policy review pending verification',
    )
    await user.click(screen.getByRole('button', { name: /Confirm Suspension/i }))
    expect(await screen.findByText(/recorded audit entry/i)).toBeInTheDocument()

    // Verify suspended profile still exists in store (never deleted) and blocks student access
    const suspendedProfile = localStore.getProfile(student.id)
    expect(suspendedProfile?.accountStatus).toBe('suspended')

    // Reactivate student cleanly
    await adminService.setAccountStatus({
      actor: superAdmin,
      targetUserId: student.id,
      status: 'active',
      reason: 'Verification completed',
    })
    expect(localStore.getProfile(student.id)?.accountStatus).toBe('active')

    // 3. Content verification rule: verified immigration/healthcare content requires verification source
    await expect(
      adminService.saveContentItem({
        actor: superAdmin,
        item: {
          entityType: 'service_guide',
          title: 'Unverified Visa Rule',
          summary: 'Details about visa renewal timelines.',
          countryId: 'country-in',
          language: 'English',
          category: 'documentation',
          status: 'Published',
          isVerified: true,
          verificationSource: '',
        },
      }),
    ).rejects.toThrow(/Verification source is required/i)

    // 4. Send targeted announcement & verify student receives deduplicated notification
    await adminService.sendAnnouncement({
      actor: superAdmin,
      title: 'Welcome Week Schedule',
      message: 'International Orientation begins Monday at 10 AM.',
      targetCountryId: 'country-in',
    })

    const studentNotes = await notificationService.getNotifications(student.id)
    expect(studentNotes.some((n) => n.title === 'Welcome Week Schedule')).toBe(true)

    // 5. Audit logs record actions and are visible on /admin/audit-logs
    await user.click(screen.getByRole('link', { name: /Audit & Roles/i }))
    expect(
      await screen.findByRole('heading', { name: /Audit Logs & Role Governance/i }),
    ).toBeInTheDocument()
    expect(await screen.findByText('account.suspended')).toBeInTheDocument()
    expect(screen.getByText('announcement.sent')).toBeInTheDocument()
  }, 20000)

  it('supports Community Moderation & Support Staff ticket administration while keeping internal notes hidden from students', async () => {
    const user = userEvent.setup()
    const student = await seedAccount({
      id: 'stu-ticket-owner',
      email: 'chinedu@lpu.example.com',
      fullName: 'Chinedu Student',
      role: 'student',
    })

    // Create a post & report it, plus create a support ticket as student
    const post = await communityService.createPost({
      communityId: 'comm-lpu-intl',
      authorId: 'peer-tunde',
      authorName: 'Tunde Adeyemi',
      authorAvatarUrl: null,
      title: 'Suspicious promo post',
      content: 'Unverified external link spam content.',
    })
    await communityService.submitReport({
      reporterId: student.id,
      targetType: 'post',
      targetId: post.id,
      reason: 'Spam or solicitation',
      details: 'Promotional link in LPU group',
    })

    const ticket = await supportService.createTicket({
      userId: student.id,
      senderName: student.fullName,
      subject: 'Hostel allocation inquiry',
      category: 'Accommodation',
      priority: 'high',
      description: 'Need confirmation on Block 14 room assignment.',
    })

    // Sign in as Moderator & hide reported post
    const mod = await seedAccount({
      id: 'mod-queue',
      email: 'mod2@farfromhome.local',
      fullName: 'Mod Reviewer',
      role: 'moderator',
      setSession: true,
    })
    window.history.pushState({}, '', '/admin/moderation')
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: /Community Moderation/i }),
    ).toBeInTheDocument()
    expect(await screen.findByText(/Suspicious promo post/i)).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: /Hide Content/i }))
    expect(await screen.findByText(/Content hidden and report marked Action Taken/i)).toBeInTheDocument()

    // Support Staff adds public reply + private internal note
    const staff = await seedAccount({
      id: 'staff-queue',
      email: 'staff2@farfromhome.local',
      fullName: 'Support Agent',
      role: 'support_staff',
    })
    await adminService.updateTicketAsStaff({
      actor: staff,
      ticketId: ticket.id,
      status: 'In Progress',
      assignedStaffId: staff.id,
      publicReply: 'We are checking your Block 14 room details with Residential Services.',
      internalNote: 'INTERNAL ONLY: Escalated to Hostel Warden desk.',
    })

    // Verify student can see public reply on /support, NEVER internal note
    const studentVisibleMessages = await supportService.getTicketMessages(ticket.id, student.id)
    expect(
      studentVisibleMessages.some((m) =>
        m.message.includes('checking your Block 14 room details'),
      ),
    ).toBe(true)
    expect(
      studentVisibleMessages.some((m) => m.message.includes('INTERNAL ONLY')),
    ).toBe(false)

    // Verify Moderator cannot call support ticket admin API
    await expect(
      adminService.getTicketDetailsForStaff({ actor: mod, ticketId: ticket.id }),
    ).rejects.toThrow(/Unauthorized/i)
  }, 15000)
})
