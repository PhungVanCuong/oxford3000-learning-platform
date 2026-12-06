<template>
  <div class="writing-practice-page py-3 py-md-4 container-xl min-vh-100">
    <!-- ================= 1. LESSON BROWSER VIEW ================= -->
    <div v-if="!activeLesson" class="animate-fade-in">
      <!-- Hero Banner -->
      <div class="card p-4 p-md-5 rounded-4 border-0 shadow-sm mb-4 bg-writing-hero text-white position-relative overflow-hidden">
        <div class="row align-items-center position-relative z-1 g-4">
          <div class="col-lg-8">
            <span class="badge bg-white/20 text-white px-3 py-1.5 rounded-pill fs-8 fw-bold mb-3 d-inline-flex align-items-center gap-1.5 border border-white/25">
              <i class="bi bi-pen-fill"></i>
              <span>STUDIO LUYỆN VIẾT HIDPI & VIẾT CÂU HỌC THUẬT</span>
            </span>
            <h1 class="display-6 fw-black mb-2 text-white">Phòng Luyện Viết Tiếng Anh Chuyên Sâu</h1>
            <p class="fs-6 text-white/90 mb-3 leading-relaxed" style="max-width: 660px;">
              Rèn nét chữ sắc nét không độ trễ trên khung 4 dòng chuẩn quốc tế (hỗ trợ cảm ứng, chuột & bút Stylus) kết hợp luyện viết câu giao tiếp & IELTS Writing chấm điểm tức thì.
            </p>
            <div class="d-flex flex-wrap gap-2.5 text-white/85 fs-8">
              <span class="d-inline-flex align-items-center gap-1"><i class="bi bi-check2-circle text-warning"></i> Bảng vẽ Retina HiDPI 0ms lag</span>
              <span>•</span>
              <span class="d-inline-flex align-items-center gap-1"><i class="bi bi-check2-circle text-warning"></i> Mẫu nét mờ & hướng dẫn nét</span>
              <span>•</span>
              <span class="d-inline-flex align-items-center gap-1"><i class="bi bi-check2-circle text-warning"></i> Đánh giá câu & lưu lịch sử tự động</span>
            </div>
          </div>

          <div class="col-lg-4 text-lg-end">
            <div class="p-3.5 rounded-4 border border-white/25 text-start text-white d-inline-block w-100" style="max-width: 300px; background: rgba(255, 255, 255, 0.12); backdrop-filter: blur(10px);">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="fs-8 text-white/80 fw-semibold">Tiến độ luyện viết:</span>
                <span class="badge bg-warning text-dark rounded-pill fs-9 fw-bold">{{ overallSummary.completedLessons }}/{{ lessons.length }} bài</span>
              </div>
              <div class="fs-3 fw-black text-warning leading-tight">
                {{ overallSummary.completedItems }} / {{ overallSummary.totalItems }} mục
              </div>
              <div class="progress bg-white/20 rounded-pill mt-2" style="height: 7px;">
                <div
                  class="progress-bar bg-warning rounded-pill transition-all"
                  :style="{ width: `${overallSummary.overallPercent}%` }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mode Filter & Search -->
      <div class="card p-3 rounded-4 shadow-sm border bg-card-custom mb-4">
        <div class="row g-2.5 align-items-center justify-content-between">
          <div class="col-12 col-md-7">
            <div class="d-flex gap-1.5 flex-nowrap overflow-x-auto pb-1 custom-thin-scrollbar">
              <button
                v-for="tab in modeFilterTabs"
                :key="tab.id"
                type="button"
                @click="selectedMode = tab.id"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 text-nowrap d-inline-flex align-items-center gap-1.5 touch-btn"
                :class="selectedMode === tab.id ? 'btn-teal text-white shadow-2xs' : 'btn-light border text-secondary'"
              >
                <i :class="tab.icon"></i>
                <span>{{ tab.label }}</span>
              </button>
            </div>
          </div>

          <div class="col-12 col-md-5">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-body-tertiary border-0 rounded-start-pill ps-3">
                <i class="bi bi-search text-muted"></i>
              </span>
              <input
                v-model="searchQuery"
                type="text"
                class="form-control bg-body-tertiary border-0 rounded-end-pill py-2 fs-8"
                placeholder="Tìm bài luyện viết (VD: Core Oxford, IELTS...)"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="isLoading" class="row g-3 g-md-4">
        <div v-for="n in 4" :key="`w-skel-${n}`" class="col-12 col-md-6">
          <div class="card p-4 rounded-4 border bg-card-custom shadow-sm placeholder-glow">
            <span class="placeholder col-4 rounded mb-3" style="height: 20px;"></span>
            <span class="placeholder col-8 rounded mb-2" style="height: 24px;"></span>
            <span class="placeholder col-11 rounded mb-4" style="height: 16px;"></span>
            <span class="placeholder col-12 rounded-pill" style="height: 36px;"></span>
          </div>
        </div>
      </div>

      <!-- Lessons Grid -->
      <div v-else-if="filteredLessons.length > 0" class="row g-3 g-md-4 mb-4">
        <div v-for="lesson in filteredLessons" :key="lesson.id" class="col-12 col-md-6">
          <div
            class="card p-3.5 p-md-4 rounded-4 border shadow-sm h-100 d-flex flex-column justify-content-between bg-card-custom hover-card transition-all"
            :style="{ borderTop: lesson.mode === 'canvas' ? '4px solid #00b074' : '4px solid #4f46e5' }"
          >
            <div>
              <div class="d-flex justify-content-between align-items-center flex-wrap gap-1.5 mb-2.5">
                <div class="d-flex align-items-center gap-1.5">
                  <span
                    class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold"
                    :class="lesson.mode === 'canvas' ? 'bg-teal-subtle text-teal border border-teal-subtle' : 'bg-primary-subtle text-primary border border-primary-subtle'"
                  >
                    <i class="bi me-1" :class="lesson.mode === 'canvas' ? 'bi-vector-pen' : 'bi-chat-square-quote-fill'"></i>
                    {{ lesson.mode === 'canvas' ? 'Luyện nét HiDPI' : 'Viết câu & IELTS' }}
                  </span>
                  <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2.5 py-1 fs-9 fw-bold">
                    {{ lesson.level || 'A2 - B2' }}
                  </span>
                </div>

                <span class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold" :class="getLessonStatusBadge(lesson).class">
                  {{ getLessonStatusBadge(lesson).label }}
                </span>
              </div>

              <h5 class="fw-black text-dark-emphasis mb-1.5 leading-snug">
                {{ lesson.title }}
              </h5>
              <p class="text-muted fs-8 mb-3 leading-relaxed">
                {{ lesson.description }}
              </p>

              <!-- Lesson Progress Bar -->
              <div class="mb-3">
                <div class="d-flex justify-content-between align-items-center fs-9 mb-1">
                  <span class="text-muted fw-semibold">
                    Đã hoàn thành: <strong>{{ getLessonStats(lesson).completedCount }}/{{ getLessonStats(lesson).total }}</strong> mục
                  </span>
                  <span class="fw-black" :class="getLessonStats(lesson).percent >= 100 ? 'text-success' : 'text-teal'">
                    {{ getLessonStats(lesson).percent }}%
                  </span>
                </div>
                <div class="progress rounded-pill" style="height: 7px;">
                  <div
                    class="progress-bar rounded-pill transition-all"
                    :class="getLessonStats(lesson).percent >= 100 ? 'bg-success' : lesson.mode === 'canvas' ? 'bg-teal' : 'bg-primary'"
                    :style="{ width: `${getLessonStats(lesson).percent}%` }"
                  ></div>
                </div>
              </div>
            </div>

            <div class="pt-3 border-top d-flex align-items-center justify-content-between gap-2">
              <span class="fs-8 text-muted">
                <template v-if="getLessonStats(lesson).bestScore > 0">
                  Điểm cao nhất: <strong class="text-teal">{{ getLessonStats(lesson).bestScore }}%</strong>
                </template>
                <template v-else>
                  {{ lesson.category || 'Chuyên đề viết' }}
                </template>
              </span>

              <button
                type="button"
                @click="openLesson(lesson)"
                class="btn btn-sm rounded-pill px-3.5 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs touch-btn"
                :class="lesson.mode === 'canvas' ? 'btn-teal text-white' : 'btn-primary text-white'"
              >
                <i class="bi" :class="getLessonStats(lesson).status === 'in_progress' ? 'bi-play-circle-fill' : 'bi-pen-fill'"></i>
                <span>
                  {{
                    getLessonStats(lesson).status === 'in_progress'
                      ? 'Viết tiếp'
                      : getLessonStats(lesson).status === 'completed'
                        ? 'Luyện lại'
                        : 'Bắt đầu viết'
                  }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="card p-5 text-center rounded-4 border bg-card-custom text-muted">
        <i class="bi bi-pen fs-1 text-teal mb-2"></i>
        <h5 class="fw-bold text-dark-emphasis">Không tìm thấy bài luyện viết phù hợp</h5>
        <p class="fs-8 mb-0">Hãy thử chọn chế độ "Tất cả" hoặc đổi từ khóa tìm kiếm.</p>
      </div>
    </div>

    <!-- ================= 2. ACTIVE WRITING STUDIO VIEW ================= -->
    <div v-else class="writing-studio-workspace animate-fade-in">
      <!-- Studio Top Header -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div class="d-flex align-items-center gap-2.5 min-w-0">
          <button
            type="button"
            @click="closeLesson"
            class="btn btn-sm btn-outline-secondary rounded-circle d-flex align-items-center justify-content-center shrink-0 shadow-2xs"
            style="width: 38px; height: 38px;"
            title="Quay lại danh sách bài viết"
          >
            <i class="bi bi-arrow-left"></i>
          </button>

          <div class="min-w-0">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <h4 class="fw-black text-dark-emphasis mb-0 fs-5 text-truncate">{{ activeLesson.title }}</h4>
              <span class="badge rounded-pill px-2.5 py-0.5 fs-9 fw-bold" :class="getLessonStatusBadge(activeLesson).class">
                {{ getLessonStatusBadge(activeLesson).label }} • {{ activeLessonStats.percent }}%
              </span>
            </div>
            <div class="text-muted fs-8">
              Mục <strong>{{ currentItemIndex + 1 }}</strong>/{{ activeItems.length }} • Đã hoàn thành {{ activeLessonStats.completedCount }}/{{ activeItems.length }} mục
            </div>
          </div>
        </div>

        <!-- Item Quick Pills -->
        <div class="d-flex align-items-center gap-1.5 flex-wrap">
          <button
            v-for="(item, idx) in activeItems"
            :key="item.id || idx"
            type="button"
            @click="selectItemIndex(idx)"
            class="btn btn-sm rounded-pill px-2.5 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1"
            :class="
              idx === currentItemIndex
                ? 'btn-teal text-white shadow-2xs'
                : isItemCompleted(item.id)
                  ? 'bg-success-subtle text-success border border-success-subtle'
                  : 'btn-light border text-secondary'
            "
          >
            <i v-if="isItemCompleted(item.id)" class="bi bi-check2"></i>
            <span>#{{ idx + 1 }}</span>
          </button>
        </div>
      </div>

      <!-- Progress Bar -->
      <div class="progress rounded-pill mb-3.5" style="height: 7px;">
        <div
          class="progress-bar bg-teal rounded-pill transition-all"
          :style="{ width: `${activeLessonStats.percent}%` }"
        ></div>
      </div>

      <!-- MODE A: HIDPI CALLIGRAPHY & SPELLING CANVAS -->
      <div v-if="activeLesson.mode === 'canvas' && currentItem" class="row g-3 g-lg-4">
        <!-- Target Reference Card -->
        <div class="col-12 col-lg-4">
          <div class="card p-3.5 p-md-4 rounded-4 border bg-card-custom shadow-sm h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-2.5 py-1 fs-9 fw-bold">
                  MẪU TỪ VỰNG #{{ currentItemIndex + 1 }}
                </span>
                <button
                  type="button"
                  @click="speakText(currentItem.word)"
                  class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1 shadow-2xs"
                >
                  <i class="bi bi-volume-up-fill"></i> Phát âm
                </button>
              </div>

              <h2 class="display-5 fw-black text-teal mb-1 tracking-tight ox-text-break">
                {{ currentItem.word }}
              </h2>
              <div v-if="currentItem.phonetic" class="font-monospace text-muted fs-6 mb-2">
                {{ currentItem.phonetic }}
              </div>

              <div class="p-2.5 rounded-3 bg-body-tertiary border mb-3">
                <div class="fs-9 fw-bold text-muted text-uppercase mb-0.5">Nghĩa tiếng Việt</div>
                <div class="fw-bold text-dark-emphasis fs-6">{{ currentItem.meaning }}</div>
              </div>

              <div v-if="currentItem.hint" class="p-2.5 rounded-3 border border-teal-subtle bg-teal-subtle/20 mb-3 fs-8">
                <div class="fw-bold text-teal mb-0.5"><i class="bi bi-lightbulb-fill me-1"></i>Gợi ý nét bút:</div>
                <div class="text-dark-emphasis">{{ currentItem.hint }}</div>
              </div>

              <div v-if="currentItem.example" class="p-2.5 rounded-3 bg-body-tertiary border fs-8">
                <div class="fs-9 fw-bold text-muted text-uppercase mb-0.5">Ví dụ ngữ cảnh</div>
                <div class="fst-italic text-dark-emphasis">"{{ currentItem.example }}"</div>
              </div>
            </div>

            <!-- Evaluation Feedback Banner -->
            <div v-if="canvasFeedback" class="mt-3 p-3 rounded-3 border animate-fade-in" :class="canvasFeedback.score >= 65 ? 'bg-success-subtle border-success-subtle text-success-emphasis' : 'bg-warning-subtle border-warning-subtle text-warning-emphasis'">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <strong class="fs-8">
                  <i class="bi me-1" :class="canvasFeedback.score >= 65 ? 'bi-patch-check-fill' : 'bi-info-circle-fill'"></i>
                  Điểm nét chữ: {{ canvasFeedback.score }}%
                </strong>
                <span class="badge bg-white text-dark rounded-pill fs-9 border">{{ canvasFeedback.strokeCount }} nét</span>
              </div>
              <div class="fs-8">{{ canvasFeedback.message }}</div>
            </div>
          </div>
        </div>

        <!-- Zero-Lag HiDPI Canvas -->
        <div class="col-12 col-lg-8">
          <WritingCanvas
            ref="canvasRef"
            :target-text="currentItem.word"
            :has-prev="currentItemIndex > 0"
            :has-next="currentItemIndex < activeItems.length - 1"
            @stroke-evaluated="handleCanvasEvaluated"
            @prev-item="selectItemIndex(currentItemIndex - 1)"
            @next-item="selectItemIndex(currentItemIndex + 1)"
            @speak-target="speakText(currentItem.word)"
          />
        </div>
      </div>

      <!-- MODE B: SENTENCE & ACADEMIC WRITING STUDIO -->
      <div v-else-if="currentItem" class="row g-3 g-lg-4">
        <div class="col-12 col-lg-5">
          <div class="card p-3.5 p-md-4 rounded-4 border bg-card-custom shadow-sm h-100 d-flex flex-column justify-content-between">
            <div>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1 fs-9 fw-bold mb-2">
                ĐỀ BÀI VIẾT CÂU #{{ currentItemIndex + 1 }}
              </span>

              <h5 class="fw-black text-dark-emphasis mb-3 leading-relaxed">
                "{{ currentItem.prompt_vi }}"
              </h5>

              <!-- Required Keywords Live Checklist -->
              <div v-if="currentItem.keywords?.length" class="mb-3">
                <div class="fs-8 fw-bold text-muted mb-1.5">Từ khóa gợi ý cần xuất hiện:</div>
                <div class="d-flex flex-wrap gap-1.5">
                  <span
                    v-for="kw in currentItem.keywords"
                    :key="kw"
                    class="badge rounded-pill px-2.5 py-1.5 fs-8 font-monospace transition-all"
                    :class="detectedKeywordsSet.has(kw.toLowerCase()) ? 'bg-success text-white' : 'bg-body-tertiary text-dark-emphasis border'"
                  >
                    <i class="bi me-1" :class="detectedKeywordsSet.has(kw.toLowerCase()) ? 'bi-check-circle-fill' : 'bi-circle'"></i>
                    {{ kw }}
                  </span>
                </div>
              </div>

              <div v-if="currentItem.tip" class="p-3 rounded-3 bg-body-tertiary border fs-8 text-muted">
                <strong class="text-teal d-block mb-1"><i class="bi bi-stars me-1"></i>Cấu trúc & Mẹo ăn điểm:</strong>
                <span>{{ currentItem.tip }}</span>
              </div>
            </div>

            <div class="pt-3 mt-3 border-top d-flex align-items-center justify-content-between">
              <button
                type="button"
                @click="showSampleSentence = !showSampleSentence"
                class="btn btn-sm btn-light border rounded-pill px-3 py-1.5 fs-8 fw-semibold text-secondary touch-btn"
              >
                <i class="bi me-1" :class="showSampleSentence ? 'bi-eye-slash' : 'bi-eye'"></i>
                <span>{{ showSampleSentence ? 'Ẩn câu mẫu' : 'Xem câu mẫu tham khảo' }}</span>
              </button>

              <button
                v-if="currentItem.sample_en"
                type="button"
                @click="speakText(currentItem.sample_en)"
                class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fs-8 fw-bold touch-btn"
              >
                <i class="bi bi-volume-up-fill me-1"></i> Nghe mẫu
              </button>
            </div>

            <div v-if="showSampleSentence && currentItem.sample_en" class="mt-2.5 p-2.5 rounded-3 bg-teal-subtle/20 border border-teal-subtle fs-8">
              <strong class="text-teal d-block mb-0.5">Câu mẫu chuẩn:</strong>
              <span class="fst-italic text-dark-emphasis">{{ currentItem.sample_en }}</span>
            </div>
          </div>
        </div>

        <!-- Sentence Composer & Instant Evaluator -->
        <div class="col-12 col-lg-7">
          <div class="card p-3.5 p-md-4 rounded-4 border bg-card-custom shadow-sm h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <label class="fw-bold fs-7 text-dark-emphasis">Nhập câu tiếng Anh của bạn:</label>
                <span class="fs-9 text-muted font-monospace">{{ sentenceWordCount }} từ</span>
              </div>

              <textarea
                ref="sentenceTextareaRef"
                :value="sentenceDraft"
                @input="onSentenceInput"
                @keydown.ctrl.enter.prevent="submitSentenceEvaluation"
                rows="4"
                class="form-control rounded-4 p-3 fs-6 bg-body-tertiary border mb-3 sentence-composer-input"
                placeholder="Viết câu hoàn chỉnh bằng tiếng Anh (nhớ viết hoa đầu câu và dấu chấm cuối câu)..."
                spellcheck="true"
              ></textarea>

              <!-- Evaluation Result Card -->
              <div
                v-if="sentenceEvalResult"
                class="p-3.5 rounded-4 border mb-3 animate-fade-in"
                :class="sentenceEvalResult.passed ? 'bg-success-subtle border-success-subtle' : 'bg-warning-subtle border-warning-subtle'"
              >
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <div class="d-flex align-items-center gap-2">
                    <span class="badge rounded-pill px-3 py-1 fs-8 fw-black" :class="sentenceEvalResult.passed ? 'bg-success text-white' : 'bg-warning text-dark'">
                      Điểm: {{ sentenceEvalResult.score }}/100
                    </span>
                    <strong class="fs-7" :class="sentenceEvalResult.passed ? 'text-success-emphasis' : 'text-warning-emphasis'">
                      {{ sentenceEvalResult.passed ? 'Đạt chuẩn xuất sắc!' : 'Cần bổ sung thêm ý / từ khóa' }}
                    </strong>
                  </div>
                </div>

                <p class="fs-8 mb-2 text-dark-emphasis">{{ sentenceEvalResult.feedback }}</p>

                <div v-if="sentenceEvalResult.missing_keywords?.length" class="fs-8 mb-2 text-danger fw-semibold">
                  Từ khóa còn thiếu: {{ sentenceEvalResult.missing_keywords.join(', ') }}
                </div>

                <div v-if="sentenceEvalResult.sample_en" class="p-2.5 rounded-3 bg-card-custom border fs-8">
                  <span class="text-muted fw-bold me-1">Đáp án tham khảo:</span>
                  <span class="text-teal fw-semibold">{{ sentenceEvalResult.sample_en }}</span>
                </div>
              </div>
            </div>

            <!-- Action Bar -->
            <div class="pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div class="d-flex align-items-center gap-2">
                <button
                  type="button"
                  @click="selectItemIndex(currentItemIndex - 1)"
                  :disabled="currentItemIndex === 0"
                  class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-semibold fs-8 touch-btn"
                >
                  <i class="bi bi-chevron-left me-1"></i> Câu trước
                </button>
                <button
                  type="button"
                  @click="clearSentenceDraft"
                  :disabled="!sentenceDraft"
                  class="btn btn-sm btn-light border rounded-pill px-3 py-1.5 fw-semibold fs-8 text-secondary touch-btn"
                >
                  <i class="bi bi-eraser me-1"></i> Xóa nháp
                </button>
              </div>

              <div class="d-flex align-items-center gap-2 ms-auto">
                <button
                  type="button"
                  @click="submitSentenceEvaluation"
                  :disabled="!sentenceDraft.trim() || isEvaluating"
                  class="btn btn-sm btn-teal text-white rounded-pill px-4 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs touch-btn"
                >
                  <span v-if="isEvaluating" class="spinner-border spinner-border-sm"></span>
                  <i v-else class="bi bi-check2-all"></i>
                  <span>Chấm điểm & Lưu</span>
                </button>

                <button
                  type="button"
                  @click="selectItemIndex(currentItemIndex + 1)"
                  :disabled="currentItemIndex >= activeItems.length - 1"
                  class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 touch-btn"
                >
                  Câu tiếp <i class="bi bi-chevron-right ms-1"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import confetti from 'canvas-confetti'
import { useAuthStore } from '@/stores/authStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useToast } from '@/composables/useToast'
import { useSpeech } from '@/composables/useSpeech'
import WritingCanvas from '@/components/WritingCanvas.vue'

const FALLBACK_LESSONS = [
  {
    id: 'writing-core-oxford-1',
    title: '1. Luyện viết Nét Chữ & Từ Vựng Cốt Lõi (Core Oxford)',
    category: 'Từ vựng nền tảng',
    level: 'A1 - A2',
    mode: 'canvas',
    description: 'Luyện viết tay sắc nét trên khung 4 dòng chuẩn Anh ngữ kèm phản xạ chính tả các từ vựng thông dụng nhất.',
    items: [
      { id: 1, word: 'achieve', phonetic: '/əˈtʃiːv/', meaning: 'đạt được, giành được', hint: 'a-c-h-i-e-v-e (7 nét chữ thường liền mạch)', example: 'She worked hard to achieve her goals.' },
      { id: 2, word: 'benefit', phonetic: '/ˈbenɪfɪt/', meaning: 'lợi ích, mang lại lợi ích', hint: 'b nét sổ cao, kết thúc t gạch ngang rõ', example: 'Daily reading brings huge benefits.' },
      { id: 3, word: 'creative', phonetic: '/kriˈeɪtɪv/', meaning: 'sáng tạo', hint: 'Viết đều chữ e và t, giữ chiều cao x-height', example: 'Creative thinking solves complex problems.' },
      { id: 4, word: 'diligent', phonetic: '/ˈdɪlɪdʒənt/', meaning: 'chăm chỉ, siêng năng', hint: 'Chú ý nét móc chữ d, l cao và nét cong chữ g', example: 'He is a diligent student at university.' },
      { id: 5, word: 'essential', phonetic: '/ɪˈsenʃl/', meaning: 'thiết yếu, cần thiết', hint: '2 chữ s cân đối ở giữa từ', example: 'Water is essential for all living things.' }
    ]
  },
  {
    id: 'writing-ielts-academic-2',
    title: '2. Từ Vựng Học Thuật & IELTS Band 7.5+ (Calligraphy)',
    category: 'IELTS Academic',
    level: 'B2 - C1',
    mode: 'canvas',
    description: 'Rèn chữ đẹp kết hợp ghi nhớ sâu các động từ & tính từ học thuật thường xuyên dùng trong IELTS Writing Task 1 & 2.',
    items: [
      { id: 1, word: 'significant', phonetic: '/sɪɡˈnɪfɪkənt/', meaning: 'đáng kể, quan trọng', hint: 's-i-g-n-i-f-i-c-a-n-t (11 ký tự)', example: 'There was a significant increase in 2025.' },
      { id: 2, word: 'resilient', phonetic: '/rɪˈzɪliənt/', meaning: 'kiên cường, bền bỉ', hint: 'Chữ r mở đầu tròn, l cao thanh thoát', example: 'Resilient learners never give up easily.' },
      { id: 3, word: 'meticulous', phonetic: '/məˈtɪkjələs/', meaning: 'tỉ mỉ, kỹ lưỡng', hint: 'Chữ m 3 chân đều nhau trên đường baseline', example: 'Meticulous preparation leads to success.' },
      { id: 4, word: 'sustainable', phonetic: '/səˈsteɪnəbl/', meaning: 'bền vững', hint: 'Kết thúc bằng hậu tố -able rõ nét', example: 'Countries invest in sustainable energy.' }
    ]
  },
  {
    id: 'writing-daily-sentences-3',
    title: '3. Luyện Viết Câu Giao Tiếp & Email Công Sở',
    category: 'Viết câu ứng dụng',
    level: 'B1 - B2',
    mode: 'sentence',
    description: 'Thực hành viết câu hoàn chỉnh theo ngữ cảnh thực tế, kiểm tra ngữ pháp, từ khóa bắt buộc và nhận điểm thưởng XP.',
    items: [
      {
        id: 1,
        prompt_vi: 'Tôi viết email này để hỏi về tiến độ dự án mới.',
        sample_en: 'I am writing this email to inquire about the progress of the new project.',
        keywords: ['writing', 'email', 'progress', 'project'],
        tip: 'Dùng cấu trúc mở đầu trang trọng: "I am writing to inquire about..."'
      },
      {
        id: 2,
        prompt_vi: 'Việc học từ vựng mỗi ngày giúp bạn cải thiện kỹ năng giao tiếp nhanh chóng.',
        sample_en: 'Learning vocabulary every day helps you improve your communication skills quickly.',
        keywords: ['vocabulary', 'improve', 'communication', 'skills'],
        tip: 'Chú ý động từ chia số ít "helps" sau chủ ngữ V-ing ("Learning...").'
      },
      {
        id: 3,
        prompt_vi: 'Mặc dù lịch trình bận rộn, cô ấy luôn dành 20 phút luyện nghe.',
        sample_en: 'Despite her busy schedule, she always spends twenty minutes practicing listening.',
        keywords: ['despite', 'schedule', 'always', 'listening'],
        tip: 'Sau "Despite" dùng cụm danh từ ("her busy schedule"), không dùng mệnh đề.'
      },
      {
        id: 4,
        prompt_vi: 'Cảm ơn bạn rất nhiều vì sự hỗ trợ nhiệt tình trong tuần qua.',
        sample_en: 'Thank you very much for your enthusiastic support over the past week.',
        keywords: ['thank', 'support', 'week'],
        tip: 'Cấu trúc: "Thank you for + Noun Phrase".'
      }
    ]
  },
  {
    id: 'writing-ielts-task2-4',
    title: '4. Viết Câu Luận Điểm IELTS Writing Task 2',
    category: 'IELTS Writing',
    level: 'B2 - C2',
    mode: 'sentence',
    description: 'Chinh phục cách diễn đạt câu luận điểm sắc bén về Công nghệ, Giáo dục và Môi trường chuẩn IELTS 7.5+.',
    items: [
      {
        id: 1,
        prompt_vi: 'Công nghệ hiện đại đóng một vai trò không thể thiếu trong giáo dục đại học.',
        sample_en: 'Modern technology plays an indispensable role in higher education.',
        keywords: ['technology', 'plays', 'role', 'education'],
        tip: 'Collocation đắt giá: "play an indispensable role in..."'
      },
      {
        id: 2,
        prompt_vi: 'Chính phủ nên khuyến khích sử dụng giao thông công cộng để giảm ô nhiễm không khí.',
        sample_en: 'Governments should encourage the use of public transport to reduce air pollution.',
        keywords: ['governments', 'encourage', 'public', 'pollution'],
        tip: 'Dùng "to reduce air pollution" để diễn đạt mục đích.'
      },
      {
        id: 3,
        prompt_vi: 'Làm việc từ xa giúp nhân viên cân bằng giữa công việc và cuộc sống tốt hơn.',
        sample_en: 'Working remotely enables employees to achieve a better work-life balance.',
        keywords: ['working', 'employees', 'balance'],
        tip: 'Động từ học thuật "enable someone to do something" thay cho "help".'
      }
    ]
  }
]

const LOCAL_WRITING_KEY = 'oxford_writing_progress_v1'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const historyStore = useHistoryStore()
const toast = useToast()
const speech = useSpeech()

const lessons = ref([...FALLBACK_LESSONS])
const isLoading = ref(false)
const selectedMode = ref('all') // 'all' | 'canvas' | 'sentence'
const searchQuery = ref('')

const activeLesson = ref(null)
const currentItemIndex = ref(0)
const canvasRef = ref(null)
const canvasFeedback = ref(null)

// Sentence mode states (debounced keyword detection for 0ms typing lag)
const sentenceDraft = ref('')
const debouncedSentence = ref('')
const showSampleSentence = ref(false)
const isEvaluating = ref(false)
const sentenceEvalResult = ref(null)
let keywordTimer = null

const localProgressMap = ref({})

const modeFilterTabs = [
  { id: 'all', label: 'Tất cả bài viết', icon: 'bi bi-grid-fill' },
  { id: 'canvas', label: 'Luyện nét chữ HiDPI', icon: 'bi bi-vector-pen' },
  { id: 'sentence', label: 'Viết câu & IELTS', icon: 'bi bi-chat-square-quote-fill' }
]

const loadLocalProgress = () => {
  try {
    const raw = localStorage.getItem(LOCAL_WRITING_KEY)
    if (raw) {
      localProgressMap.value = JSON.parse(raw) || {}
    }
  } catch (e) {}
}

const saveLocalProgress = () => {
  try {
    localStorage.setItem(LOCAL_WRITING_KEY, JSON.stringify(localProgressMap.value))
  } catch (e) {}
}

const getLessonStats = (lesson) => {
  const total = Math.max(1, Number(lesson.total_items || lesson.items?.length || 1))
  const local = localProgressMap.value[lesson.id] || {}
  const mergedIds = Array.from(new Set([
    ...(lesson.completed_items_ids || []),
    ...(local.completed_item_ids || [])
  ]))
  const completedCount = Math.min(total, Math.max(mergedIds.length, Number(lesson.completed_count || 0), Number(local.completed_count || 0)))
  const percent = completedCount >= total ? 100 : Math.round((completedCount / total) * 100)
  const bestScore = Math.max(Number(lesson.best_score || 0), Number(local.best_score || 0))
  const status = completedCount >= total ? 'completed' : completedCount > 0 ? 'in_progress' : 'not_started'

  return {
    completedIds: mergedIds,
    completedCount,
    total,
    percent,
    bestScore,
    status
  }
}

const getLessonStatusBadge = (lesson) => {
  const st = getLessonStats(lesson).status
  if (st === 'completed') {
    return { label: 'Hoàn thành', class: 'bg-success-subtle text-success border border-success-subtle' }
  }
  if (st === 'in_progress') {
    return { label: 'Đang học', class: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' }
  }
  return { label: 'Chưa học', class: 'bg-secondary-subtle text-secondary border border-secondary-subtle' }
}

const overallSummary = computed(() => {
  let completedLessons = 0
  let completedItems = 0
  let totalItems = 0
  lessons.value.forEach(l => {
    const st = getLessonStats(l)
    totalItems += st.total
    completedItems += st.completedCount
    if (st.status === 'completed') completedLessons++
  })
  const overallPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0
  return { completedLessons, completedItems, totalItems, overallPercent }
})

const filteredLessons = computed(() => {
  return lessons.value.filter(l => {
    const matchMode = selectedMode.value === 'all' || l.mode === selectedMode.value
    const q = searchQuery.value.trim().toLowerCase()
    const matchQ = !q ||
      (l.title && l.title.toLowerCase().includes(q)) ||
      (l.category && l.category.toLowerCase().includes(q)) ||
      (l.description && l.description.toLowerCase().includes(q))
    return matchMode && matchQ
  })
})

const activeItems = computed(() => activeLesson.value?.items || [])
const currentItem = computed(() => activeItems.value[currentItemIndex.value] || null)
const activeLessonStats = computed(() => activeLesson.value ? getLessonStats(activeLesson.value) : { completedCount: 0, total: 1, percent: 0 })

const isItemCompleted = (itemId) => {
  if (!activeLesson.value) return false
  return getLessonStats(activeLesson.value).completedIds.some(id => String(id) === String(itemId))
}

const sentenceWordCount = computed(() => {
  const trimmed = sentenceDraft.value.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
})

const detectedKeywordsSet = computed(() => {
  const lower = debouncedSentence.value.toLowerCase()
  const found = new Set()
  const kws = currentItem.value?.keywords || []
  kws.forEach(kw => {
    if (lower.includes(String(kw).toLowerCase())) {
      found.add(String(kw).toLowerCase())
    }
  })
  return found
})

const onSentenceInput = (e) => {
  sentenceDraft.value = e.target.value
  if (keywordTimer) clearTimeout(keywordTimer)
  keywordTimer = setTimeout(() => {
    debouncedSentence.value = sentenceDraft.value
  }, 120)
}

const clearSentenceDraft = () => {
  sentenceDraft.value = ''
  debouncedSentence.value = ''
  sentenceEvalResult.value = null
}

const speakText = (text) => {
  if (text) speech.speak(text)
}

const resetItemWorkspace = () => {
  canvasFeedback.value = null
  sentenceDraft.value = ''
  debouncedSentence.value = ''
  sentenceEvalResult.value = null
  showSampleSentence.value = false
}

const openLesson = (lesson, { updateUrl = true } = {}) => {
  if (!lesson) return
  activeLesson.value = lesson
  const stats = getLessonStats(lesson)
  // Resume at first uncompleted item if in_progress
  let startIdx = 0
  if (stats.status === 'in_progress' && Array.isArray(lesson.items)) {
    const idx = lesson.items.findIndex(it => !stats.completedIds.some(cid => String(cid) === String(it.id)))
    if (idx !== -1) startIdx = idx
  }
  currentItemIndex.value = startIdx
  resetItemWorkspace()

  if (updateUrl && route.params.topicId !== String(lesson.id)) {
    router.replace(`/writing/${lesson.id}`).catch(() => {})
  }
}

const closeLesson = () => {
  activeLesson.value = null
  resetItemWorkspace()
  if (route.params.topicId) {
    router.replace('/writing').catch(() => {})
  }
}

const selectItemIndex = (idx) => {
  if (idx < 0 || idx >= activeItems.value.length) return
  currentItemIndex.value = idx
  resetItemWorkspace()
}

const recordItemCompletion = async ({ itemId, score, strokeCount = 0, itemLabel = '', prompt = '', submittedText = '', correctedText = '', feedback = '' }) => {
  const lesson = activeLesson.value
  if (!lesson) return

  const prev = getLessonStats(lesson)
  const mergedIds = Array.from(new Set([...prev.completedIds, itemId]))
  const total = Math.max(1, activeItems.value.length)
  const completedCount = Math.min(total, mergedIds.length)
  const pct = completedCount >= total ? 100 : Math.round((completedCount / total) * 100)
  const bestScore = Math.max(prev.bestScore, score)
  const status = completedCount >= total ? 'completed' : 'in_progress'

  localProgressMap.value[lesson.id] = {
    completed_item_ids: mergedIds,
    completed_count: completedCount,
    progress_percent: pct,
    best_score: bestScore,
    status
  }
  saveLocalProgress()

  // Update local history store immediately
  historyStore.logActivity({
    activity_type: 'writing',
    reference_id: `writing_${lesson.id}`,
    upsert_by_ref: true,
    title: `Luyện viết: ${lesson.title}`,
    category: 'Luyện viết',
    route_path: `/writing/${lesson.id}`,
    score: completedCount,
    total_items: total,
    accuracy_percent: bestScore || pct,
    progress_percent: pct,
    xp_earned: 10,
    status,
    difficulty: lesson.level || 'Trung bình',
    meta: {
      mode: lesson.mode,
      stroke_count: strokeCount,
      last_item: itemLabel
    }
  }, { syncBackend: false })

  if (completedCount >= total) {
    try {
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } })
    } catch (_) {}
  }

  if (localStorage.getItem('oxford_token')) {
    try {
      const res = await axios.post('/api/writing/progress', {
        lesson_id: lesson.id,
        lesson_title: lesson.title,
        mode: lesson.mode,
        completed_item_ids: mergedIds,
        total_items: total,
        score,
        stroke_count: strokeCount,
        item_label: itemLabel,
        prompt: prompt || itemLabel,
        submitted_text: submittedText || itemLabel,
        corrected_text: correctedText || '',
        feedback: feedback || '',
      })
      if (authStore.user && res.data?.data?.total_xp !== undefined) {
        authStore.user.xp_points = res.data.data.total_xp
      }
      authStore.fetchMe()
    } catch (_) {}
  }
}

