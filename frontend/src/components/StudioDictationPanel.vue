<template>
  <div class="studio-dictation-panel card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
      <div>
        <h5 class="fw-black text-teal mb-1">{{ title }}</h5>
        <p class="text-muted fs-8 mb-0">{{ subtitle }}</p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <span v-if="passedCount > 0" class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1.5 fs-8 fw-bold">
          <i class="bi bi-check-circle-fill me-1"></i>Đạt {{ passedCount }} / {{ items.length }}
        </span>
        <span class="badge bg-teal text-white rounded-pill px-3 py-1.5 fs-8 fw-bold">
          Câu {{ items.length > 0 ? currentIndex + 1 : 0 }} / {{ items.length }}
        </span>
      </div>
    </div>

    <div v-if="items.length === 0" class="text-center py-5 text-muted fs-7">
      <i class="bi bi-headphones fs-1 d-block mb-2 opacity-50"></i>
      Chưa có dữ liệu luyện nghe & viết cho mục này.
    </div>

    <div v-else-if="currentItem" class="studio-surface-box p-3.5 p-md-4 rounded-4 border text-center shadow-xs">
      <!-- Progress Mini Strip -->
      <div class="progress mb-3 mx-auto" style="height: 5px; max-width: 420px; border-radius: 999px;">
        <div
          class="progress-bar bg-teal rounded-pill"
          :style="{ width: `${Math.round(((currentIndex + 1) / items.length) * 100)}%`, transition: 'width 0.3s ease' }"
        ></div>
      </div>

      <!-- Audio trigger button -->
      <div class="d-flex justify-content-center align-items-center gap-2 mb-2.5">
        <button
          type="button"
          @click="speakCurrentItem"
          class="btn btn-teal rounded-circle p-0 d-inline-flex align-items-center justify-content-center shadow-sm"
          style="width: 68px; height: 68px;"
          title="Bấm để nghe phát âm chuẩn US"
        >
          <i class="bi bi-volume-up-fill fs-2 text-white"></i>
        </button>
      </div>

      <div class="text-muted fs-8 mb-3">
        Bấm vào biểu tượng loa để nghe âm thanh chuẩn US (nhấn <strong>Enter</strong> để kiểm tra đáp án)
      </div>

      <!-- Meaning hint -->
      <div class="studio-hint-box p-2.5 px-3 rounded-3 border mb-3 fs-7 text-start text-md-center mx-auto" style="max-width: 640px;">
        <span class="text-muted me-1">{{ hintLabel }}:</span>
        <strong class="text-success">{{ currentItem.meaning_vi || currentItem.definition }}</strong>
        <span v-if="currentItem.part_of_speech" class="badge bg-secondary-subtle text-secondary-emphasis border ms-2 fs-8">
          {{ currentItem.part_of_speech }}
        </span>
        <div v-if="currentItem.pattern" class="text-muted fs-8 mt-1 font-monospace">
          <i class="bi bi-diagram-2 text-teal me-1"></i>{{ currentItem.pattern }}
        </div>
      </div>

      <!-- Dictation input form -->
      <div class="mx-auto" style="max-width: 560px;">
        <div class="input-group mb-2">
          <input
            ref="inputRef"
            v-model="userInput"
            @keyup.enter="checkAnswer"
            type="text"
            class="form-control form-control-lg rounded-pill-start px-3 py-2 fs-6 border studio-input"
            :class="{
              'border-success bg-success-subtle text-success fw-bold': checkResult === true,
              'border-danger bg-danger-subtle': checkResult === false
            }"
            :placeholder="placeholder"
            autocomplete="off"
            spellcheck="false"
          />
          <button
            type="button"
            @click="checkAnswer"
            class="btn btn-teal text-white rounded-pill-end px-3.5 fw-bold"
          >
            Kiểm tra
          </button>
        </div>

        <!-- Answer helpers -->
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2.5">
          <div class="d-flex gap-1.5">
            <button
              type="button"
              @click="showAnswer = !showAnswer"
              class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 fs-8 border d-inline-flex align-items-center gap-1"
            >
              <i class="bi" :class="showAnswer ? 'bi-eye-slash' : 'bi-eye'"></i>
              <span>{{ showAnswer ? 'Ẩn đáp án' : 'Xem đáp án' }}</span>
            </button>
            <button
              type="button"
              @click="speakCurrentItem"
              class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1 fs-8 d-inline-flex align-items-center gap-1"
            >
              <i class="bi bi-volume-up-fill"></i>
              <span>Nghe lại</span>
            </button>
          </div>

          <div class="d-flex gap-1.5">
            <button
              type="button"
              @click="prevItem"
              :disabled="currentIndex === 0"
              class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 fs-8"
            >
              ← Trước
            </button>
            <button
              type="button"
              @click="nextItem"
              :disabled="currentIndex >= items.length - 1"
              class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1 fs-8"
            >
              Tiếp →
            </button>
          </div>
        </div>

        <!-- Answer Feedback -->
        <div v-if="checkResult === true" class="mt-3 p-2.5 rounded-3 bg-success-subtle text-success border border-success-subtle fs-7 fw-bold">
          <i class="bi bi-check-circle-fill me-1"></i>
          Chính xác tuyệt đối! Đáp án đúng: "{{ currentItem.term }}"
        </div>
        <div v-else-if="checkResult === false" class="mt-3 p-2.5 rounded-3 bg-danger-subtle text-danger border border-danger-subtle fs-7">
          <i class="bi bi-x-circle-fill me-1"></i>
          Chưa chính xác! Hãy nghe kỹ lại hoặc bấm "Xem đáp án" để đối chiếu nhé.
        </div>

        <div v-if="showAnswer" class="mt-2.5 p-2.5 rounded-3 bg-teal-subtle text-teal border border-teal fs-7 fw-bold">
          Đáp án: <span class="font-monospace text-decoration-underline">{{ currentItem.term }}</span>
        </div>
      </div>

      <!-- Quick Jump Dots -->
      <div v-if="items.length > 1 && items.length <= 30" class="d-flex justify-content-center flex-wrap gap-1.5 mt-3.5 pt-3 border-top">
        <button
          v-for="(item, idx) in items"
          :key="item.id ?? idx"
          type="button"
          @click="jumpTo(idx)"
          class="btn btn-xs rounded-pill fw-bold px-2 py-0.5 fs-9 border"
          :class="idx === currentIndex
            ? 'btn-teal text-white border-teal'
            : (passedIds[item.id ?? idx] ? 'btn-success text-white border-success' : 'btn-outline-secondary')"
        >
          {{ idx + 1 }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useSpeech } from '@/composables/useSpeech'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  resetKey: {
    type: [String, Number],
    default: '',
  },
  title: {
    type: String,
    default: '🎧 Luyện Nghe & Gõ Lại Chính Tả',
  },
  subtitle: {
    type: String,
    default: 'Nghe phát âm chuẩn US và gõ lại đúng chính tả để rèn phản xạ nghe - viết!',
  },
  hintLabel: {
    type: String,
    default: 'Nghĩa tiếng Việt',
  },
  placeholder: {
    type: String,
    default: 'Gõ từ / câu tiếng Anh bạn vừa nghe được...',
  },
})

