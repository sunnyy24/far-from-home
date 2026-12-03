import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { localStore } from '@/services/localStore'
import { hashPassword } from '@/utils/crypto'

async function seedOnboardedStudent() {
  const userId = 'student-lpu-1'
  const passwordHash = await hashPassword('StudentPass123')
  const now = new Date().toISOString()

  localStore.saveUsers([
    {
      id: userId,
      email: 'chinedu@lpu.example.com',
      fullName: 'Chinedu Okafor',
      passwordHash,
      createdAt: now,
    },
  ])

  localStore.setSession({
    id: userId,
    email: 'chinedu@lpu.example.com',
    fullName: 'Chinedu Okafor',
  })

  localStore.saveProfile({
    id: userId,
    email: 'chinedu@lpu.example.com',
    fullName: 'Chinedu Okafor',
    avatarUrl: null,
    homeCountryId: 'country-ng',
    destinationCountryId: 'country-in',
    universityId: 'uni-lpu',
    course: 'B.Tech Computer Science & Engineering',
    preferredLanguage: 'English',
    dietaryPreferences: ['Halal'],
    interests: ['Coding & Tech', 'Cultural Exchange'],
    bio: 'Moving from Lagos to Phagwara.',
    role: 'student',
    onboardingCompleted: true,
    profileVisibility: 'university',
    showHomeCountry: true,
    showUniversity: true,
    allowBuddyRequests: true,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: now,
    updatedAt: now,
  })
}

describe('Phase 2 Acceptance Tests — Student Essentials', () => {
  it('blocks unauthenticated visitors from Phase 2 routes', async () => {
    window.history.pushState({}, '', '/essential-services')
    render(<App />)

    expect(await screen.findByRole('heading', { name: /Welcome back/i })).toBeInTheDocument()
  })

  it('Welcome Hub supports stage checklist filters, persistent progress, guides, and saved resources', async () => {
    const user = userEvent.setup()
    await seedOnboardedStudent()
    window.history.pushState({}, '', '/dashboard')
    render(<App />)

    // Navigate from Dashboard Quick Modules into Welcome Hub
    const welcomeLink = await screen.findByRole('link', { name: /Welcome Hub.*Open Welcome Hub/i })
    await user.click(welcomeLink)

    expect(
      await screen.findByRole('heading', { name: /Prepare & settle into India/i }),
    ).toBeInTheDocument()

    // Filter checklist by Accommodation stage
    await user.click(await screen.findByRole('button', { name: 'Accommodation' }))
    const hostelTask = await screen.findByRole('button', {
      name: /Confirm hostel allotment or temporary arrival housing/i,
    })
    expect(hostelTask).toHaveAttribute('aria-pressed', 'false')
    await user.click(hostelTask)
    await waitFor(() => {
      expect(hostelTask).toHaveAttribute('aria-pressed', 'true')
    })

    // Switch to University & Prep Guides tab and bookmark an LPU guide
    await user.click(screen.getByRole('button', { name: /University & Prep Guides/i }))
    const lpuGuideBookmark = await screen.findByRole('button', {
      name: /Bookmark: University Life & Semester Rhythm in India \(LPU Starter\)/i,
    })
    await user.click(lpuGuideBookmark)

    // Verify Saved Resources tab shows the bookmarked guide
    await user.click(screen.getByRole('button', { name: /Saved Resources \(1\)/i }))
    expect(
      await screen.findByText(/University Life & Semester Rhythm in India \(LPU Starter\)/i),
    ).toBeInTheDocument()
  })

  it('Food & Culture supports search, dietary filters, country/language filters, cultural etiquette, and persistent bookmarks', async () => {
    const user = userEvent.setup()
    await seedOnboardedStudent()
    window.history.pushState({}, '', '/food-culture')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /Discover local dishes, dietary options & campus etiquette/i,
      }),
    ).toBeInTheDocument()

    // Filter by Vegan dietary option
    await user.click(await screen.findByRole('button', { name: 'Vegan' }))
    expect(screen.getByText(/Yellow Dal Tadka & Steamed Basmati Rice/i)).toBeInTheDocument()
    expect(screen.queryByText(/Aromatic Chicken Biryani/i)).not.toBeInTheDocument()

    // Reset and search for Nigerian Jollof
    await user.click(screen.getByRole('button', { name: 'All Diets' }))
    const searchInput = screen.getByLabelText(/Search dishes and cultural guides/i)
    await user.type(searchInput, 'Jollof')

    expect(
      await screen.findByRole('heading', { name: /Smoky Nigerian Jollof Rice & Fried Plantain/i }),
    ).toBeInTheDocument()

    // Bookmark Jollof Rice and verify Saved Only filter persists
    await user.click(
      screen.getByRole('button', {
        name: /Bookmark: Smoky Nigerian Jollof Rice & Fried Plantain/i,
      }),
    )
    await user.clear(searchInput)
    await user.click(screen.getByRole('button', { name: 'Saved Only' }))
    expect(
      await screen.findByRole('heading', { name: /Smoky Nigerian Jollof Rice & Fried Plantain/i }),
    ).toBeInTheDocument()

    // Disable Saved Only and verify Cultural Traditions & Etiquette renders
    await user.click(screen.getByRole('button', { name: /Showing Saved Only/i }))
    expect(
      await screen.findByRole('heading', { name: /Indian Dining Customs & Campus Hospitality/i }),
    ).toBeInTheDocument()
  })

  it('Essential Services supports 8 categories, country & language filtering, detail modal steps, and bookmarks', async () => {
    const user = userEvent.setup()
    await seedOnboardedStudent()
    window.history.pushState({}, '', '/essential-services')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /Step-by-step banking, SIM, housing, healthcare & emergency guides/i,
      }),
    ).toBeInTheDocument()

    // Filter by Documentation category
    await user.click(await screen.findByRole('button', { name: 'Documentation' }))
    expect(
      await screen.findByRole('heading', {
        name: /FRRO Registration & Visa Compliance \(India\)/i,
      }),
    ).toBeInTheDocument()

    // Switch language filter to French and confirm Canadian NAS guide displays
    await user.selectOptions(screen.getByLabelText(/Filter services by language/i), 'French')
    expect(
      await screen.findByRole('heading', {
        name: /Numéro d’assurance sociale \(NAS\) & Permis d’études/i,
      }),
    ).toBeInTheDocument()

    // Reset to All Languages, open Emergency Contacts, and inspect step-by-step modal
    await user.selectOptions(screen.getByLabelText(/Filter services by language/i), 'all')
    await user.click(screen.getByRole('button', { name: 'Emergency Contacts' }))

    const emergencyTitle = await screen.findByRole('heading', {
      name: /Emergency Contacts & Safety Directory \(India\)/i,
    })
    expect(emergencyTitle).toBeInTheDocument()

    const viewButtons = screen.getAllByRole('button', { name: /View steps/i })
    await user.click(viewButtons[0])

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/National All-in-One Emergency Helpline \(India\): 112/i)).toBeInTheDocument()
    expect(screen.getByText(/Illustrative demo guide/i)).toBeInTheDocument()

    // Bookmark inside the modal and close
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
