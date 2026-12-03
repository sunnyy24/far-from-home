import { useEffect, useState } from 'react'
import { ArrowRight, Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { notificationService } from '@/services/notificationService'
import type { NotificationItem } from '@/types'
import { cn } from '@/utils/cn'

export function NotificationsPage() {
  const { user, profile } = useAuth()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function init() {
      if (!user) return
      try {
        const items = await notificationService.getNotifications(user.id)
        if (active) setNotifications(items)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load notifications.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [user])

  const handleMarkRead = async (id: string) => {
    if (!user) return
    await notificationService.markRead(user.id, id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
  }

  const handleMarkAllRead = async () => {
    if (!user) return
    await notificationService.markAllRead(user.id)
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length
  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications

  return (
    <DashboardShell unreadNotificationsCount={unreadCount}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-[#202B38]/70">
              Connection updates, event confirmations, support ticket alerts, and reminders.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all as read ({unreadCount})
            </Button>
          )}
        </div>

        {profile && !profile.inAppNotifications && (
          <Alert variant="info">
            In-app notifications are currently turned off in your{' '}
            <Link to="/settings" className="font-semibold underline">
              Privacy &amp; Notification Settings
            </Link>
            .
          </Alert>
        )}

        {error && <Alert variant="error">{error}</Alert>}

        <div className="inline-flex gap-2 rounded-2xl border border-[#202B38]/10 bg-white p-1.5">
          {[
            { id: 'all' as const, label: `All (${notifications.length})` },
            { id: 'unread' as const, label: `Unread (${unreadCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer',
                filter === tab.id
                  ? 'bg-[#202B38] text-white'
                  : 'text-[#202B38]/75 hover:bg-[#F7F5F0]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <LoadingState label="Loading notifications..." />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="Activity from Community Connect, Events, and Help & Support will appear here."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((note) => (
              <Card
                key={note.id}
                className={cn(
                  note.isRead ? 'bg-white' : 'border-[#D7B995] bg-[#D7B995]/15',
                )}
              >
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={note.isRead ? 'ivory' : 'sand'}>{note.type}</Badge>
                      <span className="text-xs text-[#202B38]/55">
                        {new Date(note.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="font-semibold text-[#202B38]">{note.title}</p>
                    <p className="text-sm text-[#202B38]/75">{note.message}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {note.actionUrl && (
                      <Link
                        to={note.actionUrl}
                        onClick={() => !note.isRead && handleMarkRead(note.id)}
                      >
                        <Button variant="outline" size="sm">
                          Open
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </Link>
                    )}
                    {!note.isRead && (
                      <Button variant="ghost" size="sm" onClick={() => handleMarkRead(note.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
