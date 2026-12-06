<template>
  <div
    class="toast-item-card position-relative rounded-4 p-3 shadow-lg overflow-hidden user-select-none"
    :class="[
      typeClass,
      { 'is-swiping': isSwiping }
    ]"
    :style="cardTransformStyle"
    @mouseenter="pauseTimer"
    @mouseleave="resumeTimer"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    role="alert"
  >
    <div class="d-flex align-items-start gap-2.5">
      <!-- Icon Circle -->
      <div class="toast-icon-circle rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
        <i :class="['bi', computedIcon, 'fs-5']"></i>
      </div>

      <!-- Content -->
      <div class="flex-grow-1 min-w-0 pt-0.5">
        <div class="d-flex align-items-center justify-content-between gap-1.5 mb-0.5 flex-wrap">
          <span class="fw-bold fs-7 tracking-tight toast-title text-truncate">
            {{ toast.title || defaultTitle }}
          </span>
          <span v-if="toast.xpAmount > 0" class="toast-xp-pop badge rounded-pill px-2 py-0.5 fw-black flex-shrink-0">
            +{{ toast.xpAmount }} XP
          </span>
        </div>

        <p class="mb-0 fs-8 lh-sm toast-message" style="word-break: break-word;">
          {{ toast.message }}
        </p>

        <!-- Optional Quick Action CTA -->
        <div v-if="toast.actionUrl" class="mt-2">
          <button
            type="button"
            @click.stop="handleAction"
            class="toast-action-btn btn btn-xs rounded-pill px-2.5 py-0.5 fw-bold fs-9 d-inline-flex align-items-center gap-1"
          >
            <span>{{ toast.actionLabel || 'Xem chi tiết' }}</span>
            <i class="bi bi-arrow-right"></i>
          </button>
        </div>
      </div>

      <!-- Close Button -->
      <button
        type="button"
        class="toast-close-btn btn btn-sm p-0 border-0 bg-transparent opacity-60 hover-opacity-100 flex-shrink-0"
        @click.stop="dismiss"
        aria-label="Đóng"
      >
        <i class="bi bi-x-lg fs-7"></i>
      </button>
    </div>

    <!-- Countdown Progress Bar (pauses on hover) -->
    <div class="toast-progress-track position-absolute bottom-0 start-0 w-100">
      <div
        class="toast-progress-bar h-100"
        :style="{ width: progressPercent + '%' }"
      ></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToastStore } from '@/stores/toastStore'

const props = defineProps({
  toast: {
    type: Object,
    required: true,
  },
})

const router = useRouter()
const toastStore = useToastStore()

const totalDuration = props.toast.duration || 4000
const remainingTime = ref(totalDuration)
const progressPercent = ref(100)
let timer = null
let lastTick = Date.now()
const isPaused = ref(false)

const touchStartX = ref(0)
const currentTranslateX = ref(0)
const isSwiping = ref(false)

const dismiss = () => {
  if (timer) clearInterval(timer)
  toastStore.removeToast(props.toast.id)
}

const handleAction = () => {
  const url = props.toast.actionUrl
  dismiss()
  if (url) {
    router.push(url).catch(() => {})
  }
}

const pauseTimer = () => { isPaused.value = true }
const resumeTimer = () => {
  isPaused.value = false
  lastTick = Date.now()
}

const handleTouchStart = (e) => {
  touchStartX.value = e.touches[0].clientX
  isSwiping.value = true
  pauseTimer()
}

const handleTouchMove = (e) => {
  if (!isSwiping.value) return
  const diff = e.touches[0].clientX - touchStartX.value
  if (diff > -20) currentTranslateX.value = diff
}

const handleTouchEnd = () => {
  isSwiping.value = false
  if (currentTranslateX.value > 85) {
    dismiss()
  } else {
    currentTranslateX.value = 0
    resumeTimer()
  }
}

const cardTransformStyle = computed(() => {
  if (currentTranslateX.value !== 0) {
    const opacity = Math.max(0.2, 1 - currentTranslateX.value / 240)
    return {
      transform: `translateX(${currentTranslateX.value}px)`,
      opacity,
      transition: isSwiping.value ? 'none' : 'transform 0.25s ease, opacity 0.25s ease',
    }
  }
  return {}
})

const typeClass = computed(() => `toast-type-${props.toast.type || 'info'}`)

