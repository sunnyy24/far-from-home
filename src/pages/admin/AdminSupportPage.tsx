import { useCallback, useEffect, useMemo, useState } from 'react'
import { LifeBuoy, Lock, Search } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Textarea } from '@/components/common/Input'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type {
  AdminTicketView,
  SupportTicketMessage,
  TicketInternalNote,
  TicketStatus,
  TicketStatusHistoryEntry,
} from '@/types'
import { cn } from '@/utils/cn'

export function AdminSupportPage() {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState<AdminTicketView[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [messages, setMessages] = useState<SupportTicketMessage[]>([])
  const [internalNotes, setInternalNotes] = useState<TicketInternalNote[]>([])
  const [statusHistory, setStatusHistory] = useState<TicketStatusHistoryEntry[]>([])
  const [publicReply, setPublicReply] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [nextStatus, setNextStatus] = useState<TicketStatus>('In Progress')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadTickets = useCallback(async () => {
    if (!profile) return
    try {
      const list = await adminService.getAllTicketsForStaff(profile)
      setTickets(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load support queue.')
    } finally {
      setIsLoading(false)
    }
  }, [profile])

  useEffect(() => {
    let active = true
    async function init() {
      if (!profile) return
      try {
        const list = await adminService.getAllTicketsForStaff(profile)
        if (active) setTickets(list)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load support queue.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [profile])

  useEffect(() => {
    let active = true
    async function loadDetails() {
      if (!profile || !selectedTicketId) return
      try {
        const details = await adminService.getTicketDetailsForStaff({
          actor: profile,
          ticketId: selectedTicketId,
        })
        if (!active) return
        setMessages(details.messages)
        setInternalNotes(details.internalNotes)
        setStatusHistory(details.statusHistory)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load ticket details.')
        }
      }
    }
    void loadDetails()
    return () => {
      active = false
    }
  }, [profile, selectedTicketId])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter
      const matchesQuery =
        !q ||
        t.subject.toLowerCase().includes(q) ||
        t.studentName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      return matchesStatus && matchesPriority && matchesQuery
    })
  }, [tickets, search, statusFilter, priorityFilter])

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null

  const handleStaffUpdate = async () => {
    if (!profile || !selectedTicket) return
    setError(null)
    setFeedback(null)
    try {
      await adminService.updateTicketAsStaff({
        actor: profile,
        ticketId: selectedTicket.id,
        status: nextStatus,
        assignedStaffId: profile.id,
        publicReply: publicReply.trim() || undefined,
        internalNote: internalNote.trim() || undefined,
      })
      setPublicReply('')
      setInternalNote('')
      await loadTickets()
      const refreshed = await adminService.getTicketDetailsForStaff({
        actor: profile,
        ticketId: selectedTicket.id,
      })
      setMessages(refreshed.messages)
      setInternalNotes(refreshed.internalNotes)
      setStatusHistory(refreshed.statusHistory)
      setFeedback(`Updated ticket "${selectedTicket.subject}" to ${nextStatus}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update ticket.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Support Ticket Administration
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Assign tickets, reply to students, update status, and keep internal staff notes private.
          </p>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <label htmlFor="admin-ticket-search" className="sr-only">
              Search support tickets
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
              aria-hidden="true"
            />
            <input
              id="admin-ticket-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, student, category..."
              className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38]"
            />
          </div>
          <Select
            aria-label="Filter ticket status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Open', label: 'Open' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Waiting for Student', label: 'Waiting for Student' },
              { value: 'Resolved', label: 'Resolved' },
              { value: 'Closed', label: 'Closed' },
            ]}
          />
          <Select
            aria-label="Filter ticket priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'urgent', label: 'Urgent' },
            ]}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Loading support tickets..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<LifeBuoy className="h-5 w-5" />}
            title="No tickets in queue"
            description="Student support requests will appear here."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              {filtered.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => {
                    setSelectedTicketId(ticket.id)
                    setNextStatus(ticket.status)
                  }}
                  className={cn(
                    'w-full rounded-2xl border p-4 text-left transition-all cursor-pointer',
                    selectedTicketId === ticket.id
                      ? 'border-[#202B38] bg-white shadow-sm'
                      : 'border-[#202B38]/10 bg-white/80 hover:border-[#202B38]/30',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={ticket.status === 'Resolved' ? 'sage' : 'sand'}>
                      {ticket.status}
                    </Badge>
                    <span className="text-[11px] uppercase tracking-wider text-[#202B38]/60">
                      {ticket.priority}
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-base font-semibold text-[#202B38]">
                    {ticket.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[#202B38]/65">
                    {ticket.studentName} · {ticket.category}
                  </p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7">
              {!selectedTicket ? (
                <EmptyState
                  icon={<LifeBuoy className="h-5 w-5" />}
                  title="Select a ticket"
                  description="Choose a ticket from the queue to inspect messages and internal staff notes."
                />
              ) : (
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sand">{selectedTicket.status}</Badge>
                      <Badge variant="ivory">{selectedTicket.category}</Badge>
                      {selectedTicket.assignedStaffId && (
                        <Badge variant="sage">Assigned</Badge>
                      )}
                    </div>
                    <CardTitle>{selectedTicket.subject}</CardTitle>
                    <CardDescription>
                      From {selectedTicket.studentName} · Created{' '}
                      {new Date(selectedTicket.createdAt).toLocaleString()}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    {/* Student-visible Conversation */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
                        Conversation Thread
                      </p>
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-3 text-sm"
                        >
                          <p className="text-xs font-semibold text-[#202B38]">{msg.senderName}</p>
                          <p className="mt-1 text-[#202B38]/85">{msg.message}</p>
                        </div>
                      ))}
                    </div>

                    {/* Internal Staff-Only Notes */}
                    <div className="space-y-2 rounded-2xl border border-[#D7B995]/70 bg-[#D7B995]/15 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#202B38]">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Internal Staff Notes (Never visible to students)
                      </p>
                      {internalNotes.length === 0 ? (
                        <p className="text-xs text-[#202B38]/65">No internal notes yet.</p>
                      ) : (
                        internalNotes.map((n) => (
                          <div key={n.id} className="rounded-xl bg-white p-2.5 text-xs">
                            <span className="font-semibold">{n.authorName}: </span>
                            <span>{n.note}</span>
                          </div>
                        ))
                      )}
                    </div>

                    {statusHistory.length > 0 && (
                      <div className="text-xs text-[#202B38]/65 space-y-1">
                        <p className="font-semibold uppercase tracking-wider">Status History</p>
                        {statusHistory.map((h) => (
                          <p key={h.id}>
                            {h.fromStatus || 'New'} → <strong>{h.toStatus}</strong> ({h.changedBy})
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3 border-t border-[#202B38]/10 pt-4">
                      <Select
                        label="Set ticket status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
                        options={[
                          { value: 'Open', label: 'Open' },
                          { value: 'In Progress', label: 'In Progress' },
                          { value: 'Waiting for Student', label: 'Waiting for Student' },
                          { value: 'Resolved', label: 'Resolved' },
                          { value: 'Closed', label: 'Closed' },
                        ]}
                      />

                      <Textarea
                        label="Reply to student (optional)"
                        placeholder="Write a helpful response visible to the student..."
                        value={publicReply}
                        onChange={(e) => setPublicReply(e.target.value)}
                      />

                      <Textarea
                        label="Internal staff note (private)"
                        placeholder="Add internal escalation or verification context..."
                        value={internalNote}
                        onChange={(e) => setInternalNote(e.target.value)}
                      />

                      <div className="flex justify-end">
                        <Button onClick={handleStaffUpdate}>Save Ticket Update</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  )
}

