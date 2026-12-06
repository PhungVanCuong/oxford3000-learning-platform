<template>
  <Teleport to="body">
    <!-- 1. FLOATING SELECTION ACTION BAR: [Tra nhanh OxVocab] + [Copy] -->
    <Transition name="ox-pop">
      <div
        v-if="selectionBar.visible"
        ref="selectionBarRef"
        class="ox-selection-bar interactive-zone no-flip d-inline-flex align-items-center gap-1.5 p-1.5 rounded-pill shadow-lg"
        :style="{ top: `${selectionBar.y}px`, left: `${selectionBar.x}px` }"
        @mousedown.stop.prevent
        @mouseup.stop
        @click.stop
      >
        <button
          type="button"
          @click.stop="openDictionaryModal(selectionBar.text)"
          class="btn btn-sm ox-btn-lookup rounded-pill px-3 py-1 fw-bold d-inline-flex align-items-center gap-1.5 fs-8 ox-nowrap-btn"
        >
          <i class="bi bi-journal-bookmark-fill text-warning"></i>
          <span>Tra nhanh OxVocab</span>
        </button>

        <button
          type="button"
          @click.stop="copySelectedText(selectionBar.text)"
          class="btn btn-sm ox-btn-copy rounded-pill px-2.5 py-1 fw-bold d-inline-flex align-items-center gap-1 fs-8 ox-nowrap-btn"
          title="Sao chép văn bản đã chọn"
        >
          <i class="bi bi-copy"></i>
          <span>Copy</span>
        </button>
      </div>
    </Transition>

    <!-- 2. OXVOCAB QUICK DICTIONARY MODAL / DRAWER -->
    <Transition name="ox-fade">
      <div
        v-if="modalOpen"
        class="ox-quick-dict-backdrop interactive-zone no-flip d-flex align-items-end align-items-md-center justify-content-center"
        @mousedown.self="closeModal"
        @click.stop
      >
        <div
          class="ox-quick-dict-dialog w-100 rounded-top-4 rounded-md-4 shadow-2xl overflow-hidden d-flex flex-column"
          @click.stop
        >
          <!-- Header -->
          <div class="ox-dict-header px-3.5 px-md-4 py-3 d-flex align-items-center justify-content-between text-white">
            <div class="d-flex align-items-center gap-2">
              <span class="ox-dict-logo rounded-3 d-inline-flex align-items-center justify-content-center">
                <i class="bi bi-book-half text-warning fs-6"></i>
              </span>
              <div>
                <div class="fw-black fs-6 lh-sm">Từ điển tra nhanh OxVocab</div>
                <div class="fs-9 text-white-50">Tra cứu phiên âm US, nghĩa Việt &amp; lưu Sổ từ cá nhân</div>
              </div>
            </div>
            <button
              type="button"
              @click="closeModal"
              class="btn btn-sm text-white-50 hover-text-white rounded-circle p-1.5 border-0"
              aria-label="Đóng từ điển tra nhanh"
            >
              <i class="bi bi-x-lg fs-6 text-white"></i>
            </button>
          </div>

          <!-- Search Input Bar inside Modal -->
          <form @submit.prevent="performLookup(searchQuery)" class="p-3 border-bottom bg-body-tertiary d-flex gap-2">
            <div class="position-relative flex-grow-1">
              <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                type="text"
                class="form-control rounded-pill ps-5 pe-3 py-2 fs-7"
                placeholder="Nhập từ hoặc cụm từ tiếng Anh cần tra..."
                autocomplete="off"
              />
            </div>
            <button type="submit" class="btn btn-teal text-white rounded-pill px-3.5 fw-bold fs-8 ox-nowrap-btn">
              Tra cứu
            </button>
          </form>

          <!-- Body -->
          <div class="ox-dict-body p-3.5 p-md-4 overflow-y-auto">
            <!-- Loading State -->
            <div v-if="isLoading" class="py-5 text-center">
              <div class="spinner-border text-teal mb-2" role="status"></div>
              <div class="fs-8 text-muted fw-semibold">Đang tra cứu dữ liệu từ điển OxVocab...</div>
            </div>

            <!-- Result Found -->
            <div v-else-if="entry" class="d-flex flex-column gap-3">
              <!-- Headword & Actions -->
              <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 pb-2.5 border-bottom">
                <div>
                  <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                    <h3 class="h3 fw-black text-dark-emphasis mb-0">{{ entry.word }}</h3>
                    <span v-if="entry.cefr_level" class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-9 fw-bold">
                      {{ entry.cefr_level }}
                    </span>
                    <span v-if="entry.part_of_speech" class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2.5 py-1 fs-9 fw-semibold text-uppercase">
                      {{ entry.part_of_speech }}
                    </span>
                  </div>

                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span v-if="entry.phonetic_us" class="font-monospace fs-7 text-teal fw-semibold">
                      {{ entry.phonetic_us }}
                    </span>
                    <button
                      type="button"
                      @click="audioStore.speak(entry.word, null, 'en')"
                      class="btn btn-sm btn-outline-teal rounded-pill px-2.5 py-0.5 fs-8 fw-bold d-inline-flex align-items-center gap-1 ox-nowrap-btn"
                    >
                      <i class="bi bi-volume-up-fill"></i>
                      <span>Nghe phát âm</span>
                    </button>
                    <button
                      type="button"
                      @click="copySelectedText(entry.word)"
                      class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-0.5 fs-8 fw-semibold d-inline-flex align-items-center gap-1 ox-nowrap-btn"
                    >
                      <i class="bi bi-copy"></i>
                      <span>Copy</span>
                    </button>
                  </div>
                </div>

                <!-- Save to Personal Notebook -->
                <button
                  type="button"
                  @click="saveToNotebook(entry)"
                  :disabled="isSavingNotebook"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold d-inline-flex align-items-center gap-1.5 ox-nowrap-btn shadow-2xs"
                  :class="isSavedInNotebook ? 'btn-success text-white' : 'btn-warning text-dark'"
                >
                  <i class="bi" :class="isSavedInNotebook ? 'bi-bookmark-check-fill' : 'bi-bookmark-plus-fill'"></i>
                  <span>{{ isSavedInNotebook ? 'Đã lưu Sổ từ' : 'Lưu vào Sổ từ' }}</span>
                </button>
              </div>

              <!-- Vietnamese Meaning -->
              <div class="p-3 rounded-3 ox-meaning-box">
                <div class="fs-9 fw-bold text-uppercase text-teal mb-1 letter-spacing-1">Nghĩa tiếng Việt</div>
                <div class="fs-5 fw-bold text-dark-emphasis">{{ entry.meaning_vi || 'Đang cập nhật nghĩa tiếng Việt' }}</div>
                <div v-if="entry.definition_en" class="fs-8 text-muted mt-1">{{ entry.definition_en }}</div>
              </div>

              <!-- Bilingual Example -->
              <div v-if="entry.example_en" class="p-3 rounded-3 border bg-body-tertiary">
                <div class="d-flex align-items-center justify-content-between mb-1.5">
                  <span class="fs-9 fw-bold text-uppercase text-muted">Câu ví dụ ngữ cảnh</span>
                  <button
                    type="button"
                    @click="audioStore.speak(entry.example_en, null, 'en')"
                    class="btn btn-sm btn-link p-0 text-teal text-decoration-none fw-bold fs-8 ox-nowrap-btn"
                  >
                    <i class="bi bi-volume-up-fill me-1"></i>Nghe câu
                  </button>
                </div>
                <p class="fs-7 fw-semibold text-dark-emphasis mb-1">"{{ entry.example_en }}"</p>
                <p v-if="entry.example_vi" class="fs-8 text-muted fst-italic mb-0">→ {{ entry.example_vi }}</p>
              </div>

              <!-- Related Matches -->
              <div v-if="relatedList.length > 0">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-1.5">Từ liên quan trong kho OxVocab</div>
                <div class="d-flex flex-wrap gap-1.5">
                  <button
                    v-for="rel in relatedList"
                    :key="rel.id || rel.word"
                    type="button"
                    @click="selectRelated(rel)"
                    class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-8 fw-semibold"
                  >
                    {{ rel.word }} <span v-if="rel.meaning_vi" class="text-muted">• {{ rel.meaning_vi }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Empty / Not Found Fallback -->
            <div v-else class="py-4 text-center">
              <i class="bi bi-journal-x fs-2 text-muted d-block mb-2"></i>
              <div class="fw-bold text-dark-emphasis mb-1">Chưa tìm thấy "{{ searchQuery }}" trong từ điển nội bộ</div>
              <p class="fs-8 text-muted mb-3">Bạn có thể nhờ Gia sư AI OxVocab phân tích chi tiết nghĩa, IPA và đặt câu ví dụ song ngữ.</p>
              <button
                type="button"
                @click="explainWithAi"
                :disabled="isAiLoading || !searchQuery.trim()"
                class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold fs-8 ox-nowrap-btn"
              >
                <span v-if="isAiLoading" class="spinner-border spinner-border-sm me-1.5"></span>
                <i v-else class="bi bi-stars text-warning me-1.5"></i>
                <span>Phân tích ngay bằng AI OxVocab</span>
              </button>
            </div>
          </div>

          <!-- Footer Link -->
          <div class="px-3.5 px-md-4 py-2.5 border-top bg-body-tertiary d-flex align-items-center justify-content-between fs-8">
            <span class="text-muted">Mẹo: Bôi đen bất kỳ từ tiếng Anh nào trên Thẻ 3D để tra nhanh</span>
            <router-link
              :to="`/dictionary?q=${encodeURIComponent(searchQuery || '')}`"
              @click="closeModal"
              class="fw-bold text-teal text-decoration-none ox-nowrap-btn"
            >
              Mở Từ điển đầy đủ <i class="bi bi-box-arrow-up-right ms-1"></i>
            </router-link>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import axios from 'axios'
import { useAudioStore } from '@/stores/audioStore'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/composables/useToast'

const NOTEBOOK_STORAGE_KEY = 'oxford_user_notebook'

const audioStore = useAudioStore()
const authStore = useAuthStore()
const toast = useToast()

const selectionBarRef = ref(null)
const searchInputRef = ref(null)

const selectionBar = reactive({
  visible: false,
  text: '',
  x: 0,
  y: 0
})

const modalOpen = ref(false)
const searchQuery = ref('')
const isLoading = ref(false)
const isAiLoading = ref(false)
const isSavingNotebook = ref(false)
const entry = ref(null)
const relatedList = ref([])
const savedWordsTick = ref(0)

function normalizeQuery(raw) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function isLikelyLookupPhrase(text) {
  if (!text || text.length < 2 || text.length > 64) return false
  const words = text.split(/\s+/)
  if (words.length > 6) return false
  return /[a-zA-Z]{2,}/.test(text)
}

function clampBarCoords(rawX, rawY) {
  const vw = window.innerWidth || 390
  const vh = window.innerHeight || 844
  const estWidth = 248
  const estHeight = 46
  const x = Math.min(Math.max(12, rawX - estWidth / 2), Math.max(12, vw - estWidth - 12))
  const y = rawY - estHeight - 10 < 12 ? Math.min(vh - estHeight - 12, rawY + 28) : rawY - estHeight - 10
  return { x, y }
}

function handleTextSelection(e) {
  if (modalOpen.value) return
  if (selectionBarRef.value && e?.target && selectionBarRef.value.contains(e.target)) return
  // Ignore selections inside form inputs/textareas
  const tag = e?.target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || e?.target?.isContentEditable) {
    selectionBar.visible = false
    return
  }

  setTimeout(() => {
    const sel = window.getSelection?.()
    const raw = sel ? sel.toString() : ''
    const cleaned = normalizeQuery(raw)

    if (!sel || sel.isCollapsed || !isLikelyLookupPhrase(cleaned)) {
      selectionBar.visible = false
      return
    }

    try {
      const range = sel.getRangeAt(0)
      const rect = range.getBoundingClientRect()
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        selectionBar.visible = false
        return
      }
      const coords = clampBarCoords(rect.left + rect.width / 2, rect.top)
      selectionBar.text = cleaned
      selectionBar.x = coords.x
      selectionBar.y = coords.y
      selectionBar.visible = true
    } catch (_) {
      selectionBar.visible = false
    }
  }, 20)
}

