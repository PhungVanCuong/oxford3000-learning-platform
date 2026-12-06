import { defineStore } from 'pinia'
import { ref } from 'vue'

const MAX_VISIBLE_TOASTS = 4
const DEDUPE_WINDOW_MS = 1000

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([])
  const recentKeys = new Map()

  /**
   * Add a new global toast notification with deduplication (1s) and queue cap (max 4).
   * @param {Object} options
   * @param {'success'|'error'|'saved'|'review'|'mastered'|'info'|'warning'|'streak'|'xp'|'edit'} options.type
   * @param {string} options.message
   * @param {string} [options.title]
   * @param {number} [options.duration=4000]
   * @param {string|null} [options.icon]
   * @param {number} [options.xpAmount=0]
   * @param {string|null} [options.actionUrl=null]
   * @param {string} [options.actionLabel='Xem chi tiết']
   */
  const addToast = ({
    type = 'info',
    message = '',
    title = '',
    duration = 4000,
    icon = null,
    xpAmount = 0,
    actionUrl = null,
    actionLabel = 'Xem chi tiết',
  }) => {
    const cleanMsg = String(message || '').trim()
    if (!cleanMsg) return null

    const now = Date.now()
    const dedupeKey = `${type}|${title}|${cleanMsg}`
    const lastSeen = recentKeys.get(dedupeKey)
    if (lastSeen && now - lastSeen < DEDUPE_WINDOW_MS) {
      return null
    }
    recentKeys.set(dedupeKey, now)

    // Prune stale dedupe keys periodically
    if (recentKeys.size > 40) {
      for (const [k, ts] of recentKeys.entries()) {
        if (now - ts > DEDUPE_WINDOW_MS * 3) recentKeys.delete(k)
      }
    }

    const id = 'toast_' + now + '_' + Math.random().toString(36).substring(2, 7)

    while (toasts.value.length >= MAX_VISIBLE_TOASTS) {
      toasts.value.shift()
    }

    toasts.value.push({
      id,
      type,
      message: cleanMsg,
      title,
      duration,
      icon,
      xpAmount: Number(xpAmount || 0),
      actionUrl: actionUrl || null,
      actionLabel: actionLabel || 'Xem chi tiết',
      createdAt: now,
    })

    return id
  }

  const removeToast = (id) => {
    const idx = toasts.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      toasts.value.splice(idx, 1)
    }
  }

  const clearAll = () => {
    toasts.value = []
  }

  return {
    toasts,
    addToast,
    removeToast,
    clearAll,
  }
})
