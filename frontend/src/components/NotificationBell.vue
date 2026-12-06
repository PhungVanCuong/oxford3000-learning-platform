<template>
  <div class="ox-notif-bell-root position-relative" ref="bellWrapperRef">
    <!-- Circular Bell Button matching Navbar .ox-icon-btn -->
    <button
      type="button"
      @click="togglePanel"
      class="ox-icon-btn ox-bell-btn position-relative"
      :class="{ 'is-pulsing': notifStore.bellPulse, 'is-open': isOpen }"
      :title="notifStore.unreadCount > 0 ? `Trung tâm Thông báo (${notifStore.unreadCount} chưa đọc)` : 'Trung tâm Thông báo'"
      aria-label="Trung tâm Thông báo"
    >
      <i class="bi bi-bell-fill fs-6" :class="notifStore.unreadCount > 0 ? 'text-warning' : 'text-teal'"></i>
      <span v-if="notifStore.unreadCount > 0" class="ox-bell-badge">
        {{ notifStore.unreadCount > 99 ? '99+' : notifStore.unreadCount }}
      </span>
    </button>

    <!-- Desktop Dropdown & Mobile Slide Sheet Teleported cleanly to <body> -->
    <Teleport to="body">
      <!-- Backdrop on Mobile (or transparent click-outside catch on Desktop) -->
      <div
        v-if="isOpen"
        class="ox-notif-backdrop"
        @click="closePanel"
      ></div>

      <Transition name="ox-notif-panel">
        <div
          v-if="isOpen"
          class="ox-notif-panel shadow-2xl border rounded-4 d-flex flex-column overflow-hidden"
          role="dialog"
          aria-label="Trung tâm thông báo"
        >
          <!-- Header -->
          <div class="ox-notif-header px-3.5 py-3 border-bottom d-flex align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <div class="rounded-circle bg-teal text-white d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 30px; height: 30px;">
                <i class="bi bi-bell-fill fs-8"></i>
              </div>
              <div class="min-w-0">
                <div class="fw-black fs-7 d-flex align-items-center gap-1.5">
                  <span>Thông báo</span>
                  <span v-if="notifStore.unreadCount > 0" class="badge bg-danger text-white rounded-pill px-2 py-0.5 fs-9">
                    {{ notifStore.unreadCount }} mới
                  </span>
                </div>
                <div class="text-muted" style="font-size: 11px;">Đồng bộ XP, bài học & chỉnh sửa theo thời gian thực</div>
              </div>
            </div>

            <div class="d-flex align-items-center gap-1 flex-shrink-0">
              <button
                v-if="notifStore.unreadCount > 0"
                type="button"
                @click="handleMarkAllRead"
                class="btn btn-xs btn-outline-teal rounded-pill px-2 py-1 fw-bold fs-9 ox-nowrap-btn"
                title="Đánh dấu đọc tất cả"
              >
                <i class="bi bi-check2-all me-0.5"></i>Đọc tất cả
              </button>
              <button
                type="button"
                @click="handleClearRead"
                class="btn btn-xs btn-outline-secondary rounded-pill px-2 py-1 fw-semibold fs-9 ox-nowrap-btn"
                title="Xóa các thông báo đã đọc"
              >
                <i class="bi bi-trash3"></i>
              </button>
              <button
                type="button"
                @click="closePanel"
                class="btn btn-xs btn-link text-muted p-1 d-md-none"
                aria-label="Đóng"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>

          <!-- Filter Tabs -->
          <div class="ox-notif-tabs px-3 py-2 border-bottom d-flex align-items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              v-for="tab in filterTabs"
              :key="tab.id"
              type="button"
              @click="selectTab(tab.id)"
              class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-9 text-nowrap flex-shrink-0 border"
              :class="activeTab === tab.id ? 'btn-teal text-white border-teal' : 'ox-notif-tab-idle'"
            >
              <span>{{ tab.label }}</span>
              <span
                v-if="getTabCount(tab.id) > 0"
                class="ms-1 opacity-75"
              >({{ getTabCount(tab.id) }})</span>
            </button>
          </div>

          <!-- List Content -->
          <div class="ox-notif-list flex-grow-1 overflow-y-auto">
            <div v-if="!authStore.isAuthenticated" class="p-4 text-center">
              <i class="bi bi-person-lock fs-2 text-muted d-block mb-2"></i>
              <div class="fw-bold fs-7 mb-1">Đăng nhập để nhận thông báo</div>
              <p class="text-muted fs-8 mb-3">Theo dõi mọi điểm +XP, hoàn thành bài tập và lịch sử chỉnh sửa đồng bộ trên tài khoản.</p>
              <router-link to="/login" @click="closePanel" class="btn btn-sm btn-teal text-white rounded-pill px-4 fw-bold">
                Đăng nhập ngay
              </router-link>
            </div>

            <div v-else-if="notifStore.isLoading && displayedItems.length === 0" class="p-4 text-center text-muted fs-8">
              <div class="spinner-border spinner-border-sm text-teal mb-2"></div>
              <div>Đang tải thông báo...</div>
            </div>

            <div v-else-if="displayedItems.length === 0" class="p-5 text-center text-muted">
              <i class="bi bi-bell-slash fs-2 opacity-50 d-block mb-2"></i>
              <div class="fw-bold fs-7 mb-0.5">Chưa có thông báo nào</div>
              <div class="fs-8">Mọi điểm +XP, bài tập đã làm và thay đổi cài đặt sẽ hiện ngay tại đây!</div>
            </div>

            <div v-else class="d-flex flex-column">
              <div
                v-for="n in displayedItems"
                :key="n.id"
                @click="handleNotificationClick(n)"
                class="ox-notif-row px-3.5 py-2.5 border-bottom d-flex align-items-start gap-2.5 cursor-pointer transition-all"
                :class="{ 'is-unread': !n.is_read }"
              >
                <!-- Category Icon Circle -->
                <div class="ox-notif-cat-icon rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" :class="`cat-${n.category}`">
                  <i :class="['bi', getCategoryIcon(n)]"></i>
                </div>

                <!-- Main Text -->
                <div class="flex-grow-1 min-w-0">
                  <div class="d-flex align-items-center justify-content-between gap-1.5 mb-0.5">
                    <span class="fw-bold fs-8 text-truncate ox-notif-title">{{ n.title }}</span>
                    <span v-if="n.xp_amount > 0" class="badge ox-notif-xp-pill rounded-pill px-2 py-0.5 fw-black flex-shrink-0">
                      +{{ n.xp_amount }} XP
                    </span>
                  </div>

                  <p class="mb-1 fs-8 ox-notif-msg" style="line-height: 1.4; word-break: break-word;">
                    {{ n.message }}
                  </p>

                  <!-- Old -> New change chips for Edit notifications -->
                  <div v-if="n.metadata?.changes?.length" class="d-flex flex-wrap gap-1 mb-1">
                    <span
                      v-for="(ch, cIdx) in n.metadata.changes.slice(0, 2)"
                      :key="cIdx"
                      class="ox-change-chip badge rounded-pill px-2 py-0.5 fw-semibold"
                    >
                      {{ ch.field }}: {{ ch.old }} → {{ ch.new }}
                    </span>
                  </div>

                  <div class="d-flex align-items-center justify-content-between gap-2">
                    <span class="text-muted" style="font-size: 11px;" :title="n.formatted_time">
                      <i class="bi bi-clock me-0.5"></i>{{ n.relative_time || n.formatted_time }}
                    </span>

                    <div class="d-inline-flex align-items-center gap-1" @click.stop>
                      <span v-if="!n.is_read" class="ox-unread-dot" title="Chưa đọc"></span>
                      <button
                        v-if="!n.is_read"
                        type="button"
                        @click="notifStore.markRead(n.id)"
                        class="btn btn-xs btn-link p-0 px-1 text-teal"
                        title="Đánh dấu đã đọc"
                      >
                        <i class="bi bi-check2 fs-7"></i>
                      </button>
                      <button
                        type="button"
                        @click="notifStore.removeNotification(n.id)"
                        class="btn btn-xs btn-link p-0 px-1 text-muted hover-text-danger"
                        title="Xóa thông báo"
                      >
                        <i class="bi bi-trash3 fs-9"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="ox-notif-footer px-3.5 py-2.5 border-top d-flex align-items-center justify-content-between gap-2">
            <router-link
              to="/history"
              @click="closePanel"
              class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fw-bold fs-9 text-decoration-none"
            >
              <i class="bi bi-clock-history me-1"></i>Lịch sử học tập
            </router-link>
            <button
              type="button"
              @click="openAllNotificationsModal"
              class="btn btn-xs btn-teal text-white rounded-pill px-3 py-1 fw-bold fs-9"
            >
              Xem tất cả thông báo →
            </button>
          </div>
        </div>
      </Transition>

      <!-- ================= FULL SEARCHABLE & PAGINATED NOTIFICATIONS MODAL ================= -->
      <div
        v-if="notifStore.isAllModalOpen"
        class="ox-all-notif-backdrop d-flex align-items-center justify-content-center p-2 p-md-4"
        @click.self="notifStore.isAllModalOpen = false"
      >
        <div class="ox-all-notif-dialog rounded-4 shadow-2xl border d-flex flex-column overflow-hidden w-100" style="max-width: 780px; max-height: 88vh;">
          <!-- Modal Header -->
          <div class="ox-notif-header px-4 py-3 border-bottom d-flex align-items-center justify-content-between gap-2">
            <div>
              <h5 class="fw-black text-teal mb-0 d-flex align-items-center gap-2">
                <i class="bi bi-bell-fill"></i>
                <span>Trung Tâm Thông Báo OxVocab</span>
              </h5>
              <div class="text-muted fs-8">Quản lý toàn bộ thông báo XP, tiến độ học tập, chỉnh sửa & hệ thống</div>
            </div>
            <button type="button" @click="notifStore.isAllModalOpen = false" class="btn btn-sm btn-outline-secondary rounded-circle" style="width: 34px; height: 34px;">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- Search + Filter Row -->
          <div class="px-4 py-2.5 border-bottom d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                v-for="tab in filterTabs"
                :key="tab.id"
                type="button"
                @click="selectModalTab(tab.id)"
                class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-8 text-nowrap flex-shrink-0 border"
                :class="modalCategory === tab.id ? 'btn-teal text-white border-teal' : 'ox-notif-tab-idle'"
              >
                {{ tab.label }}
              </button>
            </div>
            <div class="input-group input-group-sm" style="max-width: 260px;">
              <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-teal"></i></span>
              <input
                v-model="modalSearch"
                @input="debouncedModalSearch"
                type="text"
                class="form-control border-start-0 fs-8"
                placeholder="Tìm thông báo..."
              />
            </div>
          </div>

          <!-- Modal Body List -->
          <div class="flex-grow-1 overflow-y-auto">
            <div v-if="modalLoading" class="p-5 text-center text-muted">
              <div class="spinner-border text-teal mb-2"></div>
              <div class="fs-8">Đang tải danh sách thông báo...</div>
            </div>
            <div v-else-if="modalItems.length === 0" class="p-5 text-center text-muted">
              <i class="bi bi-inbox fs-1 opacity-50 d-block mb-2"></i>
              <div class="fw-bold">Không tìm thấy thông báo nào</div>
            </div>
            <div v-else>
              <div
                v-for="n in modalItems"
                :key="n.id"
                @click="handleModalItemClick(n)"
                class="ox-notif-row px-4 py-3 border-bottom d-flex align-items-start gap-3 cursor-pointer"
                :class="{ 'is-unread': !n.is_read }"
              >
                <div class="ox-notif-cat-icon rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" :class="`cat-${n.category}`">
                  <i :class="['bi', getCategoryIcon(n)]"></i>
                </div>
                <div class="flex-grow-1 min-w-0">
                  <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                    <span class="fw-bold fs-7 ox-notif-title">{{ n.title }}</span>
                    <div class="d-flex align-items-center gap-2">
                      <span v-if="n.xp_amount > 0" class="badge ox-notif-xp-pill rounded-pill px-2.5 py-0.5 fw-black">
                        +{{ n.xp_amount }} XP
                      </span>
                      <span class="text-muted fs-9">{{ n.formatted_time }}</span>
                    </div>
                  </div>
                  <p class="mb-1 fs-8 ox-notif-msg">{{ n.message }}</p>
                  <div v-if="n.metadata?.changes?.length" class="d-flex flex-wrap gap-1 mt-1">
                    <span v-for="(ch, ci) in n.metadata.changes" :key="ci" class="ox-change-chip badge rounded-pill px-2 py-0.5 fw-semibold">
                      {{ ch.field }}: {{ ch.old }} → {{ ch.new }}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  @click.stop="deleteFromModal(n.id)"
                  class="btn btn-xs btn-outline-danger rounded-pill px-2 py-1 fs-9 ox-nowrap-btn flex-shrink-0"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>

          <!-- Modal Pagination Footer -->
          <div class="ox-notif-footer px-4 py-2.5 border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div class="d-flex gap-2">
              <button type="button" @click="handleMarkAllRead" class="btn btn-xs btn-outline-teal rounded-pill px-3 py-1 fw-bold fs-8 ox-nowrap-btn">
                <i class="bi bi-check2-all me-1"></i>Đọc tất cả
              </button>
              <button type="button" @click="handleClearReadAndReload" class="btn btn-xs btn-outline-secondary rounded-pill px-3 py-1 fw-semibold fs-8 ox-nowrap-btn">
                Xóa đã đọc
              </button>
            </div>
            <BasePagination
              v-if="modalPagination.total_pages > 1"
              :current-page="modalPagination.current_page"
              :total-pages="modalPagination.total_pages"
              :total-items="modalPagination.total"
              @page-change="loadModalPage"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { useToast } from '@/composables/useToast'
