import { useEffect, useState } from 'react'
import { AnalyticsBarChart } from '@/components/admin/AnalyticsBarChart'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { PlatformAnalyticsSnapshot } from '@/types'

export function AdminAnalyticsPage() {
  const { profile, countries } = useAuth()
  const [countryFilter, setCountryFilter] = useState('all')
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
          countryFilter,
        })
        if (active) setSnapshot(data)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load analytics.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile, countries, countryFilter])

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
                Platform Analytics
              </h1>
              {snapshot?.isDemoData && <Badge variant="sand">DEMO DATA</Badge>}
            </div>
            <p className="mt-1 text-sm text-[#202B38]/70">
              Aggregated adoption, community, language, support, and event metrics without PII.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <Select
              label="Filter by Destination Country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Countries' },
                ...countries.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        {isLoading || !snapshot ? (
          <LoadingState label="Calculating analytics..." />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <AnalyticsBarChart
              title="Destination Country Distribution"
              description="Active & registered students by host country."
              data={snapshot.destinationDistribution}
              isDemoData={snapshot.isDemoData}
            />
            <AnalyticsBarChart
              title="Home Country Distribution"
              description="Student origin countries."
              data={snapshot.homeDistribution}
              isDemoData={snapshot.isDemoData}
              barColor="bg-[#A7B8A0]"
            />
            <AnalyticsBarChart
              title="Most-Used Modules & Activity"
              description="Recorded interactions across checklists, posts, and support."
              data={snapshot.moduleUsage}
              isDemoData={snapshot.isDemoData}
              barColor="bg-[#D7B995]"
            />
            <AnalyticsBarChart
              title="Registration Trend"
              description="Student growth across onboarding cohorts."
              data={snapshot.registrationTrend}
              isDemoData={snapshot.isDemoData}
            />
            <AnalyticsBarChart
              title="Support Ticket Trends"
              description="Tickets grouped by current workflow status."
              data={snapshot.ticketStatusDistribution}
              isDemoData={snapshot.isDemoData}
              barColor="bg-[#D7B995]"
            />
            <AnalyticsBarChart
              title="Event Participation"
              description="Current registrations across campus events."
              data={snapshot.eventParticipation}
              isDemoData={snapshot.isDemoData}
              barColor="bg-[#A7B8A0]"
            />
          </div>
        )}
      </div>
    </AdminShell>
  )
}

