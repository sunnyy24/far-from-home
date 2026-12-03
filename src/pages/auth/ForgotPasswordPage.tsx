import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { authService } from '@/services/authService'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/utils/validation'

export function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null)
  const [successInfo, setSuccessInfo] = useState<{
    message: string
    previewResetLink?: string
  } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null)
    setSuccessInfo(null)
    try {
      const res = await authService.requestPasswordReset(values.email)
      setSuccessInfo(res)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to process request.')
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your registered email and we will send you a reset link."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {successInfo && (
          <Alert variant="success" title="Reset instructions ready">
            <p>{successInfo.message}</p>
            {successInfo.previewResetLink && (
              <p className="mt-2">
                <Link
                  to={successInfo.previewResetLink}
                  className="font-semibold underline underline-offset-4"
                >
                  Open local preview reset link →
                </Link>
              </p>
            )}
          </Alert>
        )}

        <Input
          label="Email address"
          type="email"
          placeholder="student@university.edu"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
          Send Reset Link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#202B38]/70">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-[#202B38] underline underline-offset-4">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  )
}

