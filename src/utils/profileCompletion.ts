import type { StudentProfile } from '@/types'

export interface ProfileCompletionSummary {
  percentage: number
  completedCount: number
  totalCount: number
  missingFields: string[]
}

export function calculateProfileCompletion(profile: StudentProfile | null): ProfileCompletionSummary {
  if (!profile) {
    return {
      percentage: 0,
      completedCount: 0,
      totalCount: 10,
      missingFields: ['Complete student onboarding'],
    }
  }

  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Full name', done: profile.fullName.trim().length >= 2 },
    { label: 'Home country', done: Boolean(profile.homeCountryId) },
    { label: 'Destination country', done: Boolean(profile.destinationCountryId) },
    {
      label: 'University',
      done: Boolean(profile.universityId || profile.customUniversityName?.trim()),
    },
    { label: 'Course / program', done: profile.course.trim().length >= 2 },
    { label: 'Preferred language', done: profile.preferredLanguage.trim().length > 0 },
    { label: 'Dietary preferences', done: profile.dietaryPreferences.length > 0 },
    { label: 'Interests', done: profile.interests.length > 0 },
    { label: 'Short bio', done: profile.bio.trim().length >= 10 },
    { label: 'Profile photo', done: Boolean(profile.avatarUrl) },
  ]

  const completedCount = checks.filter((c) => c.done).length
  const totalCount = checks.length
  const percentage = Math.round((completedCount / totalCount) * 100)
  const missingFields = checks.filter((c) => !c.done).map((c) => c.label)

  return {
    percentage,
    completedCount,
    totalCount,
    missingFields,
  }
}

