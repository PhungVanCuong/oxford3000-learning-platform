<template>
  <div class="studio-quiz-panel card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
    <!-- Quiz Header -->
    <div class="d-flex justify-content-between align-items-start align-items-md-center flex-wrap gap-2 mb-3">
      <div>
        <h5 class="fw-black text-teal mb-1">{{ title }}</h5>
        <p class="text-muted fs-8 mb-0">{{ subtitle }}</p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <span class="badge bg-teal text-white rounded-pill px-3 py-1.5 fs-8 fw-bold">
          Đúng {{ correctCount }} / {{ questions.length }} câu
        </span>
        <button
          type="button"
          @click="resetQuiz"
          class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1 fs-8 fw-bold"
        >
          <i class="bi bi-arrow-repeat me-1"></i> Làm lại đề
        </button>
      </div>
    </div>

    <!-- Live Progress Rail -->
    <div v-if="questions.length > 0" class="mb-3">
      <div class="d-flex justify-content-between align-items-center fs-8 text-muted mb-1">
        <span>Đã trả lời: <strong>{{ answeredCount }} / {{ questions.length }}</strong> câu</span>
        <span class="fw-bold text-teal">{{ progressPercent }}%</span>
      </div>
      <div class="progress" style="height: 7px; border-radius: 999px;">
        <div
          class="progress-bar bg-teal rounded-pill"
          :style="{ width: `${progressPercent}%`, transition: 'width 0.3s ease' }"
        ></div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="questions.length === 0" class="text-center py-5 text-muted fs-7">
      <i class="bi bi-patch-question fs-1 d-block mb-2 opacity-50"></i>
      Chưa có câu hỏi trắc nghiệm cho bài học này.
    </div>

    <!-- Questions List (CEFR Style) -->
    <div v-else class="d-flex flex-column gap-3">
      <div
        v-for="(q, idx) in questions"
        :key="q.id ?? idx"
        class="studio-quiz-card p-3.5 rounded-4 border shadow-2xs"
      >
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <div class="d-flex align-items-center gap-2">
            <span class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-8 fw-bold">
              Câu {{ idx + 1 }}
            </span>
            <span v-if="q.badge" class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2 py-0.5 fs-9">
              {{ q.badge }}
            </span>
          </div>

          <div class="d-flex align-items-center gap-2">
            <button
              v-if="q.audio_text"
              type="button"
              @click="speech.speak(q.audio_text)"
              class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-0.5 fs-9 d-inline-flex align-items-center gap-1"
              title="Nghe phát âm"
            >
              <i class="bi bi-volume-up-fill"></i>
              <span>Nghe</span>
            </button>
            <span
              v-if="userAnswers[idx] !== undefined"
              class="badge rounded-pill px-2.5 py-1 fs-8 fw-bold"
              :class="userAnswers[idx] === q.correct_index ? 'bg-success text-white' : 'bg-danger text-white'"
            >
              {{ userAnswers[idx] === q.correct_index ? `✓ Đúng (+${xpPerCorrect} XP)` : '✕ Chưa đúng' }}
            </span>
          </div>
        </div>

        <!-- Question Prompt -->
        <div class="fs-6 fw-bold mb-2.5 studio-quiz-prompt ox-text-break">
          <template v-if="q.prompt_highlight">
            {{ q.prompt_prefix || 'Từ' }}
            <span class="text-teal fs-5 font-monospace">"{{ q.prompt_highlight }}"</span>
            {{ q.prompt_suffix || 'có nghĩa tiếng Việt là gì?' }}
          </template>
          <template v-else>
            {{ q.prompt }}
          </template>
        </div>

        <!-- 4 Options Grid -->
        <div class="row g-2">
          <div
            v-for="(opt, optIdx) in q.options"
            :key="optIdx"
            class="col-12 col-md-6"
          >
            <button
              type="button"
              @click="chooseOption(idx, optIdx)"
              class="studio-quiz-opt btn btn-sm w-100 text-start p-2.5 rounded-3 border transition-all fs-8 fw-semibold d-flex align-items-center gap-2"
              :class="getOptionClass(idx, optIdx, q.correct_index)"
              :disabled="userAnswers[idx] !== undefined"
            >
              <span
                class="badge rounded-circle flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                :class="getLetterBadgeClass(idx, optIdx, q.correct_index)"
                style="width: 22px; height: 22px;"
              >
                {{ ['A', 'B', 'C', 'D'][optIdx] || (optIdx + 1) }}
              </span>
              <span class="ox-text-break flex-grow-1">{{ opt }}</span>
              <i v-if="userAnswers[idx] !== undefined && optIdx === q.correct_index" class="bi bi-check-circle-fill ms-auto flex-shrink-0"></i>
              <i v-else-if="userAnswers[idx] === optIdx && optIdx !== q.correct_index" class="bi bi-x-circle-fill ms-auto flex-shrink-0"></i>
            </button>
          </div>
        </div>

        <!-- Instant Explanation Box -->
        <div
          v-if="userAnswers[idx] !== undefined && (q.explanation || q.options[q.correct_index])"
          class="studio-quiz-explain mt-2.5 p-2.5 rounded-3 border fs-8"
          :class="userAnswers[idx] === q.correct_index ? 'border-success-subtle' : 'border-warning-subtle'"
        >
          <i class="bi bi-lightbulb-fill text-warning me-1"></i>
          <strong>Đáp án đúng:</strong> {{ q.options[q.correct_index] }}
          <span v-if="q.explanation" class="d-block mt-1 text-muted">{{ q.explanation }}</span>
        </div>
      </div>

      <!-- Completion Summary Card -->
      <div
        v-if="isAllAnswered"
        class="studio-quiz-summary p-4 rounded-4 border text-center shadow-sm mt-2"
      >
        <div class="display-6 mb-1">{{ accuracyPercent >= 80 ? '🏆' : '💪' }}</div>
        <h4 class="fw-black text-teal mb-1">
          {{ accuracyPercent >= 80 ? 'Xuất sắc! Hoàn thành bài trắc nghiệm!' : 'Đã hoàn thành bài kiểm tra!' }}
        </h4>
        <p class="text-muted fs-7 mb-3">
          Bạn trả lời đúng <strong class="text-success">{{ correctCount }} / {{ questions.length }}</strong> câu
          (<strong>{{ accuracyPercent }}%</strong>) • Dự kiến thưởng
          <strong class="text-warning">+{{ correctCount * xpPerCorrect }} XP</strong>
        </p>

        <div class="d-flex justify-content-center flex-wrap gap-2">
          <button
            type="button"
            @click="resetQuiz"
            class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold fs-8"
          >
            <i class="bi bi-arrow-repeat me-1"></i> Làm lại
          </button>
          <button
            v-if="nextActionLabel"
            type="button"
            @click="$emit('next-action')"
            class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold fs-8 shadow-sm"
          >
            <span>{{ nextActionLabel }}</span>
            <i class="bi bi-arrow-right ms-1"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useSpeech } from '@/composables/useSpeech'