const handleCanvasEvaluated = async ({ score, strokeCount, targetText }) => {
  const passed = score >= 60
  canvasFeedback.value = {
    score,
    strokeCount,
    message: passed
      ? `Nét bút cân đối và bám sát khung chuẩn (${score}%). Đã lưu tiến độ mục "${targetText}"!`
      : `Bạn có thể bật "Mẫu nét" để căn chỉnh độ cao chữ đều hơn (${score}%). Tiến độ đã được ghi nhận!`
  }

  if (currentItem.value) {
    speakText(currentItem.value.word)
    await recordItemCompletion({
      itemId: currentItem.value.id,
      score,
      strokeCount,
      itemLabel: currentItem.value.word
    })
    toast.success(`Đã lưu nét viết từ "${currentItem.value.word}" (${score}%)!`, 'Luyện viết HiDPI')
  }
}

const evaluateSentenceLocally = (userText, sampleEn, keywords = []) => {
  const cleanUser = userText.trim()
  const lower = cleanUser.toLowerCase()
  const matched = []
  const missing = []
  keywords.forEach(kw => {
    if (lower.includes(String(kw).toLowerCase())) matched.push(kw)
    else missing.push(kw)
  })
  const kwRatio = keywords.length > 0 ? matched.length / keywords.length : 1
  const wordLenScore = Math.min(1, cleanUser.split(/\s+/).length / Math.max(4, (sampleEn || '').split(/\s+/).length * 0.7))
  const punctBonus = /[.!?]$/.test(cleanUser) && /^[A-Z]/.test(cleanUser) ? 10 : 0
  const score = Math.min(100, Math.round(kwRatio * 65 + wordLenScore * 25 + punctBonus))
  const passed = score >= 70

  return {
    score,
    passed,
    matched_keywords: matched,
    missing_keywords: missing,
    sample_en: sampleEn,
    feedback: passed
      ? 'Câu viết đúng trọng tâm, sử dụng tốt từ vựng gợi ý và cấu trúc mạch lạc!'
      : 'Hãy bổ sung các từ khóa gợi ý còn thiếu và kiểm tra viết hoa đầu câu + dấu chấm kết câu.'
  }
}

