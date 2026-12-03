import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { useAuth } from '@/hooks/useAuth'

interface ProtectedRouteProps {
  children: ReactNode
  requireOnboarding?: boolean
}

export function ProtectedRoute({
  children,
  requireOnboarding = true,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, profile, logout } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingState fullScreen label="Verifying your student session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (profile?.accountStatus === 'suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#202B38]">
            Account Suspended
          </h1>
          <p className="mt-2 text-sm text-[#202B38]/75">
            Your Far From Home account is currently suspended. Your data remains preserved while
            under review.
          </p>
          {profile.suspensionReason && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-900">
              Reason: {profile.suspensionReason}
            </p>
          )}
          <Button className="mt-6 w-full" variant="outline" onClick={() => void logout()}>
            Sign out
          </Button>
        </div>
      </div>
    )
  }

  if (requireOnboarding && profile && !profile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />
  }

  return <>{children}</>
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, profile } = useAuth()

  if (isLoading) {
    return <LoadingState fullScreen label="Checking session..." />
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={profile?.onboardingCompleted ? '/dashboard' : '/onboarding'}
        replace
      />
    )
  }

  return <>{children}</>
}

