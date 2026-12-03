import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, Shield, User } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { StudentProfileFields } from '@/components/common/StudentProfileFields'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { authService } from '@/services/authService'
import { profileService } from '@/services/profileService'
import {
  privacySettingsSchema,
  profileSettingsSchema,
  resetPasswordSchema,
  type OnboardingFormValues,
  type PrivacySettingsFormValues,
  type ProfileSettingsFormValues,
  type ResetPasswordFormValues,
} from '@/utils/validation'

export function ProfileSettingsPage() {
  const { user, profile, countries, universities, setProfileState, logout } = useAuth()
  const navigate = useNavigate()

  const [avatarOverride, setAvatarOverride] = useState<string | null | undefined>(undefined)
  const avatarUrl = avatarOverride !== undefined ? avatarOverride : (profile?.avatarUrl ?? null)
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [privacyFeedback, setPrivacyFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const profileForm = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      fullName: profile?.fullName || '',
      homeCountryId: profile?.homeCountryId || '',
      destinationCountryId: profile?.destinationCountryId || '',
      universityId: profile?.universityId || '',
      customUniversityName: profile?.customUniversityName || '',
      course: profile?.course || '',
      preferredLanguage: profile?.preferredLanguage || 'English',
      dietaryPreferences: profile?.dietaryPreferences ?? [],
      interests: profile?.interests ?? [],
      bio: profile?.bio || '',
    },
  })

  const privacyForm = useForm<PrivacySettingsFormValues>({
    resolver: zodResolver(privacySettingsSchema),
    defaultValues: {
      profileVisibility: profile?.profileVisibility ?? 'university',
      showHomeCountry: profile?.showHomeCountry ?? true,
      showUniversity: profile?.showUniversity ?? true,
      allowBuddyRequests: profile?.allowBuddyRequests ?? true,
      emailNotifications: profile?.emailNotifications ?? true,
      inAppNotifications: profile?.inAppNotifications ?? true,
    },
  })

  const passwordForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  useEffect(() => {
    if (profile) {
      profileForm.reset({
        fullName: profile.fullName,
        homeCountryId: profile.homeCountryId || '',
        destinationCountryId: profile.destinationCountryId || '',
        universityId: profile.universityId || (profile.customUniversityName ? 'other' : ''),
        customUniversityName: profile.customUniversityName || '',
        course: profile.course,
        preferredLanguage: profile.preferredLanguage,
        dietaryPreferences: profile.dietaryPreferences,
        interests: profile.interests,
        bio: profile.bio,
      })
      privacyForm.reset({
        profileVisibility: profile.profileVisibility,
        showHomeCountry: profile.showHomeCountry,
        showUniversity: profile.showUniversity,
        allowBuddyRequests: profile.allowBuddyRequests,
        emailNotifications: profile.emailNotifications,
        inAppNotifications: profile.inAppNotifications,
      })
    }
  }, [profile, profileForm, privacyForm])

  const handleSaveProfile = async (values: ProfileSettingsFormValues) => {
    if (!user) return
    setProfileFeedback(null)
    try {
      const updated = await profileService.updateProfile(user.id, {
        ...values,
        avatarUrl,
      })
      setProfileState(updated)
      setProfileFeedback({ type: 'success', text: 'Your student profile has been updated.' })
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      })
    }
  }

  const handleSavePrivacy = async (values: PrivacySettingsFormValues) => {
    if (!user) return
    setPrivacyFeedback(null)
    try {
      const updated = await profileService.updatePrivacySettings(user.id, values)
      setProfileState(updated)
      setPrivacyFeedback({
        type: 'success',
        text: 'Privacy and notification preferences saved.',
      })
    } catch (err) {
      setPrivacyFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save privacy preferences.',
      })
    }
  }

  const handleChangePassword = async (values: ResetPasswordFormValues) => {
    setPasswordFeedback(null)
    try {
      await authService.resetPassword({ newPassword: values.password })
      passwordForm.reset()
      setPasswordFeedback({ type: 'success', text: 'Password updated successfully.' })
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      })
    }
  }

  const handleSignOut = async () => {
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <DashboardShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Profile &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Manage your student details, visibility controls, and account security.
          </p>
        </div>

        {/* 1. Profile Editing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <User className="h-5 w-5" aria-hidden="true" />
              Student Profile
            </CardTitle>
            <CardDescription>
              Keep your destination university, dietary preferences, and bio up to date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={profileForm.handleSubmit(handleSaveProfile)}
              className="space-y-6"
              noValidate
            >
              {profileFeedback && (
                <Alert variant={profileFeedback.type}>{profileFeedback.text}</Alert>
              )}

              <StudentProfileFields
                userId={user?.id || 'student'}
                email={user?.email || ''}
                countries={countries}
                universities={universities}
                avatarUrl={avatarUrl}
                onAvatarChange={setAvatarOverride}
                register={
                  profileForm.register as unknown as ReturnType<
                    typeof useForm<OnboardingFormValues>
                  >['register']
                }
                control={
                  profileForm.control as unknown as ReturnType<
                    typeof useForm<OnboardingFormValues>
                  >['control']
                }
                errors={profileForm.formState.errors}
                watch={
                  profileForm.watch as unknown as ReturnType<
                    typeof useForm<OnboardingFormValues>
                  >['watch']
                }
                setValue={
                  profileForm.setValue as unknown as ReturnType<
                    typeof useForm<OnboardingFormValues>
                  >['setValue']
                }
              />

              <div className="flex justify-end">
                <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 2. Privacy & Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Shield className="h-5 w-5" aria-hidden="true" />
              Privacy &amp; Notifications
            </CardTitle>
            <CardDescription>
              Your email address is never shown publicly. Control what fellow students can view.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={privacyForm.handleSubmit(handleSavePrivacy)}
              className="space-y-5"
              noValidate
            >
              {privacyFeedback && (
                <Alert variant={privacyFeedback.type}>{privacyFeedback.text}</Alert>
              )}

              <Select
                label="Profile visibility"
                options={[
                  { value: 'public', label: 'Public — Discoverable by verified students' },
                  { value: 'university', label: 'University only — Same host university peers' },
                  { value: 'connections_only', label: 'Connections only — Accepted buddies' },
                  { value: 'private', label: 'Private — Hidden from student discovery' },
                ]}
                {...privacyForm.register('profileVisibility')}
              />

              <div className="space-y-3 rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/50 p-4">
                {[
                  {
                    name: 'showHomeCountry' as const,
                    title: 'Display home country',
                    desc: 'Help peers from your home country find and welcome you.',
                  },
                  {
                    name: 'showUniversity' as const,
                    title: 'Display destination university',
                    desc: 'Show your campus name on student discovery cards.',
                  },
                  {
                    name: 'allowBuddyRequests' as const,
                    title: 'Allow buddy requests',
                    desc: 'Let fellow international students send connection requests.',
                  },
                  {
                    name: 'inAppNotifications' as const,
                    title: 'In-app notifications',
                    desc: 'Receive arrival reminders and buddy alerts on your dashboard.',
                  },
                  {
                    name: 'emailNotifications' as const,
                    title: 'Email updates',
                    desc: 'Receive important account and security updates by email.',
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.name}
                    className="flex items-start justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#202B38]">{toggle.title}</p>
                      <p className="text-xs text-[#202B38]/65">{toggle.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded accent-[#202B38]"
                      {...privacyForm.register(toggle.name)}
                    />
                  </label>
                ))}
              </div>

              <div className="flex justify-end">
                <Button type="submit" isLoading={privacyForm.formState.isSubmitting}>
                  Save Privacy Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 3. Account Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Lock className="h-5 w-5" aria-hidden="true" />
              Account Security
            </CardTitle>
            <CardDescription>Update your password or sign out of this session.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={passwordForm.handleSubmit(handleChangePassword)}
              className="space-y-4"
              noValidate
            >
              {passwordFeedback && (
                <Alert variant={passwordFeedback.type}>{passwordFeedback.text}</Alert>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="New password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  error={passwordForm.formState.errors.password?.message}
                  {...passwordForm.register('password')}
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  placeholder="Re-enter password"
                  error={passwordForm.formState.errors.confirmPassword?.message}
                  {...passwordForm.register('confirmPassword')}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button variant="outline" onClick={handleSignOut}>
                  Sign out of account
                </Button>
                <Button type="submit" isLoading={passwordForm.formState.isSubmitting}>
                  Update Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}
