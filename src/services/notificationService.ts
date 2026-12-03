import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import type { NotificationItem } from '@/types'

interface NotificationRow {
  id: string
  user_id: string
  type: NotificationItem['type']
  title: string
  message: string
  action_url: string | null
  dedup_key?: string | null
  is_read: boolean
  created_at: string
}

const listeners = new Set<() => void>()

export function emitNotificationsChanged() {
  listeners.forEach((cb) => cb())
}

function mapRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    actionUrl: row.action_url ?? undefined,
    dedupKey: row.dedup_key ?? undefined,
    isRead: row.is_read,
    createdAt: row.created_at,
  }
}

export const notificationService = {
  subscribe(callback: () => void): () => void {
    listeners.add(callback)
    return () => {
      listeners.delete(callback)
    }
  },

  async getNotifications(userId: string): Promise<NotificationItem[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw new Error(error.message)
      return ((data as NotificationRow[] | null) ?? []).map(mapRow)
    }

    return [...localStore.getNotifications(userId)].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  },

  async createLocalOrOwnNotification(params: {
    userId: string
    type: NotificationItem['type']
    title: string
    message: string
    actionUrl?: string
    dedupKey?: string
    respectPreference?: boolean
  }): Promise<NotificationItem | null> {
    if (isSupabaseConfigured && supabase) {
      // In Supabase mode, cross-user notifications are created by SECURITY DEFINER DB triggers;
      // own-user notifications respect profile preference and dedup_key.
      if (params.respectPreference !== false) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('in_app_notifications')
          .eq('id', params.userId)
          .maybeSingle()
        if (prof && prof.in_app_notifications === false) return null
      }

      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: params.userId,
          type: params.type,
          title: params.title,
          message: params.message,
          action_url: params.actionUrl ?? null,
          dedup_key: params.dedupKey ?? null,
        })
        .select('*')
        .maybeSingle()

      if (error) {
        // Ignore duplicate dedup_key conflicts gracefully
        if (error.code === '23505') return null
        throw new Error(error.message)
      }
      emitNotificationsChanged()
      return data ? mapRow(data as NotificationRow) : null
    }

    // Local Preview Mode: enforce in_app_notifications preference & dedupKey
    const recipientProfile = localStore.getProfile(params.userId)
    if (
      params.respectPreference !== false &&
      recipientProfile &&
      recipientProfile.inAppNotifications === false
    ) {
      return null
    }

    const existing = localStore.getNotifications(params.userId)
    if (params.dedupKey && existing.some((n) => n.dedupKey === params.dedupKey)) {
      return null
    }

    const created: NotificationItem = {
      id: crypto.randomUUID(),
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      actionUrl: params.actionUrl,
      dedupKey: params.dedupKey,
      isRead: false,
      createdAt: new Date().toISOString(),
    }

    localStore.saveNotifications(params.userId, [created, ...existing])
    emitNotificationsChanged()
    return created
  },

  async markRead(userId: string, notificationId: string): Promise<void> {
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

  async markAllRead(userId: string): Promise<void> {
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

