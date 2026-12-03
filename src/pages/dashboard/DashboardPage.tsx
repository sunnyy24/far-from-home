import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Building2,
  Edit3,
  Globe2,
  Languages,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Avatar, LoadingState } from '@/components/common/LoadingState'
import { ArrivalChecklistCard } from '@/components/dashboard/ArrivalChecklistCard'
import { DashboardInsightsRow } from '@/components/dashboard/DashboardInsightsRow'
import { NotificationsCard } from '@/components/dashboard/NotificationsCard'
import { QuickModulesGrid } from '@/components/dashboard/QuickModulesGrid'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { dashboardService } from '@/services/dashboardService'
import type { ArrivalChecklistItem, NotificationItem } from '@/types'
import { calculateProfileCompletion } from '@/utils/profileCompletion'

export function DashboardPage() {
  const { user, profile, countries, universities } = useAuth()
  const [checklist, setChecklist] = useState<ArrivalChecklistItem[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [dataError, setDataError] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const homeCountry = countries.find((c) => c.id === profile?.homeCountryId)
  const destinationCountry = countries.find((c) => c.id === profile?.destinationCountryId)
  const university = universities.find((u) => u.id === profile?.universityId)
  const universityName = university?.name || profile?.customUniversityName || 'Your University'

  const completion = calculateProfileCompletion(profile)
  const firstName = (profile?.fullName || user?.fullName || 'Student').split(' ')[0]

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      if (!user) return
      setIsLoadingData(true)
      setDataError(null)
      try {
        const res = await dashboardService.ensureStarterData({
          userId: user.id,
          studentName: profile?.fullName || user.fullName || 'Student',
          destinationCode: destinationCountry?.code,
          destinationName: destinationCountry?.name,
          universityName,
        })
        if (isMounted) {
          setChecklist(res.checklist)
          setNotifications(res.notifications)
        }
      } catch (err) {
        if (isMounted) {
          setDataError(
            err instanceof Error ? err.message : 'Unable to load dashboard workspace.',
          )
        }
      } finally {
        if (isMounted) setIsLoadingData(false)
      }
    }

    void loadDashboard()
    return () => {
      isMounted = false
    }
  }, [user, profile?.fullName, destinationCountry?.code, destinationCountry?.name, universityName])

  const handleToggleChecklist = async (item: ArrivalChecklistItem) => {
    if (!user) return
    setTogglingId(item.id)
    try {
      const updated = await dashboardService.toggleChecklistItem(
        user.id,
        item.id,
        !item.isCompleted,
      )
      setChecklist((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update checklist item.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleMarkNotificationRead = async (id: string) => {
    if (!user) return
    await dashboardService.markNotificationRead(user.id, id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
  }

  const handleMarkAllRead = async () => {
    if (!user) return
    await dashboardService.markAllNotificationsRead(user.id)
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  return (
    <DashboardShell unreadNotificationsCount={unreadCount}>
      <div className="space-y-6">
        {/* Personalized Greeting Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-[#202B38] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2">
                <Badge variant="sand">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Your new home starts here.
                </Badge>
                {homeCountry && destinationCountry && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">
                    <Globe2 className="h-3.5 w-3.5 text-[#D7B995]" aria-hidden="true" />
                    {homeCountry.name} → {destinationCountry.name}
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Welcome home, {firstName}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-white/80">
                Preparing for <strong className="font-semibold text-white">{universityName}</strong>
                {profile?.course ? ` · ${profile.course}` : ''}. Track your arrival milestones,
                keep your profile updated, and explore upcoming resources.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link to="/settings">
                <Button variant="secondary" size="md">
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  Edit Profile &amp; Privacy
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {dataError && <Alert variant="error">{dataError}</Alert>}

        {/* Student Profile, Country/University Context & Profile Completion */}
        <section className="grid gap-6 lg:grid-cols-3">
          {/* Student Profile Card */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-4 pb-3">
              <Avatar
                src={profile?.avatarUrl}
                name={profile?.fullName || user?.fullName || 'Student'}
                size="md"
              />
              <div className="min-w-0">
                <CardTitle className="truncate text-lg">
                  {profile?.fullName || user?.fullName}
                </CardTitle>
                <CardDescription className="truncate">
                  {profile?.course || 'International Student'}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-[#202B38]/80">
                <Languages className="h-4 w-4 shrink-0 text-[#202B38]/60" aria-hidden="true" />
                <span>Preferred language: {profile?.preferredLanguage || 'English'}</span>
              </div>

              {profile && profile.dietaryPreferences.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.dietaryPreferences.map((diet) => (
                    <Badge key={diet} variant="sage">
                      {diet}
                    </Badge>
                  ))}
                </div>
              )}

              {profile && profile.interests.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.interests.slice(0, 4).map((interest) => (
                    <Badge key={interest} variant="ivory">
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Home/Destination Country & University Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Journey &amp; University</CardTitle>
              <CardDescription>Your active country &amp; campus destination.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-[#F7F5F0] px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#202B38]/55">
                    From
                  </p>
                  <p className="font-semibold text-[#202B38]">
                    {homeCountry?.name || 'Not selected'}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#202B38]/50" aria-hidden="true" />
                <div className="text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#202B38]/55">
                    To
                  </p>
                  <p className="font-semibold text-[#202B38]">
                    {destinationCountry?.name || 'Not selected'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#202B38]/65" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#202B38]">{universityName}</p>
                  {university && (
                    <p className="flex items-center gap-1 text-xs text-[#202B38]/65">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {university.city}
                      {university.stateOrProvince ? `, ${university.stateOrProvince}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {destinationCountry && (
                <p className="text-xs text-[#202B38]/65">
                  Local currency: <strong>{destinationCountry.currencyCode}</strong> · Spoken:{' '}
                  <strong>{destinationCountry.primaryLanguage}</strong>
                </p>
              )}
            </CardContent>
          </Card>

          {/* Profile Completion Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Profile Completion</CardTitle>
                <Badge variant={completion.percentage === 100 ? 'sage' : 'sand'}>
                  {completion.percentage}%
                </Badge>
              </div>
              <CardDescription>
                {completion.completedCount} of {completion.totalCount} profile details completed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-[#F7F5F0]">
                <div
                  className="h-full rounded-full bg-[#A7B8A0] transition-all duration-300"
                  style={{ width: `${completion.percentage}%` }}
                />
              </div>

              {completion.missingFields.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#202B38]/70">
                    Optional items remaining: {completion.missingFields.join(', ')}.
                  </p>
                  <Link to="/settings" className="inline-block">
                    <Button variant="outline" size="sm">
                      Finish profile details
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-xs font-medium text-emerald-800">
                  Your student profile is 100% ready for upcoming peer matching and guides!
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Arrival Checklist + Notifications */}
        {isLoadingData ? (
          <LoadingState label="Preparing your arrival checklist and notifications..." />
        ) : (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ArrivalChecklistCard
                items={checklist}
                destinationName={destinationCountry?.name || 'your destination'}
                togglingId={togglingId}
                onToggle={handleToggleChecklist}
              />
            </div>
            <div className="lg:col-span-5">
              <NotificationsCard
                notifications={notifications}
                onMarkRead={handleMarkNotificationRead}
                onMarkAllRead={handleMarkAllRead}
              />
            </div>
          </section>
        )}

        {/* Quick Module Access */}
        <QuickModulesGrid />

        {/* Recommended Guides, Upcoming Events & Community Suggestions */}
        <DashboardInsightsRow
          destinationName={destinationCountry?.name || 'your destination'}
          universityName={universityName}
        />
      </div>
    </DashboardShell>
  )
}

