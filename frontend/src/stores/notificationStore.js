import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'
import { useToast } from '@/composables/useToast'

export const useNotificationStore = defineStore('notificationStore', () => {
  const items = ref([])
  const unreadCount = ref(0)
  const countsByCategory = ref({
    all: 0,
    unread: 0,
    xp: 0,
    learning: 0,
    xp_learning: 0,
    edit: 0,
    achievement: 0,
    arena: 0,
    system: 0,
  })
  const pagination = ref({
    page: 1,
    current_page: 1,
    per_page: 15,
    limit: 15,
    total: 0,
    last_page: 1,
    total_pages: 1,
    has_more: false,
    next_before_id: null,
  })
  const hasMore = ref(false)
  const nextBeforeId = ref(null)
  const latestId = ref(0)
  const activeCategory = ref('all') // 'all' | 'unread' | 'xp_learning' | 'edit' | 'system'
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const bellPulse = ref(false)
  const isAllModalOpen = ref(false)

  let pollInterval = null
  let pulseTimer = null

  const triggerBellPulse = () => {
    bellPulse.value = false
    if (pulseTimer) clearTimeout(pulseTimer)
    requestAnimationFrame(() => {
      bellPulse.value = true
      pulseTimer = setTimeout(() => {
        bellPulse.value = false
      }, 1100)
    })
  }

  const hasToken = () => Boolean(localStorage.getItem('oxford_token'))

  const fetchNotifications = async ({
    category = activeCategory.value,
    search = '',
    page = 1,
    perPage = 15,
    limit = null,
    beforeId = null,
    append = false,
  } = {}) => {
    if (!hasToken()) {
      items.value = []
      unreadCount.value = 0
      hasMore.value = false
      nextBeforeId.value = null
      return
    }

    const effectiveLimit = Number(limit || perPage || 15)
    if (append) {
      if (isLoadingMore.value) return
      isLoadingMore.value = true
    } else {
      isLoading.value = true
    }

    try {
      const params = {
        category,
        search: search.trim() || undefined,
        limit: effectiveLimit,
        per_page: effectiveLimit,
      }
      if (beforeId) {
        params.before_id = beforeId
      } else {
        params.page = page
      }

      const res = await axios.get('/api/notifications', { params })
      if (res.data?.status === 'success' && res.data?.data) {
        const d = res.data.data
        const incoming = Array.isArray(d.items) ? d.items : []

        if (append) {
          const existingIds = new Set(items.value.map(i => Number(i.id)))
          const fresh = incoming.filter(i => !existingIds.has(Number(i.id)))
          items.value = [...items.value, ...fresh]
        } else {
          items.value = incoming
        }

        unreadCount.value = Number(d.unread_count || 0)
        if (d.counts_by_category) countsByCategory.value = d.counts_by_category
        if (d.pagination) pagination.value = d.pagination
        hasMore.value = Boolean(d.has_more ?? d.pagination?.has_more ?? false)
        nextBeforeId.value = d.next_before_id ?? d.pagination?.next_before_id ?? null

        if (d.latest_id && d.latest_id > latestId.value) latestId.value = d.latest_id
      }
    } catch (e) {
      // Quietly handle offline/unauth states
    } finally {
      if (append) {
        isLoadingMore.value = false
      } else {
        isLoading.value = false
      }
    }
  }

  const loadMoreNotifications = async () => {
    if (!hasMore.value || isLoadingMore.value || !nextBeforeId.value) return
    await fetchNotifications({
      category: activeCategory.value,
      limit: 15,
      beforeId: nextBeforeId.value,
      append: true,
    })
  }

  /**
   * Immediately ingest a notification pushed in any API response (zero-latency real-time sync).
   * Handles both brand-new rows AND in-place 5-minute grouped summary updates smoothly without duplicate rows!
   */
  const ingestNotification = (notif, serverUnreadCount = null, { showToast = true } = {}) => {
    if (!notif || !notif.id) return

    const existsIdx = items.value.findIndex(n => Number(n.id) === Number(notif.id))

    if (existsIdx === -1) {
      items.value.unshift(notif)
      if (items.value.length > 120) items.value.pop()

      if (typeof serverUnreadCount === 'number' && !Number.isNaN(serverUnreadCount)) {
        unreadCount.value = serverUnreadCount
      } else if (!notif.is_read) {
        unreadCount.value += 1
      }

      countsByCategory.value.all = (countsByCategory.value.all || 0) + 1
      countsByCategory.value.unread = unreadCount.value
      const cat = notif.category
      if (cat && cat in countsByCategory.value) {
        countsByCategory.value[cat] = (countsByCategory.value[cat] || 0) + 1
      }
      if (['xp', 'learning', 'achievement', 'arena'].includes(cat)) {
        countsByCategory.value.xp_learning = (countsByCategory.value.xp_learning || 0) + 1
      }

      if (Number(notif.id) > latestId.value) {
        latestId.value = Number(notif.id)
      }

      triggerBellPulse()
      if (showToast) {
        const toast = useToast()
        toast.fromNotification(notif)
      }
    } else if (notif.is_grouped_update) {
      // Update existing grouped 3D Flashcard summary card in-place and bring to top cleanly
      const wasRead = Boolean(items.value[existsIdx]?.is_read)
      items.value.splice(existsIdx, 1)
      items.value.unshift(notif)

      if (typeof serverUnreadCount === 'number' && !Number.isNaN(serverUnreadCount)) {
        unreadCount.value = serverUnreadCount
      } else if (wasRead && !notif.is_read) {
        unreadCount.value += 1
      }
      countsByCategory.value.unread = unreadCount.value

      triggerBellPulse()
      if (showToast) {
        const toast = useToast()
        toast.fromNotification(notif)
      }
    } else if (typeof serverUnreadCount === 'number' && !Number.isNaN(serverUnreadCount)) {
      unreadCount.value = serverUnreadCount
      countsByCategory.value.unread = unreadCount.value
    }
  }

  const pollNotifications = async () => {
    if (!hasToken() || document.hidden) return
    try {
      const res = await axios.get('/api/notifications/poll', {
        params: { after_id: latestId.value },
      })
      if (res.data?.status === 'success' && res.data?.data) {
        const d = res.data.data
        unreadCount.value = Number(d.unread_count || 0)
        if (d.counts_by_category) countsByCategory.value = d.counts_by_category
        const incoming = Array.isArray(d.new_items) ? d.new_items : []
        if (incoming.length > 0 && latestId.value > 0) {
          [...incoming].reverse().forEach(n => {
            ingestNotification(n, unreadCount.value, { showToast: true })
          })
        }
        if (d.latest_id && d.latest_id > latestId.value) {
          latestId.value = d.latest_id
        }
      }
    } catch (e) {
      // Quietly ignore transient polling issues
    }
  }

  const markRead = async (id) => {
    const target = items.value.find(n => Number(n.id) === Number(id))
    if (target && !target.is_read) {
      target.is_read = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
      countsByCategory.value.unread = unreadCount.value
    }
    try {
      const res = await axios.put(`/api/notifications/${id}/read`)
      if (res.data?.data?.unread_count !== undefined) {
        unreadCount.value = Number(res.data.data.unread_count)
      }
      if (res.data?.data?.counts_by_category) {
        countsByCategory.value = res.data.data.counts_by_category
      }
    } catch (e) {}
  }

  const markAllRead = async () => {
    items.value.forEach(n => { n.is_read = true })
    unreadCount.value = 0
    countsByCategory.value.unread = 0
    try {
      const res = await axios.put('/api/notifications/read-all')
      if (res.data?.data?.counts_by_category) {
        countsByCategory.value = res.data.data.counts_by_category
      }
    } catch (e) {}
  }

  const removeNotification = async (id) => {
    const idx = items.value.findIndex(n => Number(n.id) === Number(id))
    if (idx !== -1) {
      if (!items.value[idx].is_read) {
        unreadCount.value = Math.max(0, unreadCount.value - 1)
        countsByCategory.value.unread = unreadCount.value
      }
      items.value.splice(idx, 1)
    }
    try {
      const res = await axios.delete(`/api/notifications/${id}`)
      if (res.data?.data?.unread_count !== undefined) {
        unreadCount.value = Number(res.data.data.unread_count)
      }
      if (res.data?.data?.counts_by_category) {
        countsByCategory.value = res.data.data.counts_by_category
      }
    } catch (e) {}
  }

  const clearRead = async () => {
    items.value = items.value.filter(n => !n.is_read)
    try {
      const res = await axios.delete('/api/notifications/clear-read')
      if (res.data?.data?.unread_count !== undefined) {
        unreadCount.value = Number(res.data.data.unread_count)
      }
      if (res.data?.data?.counts_by_category) {
        countsByCategory.value = res.data.data.counts_by_category
      }
    } catch (e) {}
  }

  const startPolling = () => {
    if (!hasToken()) return
    fetchNotifications({ limit: 15 })
    if (pollInterval) clearInterval(pollInterval)
    pollInterval = setInterval(pollNotifications, 12000)
  }

  const stopPolling = () => {
    if (pollInterval) {
      clearInterval(pollInterval)
      pollInterval = null
    }
  }

  return {
    items,
    unreadCount,
    countsByCategory,
    pagination,
    hasMore,
    nextBeforeId,
    latestId,
    activeCategory,
    isLoading,
    isLoadingMore,
    bellPulse,
    isAllModalOpen,
    fetchNotifications,
    loadMoreNotifications,
    ingestNotification,
    pollNotifications,
    markRead,
    markAllRead,
    removeNotification,
    clearRead,
    startPolling,
    stopPolling,
  }
})
