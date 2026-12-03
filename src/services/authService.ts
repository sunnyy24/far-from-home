import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import type { AuthUser, StudentProfile } from '@/types'
import { hashPassword, verifyPassword } from '@/utils/crypto'

export interface AuthActionResult {
  user: AuthUser
  requiresEmailVerification?: boolean
}

export interface PasswordResetRequestResult {
  message: string
  previewResetLink?: string
}

function createEmptyProfile(user: AuthUser): StudentProfile {
  const now = new Date().toISOString()
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: null,
    homeCountryId: null,
    destinationCountryId: null,
    universityId: null,
    course: '',
    preferredLanguage: 'English',
    dietaryPreferences: [],
    interests: [],
    bio: '',
    role: 'student',
    onboardingCompleted: false,
    profileVisibility: 'university',
    showHomeCountry: true,
    showUniversity: true,
    allowBuddyRequests: true,
    emailNotifications: true,
    inAppNotifications: true,
    createdAt: now,
    updatedAt: now,
  }
}

export const authService = {
  async getCurrentUser(): Promise<AuthUser | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.getUser()
      if (error || !data.user) return null
      return {
        id: data.user.id,
        email: data.user.email ?? '',
        fullName: (data.user.user_metadata?.full_name as string | undefined) ?? '',
      }
    }

    return localStore.getSession()
  },

  async register(params: {
    fullName: string
    email: string
    password: string
  }): Promise<AuthActionResult> {
    const email = params.email.trim().toLowerCase()
    const fullName = params.fullName.trim()

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: params.password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })

      if (error) throw new Error(error.message)
      if (!data.user) throw new Error('Registration did not return a user record.')

      const authUser: AuthUser = {
        id: data.user.id,
        email: data.user.email ?? email,
        fullName,
      }

      return {
        user: authUser,
        requiresEmailVerification: !data.session,
      }
    }

    // Local Preview Mode (secure PBKDF2 password hashing)
    const users = localStore.getUsers()
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.')
    }

    const passwordHash = await hashPassword(params.password)
    const newUserId = crypto.randomUUID()
    const now = new Date().toISOString()

    users.push({
      id: newUserId,
      email,
      fullName,
      passwordHash,
      createdAt: now,
    })
    localStore.saveUsers(users)

    const authUser: AuthUser = { id: newUserId, email, fullName }
    localStore.setSession(authUser)
    localStore.saveProfile(createEmptyProfile(authUser))

    return { user: authUser, requiresEmailVerification: false }
  },

  async login(params: { email: string; password: string }): Promise<AuthUser> {
    const email = params.email.trim().toLowerCase()

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: params.password,
      })

      if (error) throw new Error(error.message)
      if (!data.user) throw new Error('Unable to sign in. Please try again.')

      return {
        id: data.user.id,
        email: data.user.email ?? email,
        fullName: (data.user.user_metadata?.full_name as string | undefined) ?? '',
      }
    }

    const users = localStore.getUsers()
    const matched = users.find((u) => u.email.toLowerCase() === email)
    if (!matched) {
      throw new Error('Invalid email or password.')
    }

    const valid = await verifyPassword(params.password, matched.passwordHash)
    if (!valid) {
      throw new Error('Invalid email or password.')
    }

    const authUser: AuthUser = {
      id: matched.id,
      email: matched.email,
      fullName: matched.fullName,
    }
    localStore.setSession(authUser)

    if (!localStore.getProfile(matched.id)) {
      localStore.saveProfile(createEmptyProfile(authUser))
    }

    return authUser
  },

  async logout(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut()
      if (error) throw new Error(error.message)
      return
    }

    localStore.setSession(null)
  },

  async requestPasswordReset(emailInput: string): Promise<PasswordResetRequestResult> {
    const email = emailInput.trim().toLowerCase()

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw new Error(error.message)

      return {
        message: 'If an account matches this email, a password reset link has been sent.',
      }
    }

    // Local Preview Mode: create short-lived token for end-to-end testing
    const users = localStore.getUsers()
    const matched = users.find((u) => u.email.toLowerCase() === email)
    if (!matched) {
      return {
        message: 'If an account matches this email, a password reset link has been generated.',
      }
    }

    const token = crypto.randomUUID()
    const tokens = localStore.getResetTokens().filter((t) => t.expiresAt > Date.now())
    tokens.push({
      token,
      userId: matched.id,
      email: matched.email,
      expiresAt: Date.now() + 30 * 60 * 1000,
    })
    localStore.saveResetTokens(tokens)

    return {
      message: 'Password reset link generated for local preview testing.',
      previewResetLink: `/reset-password?token=${encodeURIComponent(token)}`,
    }
  },

  async resetPassword(params: { newPassword: string; token?: string | null }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: params.newPassword })
      if (error) throw new Error(error.message)
      return
    }

    const newHash = await hashPassword(params.newPassword)
    const users = localStore.getUsers()

    if (params.token) {
      const tokens = localStore.getResetTokens()
      const matchedToken = tokens.find(
        (t) => t.token === params.token && t.expiresAt > Date.now(),
      )
      if (!matchedToken) {
        throw new Error('This reset link is invalid or has expired.')
      }

      const updatedUsers = users.map((u) =>
        u.id === matchedToken.userId ? { ...u, passwordHash: newHash } : u,
      )
      localStore.saveUsers(updatedUsers)
      localStore.saveResetTokens(tokens.filter((t) => t.token !== params.token))
      return
    }

    const session = localStore.getSession()
    if (!session) {
      throw new Error('Please use a valid reset link or sign in first.')
    }

    const updatedUsers = users.map((u) =>
      u.id === session.id ? { ...u, passwordHash: newHash } : u,
    )
    localStore.saveUsers(updatedUsers)
  },

  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) {
          callback(null)
          return
        }
        callback({
          id: session.user.id,
          email: session.user.email ?? '',
          fullName: (session.user.user_metadata?.full_name as string | undefined) ?? '',
        })
      })
      return () => subscription.unsubscribe()
    }

    return () => undefined
  },
}