const submitSentenceEvaluation = async () => {
  if (!currentItem.value || !sentenceDraft.value.trim()) return
  isEvaluating.value = true
  try {
    let evalData = null
    try {
      const res = await axios.post('/api/writing/evaluate', {
        user_text: sentenceDraft.value.trim(),
        sample_en: currentItem.value.sample_en,
        keywords: currentItem.value.keywords || []
      })
      evalData = res.data?.data
    } catch (_) {
      evalData = evaluateSentenceLocally(
        sentenceDraft.value,
        currentItem.value.sample_en,
        currentItem.value.keywords || []
      )
    }

    sentenceEvalResult.value = evalData
    if (evalData.score >= 60) {
      await recordItemCompletion({
        itemId: currentItem.value.id,
        score: evalData.score,
        strokeCount: 0,
        itemLabel: currentItem.value.prompt_vi,
        prompt: currentItem.value.prompt_vi,
        submittedText: sentenceDraft.value.trim(),
        correctedText: evalData.sample_en || currentItem.value.sample_en || '',
        feedback: evalData.feedback || '',
      })
      toast.success(`Điểm câu viết: ${evalData.score}/100! Đã đồng bộ tiến độ.`, 'Chấm điểm câu viết')
    } else {
      toast.warning(`Điểm hiện tại: ${evalData.score}/100. Xem gợi ý để hoàn thiện câu nhé!`, 'Cần bổ sung')
    }
  } finally {
    isEvaluating.value = false
  }
}

