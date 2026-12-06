<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="ox-history-detail-modal ox-hdm-backdrop d-flex align-items-center justify-content-center p-2 p-md-4"
      @click.self="$emit('close')"
    >
      <div class="ox-hdm-dialog rounded-4 shadow-2xl border d-flex flex-column overflow-hidden w-100" style="max-width: 880px; max-height: min(90dvh, 860px);">
        <!-- Loading State -->
        <div v-if="loading" class="p-5 text-center">
          <div class="spinner-border text-teal mb-2"></div>
          <div class="text-muted fs-7">Đang tải chi tiết bài học...</div>
        </div>

        <template v-else-if="item">
          <!-- Modal Header -->
          <div class="ox-hdm-header px-3.5 px-md-4 py-3 border-bottom d-flex align-items-start justify-content-between gap-3 flex-shrink-0">
            <div class="min-w-0">
              <div class="d-flex align-items-center flex-wrap gap-1.5 mb-1.5">
                <span class="badge rounded-pill px-2.5 py-1 fw-bold fs-9" :class="moduleBadgeClass(item.module_type)">
                  <i :class="['bi', moduleIcon(item.module_type), 'me-1']"></i>
                  {{ item.module_label || moduleLabel(item.module_type) }}
                </span>
                <span class="badge rounded-pill px-2.5 py-1 fw-bold fs-9" :class="statusBadgeClass(item.status)">
                  {{ statusLabel(item.status) }}
                </span>
                <span v-if="item.xp_earned > 0" class="badge ox-hdm-xp-badge rounded-pill px-2.5 py-1 fw-black fs-9">
                  +{{ item.xp_earned }} XP
                </span>
              </div>
              <h5 class="fw-black mb-0.5 ox-hdm-title ox-text-break">{{ item.title }}</h5>
              <div class="text-muted fs-8 d-flex align-items-center flex-wrap gap-2">
                <span v-if="item.subtitle">{{ item.subtitle }}</span>
                <span>•</span>
                <span><i class="bi bi-clock me-1"></i>{{ item.formatted_date }}</span>
                <span v-if="item.duration_seconds > 0">• {{ formatDuration(item.duration_seconds) }}</span>
              </div>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="btn btn-sm btn-outline-secondary rounded-circle flex-shrink-0"
              style="width: 34px; height: 34px;"
              aria-label="Đóng"
            >
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- Top Metric Strip -->
          <div class="ox-hdm-metrics px-3.5 px-md-4 py-2.5 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2 flex-shrink-0">
            <div class="d-flex align-items-center flex-wrap gap-3 fs-8">
              <div>
                <span class="text-muted">Kết quả:</span>
                <strong class="ms-1 text-teal">{{ item.correct_count }} / {{ Math.max(1, item.total_items) }}</strong>
              </div>
              <div>
                <span class="text-muted">Độ chính xác:</span>
                <strong class="ms-1" :class="item.accuracy_percent >= 80 ? 'text-success' : 'text-warning'">
                  {{ Math.round(item.accuracy_percent || 0) }}%
                </strong>
              </div>
              <div>
                <span class="text-muted">Điểm số:</span>
                <strong class="ms-1">{{ item.score }}{{ item.max_score ? ` / ${item.max_score}` : '' }}</strong>
              </div>
            </div>

            <button
              v-if="item.action_url && !isAdminPreview"
              type="button"
              @click="openRetry"
              class="btn btn-xs btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
            >
              <i class="bi bi-arrow-repeat me-1"></i>Làm lại / Mở bài này
            </button>
          </div>

          <!-- Scrollable Detail Body -->
          <div class="ox-hdm-body p-3.5 p-md-4 overflow-y-auto flex-grow-1 min-h-0 ox-thin-scroll" style="overscroll-behavior: contain;">
            <!-- ==================== 1. FLASHCARD 3D DETAIL ==================== -->
            <template v-if="item.module_type === 'flashcard_3d'">
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                <h6 class="fw-black text-teal mb-0">
                  <i class="bi bi-layers-fill me-1.5"></i>Danh sách từ vựng đã học trong phiên ({{ cardsList.length }} từ)
                </h6>
              </div>

              <div v-if="cardsList.length > 0" class="table-responsive rounded-3 border">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light fs-8 text-uppercase">
                    <tr>
                      <th class="col-stt text-center">#</th>
                      <th>Từ vựng &amp; IPA</th>
                      <th>Nghĩa tiếng Việt</th>
                      <th>Ví dụ</th>
                      <th class="text-center text-nowrap">Trạng thái</th>
                      <th class="text-center text-nowrap">Phát âm</th>
                    </tr>
                  </thead>
                  <tbody class="fs-8">
                    <tr v-for="(c, idx) in cardsList" :key="c.id || idx">
                      <td class="col-stt text-center fw-bold text-muted">{{ idx + 1 }}</td>
                      <td>
                        <div class="fw-black text-teal fs-7">{{ c.word }}</div>
                        <div v-if="c.ipa" class="text-muted font-monospace" style="font-size: 11px;">{{ c.ipa }}</div>
                      </td>
                      <td class="fw-semibold text-success">{{ c.meaning || '—' }}</td>
                      <td class="fst-italic text-muted">{{ c.example || '—' }}</td>
                      <td class="text-center text-nowrap">
                        <span
                          class="badge rounded-pill px-2.5 py-1 fw-bold"
                          :class="['remembered', 'mastered'].includes(c.status) ? 'bg-success text-white' : 'bg-warning text-dark'"
                        >
                          {{ ['remembered', 'mastered'].includes(c.status) ? '✔ Đã nhớ' : '↻ Cần ôn' }}
                        </span>
                      </td>
                      <td class="text-center text-nowrap">
                        <button
                          type="button"
                          @click="speech.speak(c.word)"
                          class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 ox-nowrap-btn"
                          title="Nghe phát âm chuẩn"
                        >
                          <i class="bi bi-volume-up-fill me-1"></i>Nghe
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="text-center py-4 text-muted fs-8">
                Phiên học thẻ 3D đã lưu trạng thái tổng hợp ({{ item.correct_count }}/{{ item.total_items }} thẻ đã nhớ).
              </div>
            </template>

            <!-- ==================== 2. DICTATION DETAIL ==================== -->
            <template v-else-if="item.module_type === 'dictation'">
              <h6 class="fw-black text-teal mb-3">
                <i class="bi bi-headphones me-1.5"></i>So sánh chi tiết bài Nghe chép chính tả
              </h6>

              <div class="d-flex flex-column gap-3">
                <div
                  v-for="(dItem, dIdx) in dictationItems"
                  :key="dItem.id || dIdx"
                  class="ox-hdm-card p-3.5 rounded-4 border"
                >
                  <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2.5">
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                      <span class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-9">Câu #{{ dIdx + 1 }}</span>
                      <span class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2 py-0.5 fs-9">
                        Nghe lại: {{ dItem.listen_count || 1 }} lần
                      </span>
                      <span class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2 py-0.5 fs-9">
                        Tốc độ: {{ dItem.playback_rate || 1.0 }}x
                      </span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                      <span class="badge rounded-pill px-2.5 py-1 fs-9" :class="(dItem.accuracy ?? item.accuracy_percent) >= 80 ? 'bg-success text-white' : 'bg-warning text-dark'">
                        Chính xác {{ Math.round(dItem.accuracy ?? item.accuracy_percent) }}%
                      </span>
                      <button
                        v-if="dItem.expected_text"
                        type="button"
                        @click="speech.speak(dItem.expected_text)"
                        class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fs-9 ox-nowrap-btn"
                      >
                        <i class="bi bi-volume-up-fill me-1"></i>Nghe mẫu
                      </button>
                    </div>
                  </div>

                  <!-- Word-by-word Diff Highlight -->
                  <div v-if="dItem.word_diff && dItem.word_diff.length" class="mb-2.5">
                    <div class="fs-9 fw-bold text-uppercase text-muted mb-1">Đối chiếu từng từ (Xanh: đúng • Đỏ: sai/thiếu):</div>
                    <div class="d-flex flex-wrap gap-1.5 p-2.5 rounded-3 ox-hdm-inset border">
                      <span
                        v-for="(w, wi) in dItem.word_diff"
                        :key="wi"
                        class="badge rounded-2 px-2 py-1 fs-8 fw-semibold"
                        :class="w.status === 'correct'
                          ? 'bg-success-subtle text-success border border-success-subtle'
                          : (w.status === 'missing'
                              ? 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
                              : 'bg-danger-subtle text-danger border border-danger-subtle')"
                      >
                        <template v-if="w.status === 'correct'">{{ w.expected }}</template>
                        <template v-else-if="w.status === 'missing'">[thiếu: {{ w.expected }}]</template>
                        <template v-else-if="w.status === 'extra'"><s>{{ w.actual }}</s></template>
                        <template v-else><s>{{ w.actual }}</s> → {{ w.expected }}</template>
                      </span>
                    </div>
                  </div>

                  <div class="row g-2 fs-8">
                    <div class="col-12 col-md-6">
                      <div class="p-2.5 rounded-3 ox-hdm-inset border h-100">
                        <div class="fs-9 fw-bold text-uppercase text-success mb-1">Văn bản chuẩn (Expected):</div>
                        <div class="fw-semibold">{{ dItem.expected_text || '—' }}</div>
                      </div>
                    </div>
                    <div class="col-12 col-md-6">
                      <div class="p-2.5 rounded-3 ox-hdm-inset border h-100">
                        <div class="fs-9 fw-bold text-uppercase text-primary mb-1">Nội dung bạn đã chép:</div>
                        <div class="fw-semibold">{{ dItem.user_text || '—' }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- ==================== 3. WRITING PRACTICE DETAIL ==================== -->
            <template v-else-if="item.module_type === 'writing'">
              <h6 class="fw-black text-teal mb-3">
                <i class="bi bi-pen-fill me-1.5"></i>Chi tiết bài Luyện viết &amp; Nhận xét chỉnh sửa
              </h6>

              <div class="d-flex flex-column gap-3">
                <div
                  v-for="(wItem, wIdx) in writingItems"
                  :key="wItem.id || wIdx"
                  class="ox-hdm-card p-3.5 rounded-4 border"
                >
                  <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2.5">
                    <span class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-9">Bài viết #{{ wIdx + 1 }}</span>
                    <div class="d-flex align-items-center gap-2">
                      <span v-if="wItem.word_count > 0" class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2.5 py-1 fs-9">
                        {{ wItem.word_count }} từ
                      </span>
                      <span class="badge rounded-pill px-2.5 py-1 fs-9" :class="(wItem.score ?? item.score) >= 75 ? 'bg-success text-white' : 'bg-warning text-dark'">
                        Điểm: {{ Math.round(wItem.score ?? item.score) }}/100
                      </span>
                    </div>
                  </div>

                  <div v-if="wItem.prompt" class="p-2.5 rounded-3 ox-hdm-inset border mb-2.5 fs-8">
                    <div class="fs-9 fw-bold text-uppercase text-muted mb-1">Đề bài / Yêu cầu:</div>
                    <div class="fw-bold">{{ wItem.prompt }}</div>
                  </div>

                  <div class="p-3 rounded-3 ox-hdm-inset border mb-2.5 fs-7">
                    <div class="fs-9 fw-bold text-uppercase text-primary mb-1">Bài viết bạn đã nộp:</div>
                    <div style="white-space: pre-wrap; line-height: 1.6;">{{ wItem.submitted_text || '—' }}</div>
                  </div>

                  <div v-if="wItem.corrected_text" class="p-3 rounded-3 border border-success-subtle bg-success-subtle bg-opacity-10 mb-2.5 fs-8">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                      <span class="fs-9 fw-bold text-uppercase text-success">Bản gợi ý chuẩn / Đã sửa lỗi:</span>
                      <button type="button" @click="speech.speak(wItem.corrected_text)" class="btn btn-xs btn-outline-success rounded-pill px-2 py-0.5 fs-9">
                        <i class="bi bi-volume-up-fill me-1"></i>Nghe mẫu
                      </button>
                    </div>
                    <div class="fw-semibold" style="white-space: pre-wrap;">{{ wItem.corrected_text }}</div>
                  </div>

                  <div v-if="wItem.feedback || (detail.feedback_items && detail.feedback_items.length)" class="p-2.5 rounded-3 ox-hdm-inset border fs-8">
                    <div class="fs-9 fw-bold text-uppercase text-warning mb-1">
                      <i class="bi bi-chat-square-text-fill me-1"></i>Nhận xét chi tiết:
                    </div>
                    <div v-if="wItem.feedback">{{ wItem.feedback }}</div>
                    <ul v-if="detail.feedback_items && detail.feedback_items.length" class="mb-0 mt-1 ps-3">
                      <li v-for="(fb, fi) in detail.feedback_items" :key="fi">{{ fb }}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </template>

            <!-- ==================== 4 & 5. GRAMMAR / QUIZ / ARENA DETAIL ==================== -->
            <template v-else>
              <!-- Special Arena Match Summary Banner -->
              <div v-if="item.module_type === 'arena'" class="ox-hdm-card p-3 rounded-4 border mb-3 d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div class="d-flex align-items-center gap-2.5">
                  <div class="rounded-circle bg-warning text-dark d-flex align-items-center justify-content-center fw-black" style="width: 44px; height: 44px;">
                    #{{ detail.rank || 1 }}
                  </div>
                  <div>
                    <div class="fw-black fs-7">Phòng đấu #{{ detail.room_code || 'ARENA' }} • Hạng {{ detail.rank || 1 }}/{{ detail.total_players || 1 }}</div>
                    <div class="text-muted fs-8">
                      Đúng {{ detail.correct_count ?? item.correct_count }} câu • Sai {{ detail.wrong_count ?? Math.max(0, item.total_items - item.correct_count) }} câu
                      <span v-if="detail.avg_response_ms"> • Tốc độ TB: {{ (detail.avg_response_ms / 1000).toFixed(1) }}s/câu</span>
                    </div>
                  </div>
                </div>
                <span class="badge bg-warning text-dark rounded-pill px-3 py-1.5 fw-bold fs-8">
                  🏆 {{ item.score }} điểm đấu trường
                </span>
              </div>

              <!-- Grammar Meta Pill Row -->
              <div v-if="item.module_type === 'grammar' && (detail.cefr_level || detail.difficulty)" class="d-flex flex-wrap gap-2 mb-3">
                <span v-if="detail.cefr_level" class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fs-8 fw-bold">
                  Bậc CEFR: {{ detail.cefr_level }}
                </span>
                <span v-if="detail.difficulty" class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-3 py-1 fs-8 fw-bold">
                  Mức độ: {{ detail.difficulty }}
                </span>
              </div>

              <h6 class="fw-black text-teal mb-3">
                <i class="bi bi-patch-check-fill me-1.5"></i>Chi tiết từng câu hỏi đã làm ({{ questionsList.length }} câu)
              </h6>

              <div v-if="questionsList.length > 0" class="d-flex flex-column gap-2.5">
                <div
                  v-for="(q, qIdx) in questionsList"
                  :key="qIdx"
                  class="ox-hdm-card p-3 rounded-4 border"
                  :class="q.is_correct === true ? 'border-success-subtle' : (q.is_correct === false ? 'border-danger-subtle' : '')"
                >
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-1.5">
                    <span class="badge bg-teal text-white rounded-pill px-2.5 py-0.5 fs-9 fw-bold">Câu {{ qIdx + 1 }}</span>
                    <span
                      v-if="q.is_correct !== undefined"
                      class="badge rounded-pill px-2.5 py-0.5 fs-9 fw-bold"
                      :class="q.is_correct ? 'bg-success text-white' : 'bg-danger text-white'"
                    >
                      {{ q.is_correct ? '✓ Chính xác' : '✕ Chưa đúng' }}
                    </span>
                  </div>

                  <div class="fw-bold fs-7 mb-2 ox-text-break">{{ q.question || q.prompt || 'Câu hỏi kiểm tra' }}</div>

                  <div class="row g-2 fs-8">
                    <div v-if="q.user_answer !== undefined && q.user_answer !== null" class="col-12 col-md-6">
                      <div class="p-2 rounded-3 ox-hdm-inset border">
                        <span class="text-muted">Bạn chọn: </span>
                        <strong :class="q.is_correct ? 'text-success' : 'text-danger'">{{ q.user_answer || '(Bỏ trống)' }}</strong>
                      </div>
                    </div>
                    <div v-if="q.correct_answer" class="col-12 col-md-6">
                      <div class="p-2 rounded-3 ox-hdm-inset border">
                        <span class="text-muted">Đáp án đúng: </span>
                        <strong class="text-success">{{ q.correct_answer }}</strong>
                      </div>
                    </div>
                  </div>

                  <div v-if="q.explanation" class="mt-2 p-2 rounded-3 ox-hdm-inset border fs-8 text-muted">
                    <i class="bi bi-lightbulb-fill text-warning me-1"></i>
                    <strong>Giải thích:</strong> {{ q.explanation }}
                  </div>
                </div>
              </div>
              <div v-else class="text-center py-4 text-muted fs-8">
                Đã ghi nhận tổng điểm {{ item.correct_count }}/{{ item.total_items }} câu ({{ Math.round(item.accuracy_percent) }}%).
              </div>
            </template>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSpeech } from '@/composables/useSpeech'

