import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { authService } from '@/services/authService'
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/utils/validation'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [serverError, setServerError] = useState<string | null>(null)
  const [isResetDone, setIsResetDone] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null)
    try {
      await authService.resetPassword({
        newPassword: values.password,
        token,
      })
      setIsResetDone(true)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to update password.')
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your Far From Home student account."
    >
      {isResetDone ? (
        <div className="space-y-4">
          <Alert variant="success" title="Password updated">
            Your password has been securely updated. You can now log in with your new credentials.
          </Alert>
          <Link to="/login" className="block">
            <Button className="w-full" size="lg">
              Continue to Log In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && <Alert variant="error">{serverError}</Alert>}

          <Input
            label="New password"
            type="password"
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            hint="Use uppercase, lowercase, and at least one number."
            error={errors.password?.message}
            {...register('password')}
          />

          <Input
            label="Confirm new password"
            type="password"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Update Password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}