const emit = defineEmits(['item-mastered'])
const speech = useSpeech()

const currentIndex = ref(0)
const userInput = ref('')
const checkResult = ref(null)
const showAnswer = ref(false)
const passedIds = ref({})
const inputRef = ref(null)

const currentItem = computed(() => props.items[currentIndex.value] || null)
const passedCount = computed(() => Object.keys(passedIds.value).length)

const cleanStr = (s) => (s || '').toLowerCase().trim().replace(/[.,?!:;"'_\-()\/\\\[\]]/g, '').replace(/\s+/g, ' ')

const isMatching = (input, target) => {
  const normInput = cleanStr(input)
  const normTarget = cleanStr(target)
  if (!normInput || !normTarget) return false
  if (normInput === normTarget) return true
  const variants = String(target).split(/[/|]/).map(cleanStr).filter(Boolean)
  return variants.includes(normInput)
}

const speakCurrentItem = () => {
  if (currentItem.value?.term) {
    speech.speak(currentItem.value.term)
  }
}

const checkAnswer = () => {
  if (!currentItem.value) return
  const matched = isMatching(userInput.value, currentItem.value.term)
  checkResult.value = matched
  if (matched) {
    speech.speak(currentItem.value.term)
    const key = currentItem.value.id ?? currentIndex.value
    passedIds.value[key] = true
    emit('item-mastered', { id: currentItem.value.id, item: currentItem.value })
  }
}

const resetQuestionState = () => {
  userInput.value = ''
  checkResult.value = null
  showAnswer.value = false
}

const nextItem = () => {
  if (currentIndex.value < props.items.length - 1) {
    currentIndex.value++
    resetQuestionState()
  }
}

const prevItem = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
    resetQuestionState()
  }
}

const jumpTo = (idx) => {
  currentIndex.value = idx
  resetQuestionState()
}

watch(() => props.resetKey, () => {
  currentIndex.value = 0
  passedIds.value = {}
  resetQuestionState()
})

watch(() => props.items.length, (len) => {
  if (len > 0 && currentIndex.value >= len) {
    currentIndex.value = len - 1
  }
})
</script>

<style scoped>
.studio-surface-box {
  background-color: #f8fcfb;
  border-color: #d6ebe3 !important;
}
.studio-hint-box {
  background-color: #eef7f4;
  border-color: #cfe4dc !important;
}
</style>

<style>
[data-bs-theme="dark"] .studio-dictation-panel .studio-surface-box {
  background: linear-gradient(155deg, #102722 0%, #14322b 100%) !important;
  border-color: rgba(52, 211, 153, 0.24) !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .studio-dictation-panel .studio-hint-box {
  background: rgba(8, 22, 19, 0.72) !important;
  border-color: rgba(52, 211, 153, 0.22) !important;
  color: #d7efe9 !important;
}

[data-bs-theme="dark"] .studio-dictation-panel .studio-input {
  background: rgba(7, 19, 16, 0.88) !important;
  border-color: rgba(52, 211, 153, 0.32) !important;
  color: #f8fafc !important;
}

[data-bs-theme="dark"] .studio-dictation-panel .studio-input::placeholder {
  color: #8bb5ac !important;
}
</style>
