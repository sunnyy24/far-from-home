import { SEED_SUPPORT_FAQS } from '@/lib/phase3Seed'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import { notificationService } from '@/services/notificationService'
import type {
  FaqCategory,
  SupportFaq,
  SupportTicket,
  SupportTicketMessage,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/types'

interface FaqRow {
  id: string
  slug: string
  category: FaqCategory
  question: string
  answer: string
  verification_note: string | null
  helpful_count: number
  not_helpful_count: number
}

interface TicketRow {
  id: string
  user_id: string
  subject: string
  category: TicketCategory
  description: string
  priority: TicketPriority
  status: TicketStatus
  attachment_name: string | null
  created_at: string
  updated_at: string
}

interface TicketMessageRow {
  id: string
  ticket_id: string
  sender_id: string
  sender_role: 'student' | 'support'
  message: string
  created_at: string
}

function mapTicketRow(row: TicketRow): SupportTicket {
  return {
    id: row.id,
    userId: row.user_id,
    subject: row.subject,
    category: row.category,
    description: row.description,
    priority: row.priority,
    status: row.status,
    attachmentName: row.attachment_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const supportService = {
  async getFaqs(): Promise<SupportFaq[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_faqs')
        .select('*')
        .order('category', { ascending: true })

      if (error) {
        throw new Error(`Failed to load support FAQs: ${error.message}`)
      }

      return ((data as FaqRow[] | null) ?? []).map((r) => ({
        id: r.id,
        slug: r.slug,
        category: r.category,
        question: r.question,
        answer: r.answer,
        verificationNote: r.verification_note,
        helpfulCount: r.helpful_count,
        notHelpfulCount: r.not_helpful_count,
      }))
    }

    return SEED_SUPPORT_FAQS
  },

  getFaqVotes(userId: string): Record<string, 'helpful' | 'not_helpful'> {
    return localStore.getFaqVotes(userId)
  },

  voteFaq(
    userId: string,
    faqId: string,
    vote: 'helpful' | 'not_helpful',
  ): Record<string, 'helpful' | 'not_helpful'> {
    const existing = localStore.getFaqVotes(userId)
    const next = { ...existing, [faqId]: vote }
    localStore.saveFaqVotes(userId, next)
    return next
  },

  async getMyTickets(userId: string): Promise<SupportTicket[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw new Error(error.message)
      return ((data as TicketRow[] | null) ?? []).map(mapTicketRow)
    }

    return localStore
      .getSupportTickets()
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  },

  async getTicketMessages(ticketId: string, requestingUserId: string): Promise<SupportTicketMessage[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_ticket_messages')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true })

      if (error) throw new Error(error.message)
      return ((data as TicketMessageRow[] | null) ?? []).map((m) => ({
        id: m.id,
        ticketId: m.ticket_id,
        senderId: m.sender_id,
        senderRole: m.sender_role,
        senderName: m.sender_role === 'support' ? 'Student Support Team' : 'You',
        message: m.message,
        createdAt: m.created_at,
      }))
    }

    // Strict ownership enforcement in Local Preview Mode
    const ticket = localStore.getSupportTickets().find((t) => t.id === ticketId)
    if (!ticket || ticket.userId !== requestingUserId) {
      throw new Error('Unauthorized: you can only view your own support tickets.')
    }

    return localStore
      .getTicketMessages()
      .filter((m) => m.ticketId === ticketId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  },

  async createTicket(params: {
    userId: string
    senderName: string
    subject: string
    category: TicketCategory
    priority: TicketPriority
    description: string
    attachmentName?: string
  }): Promise<SupportTicket> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .insert({
          user_id: params.userId,
          subject: params.subject.trim(),
          category: params.category,
          priority: params.priority,
          description: params.description.trim(),
          status: 'Open',
          attachment_name: params.attachmentName?.trim() || null,
        })
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      const ticket = mapTicketRow(data as TicketRow)

      // Initial message in conversation thread
      await supabase.from('support_ticket_messages').insert({
        ticket_id: ticket.id,
        sender_id: params.userId,
        sender_role: 'student',
        message: params.description.trim(),
      })

      return ticket
    }

    const now = new Date().toISOString()
    const created: SupportTicket = {
      id: crypto.randomUUID(),
      userId: params.userId,
      subject: params.subject.trim(),
      category: params.category,
      description: params.description.trim(),
      priority: params.priority,
      status: 'Open',
      attachmentName: params.attachmentName?.trim() || null,
      createdAt: now,
      updatedAt: now,
    }
    localStore.saveSupportTickets([created, ...localStore.getSupportTickets()])

    const initialMessage: SupportTicketMessage = {
      id: crypto.randomUUID(),
      ticketId: created.id,
      senderId: params.userId,
      senderRole: 'student',
      senderName: params.senderName,
      message: created.description,
      createdAt: now,
    }
    localStore.saveTicketMessages([...localStore.getTicketMessages(), initialMessage])

    await notificationService.createLocalOrOwnNotification({
      userId: params.userId,
      type: 'support',
      title: 'Support ticket received',
      message: `We received your ticket "${created.subject}" (Status: Open).`,
      actionUrl: '/support',
      dedupKey: `ticket_new:${created.id}`,
    })

    return created
  },

  async addStudentReply(params: {
    ticketId: string
    userId: string
    senderName: string
    message: string
  }): Promise<SupportTicketMessage> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_ticket_messages')
        .insert({
          ticket_id: params.ticketId,
          sender_id: params.userId,
          sender_role: 'student',
          message: params.message.trim(),
        })
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      const row = data as TicketMessageRow
      return {
        id: row.id,
        ticketId: row.ticket_id,
        senderId: row.sender_id,
        senderRole: row.sender_role,
        senderName: params.senderName,
        message: row.message,
        createdAt: row.created_at,
      }
    }

    const tickets = localStore.getSupportTickets()
    const ticket = tickets.find((t) => t.id === params.ticketId)
    if (!ticket || ticket.userId !== params.userId) {
      throw new Error('Unauthorized: cannot reply to another student’s ticket.')
    }
    if (ticket.status === 'Closed') {
      throw new Error('This ticket is closed.')
    }

    const created: SupportTicketMessage = {
      id: crypto.randomUUID(),
      ticketId: params.ticketId,
      senderId: params.userId,
      senderRole: 'student',
      senderName: params.senderName,
      message: params.message.trim(),
      createdAt: new Date().toISOString(),
    }
    localStore.saveTicketMessages([...localStore.getTicketMessages(), created])
    return created
  },

  async closeResolvedTicket(ticketId: string, userId: string): Promise<SupportTicket> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .update({ status: 'Closed' })
        .eq('id', ticketId)
        .eq('user_id', userId)
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      return mapTicketRow(data as TicketRow)
    }

    const tickets = localStore.getSupportTickets()
    const target = tickets.find((t) => t.id === ticketId)
    if (!target || target.userId !== userId) {
      throw new Error('Unauthorized: cannot update another student’s ticket.')
    }

    const updated: SupportTicket = {
      ...target,
      status: 'Closed',
      updatedAt: new Date().toISOString(),
    }
    localStore.saveSupportTickets(tickets.map((t) => (t.id === ticketId ? updated : t)))

    await notificationService.createLocalOrOwnNotification({
      userId,
      type: 'support',
      title: 'Support ticket closed',
      message: `Ticket "${updated.subject}" has been closed.`,
      actionUrl: '/support',
      dedupKey: `ticket_status:${updated.id}:Closed`,
    })

    return updated
  },

  /**
   * Authorized staff/support status transition helper (enforced by RLS is_staff_user() in Supabase;
   * in Local Preview Mode restricted by explicit actor role check).
   */
  async updateTicketStatusAsStaff(params: {
    ticketId: string
    actorRole: 'student' | 'moderator' | 'admin'
    status: TicketStatus
    supportNote?: string
    actorId: string
  }): Promise<SupportTicket> {
    if (params.actorRole !== 'moderator' && params.actorRole !== 'admin') {
      throw new Error('Unauthorized: only support staff can update ticket status.')
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .update({ status: params.status })
        .eq('id', params.ticketId)
        .select('*')
        .single()
      if (error) throw new Error(error.message)

      if (params.supportNote?.trim()) {
        await supabase.from('support_ticket_messages').insert({
          ticket_id: params.ticketId,
          sender_id: params.actorId,
          sender_role: 'support',
          message: params.supportNote.trim(),
        })
      }
      return mapTicketRow(data as TicketRow)
    }

    const tickets = localStore.getSupportTickets()
    const target = tickets.find((t) => t.id === params.ticketId)
    if (!target) throw new Error('Ticket not found.')

    const now = new Date().toISOString()
    const updated: SupportTicket = {
      ...target,
      status: params.status,
      updatedAt: now,
    }
    localStore.saveSupportTickets(tickets.map((t) => (t.id === params.ticketId ? updated : t)))

    if (params.supportNote?.trim()) {
      const noteMsg: SupportTicketMessage = {
        id: crypto.randomUUID(),
        ticketId: target.id,
        senderId: params.actorId,
        senderRole: 'support',
        senderName: 'Student Support Team',
        message: params.supportNote.trim(),
        createdAt: now,
      }
      localStore.saveTicketMessages([...localStore.getTicketMessages(), noteMsg])
    }

    await notificationService.createLocalOrOwnNotification({
      userId: target.userId,
      type: 'support',
      title: 'Support ticket updated',
      message: `Ticket "${target.subject}" is now ${params.status}.`,
      actionUrl: '/support',
      dedupKey: `ticket_status:${target.id}:${params.status}`,
    })

    return updated
  },
}

