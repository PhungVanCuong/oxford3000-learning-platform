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
        {{ formatBadgeCount(notifStore.unreadCount) }}
      </span>
    </button>

    <!-- Desktop Dropdown & Mobile Slide Sheet Teleported cleanly to <body> -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        class="ox-notif-backdrop"
        @click="closePanel"
      ></div>

      <Transition name="ox-notif-panel">
        <div
          v-if="isOpen"
          class="ox-notif-panel shadow-2xl border rounded-4"
          role="dialog"
          aria-label="Trung tâm thông báo"
        >
          <!-- TIER 1: FIXED HEADER (flex: 0 0 auto; NEVER compresses) -->
          <div class="ox-notif-header">
            <div class="d-flex align-items-center gap-2.5 min-w-0 flex-grow-1">
              <div class="ox-notif-header-icon rounded-circle bg-teal text-white d-inline-flex align-items-center justify-content-center flex-shrink-0">
                <i class="bi bi-bell-fill fs-8"></i>
              </div>
              <div class="min-w-0">
                <div class="fw-black fs-7 d-flex align-items-center gap-1.5 flex-wrap">
                  <span>Thông báo</span>
                  <span v-if="notifStore.unreadCount > 0" class="badge bg-danger text-white rounded-pill px-2 py-0.5 fs-9">
                    {{ formatBadgeCount(notifStore.unreadCount) }} mới
                  </span>
                </div>
                <div class="text-muted ox-notif-subtitle">Đồng bộ XP, bài học &amp; chỉnh sửa theo thời gian thực</div>
              </div>
            </div>

            <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
              <button
                v-if="notifStore.unreadCount > 0"
                type="button"
                @click="handleMarkAllRead"
                class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fw-bold fs-9 ox-nowrap-btn"
                title="Đánh dấu đọc tất cả"
              >
                <i class="bi bi-check2-all me-1"></i>Đọc tất cả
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

          <!-- TIER 2: FIXED FILTER TABS (flex: 0 0 auto; min-height: 52px; NEVER clips or compresses) -->
          <div class="ox-notif-tabs-wrap">
            <!-- Subtle left scroll fade + arrow when scrolled right -->
            <button
              v-if="tabsCanScrollLeft"
              type="button"
              class="ox-tabs-scroll-arrow ox-tabs-arrow-left"
              @click="scrollTabsBy(-150)"
              aria-label="Cuộn danh mục sang trái"
              tabindex="-1"
            >
              <i class="bi bi-chevron-left"></i>
            </button>

            <div
              ref="tabsScrollRef"
              class="ox-notif-tabs"
              role="tablist"
              aria-label="Lọc thông báo"
              @scroll="updateTabsScrollState"
            >
              <button
                v-for="tab in filterTabs"
                :key="tab.id"
                :ref="el => setTabButtonRef(tab.id, el)"
                type="button"
                role="tab"
                :aria-selected="activeTab === tab.id"
                @click="selectTab(tab.id)"
                class="ox-notif-tab-pill border"
                :class="activeTab === tab.id ? 'ox-notif-tab-active' : 'ox-notif-tab-idle'"
              >
                <span>{{ tab.label }}</span>
                <span
                  v-if="getTabCount(tab.id) > 0"
                  class="ox-notif-tab-count"
                >({{ formatBadgeCount(getTabCount(tab.id)) }})</span>
              </button>
            </div>

            <!-- Subtle right scroll fade + arrow when hidden tabs exist -->
            <button
              v-if="tabsCanScrollRight"
              type="button"
              class="ox-tabs-scroll-arrow ox-tabs-arrow-right"
              @click="scrollTabsBy(150)"
              aria-label="Cuộn danh mục sang phải"
              tabindex="-1"
            >
              <i class="bi bi-chevron-right"></i>
            </button>
          </div>

          <!-- TIER 3: ONLY SCROLLABLE BODY (flex: 1 1 auto; min-height: 0; overflow-y: auto) -->
          <div
            ref="listScrollRef"
            class="ox-notif-list ox-thin-scroll"
            @scroll="handleListScroll"
          >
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

            <div v-else class="ox-notif-items-stack">
              <div
                v-for="n in displayedItems"
                :key="n.id"
                @click="handleNotificationClick(n)"
                class="ox-notif-row rounded-3 border d-flex align-items-start gap-2.5 transition-all"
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

                  <p class="mb-1 fs-8 ox-notif-msg" style="line-height: 1.42; word-break: break-word;">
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

              <!-- Rolling Pagination Footer inside Scroll Area -->
              <div v-if="notifStore.hasMore" class="ox-notif-load-more pt-1 pb-0.5 text-center">
                <button
                  type="button"
                  @click="notifStore.loadMoreNotifications()"
                  :disabled="notifStore.isLoadingMore"
                  class="btn btn-xs btn-outline-teal rounded-pill px-3.5 py-1.5 fw-bold fs-9 w-100"
                >
                  <span v-if="notifStore.isLoadingMore" class="spinner-border spinner-border-sm me-1.5" style="width: 12px; height: 12px;"></span>
                  <i v-else class="bi bi-arrow-down-circle me-1.5"></i>
                  <span>{{ notifStore.isLoadingMore ? 'Đang tải thêm thông báo...' : 'Xem thêm thông báo cũ hơn' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- TIER 4: FIXED FOOTER (flex: 0 0 auto; NEVER compresses) -->
          <div class="ox-notif-footer">
            <router-link
              to="/history"
              @click="closePanel"
              class="btn btn-xs btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-9 text-decoration-none ox-nowrap-btn"
            >
              <i class="bi bi-clock-history me-1"></i>Lịch sử học tập
            </router-link>
            <button
              type="button"
              @click="openAllNotificationsModal"
              class="btn btn-xs btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-9 ox-nowrap-btn"
            >
              Xem tất cả thông báo →
            </button>
          </div>
        </div>
      </Transition>

      <!-- ================= FULL SEARCHABLE & PAGINATED NOTIFICATIONS MODAL (SAME 4-TIER LOCK) ================= -->
      <div
        v-if="notifStore.isAllModalOpen"
        class="ox-all-notif-backdrop d-flex align-items-center justify-content-center p-2 p-md-4"
        @click.self="notifStore.isAllModalOpen = false"
      >
        <div class="ox-all-notif-dialog rounded-4 shadow-2xl border w-100">
          <!-- Tier 1: Modal Header -->
          <div class="ox-notif-header ox-modal-header-pad">
            <div class="min-w-0">
              <h5 class="fw-black text-teal mb-0 d-flex align-items-center gap-2">
                <i class="bi bi-bell-fill"></i>
                <span class="text-truncate">Trung Tâm Thông Báo OxVocab</span>
              </h5>
              <div class="text-muted fs-8">Quản lý toàn bộ thông báo XP, tiến độ học tập, chỉnh sửa &amp; hệ thống</div>
            </div>
            <button
              type="button"
              @click="notifStore.isAllModalOpen = false"
              class="btn btn-sm btn-outline-secondary rounded-circle flex-shrink-0"
              style="width: 34px; height: 34px;"
              aria-label="Đóng"
            >
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- Tier 2: Modal Search + Filter Bar (Fixed, NEVER compresses) -->
          <div class="ox-all-notif-filterbar border-top border-bottom d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2.5">
            <div class="ox-notif-tabs ox-modal-tabs-strip">
              <button
                v-for="tab in filterTabs"
                :key="tab.id"
                type="button"
                @click="selectModalTab(tab.id)"
                class="ox-notif-tab-pill border"
                :class="modalCategory === tab.id ? 'ox-notif-tab-active' : 'ox-notif-tab-idle'"
              >
                <span>{{ tab.label }}</span>
                <span v-if="getTabCount(tab.id) > 0" class="ox-notif-tab-count">({{ formatBadgeCount(getTabCount(tab.id)) }})</span>
              </button>
            </div>
            <div class="input-group input-group-sm flex-shrink-0" style="max-width: 260px;">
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

          <!-- Tier 3: Modal Scrollable Body -->
          <div class="ox-all-notif-body ox-thin-scroll">
            <div v-if="modalLoading" class="p-5 text-center text-muted">
              <div class="spinner-border text-teal mb-2"></div>
              <div class="fs-8">Đang tải danh sách thông báo...</div>
            </div>
            <div v-else-if="modalItems.length === 0" class="p-5 text-center text-muted">
              <i class="bi bi-inbox fs-1 opacity-50 d-block mb-2"></i>
              <div class="fw-bold">Không tìm thấy thông báo nào</div>
            </div>
            <div v-else class="ox-notif-items-stack">
              <div
                v-for="n in modalItems"
                :key="n.id"
                @click="handleModalItemClick(n)"
                class="ox-notif-row ox-notif-row-lg rounded-3 border d-flex align-items-start gap-3"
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
                  class="btn btn-xs btn-outline-danger rounded-pill px-2.5 py-1 fs-9 ox-nowrap-btn flex-shrink-0"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>

          <!-- Tier 4: Modal Fixed Footer -->
          <div class="ox-notif-footer ox-modal-footer-pad flex-wrap">
            <div class="d-flex gap-2">
              <button type="button" @click="handleMarkAllRead" class="btn btn-xs btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn">
                <i class="bi bi-check2-all me-1"></i>Đọc tất cả
              </button>
              <button type="button" @click="handleClearReadAndReload" class="btn btn-xs btn-outline-secondary rounded-pill px-3 py-1.5 fw-semibold fs-8 ox-nowrap-btn">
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
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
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

const tabsScrollRef = ref(null)
const listScrollRef = ref(null)
const tabsCanScrollLeft = ref(false)
const tabsCanScrollRight = ref(false)
const tabButtonRefs = {}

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

const setTabButtonRef = (id, el) => {
  if (el) tabButtonRefs[id] = el
}

const formatBadgeCount = (num) => {
  const n = Number(num || 0)
  return n > 99 ? '99+' : String(n)
}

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

const updateTabsScrollState = () => {
  const el = tabsScrollRef.value
  if (!el) return
  tabsCanScrollLeft.value = el.scrollLeft > 4
  tabsCanScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
}

const scrollTabsBy = (delta) => {
  const el = tabsScrollRef.value
  if (!el) return
  el.scrollBy({ left: delta, behavior: 'smooth' })
}

const handleListScroll = (e) => {
  const el = e.target
  if (!el || !notifStore.hasMore || notifStore.isLoadingMore) return
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 90) {
    notifStore.loadMoreNotifications()
  }
}

const togglePanel = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    if (authStore.isAuthenticated) {
      notifStore.fetchNotifications({ category: activeTab.value, limit: 15 })
    }
    nextTick(() => {
      updateTabsScrollState()
      setTimeout(updateTabsScrollState, 180)
    })
  }
}

