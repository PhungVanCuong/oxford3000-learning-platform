import { ref, computed } from 'vue'
import { useAudioStore } from '@/stores/audioStore'

/**
 * Centralized Speech Composable for OxVocab:
 * - Delegates 100% of Text-to-Speech (Bilingual EN/VI Segmenter, Queue Player,
 *   MySQL-synced Profile Voice/Rate/Pitch/Volume) to `useAudioStore()`.
 * - Provides Web Speech API Speech-to-Text (Pronunciation Scoring) for interactive speaking drills.
 */

const activeRecognitionRef = ref(null)

function levenshtein(a, b) {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      )
    }
  }
  return dp[m][n]
}

function normalizeSpoken(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function useSpeech() {
  const audioStore = useAudioStore()

  // Speech-to-Text (Pronunciation Evaluation) local reactive state
  const isListening = ref(false)
  const listeningId = ref(null)
  const transcript = ref('')
  const pronunciationScore = ref(null)
  const pronunciationFeedback = ref('')
  const itemResults = ref({})

  const availableVoices = computed(() => audioStore.enVoices)
  const availableViVoices = computed(() => audioStore.viVoices)

  const selectedVoiceURI = computed({
    get: () => audioStore.enVoice,
    set: (val) => {
      audioStore.enVoice = val || ''
      audioStore.persistToLocalStorage()
    }
  })

  const selectedViVoiceURI = computed({
    get: () => audioStore.viVoice,
    set: (val) => {
      audioStore.viVoice = val || ''
      audioStore.persistToLocalStorage()
    }
  })

  const selectedSpeed = computed({
    get: () => audioStore.speechRate,
    set: (val) => {
      const parsed = parseFloat(val)
      if (!Number.isNaN(parsed)) {
        audioStore.speechRate = Math.min(1.75, Math.max(0.5, parsed))
        audioStore.persistToLocalStorage()
      }
    }
  })

  const isSpeaking = computed(() => audioStore.isSpeaking)

  const speak = (text, customRate = null, forceLang = 'auto') => {
    if (!text) return Promise.resolve()
    return audioStore.speak(text, customRate, forceLang)
  }

  const stopSpeech = () => {
    audioStore.stopSpeech()
  }

  const setVoice = (voiceURI, lang = 'en') => {
    if (lang === 'vi') {
      audioStore.viVoice = voiceURI || ''
    } else {
      audioStore.enVoice = voiceURI || ''
    }
    audioStore.persistToLocalStorage()
  }

  const setSpeed = (rate) => {
    const parsed = parseFloat(rate)
    if (!Number.isNaN(parsed)) {
      audioStore.speechRate = Math.min(1.75, Math.max(0.5, parsed))
      audioStore.persistToLocalStorage()
    }
  }

  const testVoice = (sampleText = null, lang = 'auto') => {
    const defaultSample =
      lang === 'vi'
        ? 'Xin chào! Đây là giọng đọc tiếng Việt chuẩn của hệ thống OxVocab.'
        : lang === 'bilingual'
          ? 'Welcome to OxVocab! Hệ thống tự động chuyển đổi mượt mà giữa tiếng Anh và tiếng Việt.'
          : 'Hello! Welcome to OxVocab English learning platform. Let us master vocabulary together.'
    return audioStore.speak(sampleText || defaultSample, null, lang === 'bilingual' ? 'auto' : lang)
  }

  const calculateScore = (expectedText, spokenText) => {
    const expected = normalizeSpoken(expectedText)
    const spoken = normalizeSpoken(spokenText)
    if (!expected || !spoken) return 0
    if (expected === spoken) return 100

    const maxLen = Math.max(expected.length, spoken.length)
    const dist = levenshtein(expected, spoken)
    return Math.max(0, Math.min(100, Math.round(((maxLen - dist) / maxLen) * 100)))
  }

  const buildFeedback = (score) => {
    if (score >= 90) return 'Xuất sắc! Phát âm cực kỳ chuẩn xác.'
    if (score >= 75) return 'Rất tốt! Gần như hoàn hảo, hãy giữ nhịp điệu này.'
    if (score >= 55) return 'Khá ổn! Hãy nghe lại mẫu và chú ý âm cuối.'
    return 'Cần luyện thêm! Hãy nghe kỹ phiên âm IPA và đọc chậm rõ từng âm tiết.'
  }

  const stopListening = () => {
    if (activeRecognitionRef.value) {
      try {
        activeRecognitionRef.value.stop()
      } catch (_) {
        // Ignore stop errors
      }
      activeRecognitionRef.value = null
    }
    isListening.value = false
    listeningId.value = null
  }

  const startListening = (expectedText = '', itemId = 'default', onResultCallback = null) => {
    if (typeof window === 'undefined') return
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      pronunciationFeedback.value = 'Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói (Hãy dùng Chrome hoặc Edge).'
      return
    }

    stopSpeech()
    stopListening()

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    isListening.value = true
    listeningId.value = itemId
    transcript.value = ''
    pronunciationScore.value = null
    pronunciationFeedback.value = 'Đang lắng nghe... Hãy phát âm rõ ràng.'

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || ''
      transcript.value = spoken

      if (expectedText) {
        const score = calculateScore(expectedText, spoken)
        const feedback = buildFeedback(score)
        pronunciationScore.value = score
        pronunciationFeedback.value = feedback
        itemResults.value = {
          ...itemResults.value,
          [itemId]: {
            transcript: spoken,
            score,
            feedback
          }
        }
        if (typeof onResultCallback === 'function') {
          onResultCallback({ transcript: spoken, score, feedback })
        }
      } else if (typeof onResultCallback === 'function') {
        onResultCallback({ transcript: spoken, score: null, feedback: '' })
      }
    }

    recognition.onerror = (event) => {
      const code = event?.error || ''
      if (code === 'not-allowed') {
        pronunciationFeedback.value = 'Vui lòng cấp quyền Microphone cho trình duyệt để luyện phát âm.'
      } else if (code === 'no-speech') {
        pronunciationFeedback.value = 'Không nhận được âm thanh. Vui lòng thử nói to hơn.'
      } else {
        pronunciationFeedback.value = 'Chưa nhận diện được giọng nói, vui lòng thử lại.'
      }
      isListening.value = false
      listeningId.value = null
    }

    recognition.onend = () => {
      isListening.value = false
      listeningId.value = null
      activeRecognitionRef.value = null
    }

    activeRecognitionRef.value = recognition
    try {
      recognition.start()
    } catch (_) {
      isListening.value = false
      listeningId.value = null
    }
  }

  return {
    availableVoices,
    availableViVoices,
    selectedVoiceURI,
    selectedViVoiceURI,
    selectedSpeed,
    isSpeaking,
    isListening,
    listeningId,
    transcript,
    pronunciationScore,
    pronunciationFeedback,
    itemResults,
    speak,
    stopSpeech,
    setVoice,
    setSpeed,
    testVoice,
    startListening,
    stopListening,
    calculateScore
  }
}
