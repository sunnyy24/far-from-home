import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, Plus, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card'
import { Input, Textarea } from '@/components/common/Input'
import { LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { ManagedCommunity, ManagedEvent } from '@/types'
import {
  adminCommunitySchema,
  adminEventSchema,
  type AdminCommunityFormValues,
  type AdminEventFormValues,
} from '@/utils/validation'

export function AdminCommunitiesPage() {
  const { profile } = useAuth()
  const [communities, setCommunities] = useState<ManagedCommunity[]>([])
  const [events, setEvents] = useState<ManagedEvent[]>([])
  const [showCommunityForm, setShowCommunityForm] = useState(false)
  const [showEventForm, setShowEventForm] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const commForm = useForm<AdminCommunityFormValues>({
    resolver: zodResolver(adminCommunitySchema),
    defaultValues: { name: '', description: '', category: 'Campus Life', isPrivate: false },
  })

  const eventForm = useForm<AdminEventFormValues>({
    resolver: zodResolver(adminEventSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Welcome Meetup',
      location: 'Student Activity Centre',
      startsAt: '2026-12-28T14:00',
      capacity: 100,
      status: 'Published',
    },
  })

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const res = await adminService.getManagedCommunitiesAndEvents(profile)
        if (!active) return
        setCommunities(res.communities)
        setEvents(res.events)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load communities & events.',
          )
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

  const handleSaveCommunity = async (values: AdminCommunityFormValues) => {
    if (!profile) return
    setError(null)
    try {
      const saved = await adminService.saveCommunityAsAdmin({
        actor: profile,
        ...values,
      })
      setCommunities((prev) => [saved, ...prev])
      commForm.reset()
      setShowCommunityForm(false)
      setFeedback(`Created community "${saved.name}".`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save community.')
    }
  }

  const handleToggleArchive = async (comm: ManagedCommunity) => {
    if (!profile) return
    const saved = await adminService.saveCommunityAsAdmin({
      actor: profile,
      id: comm.id,
      name: comm.name,
      description: comm.description,
      category: comm.category,
      isPrivate: comm.isPrivate,
      isArchived: !comm.isArchived,
    })
    setCommunities((prev) => prev.map((c) => (c.id === saved.id ? saved : c)))
    setFeedback(`${saved.isArchived ? 'Archived' : 'Restored'} community "${saved.name}".`)
  }

  const handleSaveEvent = async (values: AdminEventFormValues) => {
    if (!profile) return
    setError(null)
    try {
      const saved = await adminService.saveEventAsAdmin({
        actor: profile,
        ...values,
      })
      setEvents((prev) => [saved, ...prev])
      eventForm.reset()
      setShowEventForm(false)
      setFeedback(`Saved event "${saved.title}" (${saved.status}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.')
    }
  }

  const handleUpdateEventStatus = async (
    event: ManagedEvent,
    status: ManagedEvent['status'],
  ) => {
    if (!profile) return
    const saved = await adminService.saveEventAsAdmin({
      actor: profile,
      id: event.id,
      title: event.title,
      description: event.description,
      category: event.category,
      location: event.location,
      startsAt: event.startsAt,
      capacity: event.capacity,
      status,
    })
    setEvents((prev) => prev.map((e) => (e.id === saved.id ? saved : e)))
    setFeedback(`Event "${saved.title}" marked ${status}.`)
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
              Communities &amp; Events
            </h1>
            <p className="mt-1 text-sm text-[#202B38]/70">
              Create, configure, publish, or archive student communities and campus events.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowCommunityForm((v) => !v)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Community
            </Button>
            <Button size="sm" onClick={() => setShowEventForm((v) => !v)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Event
            </Button>
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {showCommunityForm && (
          <Card>
            <CardHeader>
              <CardTitle>Create Student Community</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={commForm.handleSubmit(handleSaveCommunity)}
                className="space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Community Name"
                    error={commForm.formState.errors.name?.message}
                    {...commForm.register('name')}
                  />
                  <Input
                    label="Category"
                    error={commForm.formState.errors.category?.message}
                    {...commForm.register('category')}
                  />
                </div>
                <Textarea
                  label="Description"
                  error={commForm.formState.errors.description?.message}
                  {...commForm.register('description')}
                />
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#202B38]"
                    {...commForm.register('isPrivate')}
                  />
                  Private community (membership required to view &amp; post)
                </label>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCommunityForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={commForm.formState.isSubmitting}>
                    Create Community
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {showEventForm && (
          <Card>
            <CardHeader>
              <CardTitle>Create Campus Event</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={eventForm.handleSubmit(handleSaveEvent)}
                className="space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Event Title"
                    error={eventForm.formState.errors.title?.message}
                    {...eventForm.register('title')}
                  />
                  <Input
                    label="Category"
                    error={eventForm.formState.errors.category?.message}
                    {...eventForm.register('category')}
                  />
                </div>
                <Textarea
                  label="Description"
                  error={eventForm.formState.errors.description?.message}
                  {...eventForm.register('description')}
                />
                <div className="grid gap-4 sm:grid-cols-4">
                  <Input
                    label="Location"
                    error={eventForm.formState.errors.location?.message}
                    {...eventForm.register('location')}
                  />
                  <Input
                    label="Start Date & Time"
                    type="datetime-local"
                    error={eventForm.formState.errors.startsAt?.message}
                    {...eventForm.register('startsAt')}
                  />
                  <Input
                    label="Capacity"
                    type="number"
                    error={eventForm.formState.errors.capacity?.message}
                    {...eventForm.register('capacity', { valueAsNumber: true })}
                  />
                  <Select
                    label="Status"
                    options={[
                      { value: 'Draft', label: 'Draft' },
                      { value: 'Published', label: 'Published' },
                      { value: 'Cancelled', label: 'Cancelled' },
                    ]}
                    {...eventForm.register('status')}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowEventForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={eventForm.formState.isSubmitting}>
                    Save Event
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <LoadingState label="Loading communities and events..." />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#202B38]">
                <Users className="h-5 w-5" aria-hidden="true" />
                Communities ({communities.length})
              </h2>
              {communities.map((c) => (
                <Card key={c.id}>
                  <CardContent className="flex items-center justify-between gap-4 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="ivory">{c.category}</Badge>
                        {c.isPrivate && <Badge variant="navy">Private</Badge>}
                        {c.isArchived && <Badge variant="sand">Archived</Badge>}
                      </div>
                      <p className="font-semibold text-sm text-[#202B38]">{c.name}</p>
                      <p className="text-xs text-[#202B38]/70 line-clamp-2">{c.description}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleArchive(c)}
                    >
                      {c.isArchived ? 'Restore' : 'Archive'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-3">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#202B38]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
                Events ({events.length})
              </h2>
              {events.map((ev) => (
                <Card key={ev.id}>
                  <CardContent className="space-y-2.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="sand">{ev.status}</Badge>
                        {ev.isDemoContent && <Badge variant="ivory">Demo Event</Badge>}
                      </div>
                      <span className="text-xs text-[#202B38]/60">Cap: {ev.capacity}</span>
                    </div>
                    <p className="font-semibold text-sm text-[#202B38]">{ev.title}</p>
                    <p className="text-xs text-[#202B38]/70">{ev.location}</p>
                    <div className="flex flex-wrap gap-2">
                      {ev.status !== 'Published' && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateEventStatus(ev, 'Published')}
                        >
                          Publish
                        </Button>
                      )}
                      {ev.status !== 'Cancelled' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleUpdateEventStatus(ev, 'Cancelled')}
                        >
                          Cancel Event
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  )
}