import BasePagination from '@/components/BasePagination.vue'

const router = useRouter()
const authStore = useAuthStore()
const notifStore = useNotificationStore()
const toast = useToast()

const isOpen = ref(false)
const activeTab = ref('all')

// Full Modal State
const modalCategory = ref('all')
const modalSearch = ref('')
const modalItems = ref([])
const modalLoading = ref(false)
const modalPagination = ref({ current_page: 1, total_pages: 1, total: 0 })
let modalSearchTimer = null

const filterTabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unread', label: 'Chưa đọc' },
  { id: 'xp_learning', label: 'XP & Bài học' },
  { id: 'edit', label: 'Chỉnh sửa' },
  { id: 'system', label: 'Hệ thống' },
]

const getTabCount = (tabId) => {
  const c = notifStore.countsByCategory || {}
  if (tabId === 'unread') return notifStore.unreadCount
  return c[tabId] || 0
}

const displayedItems = computed(() => {
  const list = notifStore.items || []
  if (activeTab.value === 'unread') return list.filter(n => !n.is_read)
  if (activeTab.value === 'xp_learning') return list.filter(n => ['xp', 'learning', 'achievement', 'arena'].includes(n.category))
  if (activeTab.value === 'edit') return list.filter(n => n.category === 'edit')
  if (activeTab.value === 'system') return list.filter(n => n.category === 'system')
  return list
})

