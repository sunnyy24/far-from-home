import { Controller, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue, type UseFormWatch } from 'react-hook-form'
import { AvatarUploader } from '@/components/common/AvatarUploader'
import { ChipSelector } from '@/components/common/ChipSelector'
import { Input, Textarea } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { DIETARY_OPTIONS, INTEREST_OPTIONS, LANGUAGE_OPTIONS } from '@/lib/constants'
import type { Country, University } from '@/types'
import type { OnboardingFormValues } from '@/utils/validation'

interface StudentProfileFieldsProps {
  userId: string
  email: string
  countries: Country[]
  universities: University[]
  avatarUrl: string | null
  onAvatarChange: (url: string | null) => void
  register: UseFormRegister<OnboardingFormValues>
  control: Control<OnboardingFormValues>
  errors: FieldErrors<OnboardingFormValues>
  watch: UseFormWatch<OnboardingFormValues>
  setValue: UseFormSetValue<OnboardingFormValues>
}

export function StudentProfileFields({
  userId,
  email,
  countries,
  universities,
  avatarUrl,
  onAvatarChange,
  register,
  control,
  errors,
  watch,
  setValue,
}: StudentProfileFieldsProps) {
  const fullName = watch('fullName')
  const destinationCountryId = watch('destinationCountryId')
  const selectedUniversityId = watch('universityId')

  const countryOptions = countries.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.code})`,
  }))

  const filteredUniversities = destinationCountryId
    ? universities.filter((u) => u.countryId === destinationCountryId)
    : universities

  const universityOptions = [
    ...filteredUniversities.map((u) => ({
      value: u.id,
      label: `${u.name} — ${u.city}`,
    })),
    { value: 'other', label: 'Other university (enter manually)' },
  ]

  return (
    <div className="space-y-6">
      <AvatarUploader
        userId={userId}
        name={fullName || email}
        value={avatarUrl}
        onChange={onAvatarChange}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          placeholder="e.g., Chinedu Okafor"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label="Email address"
          value={email}
          disabled
          hint="Email comes from your authenticated account."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Home country"
          placeholder="Select your home country"
          options={countryOptions}
          error={errors.homeCountryId?.message}
          {...register('homeCountryId')}
        />

        <Controller
          control={control}
          name="destinationCountryId"
          render={({ field }) => (
            <Select
              label="Destination country"
              placeholder="Where are you studying?"
              options={countryOptions}
              name={field.name}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value)
                setValue('universityId', '', { shouldValidate: false })
              }}
              error={errors.destinationCountryId?.message}
            />
          )}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="University"
          placeholder={
            destinationCountryId
              ? 'Select your university'
              : 'Select destination country first'
          }
          options={universityOptions}
          error={errors.universityId?.message}
          {...register('universityId')}
        />

        <Input
          label="Course / degree program"
          placeholder="e.g., B.Tech Computer Science & Engineering"
          error={errors.course?.message}
          {...register('course')}
        />
      </div>

      {selectedUniversityId === 'other' && (
        <Input
          label="Enter university name"
          placeholder="e.g., Panjab University"
          error={errors.customUniversityName?.message}
          {...register('customUniversityName')}
        />
      )}

      <Select
        label="Preferred language"
        placeholder="Select primary language"
        options={LANGUAGE_OPTIONS.map((lang) => ({ value: lang, label: lang }))}
        error={errors.preferredLanguage?.message}
        {...register('preferredLanguage')}
      />

      <Controller
        control={control}
        name="dietaryPreferences"
        render={({ field }) => (
          <ChipSelector
            label="Dietary preferences"
            hint="Used to personalize food discovery and cultural meal guides."
            options={DIETARY_OPTIONS}
            selected={field.value}
            onChange={field.onChange}
            error={errors.dietaryPreferences?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="interests"
        render={({ field }) => (
          <ChipSelector
            label="Interests & campus activities"
            hint="Helps us suggest relevant peer groups and events."
            options={INTEREST_OPTIONS}
            selected={field.value}
            onChange={field.onChange}
            error={errors.interests?.message}
          />
        )}
      />

      <Textarea
        label="Short introduction (optional)"
        placeholder="Share a quick note about where you're moving from, what you're excited to study, or hobbies..."
        error={errors.bio?.message}
        {...register('bio')}
      />
    </div>
  )
}
