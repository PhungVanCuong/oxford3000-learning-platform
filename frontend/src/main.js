import { createApp } from 'vue'
import { createPinia } from 'pinia'
import axios from 'axios'
import router from './router'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './style.css'
import App from './App.vue'
import { vDragScroll, initGlobalDragScroll } from './directives/vDragScroll'
import { useNotificationStore } from './stores/notificationStore'
import { useAuthStore } from './stores/authStore'

// Tự động nhận diện URL Backend thông minh đa môi trường (Localhost & Domain deloydz.io.vn):
function resolveApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL
  if (envUrl && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/+$/, '')
  }

  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname

    if (hostname === 'oxvocab.deloydz.io.vn' || hostname.endsWith('.deloydz.io.vn')) {
      const protocol = window.location.protocol === 'http:' ? 'http:' : 'https:'
      return `${protocol}//beoxvocab.deloydz.io.vn`
    }

    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
      if (import.meta.env.DEV) {
        return '' // Sử dụng Vite proxy (/api -> http://127.0.0.1:8000)
      }
      return 'http://127.0.0.1:8000'
    }
  }

  return 'https://beoxvocab.deloydz.io.vn'
}

const apiBaseUrl = resolveApiBaseUrl()
if (apiBaseUrl) {
  axios.defaults.baseURL = apiBaseUrl
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.directive('drag-scroll', vDragScroll)

// Global Axios Response Interceptor:
// Real-time ingestion of backend `notification`, `total_xp` & `history_item` across EVERY API call!
axios.interceptors.response.use(
  (response) => {
    try {
      const payload = response?.data
      if (payload && typeof payload === 'object') {
        const inner = payload.data && typeof payload.data === 'object' ? payload.data : {}
        const notif = payload.notification || inner.notification || null
        const unreadCount = payload.unread_count ?? inner.unread_count ?? null
        const historyItem = payload.history_item || inner.history_item || null
        const totalXp = inner.total_xp ?? inner.xp_points ?? inner.current_total_xp ?? payload.total_xp

        // 1. Live XP synchronization on Header
        if (typeof totalXp === 'number' && !Number.isNaN(totalXp)) {
          const authStore = useAuthStore(pinia)
          if (authStore.user) {
            authStore.user.xp_points = totalXp
          }
        }

        // 2. Live Notification Center + Toast synchronization
        if (notif && notif.id) {
          const url = String(response?.config?.url || '')
          // Flashcard rapid status APIs already show an instant optimistic toast in FlashcardPlayer;
          // still ingest into NotificationBell immediately without firing a duplicate toast.
          const isRapidCardStatus = url.includes('/curriculum/term-status') || url.includes('/progress/word-status')
          const notifStore = useNotificationStore(pinia)
          notifStore.ingestNotification(notif, typeof unreadCount === 'number' ? unreadCount : null, {
            showToast: !isRapidCardStatus,
          })
        }

        // 3. Broadcast real-time history event for Learning History page
        if (historyItem && historyItem.id) {
          window.dispatchEvent(new CustomEvent('ox-history-recorded', { detail: historyItem }))
        }
      }
    } catch (e) {
      // Never break API consumers
    }
    return response
  },
  (error) => Promise.reject(error)
)

app.mount('#app')

// Kích hoạt tính năng kéo lướt ngang bằng chuột trái toàn hệ thống
initGlobalDragScroll()
