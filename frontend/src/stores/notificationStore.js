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
    total: 0,
    last_page: 1,
    total_pages: 1,
  })
  const latestId = ref(0)
  const activeCategory = ref('all') // 'all' | 'unread' | 'xp_learning' | 'edit' | 'system'
  const isLoading = ref(false)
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
  } = {}) => {
    if (!hasToken()) {
      items.value = []
      unreadCount.value = 0
      return
    }
    isLoading.value = true
    try {
      const res = await axios.get('/api/notifications', {
        params: {
          category,
          search: search.trim() || undefined,
          page,
          per_page: perPage,
        },
      })
      if (res.data?.status === 'success' && res.data?.data) {
        const d = res.data.data
        items.value = d.items || []
        unreadCount.value = Number(d.unread_count || 0)
        if (d.counts_by_category) countsByCategory.value = d.counts_by_category
        if (d.pagination) pagination.value = d.pagination
        if (d.latest_id && d.latest_id > latestId.value) latestId.value = d.latest_id
      }
    } catch (e) {
      // Quietly handle offline/unauth states
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Immediately ingest a notification pushed in any API response (zero-latency real-time sync).
   */
  const ingestNotification = (notif, serverUnreadCount = null, { showToast = true } = {}) => {
    if (!notif || !notif.id) return

    const existsIdx = items.value.findIndex(n => Number(n.id) === Number(notif.id))
    if (existsIdx === -1) {
      items.value.unshift(notif)
      if (items.value.length > 60) items.value.pop()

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
    } else if (typeof serverUnreadCount === 'number' && !Number.isNaN(serverUnreadCount)) {
      unreadCount.value = serverUnreadCount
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
          // Process oldest-to-newest so newest ends up on top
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
      if (!items.value[idx].is_read) unreadCount.value = Math.max(0, unreadCount.value - 1)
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
    fetchNotifications({ page: 1, perPage: 15 })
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
    latestId,
    activeCategory,
    isLoading,
    bellPulse,
    isAllModalOpen,
    fetchNotifications,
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
