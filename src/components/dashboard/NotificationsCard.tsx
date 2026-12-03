import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState } from '@/components/common/LoadingState'
import type { NotificationItem } from '@/types'
import { cn } from '@/utils/cn'

interface NotificationsCardProps {
  notifications: NotificationItem[]
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
}

export function NotificationsCard({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: NotificationsCardProps) {
  const unreadCount = notifications.filter((n) => !n.isRead).length

  return (
    <Card id="notifications">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>Notifications</CardTitle>
            {unreadCount > 0 && <Badge variant="navy">{unreadCount} new</Badge>}
          </div>
          <CardDescription>Updates about your arrival and profile.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/notifications">
            <Button variant="outline" size="sm">
              View all
            </Button>
          </Link>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onMarkAllRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all read
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title="All caught up"
            description="You have no notifications right now."
          />
        ) : (
          <ul className="space-y-2.5">
            {notifications.map((note) => (
              <li
                key={note.id}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors',
                  note.isRead
                    ? 'border-[#202B38]/8 bg-[#F7F5F0]/40'
                    : 'border-[#D7B995] bg-[#D7B995]/15',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  {note.actionUrl ? (
                    <Link
                      to={note.actionUrl}
                      className="text-sm font-semibold text-[#202B38] hover:underline"
                    >
                      {note.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-semibold text-[#202B38]">{note.title}</p>
                  )}
                  {!note.isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(note.id)}
                      className="shrink-0 text-xs font-medium text-[#202B38] underline hover:no-underline cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#202B38]/75">{note.message}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