const props = defineProps({
  questions: {
    type: Array,
    default: () => [],
  },
  resetKey: {
    type: [String, Number],
    default: '',
  },
  title: {
    type: String,
    default: '📝 Trắc Nghiệm Bài Tập (+XP)',
  },
  subtitle: {
    type: String,
    default: 'Trả lời các câu hỏi trắc nghiệm để củng cố kiến thức và nhận thưởng XP!',
  },
  xpPerCorrect: {
    type: Number,
    default: 10,
  },
  nextActionLabel: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['answer-correct', 'quiz-completed', 'next-action', 'reset-requested'])
const speech = useSpeech()

const userAnswers = ref({})
const hasEmittedCompletion = ref(false)

const answeredCount = computed(() => Object.keys(userAnswers.value).length)

const correctCount = computed(() => {
  return props.questions.reduce((acc, q, idx) => {
    return acc + (userAnswers.value[idx] === q.correct_index ? 1 : 0)
  }, 0)
})

const progressPercent = computed(() => {
  if (!props.questions.length) return 0
  return Math.round((answeredCount.value / props.questions.length) * 100)
})

const accuracyPercent = computed(() => {
  if (!props.questions.length) return 0
  return Math.round((correctCount.value / props.questions.length) * 100)
})

const isAllAnswered = computed(() => {
  return props.questions.length > 0 && answeredCount.value >= props.questions.length
})

const chooseOption = (qIdx, optIdx) => {
  if (userAnswers.value[qIdx] !== undefined) return
  userAnswers.value[qIdx] = optIdx
  const q = props.questions[qIdx]
  if (q && optIdx === q.correct_index) {
    emit('answer-correct', { question: q, index: qIdx })
  }

  if (Object.keys(userAnswers.value).length >= props.questions.length && !hasEmittedCompletion.value) {
    hasEmittedCompletion.value = true
    const masteredIds = props.questions
      .filter((item, idx) => userAnswers.value[idx] === item.correct_index && item.id)
      .map(item => item.id)
    const answers = props.questions.map((item, idx) => ({
      question_id: item.id,
      prompt: item.prompt,
      user_answer: item.options?.[userAnswers.value[idx]] || '',
      correct_answer: item.options?.[item.correct_index] || '',
      is_correct: userAnswers.value[idx] === item.correct_index,
      explanation: item.explanation || '',
    }))
    emit('quiz-completed', {
      score: correctCount.value,
      total: props.questions.length,
      accuracy: accuracyPercent.value,
      masteredIds,
      answers,
    })
  }
}

const resetQuiz = () => {
  userAnswers.value = {}
  hasEmittedCompletion.value = false
  emit('reset-requested')
}

const getOptionClass = (qIdx, optIdx, correctIdx) => {
  const chosen = userAnswers.value[qIdx]
  if (chosen === undefined) return 'studio-opt-idle'
  if (optIdx === correctIdx) return 'btn-success text-white border-success shadow-xs'
  if (chosen === optIdx && optIdx !== correctIdx) return 'btn-danger text-white border-danger shadow-xs'
  return 'studio-opt-muted opacity-75'
}

const getLetterBadgeClass = (qIdx, optIdx, correctIdx) => {
  const chosen = userAnswers.value[qIdx]
  if (chosen === undefined) return 'bg-secondary-subtle text-dark'
  if (optIdx === correctIdx || chosen === optIdx) return 'bg-white text-dark'
  return 'bg-secondary-subtle text-muted'
}

watch(() => props.resetKey, () => {
  userAnswers.value = {}
  hasEmittedCompletion.value = false
})
</script>

<style scoped>
.studio-quiz-card {
  background-color: #f8fcfb;
  border-color: #d6ebe3 !important;
}
.studio-opt-idle {
  background-color: #ffffff;
  color: #1e293b;
  border-color: #d6ebe3 !important;
}
.studio-opt-idle:hover:not(:disabled) {
  border-color: #00b074 !important;
  background-color: #ecfbf5 !important;
}
.studio-opt-muted {
  background-color: #f1f5f9;
  color: #64748b;
  border-color: #e2e8f0 !important;
}
.studio-quiz-explain {
  background-color: #eef7f4;
  color: #13352d;
}
.studio-quiz-summary {
  background: linear-gradient(145deg, #ecfbf5 0%, #f3faf7 100%);
  border-color: #99e2c7 !important;
}
</style>

<style>
[data-bs-theme="dark"] .studio-quiz-panel .studio-quiz-card {
  background: linear-gradient(155deg, #102722 0%, #14322b 100%) !important;
  border-color: rgba(52, 211, 153, 0.24) !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-quiz-prompt {
  color: #f1f5f9 !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-opt-idle {
  background-color: rgba(8, 22, 19, 0.78) !important;
  color: #e2f2ee !important;
  border-color: rgba(52, 211, 153, 0.26) !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-opt-idle:hover:not(:disabled) {
  background-color: rgba(16, 185, 129, 0.2) !important;
  border-color: #34d399 !important;
  color: #ffffff !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-opt-muted {
  background-color: rgba(15, 23, 42, 0.45) !important;
  color: #8ca8a0 !important;
  border-color: rgba(148, 210, 190, 0.14) !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-quiz-explain {
  background-color: rgba(7, 20, 17, 0.75) !important;
  color: #d7efe9 !important;
}

[data-bs-theme="dark"] .studio-quiz-panel .studio-quiz-summary {
  background: linear-gradient(145deg, rgba(16, 52, 43, 0.92) 0%, rgba(12, 39, 33, 0.92) 100%) !important;
  border-color: rgba(52, 211, 153, 0.35) !important;
  color: #e6f4f0 !important;
}
</style>