const getCategoryIcon = (n) => {
  if (n.xp_amount > 0 || n.category === 'xp') return 'bi-lightning-charge-fill'
  switch (n.category) {
    case 'learning': return 'bi-mortarboard-fill'
    case 'edit': return 'bi-sliders2'
    case 'achievement': return 'bi-trophy-fill'
    case 'arena': return 'bi-controller'
    default: return 'bi-megaphone-fill'
  }
}

const togglePanel = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value && authStore.isAuthenticated) {
    notifStore.fetchNotifications({ category: activeTab.value, page: 1, perPage: 20 })
  }
}

const closePanel = () => {
  isOpen.value = false
}

const selectTab = (tabId) => {
  activeTab.value = tabId
  notifStore.activeCategory = tabId
  if (authStore.isAuthenticated) {
    notifStore.fetchNotifications({ category: tabId, page: 1, perPage: 20 })
  }
}

const handleNotificationClick = async (n) => {
  if (!n.is_read) {
    await notifStore.markRead(n.id)
  }
  closePanel()
  if (n.action_url) {
    router.push(n.action_url).catch(() => {})
  }
}

const handleMarkAllRead = async () => {
  await notifStore.markAllRead()
  modalItems.value.forEach(m => { m.is_read = true })
  toast.success('Đã đánh dấu đã đọc toàn bộ thông báo.', 'Trung tâm thông báo')
}

