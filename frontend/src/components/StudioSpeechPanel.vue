<template>
  <div class="studio-speech-panel card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
      <div>
        <h5 class="fw-black text-teal mb-1">{{ title }}</h5>
        <p class="text-muted fs-8 mb-0">{{ subtitle }}</p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <span v-if="passedCount > 0" class="badge bg-success text-white rounded-pill px-2.5 py-1.5 fs-8 fw-bold">
          <i class="bi bi-mic-fill me-1"></i>Đã đạt {{ passedCount }} / {{ items.length }}
        </span>
        <span class="badge bg-teal text-white rounded-pill px-3 py-1.5 fs-8 fw-bold">
          Đạt &gt;= 80% là qua bài
        </span>
      </div>
    </div>

    <div v-if="items.length === 0" class="text-center py-5 text-muted fs-7">
      <i class="bi bi-mic-mute fs-1 d-block mb-2 opacity-50"></i>
      Chưa có dữ liệu luyện phát âm cho mục này.
    </div>

    <div v-else class="row g-3">
      <div
        v-for="(item, idx) in items"
        :key="item.id ?? idx"
        class="col-12 col-md-6"
      >
        <div class="studio-speech-card card p-3 rounded-4 border shadow-2xs h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div class="min-w-0">
                <h5 class="fw-black text-teal mb-1 ox-text-break" style="line-height: 1.35;">{{ item.term }}</h5>
                <div class="d-flex align-items-center gap-1.5 flex-wrap">
                  <span v-if="item.part_of_speech" class="badge bg-secondary-subtle text-secondary-emphasis border fs-9">
                    {{ item.part_of_speech }}
                  </span>
                  <span v-if="item.phonetic" class="text-muted font-monospace fs-9">
                    {{ item.phonetic }}
                  </span>
                </div>
              </div>
              <div class="d-flex gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  @click="speech.speak(item.term)"
                  class="btn btn-sm btn-outline-teal rounded-circle p-0 d-inline-flex align-items-center justify-content-center shadow-2xs"
                  style="width: 34px; height: 34px;"
                  title="Nghe mẫu chuẩn US"
                >
                  <i class="bi bi-volume-up-fill fs-8"></i>
                </button>
                <button
                  type="button"
                  @click="toggleSpeechForItem(item, idx)"
                  class="btn btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center shadow-2xs transition-all"
                  :class="activeKey === getItemKey(item, idx) && speech.isListening.value ? 'btn-danger animate-mic-pulse text-white' : 'btn-outline-info'"
                  style="width: 34px; height: 34px;"
                  title="Bấm Micro để luyện phát âm AI"
                >
                  <i class="bi" :class="activeKey === getItemKey(item, idx) && speech.isListening.value ? 'bi-record-fill' : 'bi-mic-fill'"></i>
                </button>
              </div>
            </div>

            <div class="fw-bold text-success fs-7 mb-1 ox-text-break">{{ item.meaning_vi || item.definition }}</div>
            <div v-if="item.pattern" class="text-muted fs-8 mb-1 fst-italic ox-text-break">Cấu trúc: {{ item.pattern }}</div>
          </div>

          <!-- Speech Result Box -->
          <div class="mt-2 pt-2 border-top">
            <div
              v-if="activeKey === getItemKey(item, idx) && speech.isListening.value"
              class="alert alert-warning py-1.5 px-2.5 rounded-3 fs-8 mb-0 d-flex align-items-center gap-1.5"
            >
              <span class="spinner-grow spinner-grow-sm text-danger flex-shrink-0"></span>
              <span class="text-truncate">Đang nghe... Đọc to: <strong>"{{ item.term }}"</strong></span>
            </div>
            <div
              v-else-if="speechResults[getItemKey(item, idx)]"
              class="d-flex justify-content-between align-items-center gap-2 fs-8"
            >
              <span class="text-truncate text-muted">
                Bạn đọc: <strong>"{{ speechResults[getItemKey(item, idx)].transcript || '...' }}"</strong>
              </span>
              <span
                class="badge flex-shrink-0"
                :class="speechResults[getItemKey(item, idx)].score >= 80 ? 'bg-success text-white' : 'bg-warning text-dark'"
              >
                {{ speechResults[getItemKey(item, idx)].score }}%
              </span>
            </div>
            <div v-else class="text-muted fs-8 fst-italic text-center">
              Bấm biểu tượng Micro để đọc thử & chấm điểm AI
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useSpeech } from '@/composables/useSpeech'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  keyPrefix: {
    type: String,
    default: 'studio_',
  },
  resetKey: {
    type: [String, Number],
    default: '',
  },
  title: {
    type: String,
    default: '🎙️ Luyện Phát Âm Trực Tiếp Với AI',
  },
  subtitle: {
    type: String,
    default: 'Hệ thống AI nhận diện giọng nói, so sánh phiên âm và chấm điểm độ chính xác cho từng mục!',
  },
})

const emit = defineEmits(['item-passed'])
const speech = useSpeech()

const activeKey = ref(null)
const activeItemRef = ref(null)
const speechResults = ref({})

const getItemKey = (item, idx) => `${props.keyPrefix}${item?.id ?? idx}`

const passedCount = computed(() => {
  return Object.values(speechResults.value).filter(r => r && r.score >= 80).length
})

const toggleSpeechForItem = (item, idx) => {
  const key = getItemKey(item, idx)
  if (activeKey.value === key && speech.isListening.value) {
    speech.stopListening()
    activeKey.value = null
    activeItemRef.value = null
    return
  }
  activeKey.value = key
  activeItemRef.value = item
  speech.startListening(item.term, key)
}

watch(() => speech.isListening.value, (listening) => {
  if (!listening && activeKey.value) {
    const key = activeKey.value
    const item = activeItemRef.value
    const res = speech.itemResults.value[key]
    if (res) {
      speechResults.value[key] = res
      if (res.score >= 80 && item) {
        emit('item-passed', { id: item.id, item, score: res.score })
      }
    }
    activeKey.value = null
    activeItemRef.value = null
  }
})

watch(() => props.resetKey, () => {
  speech.stopListening()
  activeKey.value = null
  activeItemRef.value = null
  speechResults.value = {}
})

onUnmounted(() => {
  speech.stopListening()
})
</script>

<style scoped>
.studio-speech-card {
  background-color: #f8fcfb;
  border-color: #d6ebe3 !important;
  transition: transform 0.2s ease, border-color 0.2s ease;
}
.studio-speech-card:hover {
  border-color: rgba(0, 176, 116, 0.45) !important;
  transform: translateY(-2px);
}
</style>

<style>
[data-bs-theme="dark"] .studio-speech-panel .studio-speech-card {
  background: linear-gradient(155deg, #102722 0%, #14322b 100%) !important;
  border-color: rgba(52, 211, 153, 0.24) !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .studio-speech-panel .studio-speech-card .border-top {
  border-top-color: rgba(148, 210, 190, 0.16) !important;
}
</style>