const props = defineProps({
  visible: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  item: { type: Object, default: null },
  isAdminPreview: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
const router = useRouter()
const speech = useSpeech()

const detail = computed(() => props.item?.detail_payload || {})

const cardsList = computed(() => {
  const cards = detail.value.cards
  return Array.isArray(cards) ? cards : []
})

const dictationItems = computed(() => {
  if (Array.isArray(detail.value.items) && detail.value.items.length > 0) {
    return detail.value.items
  }
  return [{
    id: 1,
    expected_text: detail.value.expected_text || '',
    user_text: detail.value.user_text || '',
    word_diff: detail.value.word_diff || [],
    listen_count: detail.value.listen_count || 1,
    playback_rate: detail.value.playback_rate || 1.0,
    accuracy: props.item?.accuracy_percent ?? 0,
  }]
})

const writingItems = computed(() => {
  if (Array.isArray(detail.value.items) && detail.value.items.length > 0) {
    return detail.value.items
  }
  return [{
    id: 1,
    prompt: detail.value.prompt || props.item?.title || '',
    submitted_text: detail.value.submitted_text || '',
    word_count: detail.value.word_count || 0,
    score: props.item?.score ?? 0,
    corrected_text: detail.value.corrected_text || '',
    feedback: detail.value.feedback || '',
  }]
})

const questionsList = computed(() => {
  const qs = detail.value.questions
  return Array.isArray(qs) ? qs : []
})

const openRetry = () => {
  const url = props.item?.action_url
  emit('close')
  if (url) router.push(url).catch(() => {})
}

const formatDuration = (sec) => {
  const s = Number(sec || 0)
  if (s < 60) return `${s} giây`
  const m = Math.floor(s / 60)
  const r = s % 60
  return r > 0 ? `${m} phút ${r}s` : `${m} phút`
}

const moduleLabel = (mt) => ({
  flashcard_3d: 'Thẻ 3D Flashcard',
  dictation: 'Nghe chép chính tả',
  writing: 'Luyện viết',
  grammar: 'Ngữ pháp',
  quiz: 'Kiểm tra Trắc nghiệm',
  arena: 'Đấu trường Tri thức',
}[mt] || 'Học tập')

const moduleIcon = (mt) => ({
  flashcard_3d: 'bi-layers-fill',
  dictation: 'bi-headphones',
  writing: 'bi-pen-fill',
  grammar: 'bi-journal-bookmark-fill',
  quiz: 'bi-patch-check-fill',
  arena: 'bi-trophy-fill',
}[mt] || 'bi-star-fill')

const moduleBadgeClass = (mt) => ({
  flashcard_3d: 'bg-teal text-white',
  dictation: 'bg-info text-dark',
  writing: 'bg-primary text-white',
  grammar: 'bg-purple text-white',
  quiz: 'bg-warning text-dark',
  arena: 'bg-danger text-white',
}[mt] || 'bg-secondary text-white')

const statusLabel = (st) => ({
  passed: '✓ Đạt chuẩn',
  completed: '✓ Hoàn thành',
  in_progress: '⏳ Đang học',
  needs_review: '↻ Cần ôn lại',
}[st] || 'Hoàn thành')

const statusBadgeClass = (st) => ({
  passed: 'bg-success text-white',
  completed: 'bg-success-subtle text-success border border-success-subtle',
  in_progress: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  needs_review: 'bg-danger-subtle text-danger border border-danger-subtle',
}[st] || 'bg-secondary-subtle text-secondary')
</script>

<style scoped>
.ox-hdm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100060;
  background: rgba(2, 18, 15, 0.68);
  backdrop-filter: blur(5px);
}

.ox-hdm-dialog {
  background: #ffffff;
  color: #0f172a;
  border-color: #d6ebe3 !important;
}

.ox-hdm-header,
.ox-hdm-metrics {
  flex: 0 0 auto;
  flex-shrink: 0;
  background: #f4fbf8;
}

.ox-hdm-body {
  flex: 1 1 auto;
  min-height: 0;
  overscroll-behavior: contain;
}

.ox-hdm-card {
  background: #f9fcfb;
  border-color: #d6ebe3 !important;
}

.ox-hdm-inset {
  background: #ffffff;
  border-color: #e2eeea !important;
}

.ox-hdm-xp-badge {
  background: linear-gradient(135deg, #f59e0b 0%, #eab308 100%);
  color: #1f1600;
}

.bg-purple {
  background-color: #7c3aed !important;
}
</style>

<style>
[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-dialog {
  background: #0e221e !important;
  color: #f1f5f9 !important;
  border-color: rgba(52, 211, 153, 0.28) !important;
}

[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-header,
[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-metrics {
  background: #122c26 !important;
  border-color: rgba(52, 211, 153, 0.2) !important;
}

[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-title {
  color: #f8fafc !important;
}

[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-card {
  background: #132d27 !important;
  border-color: rgba(52, 211, 153, 0.22) !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .ox-history-detail-modal .ox-hdm-inset {
  background: rgba(7, 20, 17, 0.78) !important;
  border-color: rgba(52, 211, 153, 0.2) !important;
  color: #e6f4f0 !important;
}
</style>
