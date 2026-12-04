<template>
  <div class="writing-canvas-studio rounded-4 border bg-card-custom shadow-sm overflow-hidden">
    <!-- 1. TOP STUDIO TOOLBAR (Ergonomic on PC & Mobile, >=44px touch targets on mobile) -->
    <div class="px-3 py-2.5 border-bottom bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-2">
      <!-- Left: Ink Colors & Pen Width -->
      <div class="d-flex align-items-center gap-2.5 flex-wrap">
        <div class="d-flex align-items-center gap-1.5" role="group" aria-label="Màu mực">
          <button
            v-for="ink in inkPalette"
            :key="ink.id"
            type="button"
            @click="selectInkColor(ink.color)"
            class="ink-swatch-btn rounded-circle border-0 position-relative"
            :class="{ 'is-active': activeColor === ink.color }"
            :style="{ backgroundColor: ink.color }"
            :title="ink.label"
          >
            <i v-if="activeColor === ink.color" class="bi bi-check2 text-white fs-9"></i>
          </button>
        </div>

        <div class="vr d-none d-sm-block my-1"></div>

        <!-- Pen Size -->
        <div class="btn-group btn-group-sm rounded-pill bg-card-custom border p-0.5" role="group" aria-label="Độ dày nét bút">
          <button
            v-for="w in penWidths"
            :key="w.size"
            type="button"
            @click="selectPenWidth(w.size)"
            class="btn btn-sm rounded-pill px-2.5 py-1 fs-9 fw-bold border-0"
            :class="activeWidth === w.size ? 'btn-teal text-white' : 'text-secondary'"
          >
            {{ w.label }}
          </button>
        </div>
      </div>

      <!-- Right: Guide Toggle, Stroke Demo, Undo, Clear -->
      <div class="d-flex align-items-center gap-1.5 flex-wrap ms-auto">
        <button
          type="button"
          @click="toggleGuide"
          class="btn btn-sm rounded-pill px-2.5 py-1.5 fs-8 fw-semibold d-inline-flex align-items-center gap-1 studio-tool-btn"
          :class="showGhostGuide ? 'btn-teal-soft text-teal border border-teal-subtle' : 'btn-light border text-secondary'"
          title="Ẩn/hiện chữ mẫu mờ trên dòng kẻ"
        >
          <i class="bi" :class="showGhostGuide ? 'bi-eye-fill' : 'bi-eye-slash'"></i>
          <span>Mẫu nét</span>
        </button>

        <button
          type="button"
          @click="triggerStrokeDemo"
          class="btn btn-sm btn-light border rounded-pill px-2.5 py-1.5 fs-8 fw-semibold text-secondary d-inline-flex align-items-center gap-1 studio-tool-btn"
          title="Xem mô phỏng hướng viết"
        >
          <i class="bi bi-magic text-teal"></i>
          <span class="d-none d-sm-inline">Hướng nét</span>
        </button>

        <button
          type="button"
          @click="undoLastStroke"
          :disabled="!canUndo"
          class="btn btn-sm btn-light border rounded-pill px-2.5 py-1.5 fs-8 fw-semibold text-dark-emphasis d-inline-flex align-items-center gap-1 studio-tool-btn"
          title="Hoàn tác nét vừa viết (Ctrl+Z)"
        >
          <i class="bi bi-arrow-counterclockwise"></i>
          <span>Hoàn tác</span>
        </button>

        <button
          type="button"
          @click="clearCanvas"
          :disabled="!canUndo"
          class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1.5 fs-8 fw-semibold d-inline-flex align-items-center gap-1 studio-tool-btn"
          title="Xóa toàn bộ nét vẽ"
        >
          <i class="bi bi-eraser-fill"></i>
          <span>Xóa</span>
        </button>
      </div>
    </div>

    <!-- 2. DUAL-LAYER HIDPI CANVAS VIEWPORT (Zero Vue reactivity on pointermove + touch-action: none) -->
    <div ref="viewportRef" class="canvas-stage-wrapper position-relative w-100">
      <!-- Static Background & Ghost Calligraphy Guide Layer -->
      <canvas ref="guideCanvasRef" class="canvas-layer guide-layer"></canvas>

      <!-- Animated SVG Stroke Direction Overlay (Optional Non-Interactive Demo) -->
      <Transition name="fade">
        <div
          v-if="isShowingDemo"
          class="stroke-demo-overlay position-absolute inset-0 d-flex align-items-center justify-content-center pointer-events-none"
        >
          <svg class="w-100 h-100" :viewBox="`0 0 ${stageWidth || 800} ${stageHeight || 260}`">
            <text
              x="50%"
              y="58%"
              text-anchor="middle"
              dominant-baseline="middle"
              class="stroke-demo-svg-text"
              :style="{ fontSize: `${computedFontPx}px` }"
            >
              {{ targetText }}
            </text>
          </svg>
        </div>
      </Transition>

      <!-- Interactive Hardware-Accelerated Ink Layer -->
      <canvas
        ref="inkCanvasRef"
        class="canvas-layer ink-layer"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      ></canvas>

      <!-- Subtle Corner Metrics Pill -->
      <div class="position-absolute bottom-0 start-0 m-2.5 px-2.5 py-1 rounded-pill bg-body-tertiary border fs-9 text-muted pointer-events-none opacity-85 d-flex align-items-center gap-2">
        <span><i class="bi bi-vector-pen text-teal me-1"></i>{{ strokeCount }} nét</span>
        <span v-if="liveMatchScore !== null" class="fw-bold" :class="liveMatchScore >= 70 ? 'text-success' : 'text-warning-emphasis'">
          • Độ khớp mẫu: {{ liveMatchScore }}%
        </span>
      </div>

      <div v-if="!canUndo && !isShowingDemo" class="position-absolute bottom-0 end-0 m-2.5 px-2.5 py-1 rounded-pill bg-body-tertiary border fs-9 text-muted pointer-events-none d-none d-sm-inline-flex align-items-center gap-1">
        <i class="bi bi-hand-index-thumb text-teal"></i>
        <span>Dùng chuột, ngón tay hoặc bút cảm ứng viết theo dòng kẻ chuẩn</span>
      </div>
    </div>

    <!-- 3. BOTTOM EVALUATION & NAVIGATION FOOTER -->
    <div class="px-3 py-2.5 border-top bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2">
        <button
          type="button"
          @click="$emit('prev-item')"
          :disabled="!hasPrev"
          class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-semibold fs-8 studio-tool-btn"
        >
          <i class="bi bi-chevron-left me-1"></i> Từ trước
        </button>
        <button
          type="button"
          @click="$emit('speak-target')"
          class="btn btn-sm btn-light border rounded-pill px-3 py-1.5 fw-bold fs-8 text-teal studio-tool-btn"
          title="Nghe phát âm mẫu"
        >
          <i class="bi bi-volume-up-fill me-1"></i> Nghe mẫu
        </button>
      </div>

      <div class="d-flex align-items-center gap-2 ms-auto">
        <button
          type="button"
          @click="evaluateAndComplete"
          :disabled="!canUndo"
          class="btn btn-sm btn-teal text-white rounded-pill px-3.5 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs studio-tool-btn"
        >
          <i class="bi bi-check2-circle"></i>
          <span>Chấm nét & Lưu</span>
        </button>

        <button
          type="button"
          @click="$emit('next-item')"
          :disabled="!hasNext"
          class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 studio-tool-btn"
        >
          Từ tiếp <i class="bi bi-chevron-right ms-1"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/authStore'

