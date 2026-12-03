import type { UserRole } from '@/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  moderator: 'Moderator',
  support_staff: 'Support Staff',
  admin: 'Admin',
  super_admin: 'Super Admin',
}

export const ADMIN_ROLES: UserRole[] = [
  'moderator',
  'support_staff',
  'admin',
  'super_admin',
]

export function canAccessAdminPortal(role?: UserRole | null): boolean {
  return Boolean(role && ADMIN_ROLES.includes(role))
}

export function canManageStudents(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canManageContent(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canModerateCommunity(role?: UserRole | null): boolean {
  return role === 'moderator' || role === 'admin' || role === 'super_admin'
}

export function canManageSupportTickets(role?: UserRole | null): boolean {
  return role === 'support_staff' || role === 'admin' || role === 'super_admin'
}

export function canManageCommunitiesAndEvents(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canManageAnnouncements(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canViewAnalytics(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canViewAuditLogs(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function canManageRoles(role?: UserRole | null): boolean {
  return role === 'super_admin'
}

