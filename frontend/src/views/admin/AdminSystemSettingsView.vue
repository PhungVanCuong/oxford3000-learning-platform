<template>
  <div class="admin-settings-view pb-5">
    <div class="card p-4 rounded-4 border shadow-sm bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <span class="badge bg-teal text-white rounded-pill px-3 py-1 fs-8 mb-1.5">CẤU HÌNH TOÀN HỆ THỐNG</span>
          <h2 class="fw-black text-dark-emphasis mb-1">Cấu Hình Gia Sư AI &amp; Âm Thanh Mặc Định ⚙️</h2>
          <p class="text-muted fs-7 mb-0">
            Thiết lập tham số thông minh cho Gia sư AI OxVocab và cấu hình giọng đọc chuẩn Anh–Việt mặc định cho người dùng mới.
          </p>
        </div>

        <button
          type="button"
          @click="saveAllSettings"
          :disabled="isSaving"
          class="btn btn-teal text-white rounded-pill px-4 py-2.5 fw-black fs-7 shadow-sm ox-nowrap-btn"
        >
          <span v-if="isSaving" class="spinner-border spinner-border-sm me-1.5"></span>
          <i v-else class="bi bi-cloud-check-fill me-1.5"></i>
          <span>Lưu toàn bộ cấu hình</span>
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="card p-5 rounded-4 border bg-card-custom text-center">
      <div class="spinner-border text-teal mx-auto mb-2"></div>
      <div class="text-muted fs-7">Đang tải cấu hình hệ thống từ MySQL...</div>
    </div>

    <div v-else class="row g-4">
      <!-- 1. AI TUTOR CONFIGURATION -->
      <div class="col-12 col-lg-6">
        <div class="card p-4 rounded-4 border shadow-sm bg-card-custom h-100">
          <div class="d-flex align-items-center gap-2 mb-3 pb-2.5 border-bottom">
            <span class="rounded-3 p-2 bg-teal-subtle text-teal"><i class="bi bi-robot fs-5"></i></span>
            <div>
              <h5 class="fw-black mb-0 text-dark-emphasis">Gia Sư AI Chatbot OxVocab</h5>
              <div class="fs-8 text-muted">Áp dụng tức thì cho endpoint <code>/api/ai/chat</code></div>
            </div>
          </div>

          <div class="mb-3 form-check form-switch">
            <input id="chkContextAware" v-model="aiConfig.enable_context_aware" class="form-check-input" type="checkbox" />
            <label for="chkContextAware" class="form-check-label fw-bold fs-7">
              Tự động nhận diện ngữ cảnh bài học hiện tại (<code>page_context</code>)
            </label>
            <div class="fs-8 text-muted">Cho phép AI biết học viên đang học chủ đề, bậc CEFR hay chuyên đề ngữ pháp nào.</div>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-12 col-sm-6">
              <div class="d-flex justify-content-between mb-1">
                <label class="form-label fs-7 fw-bold mb-0">Độ sáng tạo (Temperature)</label>
                <span class="badge bg-teal-subtle text-teal">{{ Number(aiConfig.temperature).toFixed(2) }}</span>
              </div>
              <input v-model.number="aiConfig.temperature" type="range" min="0.1" max="1" step="0.05" class="form-range" />
              <div class="d-flex justify-content-between fs-9 text-muted">
                <span>0.1 Chính xác</span><span>0.6 Cân bằng</span><span>1.0 Sáng tạo</span>
              </div>
            </div>

            <div class="col-12 col-sm-6">
              <label class="form-label fs-7 fw-bold mb-1">Giới hạn độ dài phản hồi (Max Tokens)</label>
              <input v-model.number="aiConfig.max_tokens" type="number" min="256" max="4096" step="64" class="form-control rounded-3 fs-7" />
            </div>
          </div>

          <div>
            <label class="form-label fs-7 fw-bold mb-1">Chỉ dẫn sư phạm bổ sung (System Prompt Extra)</label>
            <textarea
              v-model="aiConfig.system_prompt_extra"
              rows="5"
              class="form-control rounded-3 fs-7"
              placeholder="VD: Luôn kèm phiên âm IPA chuẩn Mỹ và 1 câu ví dụ IELTS Academic ngắn gọn khi giải thích từ mới..."
            ></textarea>
          </div>
        </div>
      </div>

      <!-- 2. DEFAULT BILINGUAL AUDIO / TTS CONFIGURATION -->
      <div class="col-12 col-lg-6">
        <div class="card p-4 rounded-4 border shadow-sm bg-card-custom h-100">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2.5 border-bottom">
            <div class="d-flex align-items-center gap-2">
              <span class="rounded-3 p-2 bg-warning-subtle text-warning-emphasis"><i class="bi bi-volume-up-fill fs-5"></i></span>
              <div>
                <h5 class="fw-black mb-0 text-dark-emphasis">Giọng Đọc Song Ngữ Mặc Định</h5>
                <div class="fs-8 text-muted">Cấu hình khởi tạo mặc định cho tài khoản mới &amp; khách</div>
              </div>
            </div>

            <div class="d-flex gap-1.5 flex-wrap">
              <button type="button" @click="previewVoice('en')" class="btn btn-sm btn-outline-teal rounded-pill px-2.5 py-1 fs-8 fw-bold ox-nowrap-btn">
                Thử Anh
              </button>
              <button type="button" @click="previewVoice('vi')" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-8 fw-bold ox-nowrap-btn">
                Thử Việt
              </button>
              <button type="button" @click="previewVoice('auto')" class="btn btn-sm btn-warning text-dark rounded-pill px-2.5 py-1 fs-8 fw-bold ox-nowrap-btn">
                Song ngữ
              </button>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label fs-7 fw-bold mb-1">Giọng Tiếng Anh mặc định</label>
            <select v-model="audioDefaults.en_voice" class="form-select rounded-3 fs-7">
              <option value="">-- Tự động chọn giọng US/UK tốt nhất trên thiết bị --</option>
              <option v-for="v in audioStore.enVoices" :key="v.voiceURI" :value="v.voiceURI">{{ v.label }}</option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label fs-7 fw-bold mb-1">Giọng Tiếng Việt mặc định</label>
            <select v-model="audioDefaults.vi_voice" class="form-select rounded-3 fs-7">
              <option value="">-- Tự động giọng Việt hệ thống / OxVocab Cloud --</option>
              <option v-for="v in audioStore.viVoices" :key="v.voiceURI" :value="v.voiceURI">{{ v.label }}</option>
            </select>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-12 col-sm-4">
              <div class="d-flex justify-content-between mb-1">
                <label class="form-label fs-8 fw-bold mb-0">Tốc độ</label>
                <span class="badge bg-teal-subtle text-teal">{{ Number(audioDefaults.speech_rate).toFixed(2) }}x</span>
              </div>
              <input v-model.number="audioDefaults.speech_rate" type="range" min="0.5" max="1.75" step="0.05" class="form-range" />
            </div>

            <div class="col-12 col-sm-4">
              <div class="d-flex justify-content-between mb-1">
                <label class="form-label fs-8 fw-bold mb-0">Cao độ</label>
                <span class="badge bg-teal-subtle text-teal">{{ Number(audioDefaults.speech_pitch).toFixed(2) }}</span>
              </div>
              <input v-model.number="audioDefaults.speech_pitch" type="range" min="0.5" max="1.5" step="0.05" class="form-range" />
            </div>

            <div class="col-12 col-sm-4">
              <div class="d-flex justify-content-between mb-1">
                <label class="form-label fs-8 fw-bold mb-0">Âm lượng</label>
                <span class="badge bg-teal-subtle text-teal">{{ Math.round(Number(audioDefaults.speech_volume) * 100) }}%</span>
              </div>
              <input v-model.number="audioDefaults.speech_volume" type="range" min="0" max="1" step="0.05" class="form-range" />
            </div>
          </div>

          <div class="d-flex gap-4 flex-wrap pt-2 border-top">
            <div class="form-check form-switch mb-0">
              <input id="defAutoPlay" v-model="audioDefaults.auto_play" class="form-check-input" type="checkbox" />
              <label for="defAutoPlay" class="form-check-label fs-7 fw-semibold">Tự động phát âm thẻ mới</label>
            </div>
            <div class="form-check form-switch mb-0">
              <input id="defSfx" v-model="audioDefaults.sound_effects" class="form-check-input" type="checkbox" />
              <label for="defSfx" class="form-check-label fs-7 fw-semibold">Bật âm thanh hiệu ứng</label>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'

