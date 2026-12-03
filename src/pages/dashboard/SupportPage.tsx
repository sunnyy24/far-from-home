import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ChevronDown,
  ExternalLink,
  LifeBuoy,
  PlusCircle,
  Search,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Ticket,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Input, Textarea } from '@/components/common/Input'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { TicketDetailPanel } from '@/components/support/TicketDetailPanel'
import { useAuth } from '@/hooks/useAuth'
import { EMERGENCY_RESOURCES, FAQ_CATEGORIES } from '@/lib/phase3Seed'
import { supportService } from '@/services/supportService'
import type {
  FaqCategory,
  SupportFaq,
  SupportTicket,
  SupportTicketMessage,
} from '@/types'
import { cn } from '@/utils/cn'
import {
  supportTicketSchema,
  type SupportTicketFormValues,
  type TicketReplyFormValues,
} from '@/utils/validation'

export function SupportPage() {
  const { user, profile, countries } = useAuth()
  const [activeTab, setActiveTab] = useState<'faqs' | 'tickets' | 'new-ticket' | 'emergency'>(
    'faqs',
  )

  const [faqSearch, setFaqSearch] = useState('')
  const [faqCategory, setFaqCategory] = useState<'all' | FaqCategory>('all')
  const [openFaqId, setOpenFaqId] = useState<string | null>(null)
  const [faqVotes, setFaqVotes] = useState<Record<string, 'helpful' | 'not_helpful'>>({})

  const [faqs, setFaqs] = useState<SupportFaq[]>([])
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [ticketMessages, setTicketMessages] = useState<SupportTicketMessage[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const destinationCountry = countries.find((c) => c.id === profile?.destinationCountryId)
  const emergencyInfo =
    EMERGENCY_RESOURCES.find((e) => e.countryCode === destinationCountry?.code) ??
    EMERGENCY_RESOURCES[0]

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SupportTicketFormValues>({
    resolver: zodResolver(supportTicketSchema),
    defaultValues: {
      subject: '',
      category: 'University documentation',
      priority: 'medium',
      description: '',
      attachmentName: '',
    },
  })

  useEffect(() => {
    let active = true
    async function init() {
      if (!user) return
      try {
        const [loadedFaqs, loadedTickets] = await Promise.all([
          supportService.getFaqs(),
          supportService.getMyTickets(user.id),
        ])
        if (!active) return
        setFaqs(loadedFaqs)
        setTickets(loadedTickets)
        setFaqVotes(supportService.getFaqVotes(user.id))
        if (loadedFaqs.length > 0) {
          setOpenFaqId((prev) => prev ?? loadedFaqs[0].id)
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load Help & Support.')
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

  useEffect(() => {
    let active = true
    async function loadMessages() {
      if (!user || !selectedTicketId) {
        setTicketMessages([])
        return
      }
      try {
        const msgs = await supportService.getTicketMessages(selectedTicketId, user.id)
        if (active) setTicketMessages(msgs)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load ticket conversation.')
        }
      }
    }
    void loadMessages()
    return () => {
      active = false
    }
  }, [user, selectedTicketId])

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase()
    return faqs.filter((faq) => {
      const matchesCat = faqCategory === 'all' || faq.category === faqCategory
      const matchesQuery =
        !q ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q) ||
        faq.category.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [faqs, faqCategory, faqSearch])

  const handleFaqVote = (faqId: string, vote: 'helpful' | 'not_helpful') => {
    if (!user) return
    setFaqVotes(supportService.voteFaq(user.id, faqId, vote))
  }

  const handleCreateTicket = async (values: SupportTicketFormValues) => {
    if (!user || !profile) return
    setError(null)
    setFeedback(null)
    try {
      const created = await supportService.createTicket({
        userId: user.id,
        senderName: profile.fullName || user.fullName || 'Student',
        subject: values.subject,
        category: values.category,
        priority: values.priority,
        description: values.description,
        attachmentName: values.attachmentName,
      })
      reset()
      setTickets((prev) => [created, ...prev])
      setSelectedTicketId(created.id)
      setActiveTab('tickets')
      setFeedback(`Support ticket "${created.subject}" submitted.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit support ticket.')
    }
  }

  const handleReplyTicket = async (values: TicketReplyFormValues) => {
    if (!user || !profile || !selectedTicketId) return
    const msg = await supportService.addStudentReply({
      ticketId: selectedTicketId,
      userId: user.id,
      senderName: profile.fullName || user.fullName || 'You',
      message: values.message,
    })
    setTicketMessages((prev) => [...prev, msg])
  }

  const handleCloseTicket = async () => {
    if (!user || !selectedTicketId) return
    const updated = await supportService.closeResolvedTicket(selectedTicketId, user.id)
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    setFeedback('Support ticket closed.')
  }

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Welcome Header */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="sand">
                <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                Help &amp; Support Center
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Answers, private support tickets &amp; emergency guidance
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Search verified orientation FAQs, submit a private support request to the student
                support team, or access official emergency resources for{' '}
                {destinationCountry?.name || 'your destination'}.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setActiveTab('new-ticket')}>
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Create Support Request
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('emergency')}
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Emergency Info
              </Button>
            </div>
          </div>
        </section>

        {/* Emergency Distinction Banner */}
        <Alert variant="info" title="Platform support vs. immediate emergencies">
          <span className="text-xs">
            Support tickets are for platform guidance and campus orientation questions.{' '}
            <strong>
              If you are in immediate physical danger or facing a medical emergency, contact local
              emergency authorities directly
            </strong>{' '}
            or check the{' '}
            <button
              type="button"
              onClick={() => setActiveTab('emergency')}
              className="font-semibold underline hover:no-underline cursor-pointer"
            >
              Emergency Support directory
            </button>
            .
          </span>
        </Alert>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#202B38]/10 bg-white p-1.5">
          {[
            { id: 'faqs' as const, label: `FAQ Library (${faqs.length})` },
            { id: 'tickets' as const, label: `My Support Tickets (${tickets.length})` },
            { id: 'new-ticket' as const, label: 'Create Support Request' },
            { id: 'emergency' as const, label: 'Emergency Support' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                activeTab === tab.id
                  ? 'bg-[#202B38] text-white'
                  : 'text-[#202B38]/75 hover:bg-[#F7F5F0]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <LoadingState label="Loading Help & Support center..." />
        ) : activeTab === 'faqs' ? (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 md:grid-cols-3">
              <div className="relative md:col-span-2">
                <label htmlFor="faq-search" className="sr-only">
                  Search help articles and FAQs
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                  aria-hidden="true"
                />
                <input
                  id="faq-search"
                  type="search"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder="Search FRRO, hostel, bonafide letter, clinic, Wi-Fi..."
                  className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] focus:border-[#202B38] focus:outline-none"
                />
              </div>

              <Select
                aria-label="Filter FAQs by category"
                value={faqCategory}
                onChange={(e) => setFaqCategory(e.target.value as 'all' | FaqCategory)}
                options={[
                  { value: 'all', label: 'All Support Categories' },
                  ...FAQ_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>

            {filteredFaqs.length === 0 ? (
              <EmptyState
                icon={<LifeBuoy className="h-5 w-5" />}
                title="No matching help articles"
                description="Try another keyword or submit a private support ticket to ask our team."
                action={
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('new-ticket')}>
                    Create Support Request
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id
                  const vote = faqVotes[faq.id]
                  return (
                    <Card key={faq.id} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 p-5 text-left cursor-pointer"
                      >
                        <div className="space-y-1">
                          <Badge variant="ivory">{faq.category}</Badge>
                          <p className="font-serif text-lg font-semibold text-[#202B38]">
                            {faq.question}
                          </p>
                        </div>
                        <ChevronDown
                          className={cn(
                            'h-5 w-5 shrink-0 text-[#202B38]/60 transition-transform',
                            isOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>

                      {isOpen && (
                        <div className="space-y-4 border-t border-[#202B38]/8 bg-[#F7F5F0]/50 p-5">
                          <p className="text-sm leading-relaxed text-[#202B38]/85">{faq.answer}</p>

                          {faq.verificationNote && (
                            <div className="flex items-start gap-2 rounded-xl border border-[#D7B995]/70 bg-[#D7B995]/20 p-3 text-xs text-[#202B38]">
                              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{faq.verificationNote}</span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <span className="text-xs text-[#202B38]/65">Was this helpful?</span>
                            <div className="flex items-center gap-2">
                              <Button
                                variant={vote === 'helpful' ? 'primary' : 'outline'}
                                size="sm"
                                onClick={() => handleFaqVote(faq.id, 'helpful')}
                              >
                                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                                Helpful ({faq.helpfulCount + (vote === 'helpful' ? 1 : 0)})
                              </Button>
                              <Button
                                variant={vote === 'not_helpful' ? 'secondary' : 'outline'}
                                size="sm"
                                onClick={() => handleFaqVote(faq.id, 'not_helpful')}
                              >
                                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                                Not helpful (
                                {faq.notHelpfulCount + (vote === 'not_helpful' ? 1 : 0)})
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'tickets' ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#202B38]">
                  My Private Tickets
                </h2>
                <Button size="sm" variant="outline" onClick={() => setActiveTab('new-ticket')}>
                  New Ticket
                </Button>
              </div>

              {tickets.length === 0 ? (
                <EmptyState
                  icon={<Ticket className="h-5 w-5" />}
                  title="No support tickets yet"
                  description="Need help with university documentation, accommodation, or an account issue? Open a private ticket."
                  action={
                    <Button size="sm" onClick={() => setActiveTab('new-ticket')}>
                      Create Support Request
                    </Button>
                  }
                />
              ) : (
                tickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left transition-all cursor-pointer',
                      selectedTicketId === ticket.id
                        ? 'border-[#202B38] bg-white shadow-sm'
                        : 'border-[#202B38]/10 bg-white/75 hover:border-[#202B38]/30',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={ticket.status === 'Resolved' ? 'sage' : 'sand'}>
                        {ticket.status}
                      </Badge>
                      <span className="text-[11px] uppercase tracking-wider text-[#202B38]/55">
                        {ticket.priority}
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-base font-semibold text-[#202B38]">
                      {ticket.subject}
                    </p>
                    <p className="mt-0.5 text-xs text-[#202B38]/65">{ticket.category}</p>
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-7">
              {selectedTicket ? (
                <TicketDetailPanel
                  ticket={selectedTicket}
                  messages={ticketMessages}
                  onReply={handleReplyTicket}
                  onCloseTicket={handleCloseTicket}
                />
              ) : (
                <EmptyState
                  icon={<Ticket className="h-5 w-5" />}
                  title="Select a ticket"
                  description="Choose one of your support tickets on the left to inspect its status and replies."
                />
              )}
            </div>
          </div>
        ) : activeTab === 'new-ticket' ? (
          <Card className="mx-auto max-w-2xl">
            <CardHeader>
              <CardTitle>Create a Private Support Ticket</CardTitle>
              <CardDescription>
                Only you and authorized student support staff can view this conversation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(handleCreateTicket)} className="space-y-4" noValidate>
                <Input
                  label="Subject"
                  placeholder="e.g., Need help verifying my hostel Form-C letter"
                  error={errors.subject?.message}
                  {...register('subject')}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Category"
                    options={[
                      { value: 'Account and login', label: 'Account and login' },
                      { value: 'University documentation', label: 'University documentation' },
                      { value: 'Accommodation', label: 'Accommodation' },
                      { value: 'Banking and finance', label: 'Banking and finance' },
                      { value: 'Healthcare navigation', label: 'Healthcare navigation' },
                      { value: 'Community safety', label: 'Community safety' },
                      { value: 'Technical issue', label: 'Technical issue' },
                      { value: 'Other', label: 'Other' },
                    ]}
                    error={errors.category?.message}
                    {...register('category')}
                  />

                  <Select
                    label="Priority"
                    options={[
                      { value: 'low', label: 'Low' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'high', label: 'High' },
                      { value: 'urgent', label: 'Urgent' },
                    ]}
                    error={errors.priority?.message}
                    {...register('priority')}
                  />
                </div>

                <Textarea
                  label="Description"
                  placeholder="Describe your question or issue clearly..."
                  error={errors.description?.message}
                  {...register('description')}
                />

                <Input
                  label="Document reference name (optional)"
                  placeholder="e.g., admission-letter-2026.pdf"
                  hint="Optional reference note (no sensitive IDs or passwords)."
                  error={errors.attachmentName?.message}
                  {...register('attachmentName')}
                />

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setActiveTab('tickets')}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={isSubmitting}>
                    Submit Support Request
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          /* Emergency Support Directory */
          <div className="space-y-5">
            <Alert variant="error" title="In immediate danger?">
              Contact local emergency authorities immediately. Far From Home is a student support
              companion and is not a substitute for police, fire, or medical dispatch.
            </Alert>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="sand">
                    Destination: {destinationCountry?.name || emergencyInfo.countryName}
                  </Badge>
                  <Badge variant="ivory">DEMO ONLY Notice Included</Badge>
                </div>
                <CardTitle>
                  Emergency Guidance for {emergencyInfo.countryName}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-[#202B38]/85">
                  {emergencyInfo.guidance}
                </p>

                <div className="rounded-2xl border border-[#D7B995]/70 bg-[#D7B995]/20 p-4 text-xs text-[#202B38]">
                  <p className="font-semibold">University Security Contact (DEMO ONLY)</p>
                  <p className="mt-1">{emergencyInfo.demoUniversityDeskNote}</p>
                </div>

                <a
                  href={emergencyInfo.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#202B38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2c3a4b]"
                >
                  {emergencyInfo.officialPortalLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              {EMERGENCY_RESOURCES.filter((r) => r.countryCode !== emergencyInfo.countryCode).map(
                (item) => (
                  <Card key={item.countryCode}>
                    <CardContent className="space-y-3 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-serif text-lg font-semibold text-[#202B38]">
                          {item.countryName}
                        </h3>
                        <Badge variant="ivory">Official Portal</Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-[#202B38]/75">{item.guidance}</p>
                      <p className="text-[11px] text-[#202B38]/65">{item.demoUniversityDeskNote}</p>
                      <a
                        href={item.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#202B38] underline"
                      >
                        {item.officialPortalLabel}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </CardContent>
                  </Card>
                ),
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
