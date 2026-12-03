import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import type {
  OnboardingPayload,
  PrivacySettingsPayload,
  ProfileSettingsPayload,
  StudentProfile,
} from '@/types'
import { validateAvatarFile } from '@/utils/validation'

interface ProfileRow {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  home_country_id: string | null
  destination_country_id: string | null
  university_id: string | null
  course: string
  preferred_language: string
  dietary_preferences: string[]
  interests: string[]
  bio: string
  role: 'student' | 'moderator' | 'support_staff' | 'admin' | 'super_admin'
  account_status?: 'active' | 'suspended' | 'pending_verification'
  suspension_reason?: string
  suspended_at?: string | null
  last_active_at?: string
  onboarding_completed: boolean
  profile_visibility: 'public' | 'university' | 'connections_only' | 'private'
  show_home_country: boolean
  show_university: boolean
  allow_buddy_requests: boolean
  email_notifications: boolean
  in_app_notifications: boolean
  created_at: string
  updated_at: string
}

function mapProfileRow(row: ProfileRow): StudentProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name ?? '',
    avatarUrl: row.avatar_url,
    homeCountryId: row.home_country_id,
    destinationCountryId: row.destination_country_id,
    universityId: row.university_id,
    course: row.course ?? '',
    preferredLanguage: row.preferred_language ?? 'English',
    dietaryPreferences: row.dietary_preferences ?? [],
    interests: row.interests ?? [],
    bio: row.bio ?? '',
    role: row.role,
    accountStatus: row.account_status ?? 'active',
    suspensionReason: row.suspension_reason ?? '',
    suspendedAt: row.suspended_at ?? null,
    lastActiveAt: row.last_active_at ?? row.updated_at,
    onboardingCompleted: row.onboarding_completed,
    profileVisibility: row.profile_visibility,
    showHomeCountry: row.show_home_country,
    showUniversity: row.show_university,
    allowBuddyRequests: row.allow_buddy_requests,
    emailNotifications: row.email_notifications,
    inAppNotifications: row.in_app_notifications,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.readAsDataURL(file)
  })
}

export const profileService = {
  async getProfile(userId: string): Promise<StudentProfile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw new Error(error.message)
      return data ? mapProfileRow(data as ProfileRow) : null
    }

    return localStore.getProfile(userId)
  },

  async uploadAvatar(userId: string, file: File): Promise<string> {
    const validationError = validateAvatarFile(file)
    if (validationError) throw new Error(validationError)

    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${userId}/avatar-${Date.now()}.${ext}`

      const { error } = await supabase.storage.from('avatars').upload(path, file, {
        upsert: true,
        contentType: file.type,
      })

      if (error) throw new Error(error.message)

      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      return data.publicUrl
    }

    return readFileAsDataUrl(file)
  },

  async completeOnboarding(
    userId: string,
    email: string,
    payload: OnboardingPayload,
  ): Promise<StudentProfile> {
    const resolvedUniversityId = payload.universityId === 'other' ? null : payload.universityId

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: userId,
            email,
            full_name: payload.fullName.trim(),
            home_country_id: payload.homeCountryId,
            destination_country_id: payload.destinationCountryId,
            university_id: resolvedUniversityId,
            course: payload.course.trim(),
            preferred_language: payload.preferredLanguage,
            dietary_preferences: payload.dietaryPreferences,
            interests: payload.interests,
            bio: payload.bio?.trim() ?? '',
            avatar_url: payload.avatarUrl ?? null,
            onboarding_completed: true,
          },
          { onConflict: 'id' },
        )
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      return mapProfileRow(data as ProfileRow)
    }

    const existing = localStore.getProfile(userId)
    const now = new Date().toISOString()
    const updated: StudentProfile = {
      id: userId,
      email,
      fullName: payload.fullName.trim(),
      avatarUrl: payload.avatarUrl ?? existing?.avatarUrl ?? null,
      homeCountryId: payload.homeCountryId,
      destinationCountryId: payload.destinationCountryId,
      universityId: resolvedUniversityId,
      customUniversityName:
        payload.universityId === 'other' ? payload.customUniversityName?.trim() : undefined,
      course: payload.course.trim(),
      preferredLanguage: payload.preferredLanguage,
      dietaryPreferences: payload.dietaryPreferences,
      interests: payload.interests,
      bio: payload.bio?.trim() ?? existing?.bio ?? '',
      role: existing?.role ?? 'student',
      onboardingCompleted: true,
      profileVisibility: existing?.profileVisibility ?? 'university',
      showHomeCountry: existing?.showHomeCountry ?? true,
      showUniversity: existing?.showUniversity ?? true,
      allowBuddyRequests: existing?.allowBuddyRequests ?? true,
      emailNotifications: existing?.emailNotifications ?? true,
      inAppNotifications: existing?.inAppNotifications ?? true,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    localStore.saveProfile(updated)
    return updated
  },

  async updateProfile(userId: string, payload: ProfileSettingsPayload): Promise<StudentProfile> {
    const resolvedUniversityId = payload.universityId === 'other' ? null : payload.universityId

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: payload.fullName.trim(),
          home_country_id: payload.homeCountryId,
          destination_country_id: payload.destinationCountryId,
          university_id: resolvedUniversityId,
          course: payload.course.trim(),
          preferred_language: payload.preferredLanguage,
          dietary_preferences: payload.dietaryPreferences,
          interests: payload.interests,
          bio: payload.bio.trim(),
          avatar_url: payload.avatarUrl,
        })
        .eq('id', userId)
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      return mapProfileRow(data as ProfileRow)
    }

    const existing = localStore.getProfile(userId)
    if (!existing) throw new Error('Student profile not found.')

    const updated: StudentProfile = {
      ...existing,
      fullName: payload.fullName.trim(),
      homeCountryId: payload.homeCountryId,
      destinationCountryId: payload.destinationCountryId,
      universityId: resolvedUniversityId,
      customUniversityName:
        payload.universityId === 'other' ? payload.customUniversityName?.trim() : undefined,
      course: payload.course.trim(),
      preferredLanguage: payload.preferredLanguage,
      dietaryPreferences: payload.dietaryPreferences,
      interests: payload.interests,
      bio: payload.bio.trim(),
      avatarUrl: payload.avatarUrl,
      updatedAt: new Date().toISOString(),
    }

    localStore.saveProfile(updated)
    return updated
  },

  async updatePrivacySettings(
    userId: string,
    payload: PrivacySettingsPayload,
  ): Promise<StudentProfile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          profile_visibility: payload.profileVisibility,
          show_home_country: payload.showHomeCountry,
          show_university: payload.showUniversity,
          allow_buddy_requests: payload.allowBuddyRequests,
          email_notifications: payload.emailNotifications,
          in_app_notifications: payload.inAppNotifications,
        })
        .eq('id', userId)
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      return mapProfileRow(data as ProfileRow)
    }

    const existing = localStore.getProfile(userId)
    if (!existing) throw new Error('Student profile not found.')

    const updated: StudentProfile = {
      ...existing,
      ...payload,
      updatedAt: new Date().toISOString(),
    }

    localStore.saveProfile(updated)
    return updated
  },
}

