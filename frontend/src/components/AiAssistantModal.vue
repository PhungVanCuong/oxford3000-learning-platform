<template>
  <Teleport to="body">
    <div class="ox-ai-widget">
    <!-- 1. Floating Draggable Launcher Pill (Fixed bottom-right by default, freely draggable anywhere) -->
    <button
      v-if="!isOpen"
      ref="launcherRef"
      type="button"
      @pointerdown="startDrag($event, 'launcher')"
      class="ai-assistant-fab d-flex align-items-center gap-2 rounded-pill px-3.5 py-2.5 shadow-2xl border-0 text-white"
      :class="{ 'is-dragging': isDragging }"
      :style="fabPositionStyle"
      title="Kéo thả tự do hoặc bấm để mở Gia sư AI OxVocab"
    >
      <div class="rounded-circle bg-white text-teal d-flex align-items-center justify-content-center shadow-xs fab-icon-wrap">
        <i class="bi bi-stars fs-5"></i>
      </div>
      <div class="text-start d-none d-md-block pe-1">
        <div class="fw-black fs-8 lh-1 text-white">Gia Sư AI</div>
        <div class="text-white-50" style="font-size: 10px;">Kéo thả • Hỏi 24/7</div>
      </div>
      <span v-if="hasUnreadHint" class="fab-ping-dot"></span>
    </button>

    <!-- 2. Floating Draggable & Dockable Chat Window -->
    <transition name="ai-pop">
      <div
        v-if="isOpen"
        ref="windowRef"
        class="ai-chat-window card border-0 shadow-2xl rounded-4 overflow-hidden d-flex flex-column"
        :class="{
          'ai-chat-expanded': isExpanded,
          'ai-chat-docked-left': dockMode === 'dock-left',
          'ai-chat-docked-right': dockMode === 'dock-right',
          'is-dragging': isDragging
        }"
        :style="windowPositionStyle"
      >
        <!-- Header Bar (Drag handle + Position Controls + Session Selector + Close) -->
        <div
          class="ai-chat-header text-white border-bottom border-white-10"
          style="background: linear-gradient(135deg, #022c22 0%, #065f46 60%, #059669 100%); cursor: grab;"
          @pointerdown="startDrag($event, 'header')"
        >
          <div class="ai-header-brand">
            <div class="ai-header-avatar rounded-circle bg-white text-teal d-flex align-items-center justify-content-center shadow-xs">
              <i class="bi bi-robot fs-6"></i>
            </div>
            <div class="ai-header-titles">
              <div class="ai-header-title-row">
                <h6 class="ai-header-title fw-black mb-0 text-white">Gia Sư AI OxVocab</h6>
                <span class="ai-pro-badge badge bg-warning text-dark rounded-pill fw-bold">PRO</span>
              </div>
              <div class="ai-header-subtitle text-white-50">
                <i class="bi bi-geo-alt-fill text-warning me-1"></i>{{ contextSubtitle }}
              </div>
            </div>
          </div>

          <!-- Position Controls, Session Drawer Toggle, Reset, Expand & Close -->
          <div class="ai-header-actions" @pointerdown.stop>
            <!-- Reset to default bottom-right -->
            <button
              type="button"
              @click="resetToDefaultPosition"
              class="btn btn-glass-white ai-header-icon-btn"
              title="Quay lại vị trí mặc định (Góc dưới phải)"
              aria-label="Quay lại vị trí mặc định"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>

            <!-- Snap/Pin Position Menu -->
            <div class="position-relative ai-header-pin-wrap">
              <button
                type="button"
                @click="showSnapMenu = !showSnapMenu"
                class="btn btn-glass-white ai-header-icon-btn"
                title="Chọn nhanh vị trí neo"
                aria-label="Chọn nhanh vị trí neo"
              >
                <i class="bi bi-pin-angle-fill"></i>
              </button>

              <div
                v-if="showSnapMenu"
                class="ai-snap-menu rounded-3 shadow-lg p-1.5 border"
                @click.stop
              >
                <div class="px-2 py-1 fs-9 fw-bold text-uppercase text-muted border-bottom mb-1">Ghim vị trí nhanh</div>
                <button
                  v-for="preset in snapPresets"
                  :key="preset.id"
                  type="button"
                  @click="applySnapPreset(preset.id)"
                  class="btn btn-sm w-100 text-start px-2 py-1 rounded-2 fs-9 d-flex align-items-center gap-1.5 ai-snap-option"
                  :class="dockMode === preset.id ? 'bg-teal text-white fw-bold' : 'text-dark-emphasis hover-bg-light'"
                >
                  <i :class="preset.icon"></i>
                  <span class="text-truncate">{{ preset.label }}</span>
                </button>
              </div>
            </div>

            <!-- Toggle Session History -->
            <button
              v-if="authStore.isAuthenticated"
              type="button"
              @click="showSessions = !showSessions"
              class="btn btn-glass-white ai-header-icon-btn"
              title="Lịch sử phiên trò chuyện"
              aria-label="Lịch sử phiên trò chuyện"
            >
              <i class="bi bi-clock-history"></i>
            </button>

            <!-- Expand / Shrink -->
            <button
              type="button"
              @click="isExpanded = !isExpanded"
              class="btn btn-glass-white ai-header-icon-btn d-none d-md-inline-flex"
              :title="isExpanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'"
              :aria-label="isExpanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'"
            >
              <i class="bi" :class="isExpanded ? 'bi-arrows-angle-contract' : 'bi-arrows-angle-expand'"></i>
            </button>

            <!-- Reset Conversation -->
            <button
              type="button"
              @click="createNewSession"
              class="btn btn-glass-white ai-header-icon-btn"
              title="Tạo cuộc trò chuyện mới"
              aria-label="Tạo cuộc trò chuyện mới"
            >
              <i class="bi bi-plus-lg"></i>
            </button>

            <!-- Close -->
            <button
              type="button"
              @click="toggleChat"
              class="btn btn-glass-white ai-header-icon-btn"
              title="Thu nhỏ"
              aria-label="Thu nhỏ"
            >
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>

        <!-- Session Switcher Drawer (Authenticated users) -->
        <div v-if="showSessions && authStore.isAuthenticated" class="ai-sessions-drawer bg-body-tertiary border-bottom">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
            <span class="fs-9 fw-bold text-uppercase text-muted text-truncate">Phiên trò chuyện gần đây ({{ sessions.length }})</span>
            <button type="button" @click="createNewSession" class="btn btn-teal text-white ai-session-new-btn">+ Phiên mới</button>
          </div>
          <div v-if="sessions.length === 0" class="fs-9 text-muted py-1">Chưa có lịch sử phiên nào được lưu.</div>
          <div class="d-flex flex-column gap-1">
            <div
              v-for="s in sessions"
              :key="s.id"
              class="ai-session-row px-2 py-1 rounded-2 border fs-9 cursor-pointer"
              :class="activeSessionId === s.id ? 'bg-teal-subtle border-teal text-teal fw-bold' : 'bg-card-custom text-dark-emphasis'"
              @click="loadSessionMessages(s.id)"
            >
              <span class="ai-session-title">{{ s.title }}</span>
              <button
                type="button"
                @click.stop="deleteSession(s.id)"
                class="btn text-danger border-0 bg-transparent ai-session-del-btn"
                title="Xóa phiên"
              >
                <i class="bi bi-trash3"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Context & Mode Bar (Flex-wrap so every mode button & badge stays 100% visible, never clipped) -->
        <div class="ai-mode-bar bg-body-tertiary border-bottom">
          <button
            v-for="mode in quickModes"
            :key="mode.id"
            type="button"
            @click="applyMode(mode)"
            class="btn ai-mode-pill fw-bold transition-all"
            :class="activeMode === mode.id ? 'btn-teal text-white shadow-2xs' : 'bg-card-custom text-muted border'"
          >
            <span>{{ mode.icon }}</span>
            <span>{{ mode.label }}</span>
          </button>
          <span class="badge rounded-pill bg-teal-subtle text-teal border border-teal-subtle ai-route-badge">
            {{ routePageTag }}
          </span>
        </div>

        <!-- Chat Messages Area -->
        <div ref="messagesBody" class="ai-chat-body custom-scrollbar">
          <div
            v-for="(msg, idx) in messages"
            :key="idx"
            class="ai-msg-row"
            :class="msg.sender === 'user' ? 'align-items-end' : 'align-items-start'"
          >
            <div
              class="message-bubble rounded-4 fs-7 shadow-2xs ox-text-break"
              :class="msg.sender === 'user' ? 'user-bubble bg-teal text-white' : 'bot-bubble border'"
            >
              <div v-html="formatMarkdown(msg.text)" class="markdown-body leading-relaxed"></div>

              <!-- Action bar under bot replies -->
              <div v-if="msg.sender === 'bot'" class="ai-msg-actions border-top border-secondary-subtle">
                <div class="ai-msg-actions-left">
                  <button
                    type="button"
                    @click="toggleSpeakMessage(msg.text, idx)"
                    class="btn btn-outline-secondary ai-msg-action-btn transition-all"
                    :class="{ 'bg-teal text-white border-teal': speakingIdx === idx }"
                    title="Nghe gia sư đọc (song ngữ Anh–Việt theo Profile)"
                  >
                    <i class="bi" :class="speakingIdx === idx ? 'bi-stop-fill' : 'bi-volume-up-fill'"></i>
                    <span>{{ speakingIdx === idx ? 'Dừng' : 'Nghe' }}</span>
                  </button>

                  <button
                    type="button"
                    @click="copyText(msg.text, idx)"
                    class="btn btn-outline-secondary ai-msg-action-btn"
                  >
                    <i class="bi" :class="copiedIdx === idx ? 'bi-check2 text-success' : 'bi-clipboard'"></i>
                    <span>{{ copiedIdx === idx ? 'Đã chép' : 'Copy' }}</span>
                  </button>

                  <button
                    v-if="canSaveWordFromMessage(msg.text)"
                    type="button"
                    @click="saveWordFromMessage(msg.text)"
                    class="btn btn-outline-teal ai-msg-action-btn fw-semibold"
                  >
                    <i class="bi bi-bookmark-plus"></i>
                    <span>Lưu từ</span>
                  </button>
                </div>
                <span class="ai-msg-time text-muted opacity-75">{{ msg.time }}</span>
              </div>
              <div v-else class="text-end mt-1" style="font-size: 9.5px; opacity: 0.8;">
                {{ msg.time }}
              </div>
            </div>
          </div>

          <!-- Typing Indicator -->
          <div v-if="isThinking" class="ai-msg-row align-items-start">
            <div class="bot-bubble message-bubble rounded-4 border shadow-2xs d-flex align-items-center gap-2">
              <div class="typing-dots d-flex align-items-center gap-1">
                <span></span><span></span><span></span>
              </div>
              <span class="fs-9 text-muted fst-italic">Gia sư AI đang phân tích...</span>
            </div>
          </div>
        </div>

        <!-- Contextual Quick Chips (Auto-hidden as soon as user starts typing or sends a message) -->
        <transition name="ai-chips-fade">
          <div v-if="showQuickChips" class="ai-chips-bar border-top bg-card-custom">
            <button
              v-for="(chip, cIdx) in activePromptChips"
              :key="cIdx"
              type="button"
              @click="sendChip(chip.prompt)"
              class="btn btn-outline-teal ai-chip-btn shadow-2xs"
            >
              {{ chip.label }}
            </button>
          </div>
        </transition>

        <!-- Input Box -->
        <form @submit.prevent="handleSend" class="ai-input-form border-top bg-card-custom">
          <input
            ref="inputFieldRef"
            v-model="inputQuery"
            type="text"
            class="form-control form-control-sm rounded-pill px-3 py-2 border fs-7 ai-input-field"
            :placeholder="inputPlaceholder"
            :disabled="isThinking"
          />
          <button
            type="submit"
            :disabled="!inputQuery.trim() || isThinking"
            class="btn btn-teal text-white ai-send-btn shadow-sm"
            title="Gửi câu hỏi"
            aria-label="Gửi câu hỏi"
          >
            <i class="bi bi-send-fill fs-7"></i>
          </button>
        </form>
      </div>
    </transition>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'

