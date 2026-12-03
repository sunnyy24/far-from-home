import { z } from 'zod'

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB
export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be under 80 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
})

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const onboardingSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be under 80 characters'),
    homeCountryId: z.string().min(1, 'Please select your home country'),
    destinationCountryId: z.string().min(1, 'Please select your destination country'),
    universityId: z.string().min(1, 'Please select your university'),
    customUniversityName: z.string().trim().max(120).optional(),
    course: z
      .string()
      .trim()
      .min(2, 'Please enter your course or degree program')
      .max(120, 'Course name must be under 120 characters'),
    preferredLanguage: z.string().min(1, 'Please select your preferred language'),
    dietaryPreferences: z.array(z.string()).min(1, 'Select at least one dietary option'),
    interests: z.array(z.string()).min(1, 'Select at least one interest'),
    bio: z.string().trim().max(300, 'Bio must be 300 characters or less').optional(),
  })
  .refine(
    (data) => {
      if (data.universityId === 'other') {
        return Boolean(data.customUniversityName && data.customUniversityName.trim().length >= 2)
      }
      return true
    },
    {
      message: 'Please enter your university name',
      path: ['customUniversityName'],
    },
  )

export const profileSettingsSchema = onboardingSchema.safeExtend({
  bio: z.string().trim().max(300, 'Bio must be 300 characters or less'),
})

export const privacySettingsSchema = z.object({
  profileVisibility: z.enum(['public', 'university', 'connections_only', 'private']),
  showHomeCountry: z.boolean(),
  showUniversity: z.boolean(),
  allowBuddyRequests: z.boolean(),
  emailNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
})

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Please upload a JPG, PNG, or WebP image.'
  }
  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return 'Profile picture must be 2 MB or smaller.'
  }
  return null
}

export type RegisterFormValues = z.infer<typeof registerSchema>
export type LoginFormValues = z.infer<typeof loginSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
export type OnboardingFormValues = z.infer<typeof onboardingSchema>
export type ProfileSettingsFormValues = z.infer<typeof profileSettingsSchema>
export type PrivacySettingsFormValues = z.infer<typeof privacySettingsSchema>

// ============================================================
// Phase 3 Validation Schemas
// ============================================================

export const communityPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Post title must be at least 3 characters')
    .max(120, 'Post title must be 120 characters or less'),
  content: z
    .string()
    .trim()
    .min(8, 'Share at least 8 characters in your post')
    .max(1500, 'Post must be 1500 characters or less'),
})

export const communityCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, 'Comment cannot be empty')
    .max(600, 'Comment must be 600 characters or less'),
})

export const contentReportSchema = z.object({
  reason: z.string().min(1, 'Please select a reason'),
  details: z
    .string()
    .trim()
    .max(500, 'Details must be 500 characters or less')
    .optional(),
})

export const supportTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(4, 'Subject must be at least 4 characters')
    .max(120, 'Subject must be 120 characters or less'),
  category: z.enum([
    'Account and login',
    'University documentation',
    'Accommodation',
    'Banking and finance',
    'Healthcare navigation',
    'Community safety',
    'Technical issue',
    'Other',
  ]),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  description: z
    .string()
    .trim()
    .min(15, 'Please describe your issue in at least 15 characters')
    .max(2000, 'Description must be 2000 characters or less'),
  attachmentName: z.string().trim().max(120).optional(),
})

export const ticketReplySchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, 'Reply cannot be empty')
    .max(1500, 'Reply must be 1500 characters or less'),
})

export type CommunityPostFormValues = z.infer<typeof communityPostSchema>
export type CommunityCommentFormValues = z.infer<typeof communityCommentSchema>
export type ContentReportFormValues = z.infer<typeof contentReportSchema>
export type SupportTicketFormValues = z.infer<typeof supportTicketSchema>
export type TicketReplyFormValues = z.infer<typeof ticketReplySchema>

// ============================================================
// Phase 4 Admin Validation Schemas
// ============================================================

export const suspensionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Please provide a clear administrative reason (at least 5 characters)')
    .max(300, 'Reason must be 300 characters or less'),
})

export const managedContentSchema = z
  .object({
    entityType: z.enum([
      'welcome_guide',
      'service_guide',
      'food_item',
      'cultural_guide',
      'language_phrase',
      'support_faq',
    ]),
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
    summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(1500),
    countryId: z.string().optional(),
    language: z.enum(['English', 'Hindi', 'French', 'German']),
    category: z.string().trim().min(2, 'Category is required'),
    status: z.enum(['Draft', 'Published', 'Archived', 'Needs Review']),
    isVerified: z.boolean(),
    verificationSource: z.string().trim().max(240).optional(),
  })
  .refine(
    (data) => {
      const sensitive = ['documentation', 'healthcare', 'emergency_contacts'].includes(
        data.category,
      )
      if (data.isVerified && sensitive) {
        return Boolean(data.verificationSource && data.verificationSource.trim().length >= 5)
      }
      return true
    },
    {
      message:
        'A verification source is required when marking immigration, healthcare, or emergency guidance as verified.',
      path: ['verificationSource'],
    },
  )

export const announcementSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(120),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(800),
  targetCountryId: z.string().optional(),
  targetUniversityId: z.string().optional(),
  actionUrl: z.string().trim().max(120).optional(),
})

export const adminCommunitySchema = z.object({
  name: z.string().trim().min(3, 'Community name must be at least 3 characters').max(100),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(500),
  category: z.string().trim().min(2, 'Category is required').max(60),
  isPrivate: z.boolean(),
})

export const adminEventSchema = z.object({
  title: z.string().trim().min(4, 'Event title must be at least 4 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(800),
  category: z.string().trim().min(2, 'Category is required').max(60),
  location: z.string().trim().min(3, 'Location is required').max(120),
  startsAt: z.string().min(1, 'Start date/time is required'),
  capacity: z.number().int().min(5, 'Minimum capacity is 5').max(2000),
  status: z.enum(['Draft', 'Published', 'Cancelled']),
})

export type SuspensionFormValues = z.infer<typeof suspensionSchema>
export type ManagedContentFormValues = z.infer<typeof managedContentSchema>
export type AnnouncementFormValues = z.infer<typeof announcementSchema>
export type AdminCommunityFormValues = z.infer<typeof adminCommunitySchema>
export type AdminEventFormValues = z.infer<typeof adminEventSchema>