const handleClearRead = async () => {
  await notifStore.clearRead()
  toast.info('Đã dọn các thông báo đã đọc.', 'Trung tâm thông báo')
}

const loadModalPage = async (page = 1) => {
  if (!authStore.isAuthenticated) return
  modalLoading.value = true
  try {
    const res = await axios.get('/api/notifications', {
      params: {
        category: modalCategory.value,
        search: modalSearch.value.trim() || undefined,
        page,
        per_page: 12,
      },
    })
    if (res.data?.status === 'success' && res.data?.data) {
      modalItems.value = res.data.data.items || []
      modalPagination.value = res.data.data.pagination || { current_page: 1, total_pages: 1, total: 0 }
    }
  } catch (e) {} finally {
    modalLoading.value = false
  }
}

const openAllNotificationsModal = () => {
  closePanel()
  notifStore.isAllModalOpen = true
  modalCategory.value = 'all'
  modalSearch.value = ''
  loadModalPage(1)
}

const selectModalTab = (tabId) => {
  modalCategory.value = tabId
  loadModalPage(1)
}

const debouncedModalSearch = () => {
  if (modalSearchTimer) clearTimeout(modalSearchTimer)
  modalSearchTimer = setTimeout(() => loadModalPage(1), 280)
}

const handleModalItemClick = async (n) => {
  if (!n.is_read) {
    n.is_read = true
    await notifStore.markRead(n.id)
  }
  notifStore.isAllModalOpen = false
  if (n.action_url) {
    router.push(n.action_url).catch(() => {})
  }
}

