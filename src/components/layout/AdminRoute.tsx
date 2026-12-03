import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { LoadingState } from '@/components/common/LoadingState'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types'
import { ADMIN_ROLES, ROLE_LABELS } from '@/utils/rbac'

interface AdminRouteProps {
  children: ReactNode
  allowedRoles?: UserRole[]
}

export function AdminRoute({
  children,
  allowedRoles = ADMIN_ROLES,
}: AdminRouteProps) {
  const { isAuthenticated, isLoading, profile } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingState fullScreen label="Verifying administrative permissions..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (!profile || profile.accountStatus === 'suspended' || !allowedRoles.includes(profile.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4">
        <div className="max-w-md rounded-3xl border border-[#202B38]/12 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#202B38]">
            Restricted Admin Area
          </h1>
          <p className="mt-2 text-sm text-[#202B38]/75">
            Your current role ({profile ? ROLE_LABELS[profile.role] : 'Guest'}) does not have
            permission to access this administrative module.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={profile?.role && ADMIN_ROLES.includes(profile.role) ? '/admin' : '/dashboard'}>
              <Button>Return to Workspace</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