const props = defineProps({
  targetText: {
    type: String,
    default: 'resilient'
  },
  hasPrev: {
    type: Boolean,
    default: false
  },
  hasNext: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['stroke-evaluated', 'prev-item', 'next-item', 'speak-target'])

const authStore = useAuthStore()

const viewportRef = ref(null)
const guideCanvasRef = ref(null)
const inkCanvasRef = ref(null)

// Lightweight UI-only refs (NEVER mutated inside pointermove!)
const activeColor = ref('#00b074')
const activeWidth = ref(5)
const showGhostGuide = ref(true)
const isShowingDemo = ref(false)
const strokeCount = ref(0)
const canUndo = ref(false)
const liveMatchScore = ref(null)
const stageWidth = ref(800)
const stageHeight = ref(250)

const inkPalette = [
  { id: 'teal', color: '#00b074', label: 'Xanh Ngọc Oxford' },
  { id: 'royal', color: '#2563eb', label: 'Xanh Hoàng Gia' },
  { id: 'slate', color: '#0f172a', label: 'Mực Đen Truyền Thống' },
  { id: 'rose', color: '#e11d48', label: 'Đỏ Chấm Bài' }
]

const penWidths = [
  { size: 3.5, label: 'Mảnh' },
  { size: 5.5, label: 'Chuẩn' },
  { size: 8, label: 'Đậm' }
]

// Non-reactive high-frequency drawing structures (Zero Vue overhead during strokes)
let strokes = []
let currentPoints = []
let renderedPointIdx = 0
let isDrawing = false
let activePointerId = null
let rafId = null
let resizeObserver = null
let demoTimer = null
let dpr = 1

const computedFontPx = computed(() => {
  const len = Math.max(1, (props.targetText || '').length)
  const w = stageWidth.value || 720
  const maxByWidth = Math.floor((w * 0.82) / (len * 0.58))
  return Math.max(36, Math.min(96, maxByWidth))
})

const setupCanvasDimensions = () => {
  const wrap = viewportRef.value
  const gCanvas = guideCanvasRef.value
  const iCanvas = inkCanvasRef.value
  if (!wrap || !gCanvas || !iCanvas) return

  const rect = wrap.getBoundingClientRect()
  const cssW = Math.max(280, Math.floor(rect.width))
  const cssH = window.innerWidth < 576 ? 220 : 260
  dpr = Math.min(window.devicePixelRatio || 1, 3)

  stageWidth.value = cssW
  stageHeight.value = cssH

  ;[gCanvas, iCanvas].forEach((canvas) => {
    canvas.width = Math.round(cssW * dpr)
    canvas.height = Math.round(cssH * dpr)
    canvas.style.width = `${cssW}px`
    canvas.style.height = `${cssH}px`
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  })

  drawGuideLayer()
  redrawAllStrokes()
}

const drawGuideLayer = () => {
  const gCanvas = guideCanvasRef.value
  if (!gCanvas) return
  const ctx = gCanvas.getContext('2d')
  const w = stageWidth.value
  const h = stageHeight.value
  const isDark = authStore.themeMode === 'dark'

  ctx.clearRect(0, 0, w, h)

  // Paper background
  ctx.fillStyle = isDark ? '#0f172a' : '#fcfdfd'
  ctx.fillRect(0, 0, w, h)

  // 4-Line English Calligraphy Grid (Ascender, Midline, Baseline, Descender)
  const ascenderY = Math.round(h * 0.22)
  const midlineY = Math.round(h * 0.44)
  const baselineY = Math.round(h * 0.72)
  const descenderY = Math.round(h * 0.88)

  // Ascender & Descender subtle lines
  ctx.save()
  ctx.lineWidth = 1
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.35)'
  ctx.beginPath()
  ctx.moveTo(16, ascenderY)
  ctx.lineTo(w - 16, ascenderY)
  ctx.moveTo(16, descenderY)
  ctx.lineTo(w - 16, descenderY)
  ctx.stroke()

  // Dashed x-height midline
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.25)' : 'rgba(0, 176, 116, 0.35)'
  ctx.beginPath()
  ctx.moveTo(16, midlineY)
  ctx.lineTo(w - 16, midlineY)
  ctx.stroke()

  // Solid primary baseline
  ctx.setLineDash([])
  ctx.lineWidth = 1.5
  ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.45)' : 'rgba(0, 176, 116, 0.55)'
  ctx.beginPath()
  ctx.moveTo(16, baselineY)
  ctx.lineTo(w - 16, baselineY)
  ctx.stroke()
  ctx.restore()

  // Ghost Reference Text on Baseline
  if (showGhostGuide.value && props.targetText) {
    ctx.save()
    const fontPx = computedFontPx.value
    ctx.font = `600 ${fontPx}px "Inter", "Segoe UI", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(100, 116, 139, 0.19)'
    ctx.fillText(props.targetText, w / 2, baselineY - 2)

    // Subtle crisp outline guide
    ctx.lineWidth = 1
    ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.16)' : 'rgba(13, 148, 136, 0.18)'
    ctx.strokeText(props.targetText, w / 2, baselineY - 2)
    ctx.restore()
  }
}

const getPointFromEvent = (e) => {
  const canvas = inkCanvasRef.value
  const rect = canvas.getBoundingClientRect()
  const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.65
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    p: pressure
  }
}

const drawSmoothStrokeOnContext = (ctx, stroke) => {
  const pts = stroke.points
  if (!pts || pts.length === 0) return

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = stroke.color
  ctx.fillStyle = stroke.color
  ctx.lineWidth = stroke.width

  if (pts.length === 1) {
    ctx.beginPath()
    ctx.arc(pts[0].x, pts[0].y, stroke.width / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  }

  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5
    const midY = (pts[i].y + pts[i + 1].y) * 0.5
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY)
  }
  const last = pts[pts.length - 1]
  ctx.lineTo(last.x, last.y)
  ctx.stroke()
  ctx.restore()
}

const scheduleIncrementalRender = () => {
  if (rafId !== null) return
  rafId = window.requestAnimationFrame(() => {
    rafId = null
    const iCanvas = inkCanvasRef.value
    if (!iCanvas || !currentPoints.length) return
    const ctx = iCanvas.getContext('2d')

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = activeColor.value
    ctx.fillStyle = activeColor.value
    ctx.lineWidth = activeWidth.value

    if (currentPoints.length === 1 && renderedPointIdx === 0) {
      ctx.beginPath()
      ctx.arc(currentPoints[0].x, currentPoints[0].y, activeWidth.value / 2, 0, Math.PI * 2)
      ctx.fill()
      renderedPointIdx = 1
      ctx.restore()
      return
    }

    const startIdx = Math.max(1, renderedPointIdx)
    for (let i = startIdx; i < currentPoints.length; i++) {
      const prev = currentPoints[i - 1]
      const curr = currentPoints[i]
      const prevMid = i >= 2
        ? { x: (currentPoints[i - 2].x + prev.x) * 0.5, y: (currentPoints[i - 2].y + prev.y) * 0.5 }
        : prev
      const nextMid = { x: (prev.x + curr.x) * 0.5, y: (prev.y + curr.y) * 0.5 }

      ctx.beginPath()
      ctx.moveTo(prevMid.x, prevMid.y)
      ctx.quadraticCurveTo(prev.x, prev.y, nextMid.x, nextMid.y)
      ctx.stroke()
    }

    renderedPointIdx = currentPoints.length
    ctx.restore()
  })
}

const redrawAllStrokes = () => {
  const iCanvas = inkCanvasRef.value
  if (!iCanvas) return
  const ctx = iCanvas.getContext('2d')
  ctx.clearRect(0, 0, stageWidth.value, stageHeight.value)
  for (let i = 0; i < strokes.length; i++) {
    drawSmoothStrokeOnContext(ctx, strokes[i])
  }
}

const onPointerDown = (e) => {
  if (e.button !== undefined && e.button !== 0) return
  e.preventDefault()
  const canvas = inkCanvasRef.value
  if (canvas && canvas.setPointerCapture) {
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch (_) {}
  }

  isShowingDemo.value = false
  isDrawing = true
  activePointerId = e.pointerId
  currentPoints = [getPointFromEvent(e)]
  renderedPointIdx = 0
  scheduleIncrementalRender()
}

const onPointerMove = (e) => {
  if (!isDrawing || e.pointerId !== activePointerId) return
  e.preventDefault()

  // Coalesced events support for ultra-smooth 120Hz stylus/touch lines
  const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e]
  for (let i = 0; i < events.length; i++) {
    const pt = getPointFromEvent(events[i])
    const last = currentPoints[currentPoints.length - 1]
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
      currentPoints.push(pt)
    }
  }
  scheduleIncrementalRender()
}

const onPointerUp = (e) => {
  if (!isDrawing || e.pointerId !== activePointerId) return
  isDrawing = false
  activePointerId = null

  if (rafId !== null) {
    window.cancelAnimationFrame(rafId)
    rafId = null
  }

  if (currentPoints.length > 0) {
    strokes.push({
      color: activeColor.value,
      width: activeWidth.value,
      points: currentPoints
    })
    currentPoints = []
    redrawAllStrokes()
    strokeCount.value = strokes.length
    canUndo.value = strokes.length > 0
    liveMatchScore.value = computeTemplateOverlapScore()
  }
}

// Fast offscreen template pixel overlap comparison (runs ONLY once on pointerup / evaluate, 160x60 low-res mask < 0.8ms)
const computeTemplateOverlapScore = () => {
  if (strokes.length === 0 || !props.targetText) return 0
  const maskW = 240
  const maskH = 80
  const scaleX = maskW / Math.max(1, stageWidth.value)
  const scaleY = maskH / Math.max(1, stageHeight.value)

  const offTarget = document.createElement('canvas')
  offTarget.width = maskW
  offTarget.height = maskH
  const tCtx = offTarget.getContext('2d')

  const baselineY = Math.round(stageHeight.value * 0.72) * scaleY
  const fontPx = computedFontPx.value * scaleX
  tCtx.font = `700 ${fontPx}px "Inter", "Segoe UI", system-ui, sans-serif`
  tCtx.textAlign = 'center'
  tCtx.textBaseline = 'alphabetic'
  tCtx.lineWidth = Math.max(4, 9 * scaleX)
  tCtx.strokeStyle = '#000'
  tCtx.fillStyle = '#000'
  tCtx.strokeText(props.targetText, maskW / 2, baselineY)
  tCtx.fillText(props.targetText, maskW / 2, baselineY)

  const offUser = document.createElement('canvas')
  offUser.width = maskW
  offUser.height = maskH
  const uCtx = offUser.getContext('2d')
  uCtx.lineCap = 'round'
  uCtx.lineJoin = 'round'
  uCtx.strokeStyle = '#000'

  for (let s = 0; s < strokes.length; s++) {
    const pts = strokes[s].points
    if (!pts.length) continue
    uCtx.lineWidth = Math.max(4, strokes[s].width * scaleX * 1.6)
    uCtx.beginPath()
    uCtx.moveTo(pts[0].x * scaleX, pts[0].y * scaleY)
    for (let i = 1; i < pts.length; i++) {
      uCtx.lineTo(pts[i].x * scaleX, pts[i].y * scaleY)
    }
    uCtx.stroke()
  }

  const tData = tCtx.getImageData(0, 0, maskW, maskH).data
  const uData = uCtx.getImageData(0, 0, maskW, maskH).data

  let targetPixels = 0
  let overlapPixels = 0
  let userPixels = 0

  for (let i = 3; i < tData.length; i += 4) {
    const tOn = tData[i] > 32
    const uOn = uData[i] > 32
    if (tOn) targetPixels++
    if (uOn) userPixels++
    if (tOn && uOn) overlapPixels++
  }

  if (targetPixels === 0 || userPixels === 0) return 0
  const recall = overlapPixels / targetPixels
  const precision = overlapPixels / userPixels
  const f1 = (recall + precision) > 0 ? (2 * recall * precision) / (recall + precision) : 0
  // Friendly pedagogical curve so legible handwriting scores 75% - 99%
  const friendlyScore = Math.min(99, Math.round(Math.pow(f1, 0.58) * 112))
  return Math.max(25, friendlyScore)
}

const undoLastStroke = () => {
  if (strokes.length === 0) return
  strokes.pop()
  strokeCount.value = strokes.length
  canUndo.value = strokes.length > 0
  redrawAllStrokes()
  liveMatchScore.value = strokes.length > 0 ? computeTemplateOverlapScore() : null
}

const clearCanvas = () => {
  strokes = []
  currentPoints = []
  strokeCount.value = 0
  canUndo.value = false
  liveMatchScore.value = null
  redrawAllStrokes()
}

const toggleGuide = () => {
  showGhostGuide.value = !showGhostGuide.value
  drawGuideLayer()
}

const triggerStrokeDemo = () => {
  isShowingDemo.value = false
  if (demoTimer) clearTimeout(demoTimer)
  setTimeout(() => {
    isShowingDemo.value = true
    demoTimer = setTimeout(() => {
      isShowingDemo.value = false
    }, 2600)
  }, 30)
}

const selectInkColor = (color) => {
  activeColor.value = color
}

const selectPenWidth = (size) => {
  activeWidth.value = size
}

const evaluateAndComplete = () => {
  const score = liveMatchScore.value ?? computeTemplateOverlapScore()
  liveMatchScore.value = score
  emit('stroke-evaluated', {
    score,
    strokeCount: strokeCount.value,
    targetText: props.targetText
  })
}

const handleKeyShortcut = (e) => {
  const tag = e.target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea') return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    undoLastStroke()
  }
}

watch(
  () => props.targetText,
  () => {
    clearCanvas()
    drawGuideLayer()
  }
)

watch(
  () => authStore.themeMode,
  () => {
    if (authStore.themeMode === 'dark' && activeColor.value === '#0f172a') {
      activeColor.value = '#5eead4'
    } else if (authStore.themeMode !== 'dark' && activeColor.value === '#5eead4') {
      activeColor.value = '#00b074'
    }
    drawGuideLayer()
  }
)

onMounted(() => {
  if (authStore.themeMode === 'dark' && activeColor.value === '#0f172a') {
    activeColor.value = '#5eead4'
  }
  setupCanvasDimensions()
  if (typeof ResizeObserver !== 'undefined' && viewportRef.value) {
    resizeObserver = new ResizeObserver(() => {
      setupCanvasDimensions()
    })
    resizeObserver.observe(viewportRef.value)
  }
  window.addEventListener('keydown', handleKeyShortcut)
})

onUnmounted(() => {
  if (rafId !== null) window.cancelAnimationFrame(rafId)
  if (demoTimer) clearTimeout(demoTimer)
  if (resizeObserver) resizeObserver.disconnect()
  window.removeEventListener('keydown', handleKeyShortcut)
})

defineExpose({
  clearCanvas,
  undoLastStroke
})
</script>

<style scoped>
.canvas-stage-wrapper {
  height: 260px;
  user-select: none;
  -webkit-user-select: none;
}

@media (max-width: 575.98px) {
  .canvas-stage-wrapper {
    height: 220px;
  }
}

.canvas-layer {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
}

.guide-layer {
  z-index: 1;
  pointer-events: none;
}

.ink-layer {
  z-index: 3;
  cursor: crosshair;
  touch-action: none;
  -ms-touch-action: none;
}

.stroke-demo-overlay {
  z-index: 2;
  inset: 0;
}

.stroke-demo-svg-text {
  font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
  font-weight: 700;
  fill: none;
  stroke: #00b074;
  stroke-width: 2.2px;
  stroke-dasharray: 650;
  stroke-dashoffset: 650;
  animation: drawTextStroke 2.3s cubic-bezier(0.35, 0, 0.25, 1) forwards;
}

@keyframes drawTextStroke {
  0% {
    stroke-dashoffset: 650;
    fill: rgba(0, 176, 116, 0);
  }
  75% {
    stroke-dashoffset: 0;
    fill: rgba(0, 176, 116, 0.14);
  }
  100% {
    stroke-dashoffset: 0;
    fill: rgba(0, 176, 116, 0.22);
  }
}

.ink-swatch-btn {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
  cursor: pointer;
}

.ink-swatch-btn.is-active {
  transform: scale(1.14);
  box-shadow: 0 0 0 3px rgba(0, 176, 116, 0.28);
}

.btn-teal-soft {
  background-color: rgba(0, 176, 116, 0.12);
}

.btn-outline-teal {
  border: 1px solid var(--primary-teal, #00b074);
  color: var(--primary-teal, #00b074);
}

.btn-outline-teal:hover:not(:disabled) {
  background-color: var(--primary-teal, #00b074);
  color: #ffffff;
}

@media (max-width: 767.98px) {
  .studio-tool-btn {
    min-height: 44px;
  }
  .ink-swatch-btn {
    width: 34px;
    height: 34px;
  }
}
</style>
