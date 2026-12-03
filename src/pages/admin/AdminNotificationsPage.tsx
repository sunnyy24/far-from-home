import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { BellRing, Send } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Input, Textarea } from '@/components/common/Input'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { PlatformAnnouncement } from '@/types'
import { announcementSchema, type AnnouncementFormValues } from '@/utils/validation'

export function AdminNotificationsPage() {
  const { profile, countries, universities } = useAuth()
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: '',
      message: '',
      targetCountryId: '',
      targetUniversityId: '',
      actionUrl: '/notifications',
    },
  })

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const list = await adminService.getAnnouncements(profile)
        if (active) setAnnouncements(list)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load announcements.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile])

  const handleSend = async (values: AnnouncementFormValues) => {
    if (!profile) return
    setError(null)
    setFeedback(null)
    try {
      const sent = await adminService.sendAnnouncement({
        actor: profile,
        title: values.title,
        message: values.message,
        targetCountryId: values.targetCountryId || null,
        targetUniversityId: values.targetUniversityId || null,
        actionUrl: values.actionUrl || '/notifications',
      })
      setAnnouncements((prev) => [sent, ...prev])
      form.reset({
        title: '',
        message: '',
        targetCountryId: '',
        targetUniversityId: '',
        actionUrl: '/notifications',
      })
      setFeedback(
        `In-app announcement delivered to ${sent.recipientsCount} eligible student(s).`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send announcement.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Notification Management
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Broadcast targeted in-app announcements while respecting student notification
            preferences.
          </p>
        </div>

        <Alert variant="info">
          <span className="text-xs">
            In-app notifications are delivered immediately with deduplication. External email/push
            broadcasts require a configured server email provider and are not active here.
          </span>
        </Alert>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Send In-App Announcement</CardTitle>
              <CardDescription>
                Target all active students or narrow by destination country and university.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(handleSend)} className="space-y-4" noValidate>
                <Input
                  label="Announcement Title"
                  placeholder="e.g., FRRO Orientation Desk Open This Week"
                  error={form.formState.errors.title?.message}
                  {...form.register('title')}
                />
                <Textarea
                  label="Message"
                  placeholder="Share verified campus or platform announcement..."
                  error={form.formState.errors.message?.message}
                  {...form.register('message')}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Target Destination Country"
                    placeholder="All Countries"
                    options={countries.map((c) => ({ value: c.id, label: c.name }))}
                    {...form.register('targetCountryId')}
                  />
                  <Select
                    label="Target University"
                    placeholder="All Universities"
                    options={universities.map((u) => ({ value: u.id, label: u.name }))}
                    {...form.register('targetUniversityId')}
                  />
                </div>
                <Input
                  label="Action Link (optional)"
                  placeholder="/welcome-hub"
                  {...form.register('actionUrl')}
                />
                <div className="flex justify-end">
                  <Button type="submit" isLoading={form.formState.isSubmitting}>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Send In-App Announcement
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-6">
            <h2 className="font-serif text-xl font-semibold text-[#202B38]">
              Delivery Activity ({announcements.length})
            </h2>
            {isLoading ? (
              <LoadingState label="Loading announcements..." />
            ) : announcements.length === 0 ? (
              <EmptyState
                icon={<BellRing className="h-5 w-5" />}
                title="No announcements sent yet"
                description="Broadcast your first targeted platform announcement on the left."
              />
            ) : (
              announcements.map((ann) => (
                <Card key={ann.id}>
                  <CardContent className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="sage">{ann.status}</Badge>
                      <span className="text-xs text-[#202B38]/65">
                        {ann.recipientsCount} recipient{ann.recipientsCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#202B38]">{ann.title}</p>
                    <p className="text-xs text-[#202B38]/75">{ann.message}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  )
}