const authStore = useAuthStore()
const audioStore = useAudioStore()
const toast = useToast()
const route = useRoute()

const isOpen = ref(false)
const isExpanded = ref(false)
const showSnapMenu = ref(false)
const showSessions = ref(false)
const inputQuery = ref('')
const isThinking = ref(false)
const messagesBody = ref(null)
const inputFieldRef = ref(null)
const launcherRef = ref(null)
const windowRef = ref(null)

const copiedIdx = ref(null)
const speakingIdx = ref(null)
const hasUnreadHint = ref(false)
const activeMode = ref('general')

const sessions = ref([])
const activeSessionId = ref(null)

const STORAGE_KEY = 'oxvocab_ai_chat_history_v3'
const POS_STORAGE_KEY = 'oxvocab_ai_widget_pos_v1'

// Position & Dragging State (Strictly Viewport Coordinates: clientX/Y, innerWidth/Height)
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1280)
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 800)
const customCoords = ref(null) // { left, top } or null for default bottom-right
const dockMode = ref('bottom-right') // bottom-right | top-left | top-right | bottom-left | dock-left | dock-right | custom
const isDragging = ref(false)
let dragSession = null
let suppressToggleClick = false

const isMobileViewport = computed(() => viewportWidth.value <= 768)
const hasMobileBottomNav = computed(() => {
  const p = route.path || '/'
  const isStandalone = p.startsWith('/admin') || p === '/login' || p === '/register' || p.startsWith('/auth/')
  return viewportWidth.value < 992 && !isStandalone
})

