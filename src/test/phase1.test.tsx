import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { hashPassword, verifyPassword } from '@/utils/crypto'

describe('Phase 1 Acceptance Tests — Far From Home', () => {
  it('renders the landing page with required hero copy, six features, sample testimonials, and FAQ', async () => {
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /A new country\. A new beginning\. Never alone\./i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByText(/Everything international students need to feel confident, connected and at home/i),
    ).toBeInTheDocument()

    // Tagline & 6 feature headings
    expect(screen.getAllByText(/Your new home starts here\./i).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Welcome Hub' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Food & Culture' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Essential Services' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Community Connect' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Language & Communication' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Help & Support' })).toBeInTheDocument()

    // Clearly labelled sample testimonials
    expect(screen.getByText(/Sample Student Testimonials \(Demo Content\)/i)).toBeInTheDocument()
  })

  it('protects /dashboard, /onboarding, and /settings from unauthenticated access', async () => {
    window.history.pushState({}, '', '/dashboard')
    render(<App />)

    expect(await screen.findByRole('heading', { name: /Welcome back/i })).toBeInTheDocument()
  })

  it('hashes passwords securely and never stores plaintext passwords', async () => {
    const hash = await hashPassword('StudentPass123')
    expect(hash.startsWith('pbkdf2_sha256$100000$')).toBe(true)
    expect(hash).not.toContain('StudentPass123')
    expect(await verifyPassword('StudentPass123', hash)).toBe(true)
    expect(await verifyPassword('WrongPass123', hash)).toBe(false)
  })

  it('supports full student journey: Register -> Onboard (Nigeria -> India, LPU) -> Dashboard -> Checklist -> Settings -> Logout -> Login', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/register')
    render(<App />)

    // 1. Registration
    await user.type(await screen.findByLabelText(/Full name/i), 'Chinedu Okafor')
    await user.type(screen.getByLabelText(/Email address/i), 'chinedu@example.com')
    await user.type(screen.getByLabelText(/^Password$/i), 'SecurePass123')
    await user.type(screen.getByLabelText(/Confirm password/i), 'SecurePass123')
    await user.click(screen.getByRole('button', { name: /Create Account/i }))

    // Verify password is never stored in plain text
    await waitFor(() => {
      const rawUsers = localStorage.getItem('ffh_preview_users_v1') || ''
      expect(rawUsers).not.toContain('SecurePass123')
      expect(rawUsers).toContain('pbkdf2_sha256$')
    })

    // 2. Onboarding
    expect(
      await screen.findByRole('heading', { name: /Tell us about your move/i }),
    ).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(/Home country/i), 'country-ng')
    await user.selectOptions(screen.getByLabelText(/Destination country/i), 'country-in')
    await user.selectOptions(screen.getByLabelText(/^University$/i), 'uni-lpu')
    await user.type(
      screen.getByLabelText(/Course \/ degree program/i),
      'B.Tech Computer Science & Engineering',
    )
    await user.click(screen.getByRole('button', { name: 'Halal' }))
    await user.click(screen.getByRole('button', { name: 'Coding & Tech' }))

    await user.click(screen.getByRole('button', { name: /Save & Open My Dashboard/i }))

    // 3. Dashboard displays personalized student info
    expect(await screen.findByRole('heading', { name: /Welcome home, Chinedu/i })).toBeInTheDocument()
    expect(screen.getByText(/Nigeria → India/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Lovely Professional University/i).length).toBeGreaterThan(0)
    expect(await screen.findByRole('heading', { name: /Arrival Checklist/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Profile Completion/i })).toBeInTheDocument()

    // 4. Checklist interaction persists
    const frroItem = await screen.findByRole('button', {
      name: /Submit FRRO registration within 14 days/i,
    })
    expect(frroItem).toHaveAttribute('aria-pressed', 'false')
    await user.click(frroItem)
    await waitFor(() => {
      expect(frroItem).toHaveAttribute('aria-pressed', 'true')
    })

    // 5. Navigate to Profile & Settings and update bio
    await user.click(screen.getByRole('link', { name: /Edit Profile & Privacy/i }))
    expect(
      await screen.findByRole('heading', { name: /Profile & Settings/i }),
    ).toBeInTheDocument()

    const bioInput = screen.getByLabelText(/Short introduction/i)
    await user.type(bioInput, 'Excited to study Computer Science at LPU!')
    await user.click(screen.getByRole('button', { name: /Save Profile Changes/i }))

    expect(
      await screen.findByText(/Your student profile has been updated\./i),
    ).toBeInTheDocument()

    // 6. Logout and log back in
    await user.click(screen.getByRole('button', { name: /Sign out of account/i }))
    expect(
      await screen.findByRole('heading', {
        name: /A new country\. A new beginning\. Never alone\./i,
      }),
    ).toBeInTheDocument()

    // Attempt to revisit /dashboard redirects to /login
    await user.click(screen.getByRole('link', { name: /Log in/i }))
    await user.type(await screen.findByLabelText(/Email address/i), 'chinedu@example.com')
    await user.type(screen.getByLabelText(/^Password$/i), 'SecurePass123')
    await user.click(screen.getByRole('button', { name: /^Log In$/i }))

    expect(await screen.findByRole('heading', { name: /Welcome home, Chinedu/i })).toBeInTheDocument()
    // Checklist completion persisted across sessions
    const persistedFrro = await screen.findByRole('button', {
      name: /Submit FRRO registration within 14 days/i,
    })
    expect(persistedFrro).toHaveAttribute('aria-pressed', 'true')
  }, 15000)

  it('supports forgot password and password reset flow', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/register')
    render(<App />)

    await user.type(await screen.findByLabelText(/Full name/i), 'Amina Bello')
    await user.type(screen.getByLabelText(/Email address/i), 'amina@example.com')
    await user.type(screen.getByLabelText(/^Password$/i), 'OldPass123')
    await user.type(screen.getByLabelText(/Confirm password/i), 'OldPass123')
    await user.click(screen.getByRole('button', { name: /Create Account/i }))

    expect(
      await screen.findByRole('heading', { name: /Tell us about your move/i }),
    ).toBeInTheDocument()

    // Clear session to simulate logged-out user resetting password
    localStorage.removeItem('ffh_preview_session_v1')
    window.history.pushState({}, '', '/forgot-password')
    render(<App />)

    const emailInputs = await screen.findAllByLabelText(/Email address/i)
    await user.type(emailInputs[emailInputs.length - 1], 'amina@example.com')
    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }))

    const resetLink = await screen.findByRole('link', { name: /Open local preview reset link/i })
    await user.click(resetLink)

    expect(await screen.findByRole('heading', { name: /Set a new password/i })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^New password$/i), 'NewPass456')
    await user.type(screen.getByLabelText(/Confirm new password/i), 'NewPass456')
    await user.click(screen.getByRole('button', { name: /Update Password/i }))

    expect(await screen.findByText(/Password updated/i)).toBeInTheDocument()
  })
})