const deleteFromModal = async (id) => {
  modalItems.value = modalItems.value.filter(i => Number(i.id) !== Number(id))
  await notifStore.removeNotification(id)
}

const handleClearReadAndReload = async () => {
  await notifStore.clearRead()
  loadModalPage(1)
}

const handleEsc = (e) => {
  if (e.key === 'Escape') {
    if (notifStore.isAllModalOpen) notifStore.isAllModalOpen = false
    else if (isOpen.value) isOpen.value = false
  }
}

watch(() => authStore.isAuthenticated, (authed) => {
  if (authed) notifStore.startPolling()
  else notifStore.stopPolling()
}, { immediate: true })

onMounted(() => {
  window.addEventListener('keydown', handleEsc)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleEsc)
})
</script>

<style scoped>
.ox-bell-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ef4444 0%, #f97316 100%);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  box-shadow: 0 2px 6px rgba(239, 68, 68, 0.45);
  border: 1.5px solid #ffffff;
}

.ox-bell-btn.is-pulsing {
  animation: oxBellRing 0.85s ease;
  box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.32);
}

@keyframes oxBellRing {
  0%, 100% { transform: rotate(0deg); }
  15% { transform: rotate(14deg); }
  30% { transform: rotate(-12deg); }
  45% { transform: rotate(9deg); }
  60% { transform: rotate(-6deg); }
  75% { transform: rotate(3deg); }
}

.ox-notif-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100020;
  background: transparent;
}

.ox-notif-panel {
  position: fixed;
  top: 68px;
  right: 20px;
  width: 410px;
  max-width: calc(100vw - 24px);
  max-height: min(560px, calc(100vh - 96px));
  z-index: 100030;
  background: #ffffff;
  color: #0f172a;
  border-color: #d6ebe3 !important;
}

.ox-all-notif-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100040;
  background: rgba(2, 18, 15, 0.62);
  backdrop-filter: blur(4px);
}

.ox-all-notif-dialog {
  background: #ffffff;
  color: #0f172a;
  border-color: #d6ebe3 !important;
}

.ox-notif-header,
.ox-notif-footer {
  background: #f5fbf8;
}

.ox-notif-tab-idle {
  background: #f1f5f9;
  color: #475569;
  border-color: #e2e8f0 !important;
}

