import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BriefcaseMedical,
  Compass,
  Home,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/common/LoadingState'
import { Logo } from '@/components/common/Logo'
import { PreviewModeBanner } from '@/components/common/PreviewModeBanner'
import { useAuth } from '@/hooks/useAuth'
import { notificationService } from '@/services/notificationService'
import { cn } from '@/utils/cn'
import { canAccessAdminPortal } from '@/utils/rbac'

interface DashboardShellProps {
  children: ReactNode
  unreadNotificationsCount?: number
}

export function DashboardShell({
  children,
  unreadNotificationsCount,
}: DashboardShellProps) {
  const { profile, user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [fetchedUnread, setFetchedUnread] = useState(0)

  useEffect(() => {
    if (!user || unreadNotificationsCount !== undefined) return
    let active = true

    const refresh = async () => {
      try {
        const items = await notificationService.getNotifications(user.id)
        if (active) setFetchedUnread(items.filter((n) => !n.isRead).length)
      } catch {
        // Ignore silent badge refresh error
      }
    }

    void refresh()
    const unsubscribe = notificationService.subscribe(() => {
      void refresh()
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [user, unreadNotificationsCount])

  const badgeCount = unreadNotificationsCount ?? fetchedUnread

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      navigate('/', { replace: true })
      await logout()
    } finally {
      setIsLoggingOut(false)
    }
  }

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/welcome-hub', label: 'Welcome Hub', icon: Compass },
    { to: '/food-culture', label: 'Food & Culture', icon: UtensilsCrossed },
    { to: '/essential-services', label: 'Essential Services', icon: BriefcaseMedical },
    { to: '/community', label: 'Community Connect', icon: Users },
    { to: '/language', label: 'Language & Comm.', icon: Languages },
    { to: '/support', label: 'Help & Support', icon: LifeBuoy },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/settings', label: 'Profile & Settings', icon: Settings },
    { to: '/onboarding', label: 'Update Onboarding', icon: UserCheck },
  ]

  const displayName = profile?.fullName || user?.fullName || 'Student'

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#202B38]">
      <PreviewModeBanner />

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#202B38]/8 bg-white/80 px-4 py-6 lg:flex lg:min-h-screen">
          <div className="space-y-8">
            <div className="px-2">
              <Logo to="/" showTagline />
            </div>

            <nav className="space-y-1.5" aria-label="Dashboard navigation">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#202B38] text-white shadow-sm'
                          : 'text-[#202B38]/75 hover:bg-[#F7F5F0] hover:text-[#202B38]',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                )
              })}

              <Link
                to="/"
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#202B38]/75 transition-colors hover:bg-[#F7F5F0] hover:text-[#202B38]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Landing Page
              </Link>

              {canAccessAdminPortal(profile?.role) && (
                <Link
                  to="/admin"
                  className="flex items-center gap-3 rounded-xl bg-[#D7B995]/25 px-3.5 py-2.5 text-sm font-semibold text-[#202B38] transition-colors hover:bg-[#D7B995]/40"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin Console
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3 border-t border-[#202B38]/10 pt-5">
            <div className="flex items-center gap-3 px-2">
              <Avatar src={profile?.avatarUrl} name={displayName} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#202B38]">{displayName}</p>
                <p className="truncate text-xs text-[#202B38]/60">{profile?.email || user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {isLoggingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Mobile & Utility Bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#202B38]/8 bg-[#F7F5F0]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#202B38]/15 bg-white text-[#202B38]"
                aria-label="Open dashboard menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Logo to="/" />
            </div>

            <div className="hidden lg:block">
              <p className="text-xs font-medium uppercase tracking-wider text-[#202B38]/55">
                Student Companion · Phase 3 Experience
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#202B38]/12 bg-white text-[#202B38] transition-colors hover:bg-[#F7F5F0]"
                aria-label={`Notifications (${badgeCount} unread)`}
              >
                <Bell className="h-4 w-4" />
                {badgeCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#202B38] px-1 text-[10px] font-bold text-white">
                    {badgeCount}
                  </span>
                )}
              </Link>
              <Link to="/settings" className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#202B38]/12 bg-white py-1 pl-1 pr-3 text-xs font-medium text-[#202B38] hover:border-[#202B38]/30">
                <Avatar src={profile?.avatarUrl} name={displayName} size="sm" />
                <span>Settings</span>
              </Link>
            </div>
          </header>

          {/* Mobile Drawer */}
          {sidebarOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-[#202B38]/40 backdrop-blur-xs"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="relative z-10 flex w-72 flex-col justify-between bg-white p-5 shadow-xl">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <Logo to="/" />
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      className="rounded-lg p-1.5 text-[#202B38]/70 hover:bg-[#F7F5F0]"
                      aria-label="Close dashboard menu"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <nav className="space-y-1.5">
                    {navItems.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                              isActive
                                ? 'bg-[#202B38] text-white'
                                : 'text-[#202B38]/80 hover:bg-[#F7F5F0]',
                            )
                          }
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          {item.label}
                        </NavLink>
                      )
                    })}
                  </nav>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          )}

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  )
}