const audioStore = useAudioStore()
const toast = useToast()

const isLoading = ref(true)
const isSaving = ref(false)

const aiConfig = ref({
  temperature: 0.6,
  max_tokens: 1200,
  system_prompt_extra: '',
  enable_context_aware: true
})

const audioDefaults = ref({
  en_voice: '',
  vi_voice: '',
  speech_rate: 1.0,
  speech_pitch: 1.0,
  speech_volume: 1.0,
  auto_play: true,
  sound_effects: true
})

const loadSettings = async () => {
  isLoading.value = true
  try {
    const res = await axios.get('/api/admin/system-settings')
    const data = res.data?.data || {}
    if (data.ai_config) {
      aiConfig.value = { ...aiConfig.value, ...data.ai_config }
    }
    if (data.audio_defaults) {
      audioDefaults.value = { ...audioDefaults.value, ...data.audio_defaults }
    }
  } catch (_) {
    toast.error('Không thể tải cấu hình hệ thống.', 'Hệ thống')
  } finally {
    isLoading.value = false
  }
}

const saveAllSettings = async () => {
  isSaving.value = true
  try {
    const res = await axios.put('/api/admin/system-settings', {
      ai_config: aiConfig.value,
      audio_defaults: audioDefaults.value
    })
    toast.success(res.data?.message || 'Đã lưu cấu hình hệ thống thành công!', 'Cấu hình Hệ thống')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Lỗi khi lưu cấu hình.', 'Hệ thống')
  } finally {
    isSaving.value = false
  }
}

const previewVoice = (mode) => {
  if (mode === 'en') {
    audioStore.speak('Welcome to OxVocab! System audio configuration is active.', audioDefaults.value.speech_rate, 'en')
  } else if (mode === 'vi') {
    audioStore.speak('Xin chào! Cấu hình giọng đọc tiếng Việt mặc định đang hoạt động chuẩn xác.', audioDefaults.value.speech_rate, 'vi')
  } else {
    audioStore.speak(
      'OxVocab AI Tutor: Từ "resilient" có nghĩa là kiên cường và bền bỉ vượt qua thử thách.',
      audioDefaults.value.speech_rate,
      'auto'
    )
  }
}

onMounted(() => {
  audioStore.refreshVoices()
  loadSettings()
})
</script>
