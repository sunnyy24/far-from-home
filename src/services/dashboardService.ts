import { getStarterChecklistForDestination } from '@/lib/constants'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import { emitNotificationsChanged } from '@/services/notificationService'
import type { ArrivalChecklistItem, ChecklistCategory, NotificationItem } from '@/types'

interface ChecklistRow {
  id: string
  user_id: string
  item_key: string
  title: string
  category: ChecklistCategory
  is_completed: boolean
  completed_at: string | null
}

interface NotificationRow {
  id: string
  user_id: string
  type: 'welcome' | 'checklist' | 'system' | 'community'
  title: string
  message: string
  action_url: string | null
  is_read: boolean
  created_at: string
}

function mapChecklistRow(row: ChecklistRow): ArrivalChecklistItem {
  return {
    id: row.id,
    userId: row.user_id,
    itemKey: row.item_key,
    title: row.title,
    category: row.category,
    isCompleted: row.is_completed,
    completedAt: row.completed_at,
  }
}

function mapNotificationRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    actionUrl: row.action_url ?? undefined,
    isRead: row.is_read,
    createdAt: row.created_at,
  }
}

export const dashboardService = {
  async ensureStarterData(params: {
    userId: string
    studentName: string
    destinationCode?: string
    destinationName?: string
    universityName?: string
  }): Promise<{
    checklist: ArrivalChecklistItem[]
    notifications: NotificationItem[]
  }> {
    const templates = getStarterChecklistForDestination(params.destinationCode)

    if (isSupabaseConfigured && supabase) {
      const { data: existingChecklist, error: checklistErr } = await supabase
        .from('arrival_checklist_items')
        .select('*')
        .eq('user_id', params.userId)
        .order('created_at', { ascending: true })

      if (checklistErr) throw new Error(checklistErr.message)

      let checklist = (existingChecklist as ChecklistRow[] | null)?.map(mapChecklistRow) ?? []

      const existingKeys = new Set(checklist.map((item) => item.itemKey))
      const missingTemplates = templates.filter((item) => !existingKeys.has(item.itemKey))

      if (missingTemplates.length > 0) {
        const rowsToInsert = missingTemplates.map((item) => ({
          user_id: params.userId,
          item_key: item.itemKey,
          title: item.title,
          category: item.category,
          is_completed: false,
        }))

        const { data: inserted, error: insertErr } = await supabase
          .from('arrival_checklist_items')
          .insert(rowsToInsert)
          .select('*')

        if (insertErr) throw new Error(insertErr.message)
        checklist = [...checklist, ...(inserted as ChecklistRow[]).map(mapChecklistRow)]
      }

      const { data: existingNotes, error: notesErr } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', params.userId)
        .order('created_at', { ascending: false })

      if (notesErr) throw new Error(notesErr.message)
      let notifications = (existingNotes as NotificationRow[] | null)?.map(mapNotificationRow) ?? []

      if (notifications.length === 0) {
        const destinationLabel = params.destinationName || 'your new country'
        const universityLabel = params.universityName || 'your university'
        const { data: insertedNote, error: noteInsertErr } = await supabase
          .from('notifications')
          .insert([
            {
              user_id: params.userId,
              type: 'welcome',
              title: `Welcome to Far From Home, ${params.studentName.split(' ')[0] || 'Student'}!`,
              message: `Your personalized companion for ${universityLabel} in ${destinationLabel} is ready. Start by ticking off your arrival checklist.`,
              action_url: '/dashboard',
            },
            {
              user_id: params.userId,
              type: 'checklist',
              title: 'Complete your profile details',
              message: 'Add a short bio and profile photo so future campus buddies can recognize you.',
              action_url: '/settings',
            },
          ])
          .select('*')

        if (noteInsertErr) throw new Error(noteInsertErr.message)
        notifications = (insertedNote as NotificationRow[]).map(mapNotificationRow)
      }

      return { checklist, notifications }
    }

    // Local Preview Mode
    let checklist = localStore.getChecklist(params.userId)
    const existingKeys = new Set(checklist.map((item) => item.itemKey))
    const missingTemplates = templates.filter((item) => !existingKeys.has(item.itemKey))
    if (missingTemplates.length > 0) {
      const additions = missingTemplates.map((item) => ({
        id: crypto.randomUUID(),
        userId: params.userId,
        itemKey: item.itemKey,
        title: item.title,
        category: item.category,
        isCompleted: false,
        completedAt: null,
      }))
      checklist = [...checklist, ...additions]
      localStore.saveChecklist(params.userId, checklist)
    }

    let notifications = localStore.getNotifications(params.userId)
    if (notifications.length === 0) {
      const now = new Date().toISOString()
      const destinationLabel = params.destinationName || 'your new country'
      const universityLabel = params.universityName || 'your university'
      notifications = [
        {
          id: crypto.randomUUID(),
          userId: params.userId,
          type: 'welcome',
          title: `Welcome to Far From Home, ${params.studentName.split(' ')[0] || 'Student'}!`,
          message: `Your personalized companion for ${universityLabel} in ${destinationLabel} is ready. Start by ticking off your arrival checklist.`,
          actionUrl: '/dashboard',
          isRead: false,
          createdAt: now,
        },
        {
          id: crypto.randomUUID(),
          userId: params.userId,
          type: 'checklist',
          title: 'Complete your profile details',
          message: 'Add a short bio and profile photo so future campus buddies can recognize you.',
          actionUrl: '/settings',
          isRead: false,
          createdAt: now,
        },
      ]
      localStore.saveNotifications(params.userId, notifications)
    }

    return { checklist, notifications }
  },

  async toggleChecklistItem(
    userId: string,
    itemId: string,
    isCompleted: boolean,
  ): Promise<ArrivalChecklistItem> {
    const completedAt = isCompleted ? new Date().toISOString() : null

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('arrival_checklist_items')
        .update({ is_completed: isCompleted, completed_at: completedAt })
        .eq('id', itemId)
        .eq('user_id', userId)
        .select('*')
        .single()

      if (error) throw new Error(error.message)
      return mapChecklistRow(data as ChecklistRow)
    }

    const items = localStore.getChecklist(userId)
    let updatedItem: ArrivalChecklistItem | null = null
    const next = items.map((item) => {
      if (item.id === itemId) {
        updatedItem = { ...item, isCompleted, completedAt }
        return updatedItem
      }
      return item
    })

    if (!updatedItem) throw new Error('Checklist item not found.')
    localStore.saveChecklist(userId, next)
    return updatedItem
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', userId)

      if (error) throw new Error(error.message)
      emitNotificationsChanged()
      return
    }

    const items = localStore.getNotifications(userId)
    localStore.saveNotifications(
      userId,
      items.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
    )
    emitNotificationsChanged()
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)

      if (error) throw new Error(error.message)
      emitNotificationsChanged()
      return
    }

    const items = localStore.getNotifications(userId)
    localStore.saveNotifications(
      userId,
      items.map((n) => ({ ...n, isRead: true })),
    )
    emitNotificationsChanged()
  },
}