const snapPresets = [
  { id: 'bottom-right', label: 'Góc dưới phải (Mặc định)', icon: 'bi bi-box-arrow-in-down-right' },
  { id: 'bottom-left', label: 'Góc dưới trái', icon: 'bi bi-box-arrow-in-down-left' },
  { id: 'top-right', label: 'Góc trên phải', icon: 'bi bi-box-arrow-in-up-right' },
  { id: 'top-left', label: 'Góc trên trái', icon: 'bi bi-box-arrow-in-up-left' },
  { id: 'dock-left', label: 'Ghim cạnh trái (Sidebar)', icon: 'bi bi-layout-sidebar' },
  { id: 'dock-right', label: 'Ghim cạnh phải (Sidebar)', icon: 'bi bi-layout-sidebar-reverse' }
]

const getBottomSafeMargin = () => {
  if (hasMobileBottomNav.value) {
    return isOpen.value ? 76 : 80
  }
  return 12
}

const clampCoords = (left, top, elWidth, elHeight) => {
  const margin = 12
  const minTop = 12
  const vw = typeof window !== 'undefined' ? window.innerWidth : viewportWidth.value
  const vh = typeof window !== 'undefined' ? window.innerHeight : viewportHeight.value
  const bottomMargin = getBottomSafeMargin()
  const maxL = Math.max(margin, vw - elWidth - margin)
  const maxT = Math.max(minTop, vh - elHeight - bottomMargin)
  return {
    left: Math.round(Math.min(Math.max(margin, left), maxL)),
    top: Math.round(Math.min(Math.max(minTop, top), maxT))
  }
}

const saveWidgetPosition = () => {
  try {
    localStorage.setItem(
      POS_STORAGE_KEY,
      JSON.stringify({
        dockMode: dockMode.value,
        customCoords: customCoords.value
      })
    )
  } catch (_) {}
}

const loadWidgetPosition = () => {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed.dockMode) dockMode.value = parsed.dockMode
    if (parsed.customCoords && typeof parsed.customCoords.left === 'number' && typeof parsed.customCoords.top === 'number') {
      customCoords.value = parsed.customCoords
    }
  } catch (_) {}
}

const fabPositionStyle = computed(() => {
  if (customCoords.value && dockMode.value === 'custom') {
    return {
      position: 'fixed',
      left: `${customCoords.value.left}px`,
      top: `${customCoords.value.top}px`,
      right: 'auto',
      bottom: 'auto',
      zIndex: 9999
    }
  }
  const defaultBottom = hasMobileBottomNav.value
    ? 'calc(var(--mobile-nav-height, 64px) + 16px + env(safe-area-inset-bottom, 0px))'
    : isMobileViewport.value
      ? 'calc(16px + env(safe-area-inset-bottom, 0px))'
      : '24px'
  const sideGap = isMobileViewport.value ? '16px' : '24px'
  switch (dockMode.value) {
    case 'top-left':
    case 'dock-left':
      return { position: 'fixed', top: '86px', left: sideGap, right: 'auto', bottom: 'auto', zIndex: 9999 }
    case 'top-right':
      return { position: 'fixed', top: '86px', right: sideGap, left: 'auto', bottom: 'auto', zIndex: 9999 }
    case 'bottom-left':
      return { position: 'fixed', bottom: defaultBottom, left: sideGap, right: 'auto', top: 'auto', zIndex: 9999 }
    default:
      return { position: 'fixed', bottom: defaultBottom, right: sideGap, left: 'auto', top: 'auto', zIndex: 9999 }
  }
})

