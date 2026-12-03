import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  BarChart3,
  BellRing,
  CalendarRange,
  FileText,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  ScrollText,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/common/Badge'
import { Avatar } from '@/components/common/LoadingState'
import { Logo } from '@/components/common/Logo'
import { PreviewModeBanner } from '@/components/common/PreviewModeBanner'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/utils/cn'
import {
  ROLE_LABELS,
  canManageAnnouncements,
  canManageCommunitiesAndEvents,
  canManageContent,
  canManageStudents,
  canManageSupportTickets,
  canModerateCommunity,
  canViewAnalytics,
  canViewAuditLogs,
} from '@/utils/rbac'

export function AdminShell({ children }: { children: ReactNode }) {
  const { profile, user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const role = profile?.role ?? 'student'
  const displayName = profile?.fullName || user?.fullName || 'Administrator'

  const navItems = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, visible: true, end: true },
    { to: '/admin/students', label: 'Students', icon: Users, visible: canManageStudents(role) },
    { to: '/admin/content', label: 'Content', icon: FileText, visible: canManageContent(role) },
    { to: '/admin/moderation', label: 'Moderation', icon: Flag, visible: canModerateCommunity(role) },
    { to: '/admin/support', label: 'Support Queue', icon: LifeBuoy, visible: canManageSupportTickets(role) },
    {
      to: '/admin/communities',
      label: 'Communities & Events',
      icon: CalendarRange,
      visible: canManageCommunitiesAndEvents(role),
    },
    {
      to: '/admin/notifications',
      label: 'Announcements',
      icon: BellRing,
      visible: canManageAnnouncements(role),
    },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, visible: canViewAnalytics(role) },
    {
      to: '/admin/audit-logs',
      label: 'Audit & Roles',
      icon: ScrollText,
      visible: canViewAuditLogs(role),
    },
  ].filter((item) => item.visible)

  const handleLogout = async () => {
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#202B38]">
      <PreviewModeBanner />

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#202B38]/10 bg-[#202B38] px-4 py-6 text-white lg:flex lg:min-h-screen">
          <div className="space-y-6">
            <div className="px-2">
              <Logo to="/admin" inverted />
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D7B995]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {ROLE_LABELS[role]} Console
              </div>
            </div>

            <nav className="space-y-1" aria-label="Admin navigation">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#D7B995] text-[#202B38] shadow-xs'
                          : 'text-white/80 hover:bg-white/10 hover:text-white',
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

          <div className="space-y-3 border-t border-white/15 pt-4">
            <Link
              to="/dashboard"
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Student Workspace
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#202B38]/8 bg-[#F7F5F0]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#202B38]/15 bg-white text-[#202B38]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-serif text-lg font-semibold">Admin Console</span>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
                Far From Home · Administration &amp; Safety
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="sand">{ROLE_LABELS[role]}</Badge>
              <div className="hidden sm:flex items-center gap-2">
                <Avatar src={profile?.avatarUrl} name={displayName} size="sm" />
                <span className="text-xs font-semibold text-[#202B38]">{displayName}</span>
              </div>
            </div>
          </header>

          {sidebarOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-[#202B38]/40 backdrop-blur-xs"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="relative z-10 flex w-72 flex-col justify-between bg-[#202B38] p-5 text-white shadow-xl">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <Logo to="/admin" inverted />
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      aria-label="Close admin menu"
                      className="rounded-lg p-1.5 text-white/75 hover:bg-white/10"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                              isActive ? 'bg-[#D7B995] text-[#202B38]' : 'text-white/80 hover:bg-white/10',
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
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-rose-200 hover:bg-rose-500/20"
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