const tryOpenFromRoute = () => {
  const topicId = route.params.topicId
  if (!topicId) return
  const found = lessons.value.find(l => String(l.id) === String(topicId))
  if (found && (!activeLesson.value || String(activeLesson.value.id) !== String(found.id))) {
    openLesson(found, { updateUrl: false })
  }
}

watch(() => route.params.topicId, (newId) => {
  if (newId) tryOpenFromRoute()
  else if (activeLesson.value) activeLesson.value = null
})

const fetchWritingLessons = async () => {
  isLoading.value = true
  try {
    const res = await axios.get('/api/writing/lessons')
    const remoteLessons = res.data?.data?.lessons || res.data?.data
    if (Array.isArray(remoteLessons) && remoteLessons.length > 0) {
      lessons.value = remoteLessons
    }
  } catch (_) {
    // Keep FALLBACK_LESSONS gracefully
  } finally {
    isLoading.value = false
    tryOpenFromRoute()
  }
}

onMounted(() => {
  loadLocalProgress()
  fetchWritingLessons()
})

onUnmounted(() => {
  if (keywordTimer) clearTimeout(keywordTimer)
  speech.stopSpeech()
})
</script>

<style scoped>
.bg-writing-hero {
  background: linear-gradient(135deg, #064e40 0%, #0d9488 52%, #3730a3 100%);
}

.hover-card:hover {
  transform: translateY(-3px);
}

.sentence-composer-input {
  resize: vertical;
  min-height: 118px;
  font-size: 16px !important; /* Prevents iOS Safari auto-zoom on focus */
}

.sentence-composer-input:focus {
  border-color: #00b074 !important;
  box-shadow: 0 0 0 3px rgba(0, 176, 116, 0.18) !important;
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
  .touch-btn {
    min-height: 44px;
  }
}

.animate-fade-in {
  animation: writingFadeIn 0.25s ease-out;
}

@keyframes writingFadeIn {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