const windowPositionStyle = computed(() => {
  if (isMobileViewport.value) {
    const mobileBottom = hasMobileBottomNav.value
      ? 'calc(var(--mobile-nav-height, 64px) + 12px + env(safe-area-inset-bottom, 0px))'
      : 'calc(12px + env(safe-area-inset-bottom, 0px))'
    const mobileMaxHeight = hasMobileBottomNav.value
      ? 'calc(100dvh - var(--mobile-nav-height, 64px) - 28px - env(safe-area-inset-bottom, 0px))'
      : 'calc(100dvh - 28px - env(safe-area-inset-bottom, 0px))'
    if (customCoords.value && dockMode.value === 'custom') {
      return {
        position: 'fixed',
        left: `${customCoords.value.left}px`,
        top: `${customCoords.value.top}px`,
        right: 'auto',
        bottom: 'auto',
        maxHeight: mobileMaxHeight,
        zIndex: 9999
      }
    }
    return {
      position: 'fixed',
      left: '12px',
      right: '12px',
      width: 'auto',
      bottom: mobileBottom,
      top: 'auto',
      maxHeight: mobileMaxHeight,
      zIndex: 9999
    }
  }
  if (dockMode.value === 'dock-left') {
    return { position: 'fixed', top: '12px', bottom: '12px', left: '12px', right: 'auto', zIndex: 9999 }
  }
  if (dockMode.value === 'dock-right') {
    return { position: 'fixed', top: '12px', bottom: '12px', right: '12px', left: 'auto', zIndex: 9999 }
  }
  if (customCoords.value && dockMode.value === 'custom') {
    return {
      position: 'fixed',
      left: `${customCoords.value.left}px`,
      top: `${customCoords.value.top}px`,
      right: 'auto',
      bottom: 'auto',
      zIndex: 9999
    }
  }
  const desktopBottom = hasMobileBottomNav.value
    ? 'calc(var(--mobile-nav-height, 64px) + 16px + env(safe-area-inset-bottom, 0px))'
    : '24px'
  switch (dockMode.value) {
    case 'top-left':
      return { position: 'fixed', top: '24px', left: '24px', right: 'auto', bottom: 'auto', zIndex: 9999 }
    case 'top-right':
      return { position: 'fixed', top: '24px', right: '24px', left: 'auto', bottom: 'auto', zIndex: 9999 }
    case 'bottom-left':
      return { position: 'fixed', bottom: desktopBottom, left: '24px', right: 'auto', top: 'auto', zIndex: 9999 }
    default:
      return { position: 'fixed', bottom: desktopBottom, right: '24px', left: 'auto', top: 'auto', zIndex: 9999 }
  }
})

const resetToDefaultPosition = () => {
  dockMode.value = 'bottom-right'
  customCoords.value = null
  isExpanded.value = false
  showSnapMenu.value = false
  saveWidgetPosition()
  toast.info('Đã đưa Gia sư AI về góc dưới bên phải màn hình.', 'Vị trí mặc định')
}

const applySnapPreset = (presetId) => {
  dockMode.value = presetId
  customCoords.value = null
  showSnapMenu.value = false
  saveWidgetPosition()
}

const startDrag = (e, targetType) => {
  if (e.button && e.button !== 0) return
  const targetEl = targetType === 'launcher' ? launcherRef.value : windowRef.value
  if (!targetEl) return

  const rect = targetEl.getBoundingClientRect()
  dragSession = {
    targetType,
    startX: e.clientX,
    startY: e.clientY,
    origLeft: rect.left,
    origTop: rect.top,
    width: rect.width,
    height: rect.height,
    moved: false
  }
  suppressToggleClick = false

  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
}

const onPointerMove = (e) => {
  if (!dragSession) return
  const dx = e.clientX - dragSession.startX
  const dy = e.clientY - dragSession.startY
  if (!dragSession.moved && Math.hypot(dx, dy) > 5) {
    dragSession.moved = true
    isDragging.value = true
    suppressToggleClick = true
    dockMode.value = 'custom'
  }
  if (dragSession.moved) {
    customCoords.value = clampCoords(
      dragSession.origLeft + dx,
      dragSession.origTop + dy,
      dragSession.width,
      dragSession.height
    )
  }
}

const onPointerUp = () => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)

  const wasLauncherClick = dragSession && dragSession.targetType === 'launcher' && !dragSession.moved
  if (dragSession?.moved) {
    saveWidgetPosition()
  }
  dragSession = null
  isDragging.value = false

  if (wasLauncherClick && !suppressToggleClick) {
    toggleChat()
  }
  suppressToggleClick = false
}

const handleViewportResize = () => {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
  if (dockMode.value !== 'custom' || !customCoords.value) return
  const targetEl = isOpen.value ? windowRef.value : launcherRef.value
  if (!targetEl) return
  const rect = targetEl.getBoundingClientRect()
  const clamped = clampCoords(customCoords.value.left, customCoords.value.top, rect.width, rect.height)
  if (clamped.left !== customCoords.value.left || clamped.top !== customCoords.value.top) {
    customCoords.value = clamped
  }
}