const closePanel = () => {
  isOpen.value = false
}

const selectTab = (tabId) => {
  activeTab.value = tabId
  notifStore.activeCategory = tabId
  if (listScrollRef.value) {
    listScrollRef.value.scrollTop = 0
  }
  nextTick(() => {
    const btn = tabButtonRefs[tabId]
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
    }
    setTimeout(updateTabsScrollState, 220)
  })
  if (authStore.isAuthenticated) {
    notifStore.fetchNotifications({ category: tabId, limit: 15 })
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
        per_page: 15,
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

watch(() => notifStore.countsByCategory, () => {
  if (isOpen.value) {
    nextTick(updateTabsScrollState)
  }
}, { deep: true })

onMounted(() => {
  window.addEventListener('keydown', handleEsc)
  window.addEventListener('resize', updateTabsScrollState)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleEsc)
  window.removeEventListener('resize', updateTabsScrollState)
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

/* ==================== 4-TIER ANTI-COMPRESSION FLEX CONTAINER ==================== */
.ox-notif-panel {
  position: fixed;
  top: 68px;
  right: 20px;
  width: 424px;
  max-width: calc(100vw - 24px);
  max-height: min(620px, calc(100dvh - 88px));
  z-index: 100030;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #ffffff;
  color: #0f172a;
  border-color: #d6ebe3 !important;
}

/* TIER 1: FIXED HEADER */
.ox-notif-header {
  flex: 0 0 auto;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  background: #f5fbf8;
}

.ox-notif-header-icon {
  width: 32px;
  height: 32px;
}

.ox-notif-subtitle {
  font-size: 11px;
  line-height: 1.35;
}

/* TIER 2: FIXED FILTER TABS WITH BREATHING ROOM & HORIZONTAL SCROLL FADE */
.ox-notif-tabs-wrap {
  flex: 0 0 auto;
  flex-shrink: 0;
  position: relative;
  min-height: 52px;
  display: flex;
  align-items: center;
  background: #ffffff;
  border-top: 1px solid #e2eeea;
  border-bottom: 1px solid #e2eeea;
  overflow: hidden;
}

.ox-notif-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  min-height: 52px;
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
  box-sizing: border-box;
}

.ox-notif-tabs::-webkit-scrollbar {
  display: none;
}

.ox-notif-tab-pill {
  flex: 0 0 auto;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.ox-notif-tab-active {
  background: #00b074;
  color: #ffffff;
  border-color: #00b074 !important;
  box-shadow: 0 2px 6px rgba(0, 176, 116, 0.28);
}

.ox-notif-tab-idle {
  background: #f1f5f9;
  color: #475569;
  border-color: #e2e8f0 !important;
}

.ox-notif-tab-idle:hover {
  background: #e6f7f1;
  color: #047857;
  border-color: #a7f3d0 !important;
}

.ox-notif-tab-count {
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
}

.ox-tabs-scroll-arrow {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 34px;
  z-index: 2;
  border: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #047857;
  font-size: 13px;
  padding: 0;
}

.ox-tabs-arrow-left {
  left: 0;
  background: linear-gradient(90deg, #ffffff 62%, rgba(255, 255, 255, 0) 100%);
  padding-right: 6px;
}

.ox-tabs-arrow-right {
  right: 0;
  background: linear-gradient(270deg, #ffffff 62%, rgba(255, 255, 255, 0) 100%);
  padding-left: 6px;
}

/* TIER 3: ONLY SCROLLABLE REGION */
.ox-notif-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 10px 12px;
}

.ox-notif-items-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* TIER 4: FIXED FOOTER */
.ox-notif-footer {
  flex: 0 0 auto;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  background: #f5fbf8;
  border-top: 1px solid #e2eeea;
}

/* FULL MODAL 4-TIER LOCK */
.ox-all-notif-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100040;
  background: rgba(2, 18, 15, 0.62);
  backdrop-filter: blur(4px);
}

.ox-all-notif-dialog {
  max-width: 780px;
  max-height: min(88dvh, 840px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #ffffff;
  color: #0f172a;
  border-color: #d6ebe3 !important;
}

.ox-modal-header-pad {
  padding: 16px 20px;
}

.ox-all-notif-filterbar {
  flex: 0 0 auto;
  flex-shrink: 0;
  padding: 10px 20px;
  min-height: 56px;
  background: #ffffff;
}

.ox-modal-tabs-strip {
  padding: 2px 0;
  min-height: 36px;
  width: auto;
  flex: 1 1 auto;
  min-width: 0;
}

.ox-all-notif-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 12px 20px;
}

.ox-modal-footer-pad {
  padding: 12px 20px;
}

/* NOTIFICATION ITEM CARDS */
.ox-notif-row {
  padding: 11px 12px;
  cursor: pointer;
  background: #ffffff;
  border-color: #e6f0ec !important;
}

.ox-notif-row-lg {
  padding: 13px 16px;
}

.ox-notif-row:hover {
  background: #f1faf6;
  border-color: #b7e4d3 !important;
}

.ox-notif-row.is-unread {
  background: #ecfdf5;
  border-color: #a7f3d0 !important;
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

/* THIN AESTHETIC SCROLLBAR (6px) */
.ox-thin-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 176, 116, 0.36) transparent;
}
.ox-thin-scroll::-webkit-scrollbar {
  width: 6px;
}
.ox-thin-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.ox-thin-scroll::-webkit-scrollbar-thumb {
  background: rgba(0, 176, 116, 0.36);
  border-radius: 999px;
}
.ox-thin-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 176, 116, 0.65);
}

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
    max-height: min(85dvh, calc(100dvh - 82px));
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