function handleDocumentMouseDown(e) {
  if (!selectionBar.visible) return
  if (selectionBarRef.value && selectionBarRef.value.contains(e.target)) return
  selectionBar.visible = false
}

async function copySelectedText(text) {
  const value = String(text || '').trim()
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`Đã sao chép "${value}"`, 'Đã sao chép')
  } catch (_) {
    const ta = document.createElement('textarea')
    ta.value = value
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    toast.success(`Đã sao chép "${value}"`, 'Đã sao chép')
  }
  selectionBar.visible = false
}

function normalizeEntry(item, fallbackWord = '') {
  if (!item) return null
  return {
    id: item.id || null,
    word: item.word || item.term || item.phrase || fallbackWord,
    phonetic_us: item.phonetic_us || item.phonetic || item.ipa || '',
    part_of_speech: item.part_of_speech || item.pos || item.type || '',
    cefr_level: item.cefr_level || item.level || '',
    meaning_vi: item.meaning_vi || item.definition || item.meaning || '',
    definition_en: item.definition_en || '',
    example_en: item.example_en || item.example || (Array.isArray(item.examples) ? item.examples[0] : ''),
    example_vi: item.example_vi || ''
  }
}

async function enrichFromFreeDictionary(targetEntry) {
  if (!targetEntry?.word) return targetEntry
  if (targetEntry.phonetic_us) return targetEntry
  const singleWord = targetEntry.word.trim()
  if (singleWord.includes(' ')) return targetEntry

  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(singleWord)}`)
    if (!res.ok) return targetEntry
    const json = await res.json()
    const first = Array.isArray(json) ? json[0] : null
    if (!first) return targetEntry

    if (!targetEntry.phonetic_us) {
      targetEntry.phonetic_us = first.phonetic || first.phonetics?.find((p) => p.text)?.text || ''
    }
    const firstMeaning = first.meanings?.[0]
    if (!targetEntry.part_of_speech && firstMeaning?.partOfSpeech) {
      targetEntry.part_of_speech = firstMeaning.partOfSpeech
    }
    const firstDef = firstMeaning?.definitions?.[0]
    if (!targetEntry.definition_en && firstDef?.definition) {
      targetEntry.definition_en = firstDef.definition
    }
    if (!targetEntry.example_en && firstDef?.example) {
      targetEntry.example_en = firstDef.example
    }
  } catch (_) {
    // Silent optional enrichment
  }
  return targetEntry
}

async function performLookup(rawQuery, presetWordObj = null) {
  const q = normalizeQuery(rawQuery)
  if (!q) return
  searchQuery.value = q
  isLoading.value = true
  entry.value = null
  relatedList.value = []

  try {
    if (presetWordObj && normalizeQuery(presetWordObj.word || presetWordObj.term || presetWordObj.phrase).toLowerCase() === q.toLowerCase()) {
      entry.value = await enrichFromFreeDictionary(normalizeEntry(presetWordObj, q))
    }

    const res = await axios.get('/api/dictionary/lookup', { params: { q } })
    const payload = res.data?.data || res.data || {}
    const exact = payload.exact || payload.word || (Array.isArray(payload.results) ? payload.results[0] : null)
    const suggestions = Array.isArray(payload.suggestions)
      ? payload.suggestions
      : Array.isArray(payload.results)
        ? payload.results.slice(1, 7)
        : []

    if (exact) {
      entry.value = await enrichFromFreeDictionary(normalizeEntry(exact, q))
    }
    relatedList.value = suggestions
      .map((s) => normalizeEntry(s))
      .filter((s) => s && s.word && s.word.toLowerCase() !== (entry.value?.word || '').toLowerCase())
      .slice(0, 6)

    // Fallback search in /api/dictionary/search if /api/dictionary/lookup returned no exact hit
    if (!entry.value) {
      const vRes = await axios.get('/api/dictionary/search', { params: { q, per_page: 12 } })
      const vItems = vRes.data?.data?.items || []
      if (Array.isArray(vItems) && vItems.length > 0) {
        const best = vItems.find((i) => String(i.word || '').toLowerCase() === q.toLowerCase()) || vItems[0]
        entry.value = await enrichFromFreeDictionary(normalizeEntry(best, q))
        relatedList.value = vItems
          .filter((i) => i !== best)
          .map((i) => normalizeEntry(i))
          .slice(0, 5)
      }
    }

    // If still not in local DB, try Free Dictionary API for English definition + IPA
    if (!entry.value) {
      const probe = await enrichFromFreeDictionary({
        id: null,
        word: q,
        phonetic_us: '',
        part_of_speech: '',
        cefr_level: '',
        meaning_vi: '',
        definition_en: '',
        example_en: '',
        example_vi: ''
      })
      if (probe.definition_en || probe.phonetic_us) {
        probe.meaning_vi = probe.meaning_vi || 'Từ mở rộng ngoài Oxford 3000 — bấm AI bên dưới hoặc xem định nghĩa Anh ngữ'
        entry.value = probe
      }
    }
  } catch (_) {
    // Keep preset entry if available
  } finally {
    isLoading.value = false
  }
}

async function explainWithAi() {
  const q = normalizeQuery(searchQuery.value)
  if (!q) return
  isAiLoading.value = true
  try {
    const res = await axios.post('/api/ai/explain', { word: q })
    const data = res.data?.data || {}
    entry.value = {
      id: null,
      word: data.word || q,
      phonetic_us: data.phonetic_us || data.ipa || '',
      part_of_speech: data.part_of_speech || '',
      cefr_level: data.cefr_level || 'AI',
      meaning_vi: data.meaning_vi || data.explanation || 'Đã phân tích bởi Gia sư AI OxVocab',
      definition_en: data.definition_en || '',
      example_en: data.example_en || '',
      example_vi: data.example_vi || ''
    }
  } catch (_) {
    toast.error('Không thể kết nối AI lúc này, vui lòng thử lại.', 'Tra cứu AI')
  } finally {
    isAiLoading.value = false
  }
}

function selectRelated(rel) {
  if (!rel?.word) return
  performLookup(rel.word, rel)
}

function openDictionaryModal(queryText, presetWordObj = null) {
  const cleaned = normalizeQuery(queryText || presetWordObj?.word || presetWordObj?.term || '')
  selectionBar.visible = false
  modalOpen.value = true
  if (cleaned) {
    performLookup(cleaned, presetWordObj)
  }
}

function closeModal() {
  modalOpen.value = false
}

function readLocalNotebook() {
  try {
    const raw = localStorage.getItem(NOTEBOOK_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch (_) {
    return []
  }
}

const isSavedInNotebook = computed(() => {
  void savedWordsTick.value
  if (!entry.value?.word) return false
  const target = entry.value.word.toLowerCase()
  return readLocalNotebook().some((item) => String(item.word || '').toLowerCase() === target)
})

async function saveToNotebook(item) {
  if (!item?.word) return
  isSavingNotebook.value = true
  try {
    const list = readLocalNotebook()
    const target = item.word.toLowerCase()
    const existsIdx = list.findIndex((w) => String(w.word || '').toLowerCase() === target)

    const record = {
      id: item.id || `custom_${Date.now()}`,
      word: item.word,
      phonetic: item.phonetic_us || '',
      phonetic_us: item.phonetic_us || '',
      pos: item.part_of_speech || 'từ vựng',
      part_of_speech: item.part_of_speech || 'vocab',
      cefr_level: item.cefr_level || 'B1',
      meaning: item.meaning_vi || item.definition_en || '',
      meaning_vi: item.meaning_vi || item.definition_en || '',
      example: item.example_en || '',
      example_en: item.example_en || '',
      example_vi: item.example_vi || '',
      mastered: false,
      created_at: Date.now(),
      saved_at: new Date().toISOString()
    }

    if (existsIdx >= 0) {
      list[existsIdx] = { ...list[existsIdx], ...record }
    } else {
      list.unshift(record)
    }

    localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(list))
    savedWordsTick.value++

    if (authStore.isAuthenticated) {
      await axios.post('/api/user/notebook/sync', { words: list }).catch(() => {})
    }

    window.dispatchEvent(new CustomEvent('notebook-updated'))
    window.dispatchEvent(new CustomEvent('oxvocab:notebook-updated'))
    toast.success(`Đã lưu "${item.word}" vào Sổ từ cá nhân!`, 'Sổ từ OxVocab')
  } finally {
    isSavingNotebook.value = false
  }
}

function handleExternalQuickLookup(event) {
  const detail = event?.detail || {}
  openDictionaryModal(detail.query || detail.word || '', detail.wordObj || null)
}

function handleEscapeKey(e) {
  if (e.key === 'Escape' && modalOpen.value) {
    closeModal()
  }
}

onMounted(() => {
  document.addEventListener('mouseup', handleTextSelection)
  document.addEventListener('touchend', handleTextSelection, { passive: true })
  document.addEventListener('mousedown', handleDocumentMouseDown)
  window.addEventListener('oxvocab:quick-lookup', handleExternalQuickLookup)
  window.addEventListener('open-quick-lookup', handleExternalQuickLookup)
  window.addEventListener('keydown', handleEscapeKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('mouseup', handleTextSelection)
  document.removeEventListener('touchend', handleTextSelection)
  document.removeEventListener('mousedown', handleDocumentMouseDown)
  window.removeEventListener('oxvocab:quick-lookup', handleExternalQuickLookup)
  window.removeEventListener('open-quick-lookup', handleExternalQuickLookup)
  window.removeEventListener('keydown', handleEscapeKey)
})
</script>

<style scoped>
.ox-selection-bar {
  position: fixed;
  z-index: 10020;
  background: linear-gradient(135deg, #022c22 0%, #064e3b 100%);
  border: 1px solid rgba(251, 191, 36, 0.55);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
}

.ox-btn-lookup {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  border: none;
}

.ox-btn-lookup:hover {
  background: linear-gradient(135deg, #34d399 0%, #059669 100%);
  color: #ffffff;
}

.ox-btn-copy {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.ox-btn-copy:hover {
  background: rgba(255, 255, 255, 0.24);
  color: #fde68a;
}

.ox-quick-dict-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10030;
  background: rgba(2, 18, 15, 0.62);
  backdrop-filter: blur(4px);
  padding: 0;
}

@media (min-width: 768px) {
  .ox-quick-dict-backdrop {
    padding: 1.25rem;
  }
}

.ox-quick-dict-dialog {
  max-width: 560px;
  max-height: 86vh;
  background: var(--ox-surface-1, #ffffff);
  border: 1px solid var(--ox-border, #dceae7);
}

:global([data-bs-theme="dark"]) .ox-quick-dict-dialog {
  background: #14211f;
  border-color: #2a403c;
  color: #eef7f5;
}

.ox-dict-header {
  background: linear-gradient(135deg, #022c22 0%, #065f46 65%, #047857 100%);
}

.ox-dict-logo {
  width: 38px;
  height: 38px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(251, 191, 36, 0.45);
}

.ox-meaning-box {
  background: rgba(16, 185, 129, 0.09);
  border: 1px solid rgba(16, 185, 129, 0.26);
}

:global([data-bs-theme="dark"]) .ox-meaning-box {
  background: rgba(16, 185, 129, 0.14);
  border-color: rgba(52, 211, 153, 0.3);
}

.ox-pop-enter-active,
.ox-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.16, 1, 0.3, 1);
}

.ox-pop-enter-from,
.ox-pop-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.95);
}

.ox-fade-enter-active,
.ox-fade-leave-active {
  transition: opacity 0.2s ease;
}

.ox-fade-enter-from,
.ox-fade-leave-to {
  opacity: 0;
}
</style>
