import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Logo } from '@/components/common/Logo'
import { PreviewModeBanner } from '@/components/common/PreviewModeBanner'
import { StudentProfileFields } from '@/components/common/StudentProfileFields'
import { useAuth } from '@/hooks/useAuth'
import { profileService } from '@/services/profileService'
import { onboardingSchema, type OnboardingFormValues } from '@/utils/validation'

export function OnboardingPage() {
  const { user, profile, countries, universities, setProfileState } = useAuth()
  const navigate = useNavigate()
  const [avatarOverride, setAvatarOverride] = useState<string | null | undefined>(undefined)
  const [serverError, setServerError] = useState<string | null>(null)

  const avatarUrl = avatarOverride !== undefined ? avatarOverride : (profile?.avatarUrl ?? null)

  const {
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: profile?.fullName || user?.fullName || '',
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

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.fullName || user?.fullName || '',
        homeCountryId: profile.homeCountryId || '',
        destinationCountryId: profile.destinationCountryId || '',
        universityId: profile.universityId || (profile.customUniversityName ? 'other' : ''),
        customUniversityName: profile.customUniversityName || '',
        course: profile.course || '',
        preferredLanguage: profile.preferredLanguage || 'English',
        dietaryPreferences: profile.dietaryPreferences,
        interests: profile.interests,
        bio: profile.bio || '',
      })
    }
  }, [profile, user, reset])

  const applyDemoJourney = () => {
    const nigeria = countries.find((c) => c.code === 'NG')
    const india = countries.find((c) => c.code === 'IN')
    const lpu = universities.find((u) => u.name === 'Lovely Professional University')

    if (nigeria) setValue('homeCountryId', nigeria.id, { shouldValidate: true })
    if (india) setValue('destinationCountryId', india.id, { shouldValidate: true })
    if (lpu) setValue('universityId', lpu.id, { shouldValidate: true })
    if (!getValues('course')) {
      setValue('course', 'B.Tech Computer Science & Engineering', { shouldValidate: true })
    }
    if (getValues('dietaryPreferences').length === 0) {
      setValue('dietaryPreferences', ['Halal'], { shouldValidate: true })
    }
    if (getValues('interests').length === 0) {
      setValue('interests', ['Coding & Tech', 'Football / Soccer', 'Cultural Exchange'], {
        shouldValidate: true,
      })
    }
  }

  const onSubmit = async (values: OnboardingFormValues) => {
    if (!user) return
    setServerError(null)

    try {
      const updated = await profileService.completeOnboarding(user.id, user.email, {
        ...values,
        avatarUrl,
      })
      setProfileState(updated)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to save onboarding details.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#202B38]">
      <PreviewModeBanner />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Logo to="/" showTagline />
          <Badge variant="sand">Student Onboarding</Badge>
        </div>

        <div className="rounded-3xl border border-[#202B38]/10 bg-white p-6 shadow-[0_14px_40px_-16px_rgba(32,43,56,0.12)] sm:p-10">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#202B38]/10 pb-6 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
                Tell us about your move
              </h1>
              <p className="text-sm text-[#202B38]/70">
                We&apos;ll tailor your arrival checklist, campus essentials, and student dashboard.
              </p>
            </div>

            <Button variant="sage" size="sm" onClick={applyDemoJourney}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Prefill Nigeria → India (LPU)
            </Button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>
            {serverError && <Alert variant="error">{serverError}</Alert>}

            <StudentProfileFields
              userId={user?.id || 'student'}
              email={user?.email || ''}
              countries={countries}
              universities={universities}
              avatarUrl={avatarUrl}
              onAvatarChange={setAvatarOverride}
              register={register}
              control={control}
              errors={errors}
              watch={watch}
              setValue={setValue}
            />

            <div className="flex flex-col-reverse gap-3 border-t border-[#202B38]/10 pt-6 sm:flex-row sm:justify-end">
              {profile?.onboardingCompleted && (
                <Button variant="outline" onClick={() => navigate('/dashboard')}>
                  Back to Dashboard
                </Button>
              )}
              <Button type="submit" size="lg" isLoading={isSubmitting}>
                Save &amp; Open My Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
