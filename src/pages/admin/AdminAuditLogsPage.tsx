import { useEffect, useMemo, useState } from 'react'
import { ScrollText, Search, ShieldCheck } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { AuditLogEntry, StudentProfile, UserRole } from '@/types'
import { ROLE_LABELS, canManageRoles } from '@/utils/rbac'

export function AdminAuditLogsPage() {
  const { profile } = useAuth()
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [staffDirectory, setStaffDirectory] = useState<StudentProfile[]>([])
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')
  const [targetUserId, setTargetUserId] = useState('')
  const [targetRole, setTargetRole] = useState<UserRole>('moderator')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const isSuperAdmin = canManageRoles(profile?.role)

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const [loadedLogs, users] = await Promise.all([
          adminService.getAuditLogs(profile),
          isSuperAdmin ? adminService.getStudentsDirectory(profile) : Promise.resolve([]),
        ])
        if (!active) return
        setLogs(loadedLogs)
        setStaffDirectory(users)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load audit logs.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile, isSuperAdmin])

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((log) => {
      const matchesEntity = entityFilter === 'all' || log.targetEntity === entityFilter
      const matchesQuery =
        !q ||
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.targetId.toLowerCase().includes(q)
      return matchesEntity && matchesQuery
    })
  }, [logs, search, entityFilter])

  const handleAssignRole = async () => {
    if (!profile || !targetUserId) return
    setError(null)
    setFeedback(null)
    try {
      await adminService.updateUserRole({
        actor: profile,
        targetUserId,
        newRole: targetRole,
      })
      const [updatedLogs, updatedUsers] = await Promise.all([
        adminService.getAuditLogs(profile),
        adminService.getStudentsDirectory(profile),
      ])
      setLogs(updatedLogs)
      setStaffDirectory(updatedUsers)
      setFeedback(`Role updated to ${ROLE_LABELS[targetRole]} and recorded in audit log.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Audit Logs &amp; Role Governance
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Immutable chronological trail of administrative actions. Logs cannot be modified or
            deleted.
          </p>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {/* Super Admin Only Role Provisioning */}
        {isSuperAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Super Admin Role Management
              </CardTitle>
              <CardDescription>
                Assign Moderator, Support Staff, Admin, or Super Admin permissions to existing
                accounts.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3 sm:items-end">
              <Select
                label="Account"
                placeholder="Select user"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                options={staffDirectory.map((u) => ({
                  value: u.id,
                  label: `${u.fullName} (${ROLE_LABELS[u.role]})`,
                }))}
              />
              <Select
                label="Assign Role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as UserRole)}
                options={[
                  { value: 'student', label: 'Student' },
                  { value: 'moderator', label: 'Moderator' },
                  { value: 'support_staff', label: 'Support Staff' },
                  { value: 'admin', label: 'Admin' },
                  { value: 'super_admin', label: 'Super Admin' },
                ]}
              />
              <Button onClick={handleAssignRole} disabled={!targetUserId}>
                Update Role
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <label htmlFor="audit-search" className="sr-only">
              Search audit logs
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
              aria-hidden="true"
            />
            <input
              id="audit-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, actor, or target ID..."
              className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38]"
            />
          </div>
          <Select
            aria-label="Filter by entity"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Target Entities' },
              { value: 'profile', label: 'Profiles & Roles' },
              { value: 'community_report', label: 'Moderation Reports' },
              { value: 'support_ticket', label: 'Support Tickets' },
              { value: 'platform_announcement', label: 'Announcements' },
              { value: 'community', label: 'Communities' },
              { value: 'event', label: 'Events' },
            ]}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Loading immutable audit logs..." />
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="h-5 w-5" />}
            title="No audit events recorded yet"
            description="Administrative actions will be appended here automatically."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#202B38]/10 bg-[#F7F5F0]/70 text-xs uppercase tracking-wider text-[#202B38]/65">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202B38]/8">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F7F5F0]/40">
                      <td className="px-4 py-3 text-xs text-[#202B38]/70">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#202B38]">{log.actorName}</span>{' '}
                        <Badge variant="ivory" className="ml-1 text-[10px]">
                          {log.actorRole}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#202B38]">{log.action}</td>
                      <td className="px-4 py-3 text-xs text-[#202B38]/75">
                        {log.targetEntity} · {log.targetId.slice(0, 12)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminShell>
  )
}