.ox-notif-row {
  cursor: pointer;
}
.ox-notif-row:hover {
  background: #f1faf6;
}
.ox-notif-row.is-unread {
  background: #ecfdf5;
}

.ox-notif-title {
  color: #0f2a24;
}
.ox-notif-msg {
  color: #475569;
}

.ox-notif-cat-icon {
  width: 34px;
  height: 34px;
  font-size: 14px;
}
.ox-notif-cat-icon.cat-xp { background: rgba(245, 158, 11, 0.18); color: #d97706; }
.ox-notif-cat-icon.cat-learning { background: rgba(16, 185, 129, 0.16); color: #059669; }
.ox-notif-cat-icon.cat-edit { background: rgba(6, 182, 212, 0.16); color: #0891b2; }
.ox-notif-cat-icon.cat-achievement { background: rgba(168, 85, 247, 0.16); color: #9333ea; }
.ox-notif-cat-icon.cat-arena { background: rgba(249, 115, 22, 0.16); color: #ea580c; }
.ox-notif-cat-icon.cat-system { background: rgba(59, 130, 246, 0.16); color: #2563eb; }

.ox-notif-xp-pill {
  background: linear-gradient(135deg, #f59e0b 0%, #eab308 100%);
  color: #1f1600;
  font-size: 10px;
}

.ox-change-chip {
  background: rgba(6, 182, 212, 0.12);
  color: #0e7490;
  border: 1px solid rgba(6, 182, 212, 0.25);
  font-size: 10px;
}

.ox-unread-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #00b074;
  display: inline-block;
}

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.ox-notif-panel-enter-active,
.ox-notif-panel-leave-active {
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.ox-notif-panel-enter-from,
.ox-notif-panel-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.97);
}

/* Mobile Sheet Drawer (< 768px) */
@media (max-width: 767.98px) {
  .ox-notif-backdrop {
    background: rgba(2, 18, 15, 0.52);
    backdrop-filter: blur(3px);
  }

  .ox-notif-panel {
    top: auto;
    bottom: 68px;
    left: 10px;
    right: 10px;
    width: auto;
    max-width: none;
    max-height: 76vh;
  }

  .ox-notif-panel-enter-from,
  .ox-notif-panel-leave-to {
    opacity: 0;
    transform: translateY(24px);
  }
}
</style>

<style>
[data-bs-theme="dark"] .ox-bell-badge {
  border-color: #0f2420 !important;
}

[data-bs-theme="dark"] .ox-notif-panel,
[data-bs-theme="dark"] .ox-all-notif-dialog {
  background: #0e221e !important;
  color: #f1f5f9 !important;
  border-color: rgba(52, 211, 153, 0.26) !important;
}

[data-bs-theme="dark"] .ox-notif-header,
[data-bs-theme="dark"] .ox-notif-footer {
  background: #112a25 !important;
  border-color: rgba(52, 211, 153, 0.2) !important;
}

[data-bs-theme="dark"] .ox-notif-tabs {
  border-color: rgba(52, 211, 153, 0.18) !important;
}

[data-bs-theme="dark"] .ox-notif-tab-idle {
  background: rgba(255, 255, 255, 0.07) !important;
  color: #cbd5e1 !important;
  border-color: rgba(148, 210, 190, 0.2) !important;
}

[data-bs-theme="dark"] .ox-notif-row {
  border-color: rgba(52, 211, 153, 0.14) !important;
}
[data-bs-theme="dark"] .ox-notif-row:hover {
  background: rgba(16, 185, 129, 0.1) !important;
}
[data-bs-theme="dark"] .ox-notif-row.is-unread {
  background: rgba(16, 185, 129, 0.15) !important;
}

[data-bs-theme="dark"] .ox-notif-title {
  color: #f8fafc !important;
}
[data-bs-theme="dark"] .ox-notif-msg {
  color: #cbe2dc !important;
}

[data-bs-theme="dark"] .ox-change-chip {
  background: rgba(34, 211, 238, 0.14) !important;
  color: #67e8f9 !important;
  border-color: rgba(34, 211, 238, 0.3) !important;
}
</style>
