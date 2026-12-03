import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { useAuth } from '@/hooks/useAuth'
import { isSupabaseConfigured } from '@/lib/supabase'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { localStore } from '@/services/localStore'
import type { UserRole } from '@/types'
import { hashPassword } from '@/utils/crypto'
import { loginSchema, type LoginFormValues } from '@/utils/validation'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const redirectFrom = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    try {
      const loadedProfile = await login(values.email, values.password)
      if (!loadedProfile?.onboardingCompleted) {
        navigate('/onboarding', { replace: true })
        return
      }
      navigate(redirectFrom && redirectFrom !== '/login' ? redirectFrom : '/dashboard', {
        replace: true,
      })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.')
    }
  }

  const handlePreviewStaffSignIn = async (demoRole: Exclude<UserRole, 'student'>) => {
    if (isSupabaseConfigured) return
    setServerError(null)
    const emailMap: Record<Exclude<UserRole, 'student'>, { id: string; email: string; name: string }> = {
      super_admin: {
        id: 'preview-superadmin',
        email: 'superadmin.demo@farfromhome.local',
        name: 'Preview Super Admin',
      },
      admin: {
        id: 'preview-admin',
        email: 'admin.demo@farfromhome.local',
        name: 'Preview Admin',
      },
      moderator: {
        id: 'preview-moderator',
        email: 'moderator.demo@farfromhome.local',
        name: 'Preview Moderator',
      },
      support_staff: {
        id: 'preview-support',
        email: 'support.demo@farfromhome.local',
        name: 'Preview Support Staff',
      },
    }
    const target = emailMap[demoRole]
    const now = new Date().toISOString()
    const users = localStore.getUsers()
    const demoPass = 'PreviewDemo#2026'
    if (!users.some((u) => u.id === target.id)) {
      const passwordHash = await hashPassword(demoPass)
      localStore.saveUsers([
        ...users,
        { id: target.id, email: target.email, fullName: target.name, passwordHash, createdAt: now },
      ])
    }
    if (!localStore.getProfile(target.id)) {
      localStore.saveProfile({
        id: target.id,
        email: target.email,
        fullName: target.name,
        avatarUrl: null,
        homeCountryId: 'country-ng',
        destinationCountryId: 'country-in',
        universityId: 'uni-lpu',
        course: 'Platform Operations',
        preferredLanguage: 'English',
        dietaryPreferences: [],
        interests: [],
        bio: 'Local preview demo staff account.',
        role: demoRole,
        accountStatus: 'active',
        onboardingCompleted: true,
        profileVisibility: 'private',
        showHomeCountry: false,
        showUniversity: false,
        allowBuddyRequests: false,
        emailNotifications: false,
        inAppNotifications: true,
        createdAt: now,
        updatedAt: now,
      })
    }
    await login(target.email, demoPass)
    navigate('/admin', { replace: true })
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue your arrival checklist and student dashboard."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <Input
          label="Email address"
          type="email"
          placeholder="student@university.edu"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="space-y-1.5">
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password?.message}
              className="pr-11"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-9 text-[#202B38]/55 hover:text-[#202B38] cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#202B38]/75 underline underline-offset-4 hover:text-[#202B38]"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
          Log In
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#202B38]/70">
        New to Far From Home?{' '}
        <Link to="/register" className="font-semibold text-[#202B38] underline underline-offset-4">
          Create an account
        </Link>
      </p>

      {!isSupabaseConfigured && (
        <div className="mt-6 rounded-2xl border border-[#D7B995]/60 bg-[#F7F5F0] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#202B38]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Local Preview Admin Demo Accounts (DEMO ONLY)
          </p>
          <p className="mt-1 text-[11px] text-[#202B38]/70">
            Disabled automatically when Supabase is configured. Only for local UI evaluation:
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreviewStaffSignIn('super_admin')}
            >
              Super Admin Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreviewStaffSignIn('moderator')}
            >
              Moderator Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreviewStaffSignIn('support_staff')}
            >
              Support Staff Demo
            </Button>
          </div>
        </div>
      )}
    </AuthLayout>
  )
}