const defaultTitle = computed(() => {
  switch (props.toast.type) {
    case 'xp': return 'Nhận điểm thưởng XP'
    case 'edit': return 'Đã cập nhật thay đổi'
    case 'success': return 'Thành công'
    case 'error': return 'Thông báo lỗi'
    case 'saved': return 'Đã lưu'
    case 'review': return 'Cần ôn tập'
    case 'mastered': return 'Đã ghi nhớ'
    case 'streak': return 'Chuỗi học tập'
    case 'warning': return 'Cảnh báo'
    default: return 'Thông báo'
  }
})

const computedIcon = computed(() => {
  if (props.toast.icon) return props.toast.icon
  switch (props.toast.type) {
    case 'xp': return 'bi-lightning-charge-fill'
    case 'edit': return 'bi-sliders2'
    case 'success': return 'bi-check2-circle'
    case 'error': return 'bi-exclamation-octagon-fill'
    case 'saved': return 'bi-bookmark-check-fill'
    case 'review': return 'bi-arrow-clockwise'
    case 'mastered': return 'bi-stars'
    case 'streak': return 'bi-fire'
    case 'warning': return 'bi-exclamation-triangle-fill'
    default: return 'bi-info-circle-fill'
  }
})

onMounted(() => {
  lastTick = Date.now()
  timer = setInterval(() => {
    if (isPaused.value) return
    const now = Date.now()
    const elapsed = now - lastTick
    lastTick = now
    remainingTime.value -= elapsed
    progressPercent.value = Math.max(0, (remainingTime.value / totalDuration) * 100)
    if (remainingTime.value <= 0) dismiss()
  }, 30)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.toast-item-card {
  pointer-events: auto;
  border-width: 1.5px;
  border-style: solid;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  min-width: 300px;
  max-width: 420px;
  background: rgba(255, 255, 255, 0.96);
  color: #0f172a;
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.24s ease;
  will-change: transform, opacity;
}

.toast-item-card:hover {
  transform: translateY(-2px);
}

.toast-icon-circle {
  width: 36px;
  height: 36px;
}

.toast-message {
  color: #334155;
}

.toast-close-btn {
  color: #64748b;
}

.toast-progress-track {
  height: 3.5px;
  background: rgba(15, 23, 42, 0.08);
}

.toast-xp-pop {
  background: linear-gradient(135deg, #f59e0b 0%, #eab308 100%);
  color: #1f1600;
  font-size: 11px;
  letter-spacing: 0.2px;
  animation: oxXpPop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4);
}

@keyframes oxXpPop {
  0% { transform: scale(0.5); opacity: 0; }
  70% { transform: scale(1.14); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

.toast-action-btn {
  background: rgba(0, 176, 116, 0.12);
  color: #047857;
  border: 1px solid rgba(0, 176, 116, 0.3);
}
.toast-action-btn:hover {
  background: #00b074;
  color: #ffffff;
}

/* XP Variant (Gold / Emerald) */
.toast-type-xp {
  border-color: rgba(245, 158, 11, 0.6) !important;
  box-shadow: 0 12px 28px -6px rgba(245, 158, 11, 0.28);
}
.toast-type-xp .toast-icon-circle { background: rgba(245, 158, 11, 0.16); color: #d97706; }
.toast-type-xp .toast-title { color: #b45309; }
.toast-type-xp .toast-progress-bar { background: linear-gradient(90deg, #f59e0b 0%, #10b981 100%); }

/* EDIT Variant (Cyan / Indigo) */
.toast-type-edit {
  border-color: rgba(6, 182, 212, 0.55) !important;
  box-shadow: 0 12px 28px -6px rgba(6, 182, 212, 0.24);
}
.toast-type-edit .toast-icon-circle { background: rgba(6, 182, 212, 0.15); color: #0891b2; }
.toast-type-edit .toast-title { color: #0e7490; }
.toast-type-edit .toast-progress-bar { background: linear-gradient(90deg, #06b6d4 0%, #6366f1 100%); }

/* SUCCESS */
.toast-type-success {
  border-color: rgba(16, 185, 129, 0.55) !important;
  box-shadow: 0 10px 25px -5px rgba(16, 185, 129, 0.24);
}
.toast-type-success .toast-icon-circle { background: rgba(16, 185, 129, 0.15); color: #10b981; }
.toast-type-success .toast-title { color: #059669; }
.toast-type-success .toast-progress-bar { background: linear-gradient(90deg, #10b981 0%, #34d399 100%); }

/* ERROR */
.toast-type-error {
  border-color: rgba(244, 63, 94, 0.55) !important;
  box-shadow: 0 10px 25px -5px rgba(244, 63, 94, 0.24);
}
.toast-type-error .toast-icon-circle { background: rgba(244, 63, 94, 0.15); color: #f43f5e; }
.toast-type-error .toast-title { color: #e11d48; }
.toast-type-error .toast-progress-bar { background: linear-gradient(90deg, #f43f5e 0%, #fb7185 100%); }

/* SAVED / INFO */
.toast-type-saved,
.toast-type-info {
  border-color: rgba(14, 165, 233, 0.5) !important;
  box-shadow: 0 10px 25px -5px rgba(14, 165, 233, 0.22);
}
.toast-type-saved .toast-icon-circle,
.toast-type-info .toast-icon-circle { background: rgba(14, 165, 233, 0.15); color: #0284c7; }
.toast-type-saved .toast-title,
.toast-type-info .toast-title { color: #0369a1; }
.toast-type-saved .toast-progress-bar,
.toast-type-info .toast-progress-bar { background: linear-gradient(90deg, #0ea5e9 0%, #38bdf8 100%); }

/* REVIEW / WARNING */
.toast-type-review,
.toast-type-warning {
  border-color: rgba(245, 158, 11, 0.5) !important;
  box-shadow: 0 10px 25px -5px rgba(245, 158, 11, 0.22);
}
.toast-type-review .toast-icon-circle,
.toast-type-warning .toast-icon-circle { background: rgba(245, 158, 11, 0.16); color: #d97706; }
.toast-type-review .toast-title,
.toast-type-warning .toast-title { color: #b45309; }
.toast-type-review .toast-progress-bar,
.toast-type-warning .toast-progress-bar { background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%); }

/* MASTERED / STREAK */
.toast-type-mastered,
.toast-type-streak {
  border-color: rgba(16, 185, 129, 0.55) !important;
  box-shadow: 0 10px 25px -5px rgba(16, 185, 129, 0.25);
}
.toast-type-mastered .toast-icon-circle,
.toast-type-streak .toast-icon-circle { background: rgba(16, 185, 129, 0.16); color: #059669; }
.toast-type-mastered .toast-title,
.toast-type-streak .toast-title { color: #047857; }
.toast-type-mastered .toast-progress-bar,
.toast-type-streak .toast-progress-bar { background: linear-gradient(90deg, #00b074 0%, #34d399 100%); }
</style>

<!-- Unscoped Dark Mode styling for WCAG AA >= 4.5:1 contrast -->
<style>
[data-bs-theme="dark"] .toast-item-card {
  background: rgba(12, 30, 26, 0.95) !important;
  color: #f1f5f9 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52) !important;
}

[data-bs-theme="dark"] .toast-item-card .toast-message {
  color: #d4e8e2 !important;
}

[data-bs-theme="dark"] .toast-item-card .toast-close-btn {
  color: #94b8b0 !important;
}

[data-bs-theme="dark"] .toast-item-card .toast-progress-track {
  background: rgba(255, 255, 255, 0.1) !important;
}

[data-bs-theme="dark"] .toast-item-card.toast-type-xp .toast-title { color: #fbbf24 !important; }
[data-bs-theme="dark"] .toast-item-card.toast-type-edit .toast-title { color: #22d3ee !important; }
[data-bs-theme="dark"] .toast-item-card.toast-type-success .toast-title,
[data-bs-theme="dark"] .toast-item-card.toast-type-mastered .toast-title,
[data-bs-theme="dark"] .toast-item-card.toast-type-streak .toast-title { color: #34d399 !important; }
[data-bs-theme="dark"] .toast-item-card.toast-type-error .toast-title { color: #fb7185 !important; }
[data-bs-theme="dark"] .toast-item-card.toast-type-saved .toast-title,
[data-bs-theme="dark"] .toast-item-card.toast-type-info .toast-title { color: #38bdf8 !important; }
[data-bs-theme="dark"] .toast-item-card.toast-type-review .toast-title,
[data-bs-theme="dark"] .toast-item-card.toast-type-warning .toast-title { color: #fbbf24 !important; }

[data-bs-theme="dark"] .toast-item-card .toast-action-btn {
  background: rgba(52, 211, 153, 0.16) !important;
  color: #6ee7b7 !important;
  border-color: rgba(52, 211, 153, 0.36) !important;
}

[data-bs-theme="dark"] .toast-item-card .toast-action-btn:hover {
  background: #00b074 !important;
  color: #ffffff !important;
}
</style>