const handleViewportScroll = () => {
  if (dockMode.value !== 'custom' || !customCoords.value) return
  if (window.innerHeight !== viewportHeight.value || window.innerWidth !== viewportWidth.value) {
    handleViewportResize()
  }
}

// Re-clamp when switching between FAB and full chat window
watch(isOpen, () => {
  if (dockMode.value === 'custom' && customCoords.value) {
    nextTick(() => handleViewportResize())
  }
})

// Quick Modes
const quickModes = [
  { id: 'general', icon: '💬', label: 'Hỏi đáp AI', placeholder: 'Tra từ, hỏi ngữ pháp, dịch câu...' },
  { id: 'grammar', icon: '✍️', label: 'Chữa câu', placeholder: 'Nhập câu tiếng Anh bạn muốn sửa lỗi...' },
  { id: 'vocab', icon: '📖', label: 'Tra từ sâu', placeholder: 'Nhập từ vựng cần tra nghĩa, IPA, ví dụ...' },
  { id: 'quiz', icon: '🎯', label: 'Mini-Quiz', placeholder: 'Yêu cầu AI tạo câu hỏi trắc nghiệm...' }
]

const inputPlaceholder = computed(() => {
  const m = quickModes.find(item => item.id === activeMode.value)
  return m ? m.placeholder : 'Tra từ, hỏi ngữ pháp, đặt ví dụ...'
})

const routePageTag = computed(() => {
  const p = route.path
  if (p.startsWith('/curriculum')) return 'Lộ trình'
  if (p.startsWith('/grammar')) return 'Ngữ pháp'
  if (p.startsWith('/phrasal-verbs')) return 'Cụm từ'
  if (p.startsWith('/dictation')) return 'Luyện nghe'
  if (p.startsWith('/arena')) return 'Đấu trường'
  if (p.startsWith('/cefr')) return 'CEFR'
  if (p.startsWith('/profile')) return 'Hồ sơ'
  if (p.startsWith('/admin')) return 'Quản trị'
  return 'OxVocab'
})

const contextSubtitle = computed(() => {
  const p = route.path
  if (p.startsWith('/curriculum')) return 'Đang hỗ trợ: Lộ trình Chủ đề'
  if (p.startsWith('/grammar')) return 'Đang hỗ trợ: Ngữ pháp CEFR'
  if (p.startsWith('/phrasal-verbs')) return 'Đang hỗ trợ: Phrasal Verbs'
  if (p.startsWith('/dictation')) return 'Đang hỗ trợ: Luyện nghe'
  if (p.startsWith('/review')) return 'Đang hỗ trợ: Ôn tập SM-2'
  if (p.startsWith('/vocabulary-notebook')) return 'Đang hỗ trợ: Sổ tay Từ vựng'
  if (p.startsWith('/arena')) return 'Đang hỗ trợ: Đấu trường'
  return 'Gia sư AI 24/7 (Google Gemini)'
})

const activePromptChips = computed(() => {
  const p = route.path
  if (p.startsWith('/curriculum')) {
    return [
      { label: '📖 Giải thích từ khó', prompt: 'Giải thích nghĩa, phiên âm IPA và mẹo nhớ các từ trọng tâm trong chủ đề này' },
      { label: '💬 Hội thoại mẫu 6 câu', prompt: 'Viết đoạn hội thoại mẫu 6 câu theo chủ đề bài học kèm dịch tiếng Việt' },
      { label: '🎯 Tạo 3 câu trắc nghiệm', prompt: 'Tạo 3 câu trắc nghiệm từ vựng có đáp án giải thích' }
    ]
  }
  if (p.startsWith('/grammar')) {
    return [
      { label: '⚡ So sánh thì hay nhầm', prompt: 'Phân biệt Past Simple và Present Perfect qua bảng tóm tắt & 3 ví dụ song ngữ' },
      { label: '✍️ Sửa lỗi câu', prompt: 'Kiểm tra lỗi ngữ pháp và gợi ý viết hay hơn cho câu: ' },
      { label: '📝 Tạo 3 câu quiz ngữ pháp', prompt: 'Tạo 3 câu trắc nghiệm ngữ pháp 4 lựa chọn A B C D kèm giải thích' }
    ]
  }
  return [
    { label: '💡 Phân biệt Make & Do', prompt: 'Phân biệt Make và Do kèm bảng so sánh và ví dụ song ngữ' },
    { label: '✍️ Chữa lỗi câu tiếng Anh', prompt: 'Kiểm tra và sửa lỗi ngữ pháp cho câu: ' },
    { label: '📖 Tra từ & Collocation', prompt: 'Phân tích từ vựng, IPA và collocations của: ' }
  ]
})

const defaultInitialMessage = {
  sender: 'bot',
  text: 'Xin chào! Mình là **Gia sư AI OxVocab**. Bạn có thể kéo thả mình đến bất kỳ đâu trên màn hình để hỏi từ vựng, ngữ pháp hoặc bấm **Nghe** để nghe giọng Anh–Việt đồng bộ Profile!',
  time: 'Vừa xong'
}

const messages = ref([defaultInitialMessage])

const hasUserChatted = computed(() => messages.value.some((m) => m.sender === 'user'))
const showQuickChips = computed(() => {
  return !hasUserChatted.value && !isThinking.value && inputQuery.value.trim().length === 0
})

const loadHistory = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        messages.value = parsed
        return
      }
    }
  } catch (_) {}
  messages.value = [defaultInitialMessage]
}

const saveHistory = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value.slice(-40)))
  } catch (_) {}
}

