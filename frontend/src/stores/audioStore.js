import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

const VIETNAMESE_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/i
const CLOUD_VI_URI = 'oxvocab_cloud_vi'

export function cleanSpeechText(raw) {
  if (!raw) return ''
  return String(raw)
    .replace(/\[.*?\]/g, ' ')
    .replace(/___+/g, ' ')
    .replace(/[*#`_~|>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function segmentBilingualText(text, forceLang = 'auto') {
  const clean = cleanSpeechText(text)
  if (!clean) return []

  if (forceLang === 'vi' || forceLang === 'vi-VN') {
    return [{ text: clean, lang: 'vi-VN' }]
  }
  if (forceLang === 'en' || forceLang === 'en-US' || forceLang === 'en-GB') {
    return [{ text: clean, lang: forceLang === 'en-GB' ? 'en-GB' : 'en-US' }]
  }

  // Purely English (no Vietnamese diacritics)
  if (!VIETNAMESE_REGEX.test(clean)) {
    return [{ text: clean, lang: 'en-US' }]
  }

  // Split around punctuation / delimiters / parentheticals while keeping bilingual runs clean
  const parts = clean.split(/([\n\r]+|:\s+|\s+[–—-]\s+|\s*\([^)]+\)\s*|(?<=[.!?])\s+)/)
  const rawSegments = []

  for (const part of parts) {
    const seg = part.trim().replace(/^[–—:\-()]+|[–—:\-()]+$/g, '').trim()
    if (!seg) continue

    if (VIETNAMESE_REGEX.test(seg)) {
      // Check if it's mostly Vietnamese or contains embedded quoted English phrase
      const quotedEnMatch = seg.match(/^([^"“]+)\s+["“]([A-Za-z0-9\s,'’.?!-]+)["”](.*)$/)
      if (quotedEnMatch) {
        if (quotedEnMatch[1].trim()) rawSegments.push({ text: quotedEnMatch[1].trim(), lang: 'vi-VN' })
        if (quotedEnMatch[2].trim()) rawSegments.push({ text: quotedEnMatch[2].trim(), lang: 'en-US' })
        if (quotedEnMatch[3].trim()) {
          const tail = quotedEnMatch[3].trim()
          rawSegments.push({ text: tail, lang: VIETNAMESE_REGEX.test(tail) ? 'vi-VN' : 'en-US' })
        }
        continue
      }
      rawSegments.push({ text: seg, lang: 'vi-VN' })
    } else if (/[a-zA-Z]/.test(seg)) {
      rawSegments.push({ text: seg, lang: 'en-US' })
    }
  }

  // Merge adjacent segments of same base language
  const merged = []
  for (const item of rawSegments) {
    const baseLang = item.lang.startsWith('vi') ? 'vi' : 'en'
    const last = merged[merged.length - 1]
    if (last && (last.lang.startsWith('vi') ? 'vi' : 'en') === baseLang) {
      last.text = `${last.text}, ${item.text}`
    } else {
      merged.push({ ...item })
    }
  }

  return merged.length ? merged : [{ text: clean, lang: 'vi-VN' }]
}

export const useAudioStore = defineStore('audioStore', () => {
  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

  const rawVoices = ref([])
  const enVoice = ref(localStorage.getItem('oxford_voice_uri') || '')
  const viVoice = ref(localStorage.getItem('oxford_vi_voice_uri') || '')
  const speechRate = ref(parseFloat(localStorage.getItem('oxford_speech_rate') || '1.0'))
  const speechPitch = ref(parseFloat(localStorage.getItem('oxford_speech_pitch') || '1.0'))
  const speechVolume = ref(parseFloat(localStorage.getItem('oxford_speech_volume') || '1.0'))
  const autoPlay = ref(localStorage.getItem('oxford_audio_autoplay') !== 'false')
  const soundEffects = ref(localStorage.getItem('oxford_audio_sfx') !== 'false')

  const isSpeaking = ref(false)
  const isLoadedFromServer = ref(false)
  const isSaving = ref(false)

  let activeRunId = 0
  let activeAudioEl = null

  const refreshVoices = () => {
    if (!synth) return []
    const list = synth.getVoices() || []
    rawVoices.value = list
    return list
  }

  if (synth) {
    refreshVoices()
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoices)
    } else {
      synth.onvoiceschanged = refreshVoices
    }
  }

  const enVoices = computed(() => {
    return rawVoices.value
      .filter(v => v.lang && v.lang.toLowerCase().startsWith('en'))
      .map(v => {
        const lower = v.name.toLowerCase()
        const gender = lower.includes('male') && !lower.includes('female')
          || /david|guy|george|mark|james|paul|richard|eric|christopher|ryan|andrew/.test(lower)
          ? 'male'
          : 'female'
        let region = 'US'
        if (v.lang.includes('GB') || lower.includes('uk') || lower.includes('british')) region = 'UK'
        else if (v.lang.includes('AU') || lower.includes('austral')) region = 'AU'
        else if (v.lang.includes('CA')) region = 'CA'
        return {
          name: v.name,
          voiceURI: v.voiceURI,
          lang: v.lang,
          gender,
          region,
          label: `${v.name} (${region} • ${gender === 'male' ? 'Nam' : 'Nữ'})`
        }
      })
  })

  const viVoices = computed(() => {
    const nativeVi = rawVoices.value
      .filter(v => {
        const l = (v.lang || '').toLowerCase()
        const n = (v.name || '').toLowerCase()
        return l.startsWith('vi') || l.includes('vie') || n.includes('vietnam') || n.includes('tiếng việt') || n.includes('hoaimy') || n.includes('namminh')
      })
      .map(v => ({
        name: v.name,
        voiceURI: v.voiceURI,
        lang: v.lang || 'vi-VN',
        label: `${v.name} (Native ${v.lang || 'vi-VN'})`
      }))

    return [
      ...nativeVi,
      {
        name: 'OxVocab Cloud Tiếng Việt (Chuẩn Nữ)',
        voiceURI: CLOUD_VI_URI,
        lang: 'vi-VN',
        label: 'OxVocab Cloud Tiếng Việt (Dự phòng chất lượng cao)'
      }
    ]
  })

  const findVoiceObject = (targetURI, langPrefix) => {
    const voices = rawVoices.value.length ? rawVoices.value : refreshVoices()
    if (!voices.length) return null

    if (targetURI && targetURI !== CLOUD_VI_URI) {
      const exact = voices.find(v => v.voiceURI === targetURI || v.name === targetURI)
      if (exact) return exact
    }

    if (langPrefix === 'vi') {
      return voices.find(v => {
        const l = (v.lang || '').toLowerCase()
        const n = (v.name || '').toLowerCase()
        return l.startsWith('vi') || l.includes('vie') || n.includes('vietnam') || n.includes('hoaimy') || n.includes('namminh')
      }) || null
    }

    return (
      voices.find(v => v.lang === 'en-US' && v.name.toLowerCase().includes('google')) ||
      voices.find(v => v.lang === 'en-US') ||
      voices.find(v => v.lang && v.lang.toLowerCase().startsWith('en')) ||
      null
    )
  }

  const persistToLocalStorage = () => {
    try {
      localStorage.setItem('oxford_voice_uri', enVoice.value || '')
      localStorage.setItem('oxford_vi_voice_uri', viVoice.value || '')
      localStorage.setItem('oxford_speech_rate', String(speechRate.value))
      localStorage.setItem('oxford_speech_pitch', String(speechPitch.value))
      localStorage.setItem('oxford_speech_volume', String(speechVolume.value))
      localStorage.setItem('oxford_audio_autoplay', String(autoPlay.value))
      localStorage.setItem('oxford_audio_sfx', String(soundEffects.value))
    } catch (_) {}
  }

  const stopSpeech = () => {
    activeRunId++
    if (synth) {
      try {
        synth.cancel()
      } catch (_) {}
    }
    if (activeAudioEl) {
      try {
        activeAudioEl.pause()
        activeAudioEl.src = ''
      } catch (_) {}
      activeAudioEl = null
    }
    isSpeaking.value = false
  }

  const playCloudFallback = (text, lang, rate, volume) => {
    return new Promise((resolve) => {
      try {
        const audio = new Audio(`/api/tts/speak?lang=${encodeURIComponent(lang)}&q=${encodeURIComponent(text.slice(0, 200))}`)
        audio.playbackRate = Math.min(2, Math.max(0.5, Number(rate) || 1.0))
        audio.volume = Math.min(1, Math.max(0, Number(volume) ?? 1.0))
        activeAudioEl = audio
        audio.onended = () => {
          activeAudioEl = null
          resolve()
        }
        audio.onerror = () => {
          activeAudioEl = null
          resolve()
        }
        audio.play().catch(() => {
          activeAudioEl = null
          resolve()
        })
      } catch (_) {
        resolve()
      }
    })
  }

  const speakSegment = (seg, runId, customRate = null, forceVoiceURI = null) => {
    return new Promise((resolve) => {
      if (runId !== activeRunId) {
        resolve()
        return
      }

      const rate = customRate !== null ? Number(customRate) : Number(speechRate.value || 1.0)
      const pitch = Number(speechPitch.value || 1.0)
      const volume = Number(speechVolume.value ?? 1.0)
      const isVi = seg.lang.startsWith('vi')

      const chosenURI = forceVoiceURI || (isVi ? viVoice.value : enVoice.value)
      const nativeVoice = chosenURI === CLOUD_VI_URI ? null : findVoiceObject(chosenURI, isVi ? 'vi' : 'en')

      if (isVi && (!nativeVoice || chosenURI === CLOUD_VI_URI)) {
        playCloudFallback(seg.text, 'vi-VN', rate, volume).then(resolve)
        return
      }

      if (!synth) {
        playCloudFallback(seg.text, seg.lang, rate, volume).then(resolve)
        return
      }

      const utter = new SpeechSynthesisUtterance(seg.text)
      utter.lang = seg.lang
      utter.rate = Math.min(2, Math.max(0.5, rate))
      utter.pitch = Math.min(2, Math.max(0.5, pitch))
      utter.volume = Math.min(1, Math.max(0, volume))
      if (nativeVoice) utter.voice = nativeVoice

      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        resolve()
      }

      // Guard against occasional Chromium SpeechSynthesis hang
      const safetyMs = Math.max(3500, Math.min(20000, seg.text.length * 140))
      const timer = setTimeout(finish, safetyMs)

      utter.onend = () => {
        clearTimeout(timer)
        finish()
      }
      utter.onerror = () => {
        clearTimeout(timer)
        finish()
      }

      try {
        synth.speak(utter)
      } catch (_) {
        clearTimeout(timer)
        finish()
      }
    })
  }

  /**
   * Play single or mixed bilingual text sequentially without overlap
   */
  const speak = async (text, optsOrRate = null, forceLang = 'auto') => {
    if (!text) return
    stopSpeech()
    const runId = activeRunId

    let customRate = null
    let langMode = forceLang
    let forceVoiceURI = null

    if (typeof optsOrRate === 'number') {
      customRate = optsOrRate
    } else if (optsOrRate && typeof optsOrRate === 'object') {
      customRate = optsOrRate.rate ?? null
      langMode = optsOrRate.lang ?? forceLang
      forceVoiceURI = optsOrRate.voiceURI ?? null
    }

    const segments = segmentBilingualText(text, langMode)
    if (!segments.length) return

    isSpeaking.value = true
    try {
      for (const seg of segments) {
        if (runId !== activeRunId) break
        await speakSegment(seg, runId, customRate, forceVoiceURI)
      }
    } finally {
      if (runId === activeRunId) {
        isSpeaking.value = false
      }
    }
  }

  const fetchAudioSettings = async () => {
    try {
      const res = await axios.get('/api/profile/audio-settings')
      const data = res.data?.data
      if (data) {
        enVoice.value = data.en_voice || ''
        viVoice.value = data.vi_voice || ''
        speechRate.value = Number(data.speech_rate ?? 1.0)
        speechPitch.value = Number(data.speech_pitch ?? 1.0)
        speechVolume.value = Number(data.speech_volume ?? 1.0)
        autoPlay.value = data.auto_play !== undefined ? Boolean(data.auto_play) : true
        soundEffects.value = data.sound_effects !== undefined ? Boolean(data.sound_effects) : true
        persistToLocalStorage()
        isLoadedFromServer.value = true
      }
    } catch (_) {}
  }

  const saveAudioSettings = async () => {
    persistToLocalStorage()
    if (!localStorage.getItem('oxford_token')) {
      return { status: 'local', message: 'Đã lưu cài đặt giọng đọc trên thiết bị.' }
    }
    isSaving.value = true
    try {
      const res = await axios.put('/api/profile/audio-settings', {
        en_voice: enVoice.value || '',
        vi_voice: viVoice.value || '',
        speech_rate: Number(speechRate.value || 1.0),
        speech_pitch: Number(speechPitch.value || 1.0),
        speech_volume: Number(speechVolume.value ?? 1.0),
        auto_play: Boolean(autoPlay.value),
        sound_effects: Boolean(soundEffects.value),
      })
      return res.data
    } finally {
      isSaving.value = false
    }
  }

  return {
    enVoices,
    viVoices,
    enVoice,
    viVoice,
    speechRate,
    speechPitch,
    speechVolume,
    autoPlay,
    soundEffects,
    isSpeaking,
    isSaving,
    isLoadedFromServer,
    refreshVoices,
    speak,
    stopSpeech,
    fetchAudioSettings,
    saveAudioSettings,
    persistToLocalStorage,
  }
})
