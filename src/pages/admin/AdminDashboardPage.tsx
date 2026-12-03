import { useEffect, useState } from 'react'
import {
  Activity,
  CalendarDays,
  Flag,
  LifeBuoy,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AnalyticsBarChart } from '@/components/admin/AnalyticsBarChart'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { LoadingState } from '@/components/common/LoadingState'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { PlatformAnalyticsSnapshot } from '@/types'
import {
  ROLE_LABELS,
  canManageCommunitiesAndEvents,
  canManageContent,
  canManageStudents,
  canManageSupportTickets,
  canModerateCommunity,
} from '@/utils/rbac'

export function AdminDashboardPage() {
  const { profile, countries } = useAuth()
  const [snapshot, setSnapshot] = useState<PlatformAnalyticsSnapshot | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const data = await adminService.getAnalyticsSnapshot({
          actor: profile,
          countries,
        })
        if (active) setSnapshot(data)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load admin overview.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile, countries])

  const role = profile?.role ?? 'student'

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
                Administration Overview
              </h1>
              {snapshot?.isDemoData && <Badge variant="sand">DEMO DATA</Badge>}
            </div>
            <p className="mt-1 text-sm text-[#202B38]/70">
              Signed in as <strong>{ROLE_LABELS[role]}</strong>. Actions are authorized and logged.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canManageStudents(role) && (
              <Link to="/admin/students">
                <Button variant="outline" size="sm">Manage Students</Button>
              </Link>
            )}
            {canManageContent(role) && (
              <Link to="/admin/content">
                <Button variant="outline" size="sm">Manage Content</Button>
              </Link>
            )}
            {canModerateCommunity(role) && (
              <Link to="/admin/moderation">
                <Button variant="outline" size="sm">Moderation Queue</Button>
              </Link>
            )}
            {canManageSupportTickets(role) && (
              <Link to="/admin/support">
                <Button size="sm">Support Queue</Button>
              </Link>
            )}
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        {isLoading || !snapshot ? (
          <LoadingState label="Loading platform overview..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Total Registered Students',
                  value: snapshot.totalStudents,
                  sub: `${snapshot.suspendedStudents} suspended`,
                  icon: Users,
                },
                {
                  label: 'Active Students (7d)',
                  value: snapshot.activeStudents7d,
                  sub: 'Updated or active in last 7 days',
                  icon: Activity,
                },
                {
                  label: 'Communities & Events',
                  value: `${snapshot.totalCommunities} / ${snapshot.totalEvents}`,
                  sub: 'Active circles / events',
                  icon: CalendarDays,
                },
                {
                  label: 'Open Tickets / Pending Reports',
                  value: `${snapshot.openTickets} / ${snapshot.pendingReports}`,
                  sub: 'Requires staff attention',
                  icon: snapshot.pendingReports > 0 ? Flag : LifeBuoy,
                },
              ].map((stat) => {
                const Icon = stat.icon
                return (
                  <Card key={stat.label}>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#202B38]/65">{stat.label}</span>
                        <Icon className="h-4 w-4 text-[#202B38]/65" aria-hidden="true" />
                      </div>
                      <p className="mt-2 font-serif text-3xl font-semibold text-[#202B38]">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-xs text-[#202B38]/60">{stat.sub}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <AnalyticsBarChart
                title="Students by Destination Country"
                description="Aggregated distribution without personally identifiable data."
                data={snapshot.destinationDistribution}
                isDemoData={snapshot.isDemoData}
              />
              <AnalyticsBarChart
                title="Students by Home Country"
                description="Origin countries across registered student profiles."
                data={snapshot.homeDistribution}
                isDemoData={snapshot.isDemoData}
                barColor="bg-[#A7B8A0]"
              />
              <AnalyticsBarChart
                title="Support Ticket Status Distribution"
                description="Current support workload across ticket states."
                data={snapshot.ticketStatusDistribution}
                isDemoData={snapshot.isDemoData}
                barColor="bg-[#D7B995]"
              />
              <AnalyticsBarChart
                title="Event Registrations"
                description="Participation counts across campus events."
                data={snapshot.eventParticipation}
                isDemoData={snapshot.isDemoData}
              />
            </div>

            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#202B38]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#202B38]">
                      Role-Based Security Active
                    </p>
                    <p className="text-xs text-[#202B38]/70">
                      Only Super Admins can assign roles. Every administrative action is written to
                      the immutable audit log.
                    </p>
                  </div>
                </div>
                {canManageCommunitiesAndEvents(role) && (
                  <Link to="/admin/audit-logs">
                    <Button variant="outline" size="sm">View Audit Logs</Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminShell>
  )
}

