import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { useAuth } from '@/hooks/useAuth'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { registerSchema, type RegisterFormValues } from '@/utils/validation'

export function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null)
    setVerificationMessage(null)

    try {
      const result = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      })

      if (result.requiresEmailVerification) {
        setVerificationMessage(
          'Account created! Please check your email inbox to verify your address before logging in.',
        )
        return
      }

      navigate('/onboarding', { replace: true })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.')
    }
  }

  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Join Far From Home and personalize your move to a new university."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {verificationMessage && <Alert variant="success">{verificationMessage}</Alert>}

        <Input
          label="Full name"
          placeholder="e.g., Chinedu Okafor"
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="student@university.edu"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            hint="Use at least 8 characters with uppercase, lowercase, and a number."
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

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#202B38]/70">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#202B38] underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}

