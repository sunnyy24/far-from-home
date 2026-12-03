import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, MessageCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Textarea } from '@/components/common/Input'
import type { SupportTicket, SupportTicketMessage } from '@/types'
import { ticketReplySchema, type TicketReplyFormValues } from '@/utils/validation'

interface TicketDetailPanelProps {
  ticket: SupportTicket
  messages: SupportTicketMessage[]
  onReply: (values: TicketReplyFormValues) => Promise<void>
  onCloseTicket: () => Promise<void>
}

export function TicketDetailPanel({
  ticket,
  messages,
  onReply,
  onCloseTicket,
}: TicketDetailPanelProps) {
  const [error, setError] = useState<string | null>(null)
  const [isClosing, setIsClosing] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TicketReplyFormValues>({
    resolver: zodResolver(ticketReplySchema),
    defaultValues: { message: '' },
  })

  const handleReplySubmit = async (values: TicketReplyFormValues) => {
    setError(null)
    try {
      await onReply(values)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reply.')
    }
  }

  const handleClose = async () => {
    setIsClosing(true)
    setError(null)
    try {
      await onCloseTicket()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to close ticket.')
    } finally {
      setIsClosing(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={ticket.status === 'Resolved' ? 'sage' : 'sand'}>
              {ticket.status}
            </Badge>
            <Badge variant="ivory">{ticket.category}</Badge>
            <Badge variant="outline">Priority: {ticket.priority}</Badge>
          </div>
          <CardTitle>{ticket.subject}</CardTitle>
          <CardDescription>
            Private support thread · Opened{' '}
            {new Date(ticket.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
            {ticket.attachmentName ? ` · Attachment ref: ${ticket.attachmentName}` : ''}
          </CardDescription>
        </div>

        {ticket.status === 'Resolved' && (
          <Button variant="outline" size="sm" isLoading={isClosing} onClick={handleClose}>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Close Resolved Ticket
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="space-y-3">
          {messages.map((msg) => {
            const isSupport = msg.senderRole === 'support'
            return (
              <div
                key={msg.id}
                className={`rounded-2xl border p-4 text-sm ${
                  isSupport
                    ? 'border-[#A7B8A0]/60 bg-[#A7B8A0]/15'
                    : 'border-[#202B38]/10 bg-[#F7F5F0]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#202B38]/65">
                  <span className="font-semibold text-[#202B38]">{msg.senderName}</span>
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed text-[#202B38]">{msg.message}</p>
              </div>
            )
          })}
        </div>

        {ticket.status !== 'Closed' ? (
          <form onSubmit={handleSubmit(handleReplySubmit)} className="space-y-3 pt-2" noValidate>
            <Textarea
              label="Add a reply"
              placeholder="Share additional details or follow-up questions..."
              error={errors.message?.message}
              {...register('message')}
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" isLoading={isSubmitting}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Send Reply
              </Button>
            </div>
          </form>
        ) : (
          <Alert variant="info">This support ticket is closed. Open a new ticket if you need further help.</Alert>
        )}
      </CardContent>
    </Card>
  )
}