const fetchSessions = async () => {
  if (!authStore.isAuthenticated) return
  try {
    const res = await axios.get('/api/ai/sessions')
    sessions.value = res.data?.data || []
  } catch (_) {}
}

const loadSessionMessages = async (sessionId) => {
  try {
    const res = await axios.get(`/api/ai/sessions/${sessionId}`)
    const data = res.data?.data
    if (data?.messages?.length > 0) {
      activeSessionId.value = sessionId
      messages.value = data.messages.map((m) => ({
        sender: m.role === 'user' ? 'user' : 'bot',
        text: m.content,
        time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }))
      showSessions.value = false
      scrollToBottom()
    }
  } catch (_) {
    toast.error('Không thể tải lịch sử phiên trò chuyện này.')
  }
}

const createNewSession = async () => {
  activeSessionId.value = null
  inputQuery.value = ''
  audioStore.stopSpeech()
  speakingIdx.value = null
  messages.value = [
    {
      sender: 'bot',
      text: 'Đã mở phiên học mới! Bạn muốn hỏi từ vựng, cấu trúc ngữ pháp hay sửa câu nào?',
      time: 'Vừa xong'
    }
  ]
  saveHistory()
  showSessions.value = false
  if (authStore.isAuthenticated) {
    try {
      const res = await axios.post('/api/ai/sessions', {
        title: `Học ${routePageTag.value} • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        context_type: routePageTag.value,
        context_id: route.params?.id ? String(route.params.id) : route.path
      })
      if (res.data?.data?.id) {
        activeSessionId.value = res.data.data.id
        fetchSessions()
      }
    } catch (_) {}
  }
}

const deleteSession = async (sessionId) => {
  try {
    await axios.delete(`/api/ai/sessions/${sessionId}`)
    sessions.value = sessions.value.filter(s => s.id !== sessionId)
    if (activeSessionId.value === sessionId) {
      activeSessionId.value = null
    }
  } catch (_) {}
}

const toggleChat = () => {
  isOpen.value = !isOpen.value
  hasUnreadHint.value = false
  showSnapMenu.value = false
  if (isOpen.value) {
    if (authStore.isAuthenticated) fetchSessions()
    scrollToBottom()
    nextTick(() => inputFieldRef.value?.focus())
  } else {
    audioStore.stopSpeech()
    speakingIdx.value = null
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesBody.value) {
      messagesBody.value.scrollTop = messagesBody.value.scrollHeight
    }
  })
}

const applyMode = (mode) => {
  activeMode.value = mode.id
  if (mode.id === 'grammar') inputQuery.value = 'Hãy kiểm tra và sửa lỗi cho câu này: '
  else if (mode.id === 'vocab') inputQuery.value = 'Giải thích từ vựng, phiên âm IPA và ví dụ của từ: '
  else if (mode.id === 'quiz') inputQuery.value = 'Tạo cho tôi 3 câu hỏi trắc nghiệm tiếng Anh có đáp án giải thích'
  inputFieldRef.value?.focus()
}

const sendChip = (prompt) => {
  inputQuery.value = prompt
  if (prompt.endsWith(': ')) {
    inputFieldRef.value?.focus()
    return
  }
  handleSend()
}

const copyText = async (text, idx) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedIdx.value = idx
    toast.success('Đã sao chép nội dung!', 'Sao chép')
    setTimeout(() => {
      if (copiedIdx.value === idx) copiedIdx.value = null
    }, 2000)
  } catch (_) {
    toast.info('Vui lòng chọn bôi đen văn bản để sao chép.')
  }
}

const toggleSpeakMessage = async (text, idx) => {
  if (speakingIdx.value === idx) {
    audioStore.stopSpeech()
    speakingIdx.value = null
    return
  }
  audioStore.stopSpeech()
  speakingIdx.value = idx
  const clean = text
    .replace(/[#*`_>~|]/g, ' ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .trim()
  await audioStore.speak(clean, null, 'auto')
  if (speakingIdx.value === idx) {
    speakingIdx.value = null
  }
}

const canSaveWordFromMessage = (text) => {
  if (!text) return false
  return /\*\*[a-zA-Z\s\-]{2,30}\*\*/.test(text)
}

const saveWordFromMessage = async (text) => {
  const match = text.match(/\*\*([a-zA-Z\s\-]{2,30})\*\*/)
  const extractedWord = match ? match[1].trim() : ''
  if (!extractedWord) return

  try {
    const rawNotebook = localStorage.getItem('oxford_user_notebook')
    const list = rawNotebook ? JSON.parse(rawNotebook) : []
    if (!list.some(item => (item.word || '').toLowerCase() === extractedWord.toLowerCase())) {
      list.unshift({
        id: Date.now(),
        word: extractedWord,
        meaning: 'Được lưu từ Gia sư AI OxVocab',
        phonetic: '',
        example: text.slice(0, 120),
        saved_at: new Date().toISOString()
      })
      localStorage.setItem('oxford_user_notebook', JSON.stringify(list))
      if (authStore.isAuthenticated) {
        axios.post('/api/user/notebook/sync', { items: list }).catch(() => {})
      }
      window.dispatchEvent(new CustomEvent('notebook-updated', { detail: { count: list.length } }))
      toast.success(`Đã lưu "${extractedWord}" vào Sổ từ vựng!`, 'Sổ từ vựng')
    } else {
      toast.info(`Từ "${extractedWord}" đã có sẵn trong Sổ tay.`)
    }
  } catch (_) {}
}

const handleSend = async () => {
  const query = inputQuery.value.trim()
  if (!query || isThinking.value) return

  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  messages.value.push({ sender: 'user', text: query, time: nowTime })
  inputQuery.value = ''
  saveHistory()
  scrollToBottom()

  isThinking.value = true
  try {
    const historySlice = messages.value.slice(-10, -1).map(m => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      text: m.text
    }))

    const res = await axios.post('/api/ai/chat', {
      message: query,
      session_id: activeSessionId.value,
      history: historySlice,
      page_context: {
        path: route.path,
        route_name: route.name ? String(route.name) : '',
        page_label: routePageTag.value,
        topic_id: route.params?.id || null
      },
      context: `Người dùng đang học ở trang ${route.path} (${contextSubtitle.value}). Hãy trả lời súc tích, thân thiện, dùng Markdown và ví dụ song ngữ Anh–Việt.`
    })

    const reply = res.data?.data?.reply || 'Mình đã tiếp nhận câu hỏi nhưng hiện chưa có phản hồi. Hãy thử lại nhé!'
    if (res.data?.data?.session_id) {
      activeSessionId.value = res.data.data.session_id
      fetchSessions()
    }
    messages.value.push({
      sender: 'bot',
      text: reply,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    })
  } catch (_) {
    messages.value.push({
      sender: 'bot',
      text: '⚠️ Máy chủ AI đang bận nhẹ, bạn vui lòng thử lại sau ít giây nhé!',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    })
  } finally {
    isThinking.value = false
    saveHistory()
    scrollToBottom()
  }
}

const formatMarkdown = (raw) => {
  if (!raw) return ''
  let html = String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // Markdown Tables -> Responsive HTML table
  html = html.replace(/((?:\|.+\|\r?\n)+)/g, (block) => {
    const lines = block.trim().split(/\r?\n/).filter(Boolean)
    if (lines.length < 2) return block
    const parseRow = (line) => line.split('|').slice(1, -1).map(c => c.trim())
    const headers = parseRow(lines[0])
    const isSep = /^[\s|:-]+$/.test(lines[1])
    const bodyRows = (isSep ? lines.slice(2) : lines.slice(1)).map(parseRow)
    return `<div class="table-responsive my-2"><table class="table table-sm table-bordered mb-0 fs-8 ai-md-table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${bodyRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  })

  return html
    .replace(/^### (.*$)/gm, '<h6 class="fw-bold text-teal mt-2 mb-1 fs-7">$1</h6>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="fw-bold">$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 rounded bg-body-secondary text-teal font-monospace fs-8">$1</code>')
    .replace(/^- (.*$)/gm, '<li class="ms-3 mb-0.5">$1</li>')
    .replace(/\n/g, '<br>')
}

const handleOpenAiEvent = (e) => {
  const customPrompt = e?.detail?.prompt
  isOpen.value = true
  hasUnreadHint.value = false
  if (customPrompt) {
    inputQuery.value = customPrompt
    nextTick(() => {
      if (!customPrompt.endsWith(': ')) handleSend()
      else inputFieldRef.value?.focus()
    })
  } else {
    nextTick(() => inputFieldRef.value?.focus())
  }
  scrollToBottom()
}

const handleDocumentClick = (e) => {
  if (showSnapMenu.value && !e.target.closest('.ai-snap-menu') && !e.target.closest('[title="Chọn nhanh vị trí neo"]')) {
    showSnapMenu.value = false
  }
}

onMounted(() => {
  loadWidgetPosition()
  loadHistory()
  nextTick(() => handleViewportResize())
  window.addEventListener('open-ai-chat', handleOpenAiEvent)
  window.addEventListener('resize', handleViewportResize, { passive: true })
  window.addEventListener('scroll', handleViewportScroll, { passive: true })
  window.visualViewport?.addEventListener('resize', handleViewportResize)
  document.addEventListener('click', handleDocumentClick)
})

onUnmounted(() => {
  window.removeEventListener('open-ai-chat', handleOpenAiEvent)
  window.removeEventListener('resize', handleViewportResize)
  window.removeEventListener('scroll', handleViewportScroll)
  window.visualViewport?.removeEventListener('resize', handleViewportResize)
  document.removeEventListener('click', handleDocumentClick)
  audioStore.stopSpeech()
})
</script>

<style scoped>
.ox-ai-widget {
  display: contents;
}

.ai-assistant-fab {
  position: fixed !important;
  z-index: 9999 !important;
  background: linear-gradient(135deg, #065f46 0%, #00b074 100%);
  cursor: grab;
  user-select: none;
  touch-action: none;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.ai-assistant-fab.is-dragging,
.ai-chat-window.is-dragging {
  cursor: grabbing !important;
  transition: none !important;
  opacity: 0.96;
}

.ai-assistant-fab:hover:not(.is-dragging) {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 14px 30px rgba(0, 176, 116, 0.35) !important;
}

.fab-icon-wrap {
  width: 34px;
  height: 34px;
}

.fab-ping-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #f59e0b;
  border: 2px solid #ffffff;
}

.ai-chat-window {
  position: fixed !important;
  z-index: 9999 !important;
  width: min(400px, calc(100vw - 24px));
  height: min(590px, calc(100dvh - 36px));
  padding: 0 !important;
  background: var(--ox-surface-1, #ffffff);
  border: 1px solid rgba(0, 176, 116, 0.28) !important;
  transition: width 0.22s ease, height 0.22s ease;
  box-sizing: border-box;
}

.ai-chat-expanded {
  width: min(640px, calc(100vw - 24px));
  height: min(740px, calc(100dvh - 36px));
}

.ai-chat-docked-left,
.ai-chat-docked-right {
  width: min(430px, calc(100vw - 24px));
  height: calc(100dvh - 24px) !important;
}

.ai-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  flex: 0 0 auto;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  position: relative;
  z-index: 3;
  user-select: none;
  touch-action: none;
}

.ai-header-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
}

.ai-header-avatar {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
}

.ai-header-titles {
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
}

.ai-header-title-row {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
}

.ai-header-title {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 1.25;
}

.ai-pro-badge {
  flex-shrink: 0;
  font-size: 8.5px;
  padding: 2px 6px;
  line-height: 1.1;
}

.ai-header-subtitle {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10.5px;
  line-height: 1.25;
}

.ai-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ai-header-pin-wrap {
  flex-shrink: 0;
}

.ai-header-icon-btn {
  width: 26px !important;
  height: 26px !important;
  min-width: 26px !important;
  min-height: 26px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  flex-shrink: 0 !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px !important;
  line-height: 1 !important;
}

.btn-glass-white {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.btn-glass-white:hover {
  background: rgba(255, 255, 255, 0.28);
  color: #ffffff;
}

.ai-snap-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: 215px;
  max-width: calc(100vw - 48px);
  background: var(--ox-surface-1, #ffffff);
  color: var(--ox-text-main, #1f2937);
  z-index: 10005;
}

.ai-snap-option {
  min-width: 0;
  overflow: hidden;
}

.ai-sessions-drawer {
  padding: 10px 12px;
  max-height: 170px;
  overflow-y: auto;
  overscroll-behavior: contain;
  flex: 0 0 auto;
  flex-shrink: 0;
  min-width: 0;
}

.ai-session-new-btn {
  padding: 3px 9px !important;
  font-size: 11px !important;
  line-height: 1.25 !important;
  border-radius: 999px !important;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
}

.ai-session-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.ai-session-title {
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai-session-del-btn {
  padding: 2px 5px !important;
  font-size: 12px !important;
  line-height: 1 !important;
  flex-shrink: 0;
}

.ai-mode-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  padding: 10px 12px;
  min-height: 46px;
  flex: 0 0 auto;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.ai-mode-pill {
  padding: 5px 10px !important;
  font-size: 11.5px !important;
  line-height: 1.25 !important;
  border-radius: 999px !important;
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ai-route-badge {
  margin-left: auto;
  font-size: 10.5px;
  padding: 4px 8px;
  white-space: nowrap;
  flex-shrink: 0;
}

.ai-chat-body {
  flex: 1 1 0%;
  min-height: 0;
  min-width: 0;
  padding: 12px 14px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
  gap: 12px;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 176, 116, 0.35) transparent;
}
.ai-chat-body::-webkit-scrollbar {
  width: 6px;
}
.ai-chat-body::-webkit-scrollbar-thumb {
  background: rgba(0, 176, 116, 0.35);
  border-radius: 999px;
}

.ai-msg-row {
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
}

.message-bubble {
  min-width: 0;
  max-width: 92%;
  padding: 10px 12px;
  overflow-wrap: anywhere;
  word-break: break-word;
  box-sizing: border-box;
}

.markdown-body {
  max-width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.markdown-body :deep(code) {
  white-space: break-spaces;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.markdown-body :deep(.table-responsive) {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.ai-msg-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  max-width: 100%;
  min-width: 0;
}

.ai-msg-actions-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.ai-msg-action-btn {
  padding: 3px 8px !important;
  font-size: 11px !important;
  line-height: 1.25 !important;
  border-radius: 999px !important;
  white-space: nowrap !important;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ai-msg-time {
  font-size: 10.5px;
  white-space: nowrap;
  flex-shrink: 0;
  margin-left: auto;
}

.ai-chips-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 9px 12px;
  flex: 0 0 auto;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.ai-chip-btn {
  padding: 4px 10px !important;
  font-size: 11.5px !important;
  line-height: 1.3 !important;
  font-weight: 500;
  border-radius: 999px !important;
  max-width: 100%;
  white-space: normal !important;
  overflow-wrap: anywhere;
  text-align: left;
}

.ai-chips-fade-enter-active,
.ai-chips-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ai-chips-fade-enter-from,
.ai-chips-fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

.ai-input-form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px;
  flex: 0 0 auto;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.ai-input-field {
  flex: 1 1 0%;
  min-width: 0;
  width: 100%;
}

.ai-send-btn {
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  min-height: 36px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  flex-shrink: 0 !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bot-bubble {
  background: #f8fafc;
  color: #1e293b;
  max-width: 92%;
}

.user-bubble {
  max-width: 86%;
}

.typing-dots span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #00b074;
  animation: aiBounce 1.1s infinite ease-in-out both;
}
.typing-dots span:nth-child(2) { animation-delay: 0.18s; }
.typing-dots span:nth-child(3) { animation-delay: 0.36s; }

@keyframes aiBounce {
  0%, 80%, 100% { transform: scale(0.5); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

.ai-pop-enter-active,
.ai-pop-leave-active {
  transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.ai-pop-enter-from,
.ai-pop-leave-to {
  opacity: 0;
  transform: scale(0.94) translateY(10px);
}
</style>

<style>
[data-bs-theme="dark"] .ox-ai-widget .ai-chat-window,
[data-bs-theme="dark"] .ox-ai-widget .ai-snap-menu {
  background: #142220 !important;
  color: #e6f2f0 !important;
  border-color: #28413c !important;
}

[data-bs-theme="dark"] .ox-ai-widget .bot-bubble {
  background: #1b2c29 !important;
  color: #eef7f5 !important;
  border-color: #2b443f !important;
}
</style>