[data-bs-theme="dark"] .ox-notif-tabs-wrap,
[data-bs-theme="dark"] .ox-all-notif-filterbar {
  background: #0d211d !important;
  border-color: rgba(52, 211, 153, 0.2) !important;
}

[data-bs-theme="dark"] .ox-tabs-scroll-arrow {
  color: #5eead4 !important;
}

[data-bs-theme="dark"] .ox-tabs-arrow-left {
  background: linear-gradient(90deg, #0d211d 64%, rgba(13, 33, 29, 0) 100%) !important;
}

[data-bs-theme="dark"] .ox-tabs-arrow-right {
  background: linear-gradient(270deg, #0d211d 64%, rgba(13, 33, 29, 0) 100%) !important;
}

[data-bs-theme="dark"] .ox-notif-tab-idle {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #cbd5e1 !important;
  border-color: rgba(148, 210, 190, 0.22) !important;
}

[data-bs-theme="dark"] .ox-notif-tab-idle:hover {
  background: rgba(16, 185, 129, 0.16) !important;
  color: #5eead4 !important;
  border-color: rgba(52, 211, 153, 0.4) !important;
}

[data-bs-theme="dark"] .ox-notif-row {
  background: rgba(255, 255, 255, 0.03) !important;
  border-color: rgba(52, 211, 153, 0.16) !important;
}
[data-bs-theme="dark"] .ox-notif-row:hover {
  background: rgba(16, 185, 129, 0.12) !important;
  border-color: rgba(52, 211, 153, 0.34) !important;
}
[data-bs-theme="dark"] .ox-notif-row.is-unread {
  background: rgba(16, 185, 129, 0.16) !important;
  border-color: rgba(52, 211, 153, 0.36) !important;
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
