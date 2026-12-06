<template>
  <Teleport to="body">
    <!-- 1. FLOATING SELECTION ACTION BAR: [Dịch Anh → Việt / Việt → Anh] + [Copy] -->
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
          @click.stop="openDictionaryModal(selectionBar.text, null, selectionBar.direction)"
          class="btn btn-sm ox-btn-lookup rounded-pill px-3 py-1 fw-bold d-inline-flex align-items-center gap-1.5 fs-8 ox-nowrap-btn"
        >
          <i class="bi bi-translate text-warning"></i>
          <span>{{ selectionBar.direction === 'vi2en' ? 'Dịch Việt → Anh' : 'Dịch Anh → Việt' }}</span>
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

    <!-- 2. OXVOCAB BIDIRECTIONAL QUICK DICTIONARY & AI TRANSLATION MODAL -->
    <Transition name="ox-fade">
      <div
        v-if="modalOpen"
        class="ox-quick-dict-backdrop interactive-zone no-flip d-flex align-items-end align-items-md-center justify-content-center"
        @mousedown.self="closeModal"
        @click.stop
      >
        <div
          ref="dialogRef"
          class="ox-quick-dict-dialog w-100 rounded-top-4 rounded-md-4 shadow-2xl overflow-hidden d-flex flex-column"
          @click.stop
        >
          <!-- Header -->
          <div class="ox-dict-header text-white">
            <div class="ox-dict-header-brand">
              <span class="ox-dict-logo rounded-3 d-inline-flex align-items-center justify-content-center">
                <i class="bi bi-translate text-warning fs-6"></i>
              </span>
              <div class="ox-dict-header-titles">
                <div class="fw-black fs-6 lh-sm text-truncate">Tra nhanh &amp; Dịch AI Song Ngữ</div>
                <div class="fs-9 text-white-50 text-truncate">Tự động dịch Anh ↔ Việt • Từ, câu &amp; dấu tiếng Việt</div>
              </div>
            </div>
            <button
              type="button"
              @click="closeModal"
              class="btn ox-dict-close-btn text-white border-0"
              aria-label="Đóng từ điển tra nhanh"
            >
              <i class="bi bi-x-lg fs-6 text-white"></i>
            </button>
          </div>

          <!-- Search Input & Direction Switcher -->
          <div class="ox-dict-controls px-3 py-3 border-bottom bg-body-tertiary flex-shrink-0">
            <form @submit.prevent="performLookup(searchQuery, null, preferredDirection)" class="d-flex gap-2 mb-2.5 ox-dict-search-form">
              <div class="position-relative ox-dict-search-wrap">
                <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                <input
                  ref="searchInputRef"
                  v-model="searchQuery"
                  type="text"
                  class="form-control rounded-pill ps-5 pe-3 py-2 fs-7"
                  placeholder="Nhập từ, cụm từ hoặc câu tiếng Anh / tiếng Việt có dấu..."
                  autocomplete="off"
                />
              </div>
              <button type="submit" class="btn btn-teal text-white rounded-pill px-3.5 fw-bold fs-8 ox-nowrap-btn flex-shrink-0">
                Dịch / Tra
              </button>
            </form>

            <!-- Direction Pills -->
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-0.5">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <button
                  v-for="opt in directionOptions"
                  :key="opt.id"
                  type="button"
                  @click="switchDirection(opt.id)"
                  class="btn btn-sm rounded-pill ox-dir-pill fw-semibold"
                  :class="preferredDirection === opt.id ? 'btn-teal text-white' : 'btn-outline-secondary'"
                >
                  {{ opt.label }}
                </button>
              </div>
              <span v-if="resolvedDirection" class="fs-9 fw-bold text-teal">
                {{ resolvedDirection === 'vi2en' ? 'Đang dịch: Việt → Anh' : 'Đang dịch: Anh → Việt' }}
              </span>
            </div>
          </div>

          <!-- Body -->
          <div class="ox-dict-body p-3.5 p-md-4 overflow-y-auto flex-grow-1 min-h-0 ox-thin-scroll">
            <!-- Loading State (Dictionary or Auto-AI) -->
            <div v-if="isLoading || isAiLoading" class="py-5 text-center">
              <div class="spinner-border text-teal mb-2.5" role="status"></div>
              <div class="fs-7 fw-bold text-dark-emphasis mb-1">
                {{ isAiLoading ? 'AI OxVocab đang dịch & phân tích chi tiết...' : 'Đang tra cứu từ điển song ngữ OxVocab...' }}
              </div>
              <div class="fs-8 text-muted">
                {{ resolvedDirection === 'vi2en' ? 'Dịch tiếng Việt → tiếng Anh kèm IPA, ngữ cảnh & ví dụ' : 'Dịch tiếng Anh → tiếng Việt kèm IPA, sắc thái & ví dụ' }}
              </div>
            </div>

            <!-- Result Found (From Local DB or Rich AI Translation) -->
            <div v-else-if="entry" class="d-flex flex-column gap-3">
              <!-- Badges Row: Direction + Source + CEFR + POS -->
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-1.5">
                <div class="d-flex align-items-center flex-wrap gap-1.5">
                  <span class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold ox-dir-badge">
                    {{ entry.direction === 'vi2en' ? '🇻🇳 Việt → Anh 🇬🇧' : '🇬🇧 Anh → Việt 🇻🇳' }}
                  </span>
                  <span
                    class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold"
                    :class="isAiEntry ? 'ox-ai-source-badge' : 'bg-teal text-white'"
                  >
                    <i class="bi me-1" :class="isAiEntry ? 'bi-stars' : 'bi-book-half'"></i>
                    {{ sourceLabel }}
                  </span>
                  <span v-if="entry.cefr_level && entry.cefr_level !== 'AI'" class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fs-9 fw-bold">
                    {{ entry.cefr_level }}
                  </span>
                  <span v-if="entry.part_of_speech" class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2.5 py-1 fs-9 fw-semibold">
                    {{ entry.part_of_speech }}
                  </span>
                </div>

                <!-- Save to Personal Notebook -->
                <button
                  v-if="entry.word_en"
                  type="button"
                  @click="saveToNotebook(entry)"
                  :disabled="isSavingNotebook"
                  class="btn btn-sm rounded-pill px-3 py-1 fw-bold d-inline-flex align-items-center gap-1.5 ox-nowrap-btn shadow-2xs"
                  :class="isSavedInNotebook ? 'btn-success text-white' : 'btn-warning text-dark'"
                >
                  <i class="bi" :class="isSavedInNotebook ? 'bi-bookmark-check-fill' : 'bi-bookmark-plus-fill'"></i>
                  <span>{{ isSavedInNotebook ? 'Đã lưu Sổ từ' : 'Lưu vào Sổ từ' }}</span>
                </button>
              </div>

              <!-- VI -> EN MODE: Show Original Vietnamese Header + Prominent English Translation -->
              <template v-if="entry.direction === 'vi2en'">
                <div class="ox-source-box p-2.5 px-3 rounded-3 border">
                  <div class="fs-9 fw-bold text-uppercase text-muted mb-0.5">Văn bản tiếng Việt gốc</div>
                  <div class="fs-6 fw-bold text-dark-emphasis ox-text-break">{{ entry.source_text || searchQuery }}</div>
                </div>

                <div class="p-3 rounded-3 ox-meaning-box">
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <span class="fs-9 fw-bold text-uppercase text-teal letter-spacing-1">Bản dịch Tiếng Anh chuẩn</span>
                    <button
                      type="button"
                      @click="copySelectedText(entry.translated_text || entry.word_en)"
                      class="btn btn-sm btn-outline-secondary rounded-pill px-2 py-0 fs-9 fw-semibold ox-nowrap-btn"
                    >
                      <i class="bi bi-copy me-1"></i>Copy
                    </button>
                  </div>
                  <div class="fs-4 fw-black text-dark-emphasis ox-text-break mb-1.5">
                    {{ entry.translated_text || entry.word_en }}
                  </div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span v-if="entry.phonetic_us" class="font-monospace fs-8 text-teal fw-semibold">
                      US {{ entry.phonetic_us }}
                    </span>
                    <span v-if="entry.phonetic_uk && entry.phonetic_uk !== entry.phonetic_us" class="font-monospace fs-8 text-muted fw-semibold">
                      UK {{ entry.phonetic_uk }}
                    </span>
                    <button
                      v-if="entry.word_en"
                      type="button"
                      @click="audioStore.speak(entry.word_en, null, 'en')"
                      class="btn btn-sm btn-outline-teal rounded-pill px-2.5 py-0.5 fs-8 fw-bold d-inline-flex align-items-center gap-1 ox-nowrap-btn"
                    >
                      <i class="bi bi-volume-up-fill"></i>
                      <span>Nghe phát âm</span>
                    </button>
                  </div>
                  <div v-if="entry.definition_en" class="fs-8 text-muted mt-2">{{ entry.definition_en }}</div>
                </div>
              </template>

              <!-- EN -> VI MODE: Prominent English Headword + Vietnamese Translation -->
              <template v-else>
                <div class="pb-2.5 border-bottom">
                  <h3 class="h4 fw-black text-dark-emphasis mb-1.5 ox-text-break">
                    {{ entry.word_en || entry.word }}
                  </h3>
                  <div v-if="entry.matched_lemma" class="fs-9 text-muted mb-1.5">
                    Đang hiển thị từ gốc: <strong>{{ entry.matched_lemma }}</strong> (từ chọn: "{{ entry.queried_form }}")
                  </div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span v-if="entry.phonetic_us" class="font-monospace fs-7 text-teal fw-semibold">
                      US {{ entry.phonetic_us }}
                    </span>
                    <span v-if="entry.phonetic_uk && entry.phonetic_uk !== entry.phonetic_us" class="font-monospace fs-8 text-muted fw-semibold">
                      UK {{ entry.phonetic_uk }}
                    </span>
                    <button
                      type="button"
                      @click="audioStore.speak(entry.word_en || entry.word, null, 'en')"
                      class="btn btn-sm btn-outline-teal rounded-pill px-2.5 py-0.5 fs-8 fw-bold d-inline-flex align-items-center gap-1 ox-nowrap-btn"
                    >
                      <i class="bi bi-volume-up-fill"></i>
                      <span>Nghe phát âm</span>
                    </button>
                    <button
                      type="button"
                      @click="copySelectedText(entry.word_en || entry.word)"
                      class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-0.5 fs-8 fw-semibold d-inline-flex align-items-center gap-1 ox-nowrap-btn"
                    >
                      <i class="bi bi-copy"></i>
                      <span>Copy</span>
                    </button>
                  </div>
                </div>

                <!-- Vietnamese Meaning Box -->
                <div class="p-3 rounded-3 ox-meaning-box">
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <span class="fs-9 fw-bold text-uppercase text-teal letter-spacing-1">Nghĩa / Bản dịch Tiếng Việt</span>
                    <button
                      type="button"
                      @click="copySelectedText(entry.translated_text || entry.meaning_vi)"
                      class="btn btn-sm btn-outline-secondary rounded-pill px-2 py-0 fs-9 fw-semibold ox-nowrap-btn"
                    >
                      <i class="bi bi-copy me-1"></i>Copy nghĩa
                    </button>
                  </div>
                  <div class="fs-5 fw-bold text-dark-emphasis ox-text-break">
                    {{ entry.translated_text || entry.meaning_vi || 'Đang cập nhật nghĩa tiếng Việt' }}
                  </div>
                  <div v-if="entry.definition_en" class="fs-8 text-muted mt-1.5">{{ entry.definition_en }}</div>
                </div>
              </template>

              <!-- Upgrade button for Local DB hits so user can get deeper AI breakdown anytime -->
              <div v-if="!isAiEntry" class="d-flex align-items-center justify-content-between gap-2 flex-wrap px-3 py-2 rounded-3 ox-ai-upgrade-bar">
                <span class="fs-8 text-muted">Muốn xem thêm các sắc thái nghĩa, collocations &amp; phân tích ngữ pháp chi tiết?</span>
                <button
                  type="button"
                  @click="explainWithAi(searchQuery, resolvedDirection)"
                  class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1 fs-8 fw-bold ox-nowrap-btn"
                >
                  <i class="bi bi-stars text-warning me-1"></i>Phân tích sâu bằng AI
                </button>
              </div>

              <!-- Detailed Meanings & Nuances (AI) -->
              <div v-if="entry.all_meanings && entry.all_meanings.length > 0" class="p-3 rounded-3 border bg-body-tertiary">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-2">Các nét nghĩa &amp; ngữ cảnh chi tiết</div>
                <div class="d-flex flex-column gap-2">
                  <div v-for="(m, mIdx) in entry.all_meanings" :key="mIdx" class="d-flex align-items-start gap-2 fs-8">
                    <span v-if="m.pos" class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-2 py-0.5 fs-9 flex-shrink-0">
                      {{ m.pos }}
                    </span>
                    <div class="min-w-0">
                      <div class="fw-bold text-dark-emphasis ox-text-break">{{ m.meaning }}</div>
                      <div v-if="m.nuance" class="text-muted fs-9 mt-0.5">{{ m.nuance }}</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Alternative Translations -->
              <div v-if="entry.alternative_translations && entry.alternative_translations.length > 0">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-1.5">Cách diễn đạt thay thế tự nhiên</div>
                <div class="d-flex flex-wrap gap-1.5">
                  <button
                    v-for="(alt, aIdx) in entry.alternative_translations"
                    :key="aIdx"
                    type="button"
                    @click="entry.direction === 'vi2en' ? audioStore.speak(alt, null, 'en') : copySelectedText(alt)"
                    class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-chip-wrap"
                    :title="entry.direction === 'vi2en' ? 'Bấm để nghe phát âm' : 'Bấm để sao chép'"
                  >
                    <i v-if="entry.direction === 'vi2en'" class="bi bi-volume-up text-teal me-1"></i>
                    {{ alt }}
                  </button>
                </div>
              </div>

              <!-- Word-by-Word Breakdown (for phrases & sentences) -->
              <div v-if="entry.word_breakdown && entry.word_breakdown.length > 0" class="p-3 rounded-3 border bg-body-tertiary">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-2">Phân tích từ vựng trọng tâm</div>
                <div class="d-flex flex-column gap-1.5">
                  <div
                    v-for="(wb, wIdx) in entry.word_breakdown"
                    :key="wIdx"
                    class="d-flex align-items-baseline justify-content-between gap-2 pb-1.5 border-bottom border-secondary-subtle ox-breakdown-row"
                  >
                    <div class="min-w-0">
                      <button
                        type="button"
                        @click="performLookup(wb.term, null, 'auto')"
                        class="btn btn-link p-0 fw-bold text-teal text-decoration-none fs-8 me-1.5"
                      >
                        {{ wb.term }}
                      </button>
                      <span v-if="wb.phonetic" class="font-monospace text-muted fs-9 me-1.5">{{ wb.phonetic }}</span>
                      <span class="fs-8 text-dark-emphasis">{{ wb.meaning }}</span>
                    </div>
                    <button
                      type="button"
                      @click="audioStore.speak(wb.term, null, 'en')"
                      class="btn btn-sm btn-link p-0 text-muted flex-shrink-0"
                      title="Nghe phát âm"
                    >
                      <i class="bi bi-volume-up-fill"></i>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Grammar & Usage Note -->
              <div v-if="entry.grammar_note" class="p-3 rounded-3 ox-grammar-note-box">
                <div class="fs-9 fw-bold text-uppercase text-teal mb-1">
                  <i class="bi bi-lightbulb-fill text-warning me-1"></i>Ghi chú ngữ pháp &amp; cách dùng
                </div>
                <div class="fs-8 text-dark-emphasis lh-base ox-text-break">{{ entry.grammar_note }}</div>
              </div>

              <!-- Collocations / Synonyms / Antonyms -->
              <div v-if="(entry.collocations?.length || entry.synonyms?.length || entry.antonyms?.length)" class="d-flex flex-column gap-2">
                <div v-if="entry.collocations?.length">
                  <div class="fs-9 fw-bold text-uppercase text-muted mb-1">Cụm từ đi kèm (Collocations)</div>
                  <div class="d-flex flex-wrap gap-1.5">
                    <span
                      v-for="(col, cIdx) in entry.collocations"
                      :key="cIdx"
                      class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-2.5 py-1 fs-9 fw-semibold ox-chip-wrap"
                    >
                      {{ col }}
                    </span>
                  </div>
                </div>

                <div v-if="entry.synonyms?.length || entry.antonyms?.length" class="d-flex flex-wrap gap-3">
                  <div v-if="entry.synonyms?.length">
                    <div class="fs-9 fw-bold text-uppercase text-muted mb-1">Đồng nghĩa</div>
                    <div class="d-flex flex-wrap gap-1">
                      <button
                        v-for="(syn, sIdx) in entry.synonyms"
                        :key="sIdx"
                        type="button"
                        @click="performLookup(syn, null, 'en2vi')"
                        class="btn btn-sm btn-outline-teal rounded-pill px-2 py-0.5 fs-9 fw-semibold"
                      >
                        {{ syn }}
                      </button>
                    </div>
                  </div>
                  <div v-if="entry.antonyms?.length">
                    <div class="fs-9 fw-bold text-uppercase text-muted mb-1">Trái nghĩa</div>
                    <div class="d-flex flex-wrap gap-1">
                      <button
                        v-for="(ant, anIdx) in entry.antonyms"
                        :key="anIdx"
                        type="button"
                        @click="performLookup(ant, null, 'en2vi')"
                        class="btn btn-sm btn-outline-secondary rounded-pill px-2 py-0.5 fs-9 fw-semibold"
                      >
                        {{ ant }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Bilingual Examples -->
              <div v-if="displayExamples.length > 0" class="p-3 rounded-3 border bg-body-tertiary">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-2">Câu ví dụ song ngữ thực tế</div>
                <div class="d-flex flex-column gap-2.5">
                  <div v-for="(ex, eIdx) in displayExamples" :key="eIdx" class="ox-example-item">
                    <div class="d-flex align-items-start justify-content-between gap-2">
                      <p class="fs-7 fw-semibold text-dark-emphasis mb-0.5 ox-text-break">"{{ ex.en }}"</p>
                      <button
                        type="button"
                        @click="audioStore.speak(ex.en, null, 'en')"
                        class="btn btn-sm btn-link p-0 text-teal text-decoration-none fw-bold fs-8 ox-nowrap-btn flex-shrink-0"
                      >
                        <i class="bi bi-volume-up-fill me-1"></i>Nghe
                      </button>
                    </div>
                    <p v-if="ex.vi" class="fs-8 text-muted fst-italic mb-0 ox-text-break">→ {{ ex.vi }}</p>
                  </div>
                </div>
              </div>

              <!-- Related Matches from Internal DB -->
              <div v-if="relatedList.length > 0">
                <div class="fs-9 fw-bold text-uppercase text-muted mb-1.5">Từ liên quan trong kho OxVocab</div>
                <div class="d-flex flex-wrap gap-1.5">
                  <button
                    v-for="rel in relatedList"
                    :key="rel.id || rel.word"
                    type="button"
                    @click="selectRelated(rel)"
                    class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-chip-wrap"
                  >
                    {{ rel.word }} <span v-if="rel.meaning_vi" class="text-muted">• {{ rel.meaning_vi }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Empty / Error Fallback -->
            <div v-else class="py-4 text-center">
              <i class="bi bi-translate fs-2 text-muted d-block mb-2"></i>
              <div class="fw-bold text-dark-emphasis mb-1">Không thể tải bản dịch cho "{{ searchQuery }}"</div>
              <p class="fs-8 text-muted mb-3">Thử bấm lại để AI dịch và phân tích đầy đủ Anh ↔ Việt.</p>
              <button
                type="button"
                @click="explainWithAi(searchQuery, preferredDirection)"
                :disabled="isAiLoading || !searchQuery.trim()"
                class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold fs-8 ox-nowrap-btn"
              >
                <i class="bi bi-stars text-warning me-1.5"></i>
                <span>Dịch lại bằng AI OxVocab</span>
              </button>
            </div>
          </div>

          <!-- Footer Link & Deep AI Chat Handoff -->
          <div class="px-3.5 px-md-4 py-2.5 border-top bg-body-tertiary d-flex align-items-center justify-content-between flex-wrap gap-2 fs-8 flex-shrink-0">
            <button
              v-if="searchQuery.trim()"
              type="button"
              @click="askFullAiTutor"
              class="btn btn-sm btn-link p-0 fw-bold text-teal text-decoration-none ox-nowrap-btn"
            >
              <i class="bi bi-chat-dots-fill me-1"></i>Hỏi sâu hơn với Gia sư AI
            </button>
            <span v-else class="text-muted fs-9">Mẹo: Bôi đen bất kỳ chữ Anh hoặc Việt nào ở mọi nơi trên web để dịch nhanh</span>

            <router-link
              :to="`/dictionary?q=${encodeURIComponent(entry?.word_en || searchQuery || '')}`"
              @click="closeModal"
              class="fw-bold text-teal text-decoration-none ox-nowrap-btn ms-auto"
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
import { ref, reactive, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import axios from 'axios'
import { useAudioStore } from '@/stores/audioStore'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/composables/useToast'

const NOTEBOOK_STORAGE_KEY = 'oxford_user_notebook'

const audioStore = useAudioStore()
const authStore = useAuthStore()
const toast = useToast()

const selectionBarRef = ref(null)
const dialogRef = ref(null)
const searchInputRef = ref(null)

const selectionBar = reactive({
  visible: false,
  text: '',
  direction: 'en2vi',
  x: 0,
  y: 0
})

const directionOptions = [
  { id: 'auto', label: '✨ Tự động' },
  { id: 'en2vi', label: '🇬🇧 Anh → Việt' },
  { id: 'vi2en', label: '🇻🇳 Việt → Anh' }
]

const modalOpen = ref(false)
const searchQuery = ref('')
const preferredDirection = ref('auto')
const resolvedDirection = ref('en2vi')
const isLoading = ref(false)
const isAiLoading = ref(false)
const isSavingNotebook = ref(false)
const entry = ref(null)
const relatedList = ref([])
const savedWordsTick = ref(0)

let lookupSeq = 0
let selectionDebounceTimer = null

const VI_DIACRITIC_REGEX = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựýỳỷỹỵ]/i
const VI_UNACCENTED_MARKERS = new Set([
  'khong', 'toi', 'ban', 'minh', 'chung', 'nguoi', 'hoc', 'tieng', 'viet',
  'chao', 'cam', 'xin', 'ngay', 'thang', 'nam', 'nha', 'lam', 'viec', 'di',
  'cua', 'cho', 'voi', 'nhung', 'duoc', 'rat', 'nhieu', 'muon', 'biet',
  'thich', 'yeu', 'vui', 'buon', 'dep', 'tot', 'nhanh', 'cham', 'trong',
  'ngoai', 'tren', 'duoi', 'nay', 'kia', 'gi', 'sao', 'dau', 'nao', 'tu', 'vung',
  'cau', 'dich', 'nghia', 'bai', 'tap', 'thi', 'diem', 'truong', 'lop'
])

function detectDirectionClient(text) {
  const s = String(text || '').trim()
  if (!s) return 'en2vi'
  if (VI_DIACRITIC_REGEX.test(s)) return 'vi2en'

  const tokens = s.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean)
  if (tokens.length >= 2) {
    let hits = 0
    for (const tok of tokens) {
      if (VI_UNACCENTED_MARKERS.has(tok)) hits++
    }
    if (hits >= 2 && hits / tokens.length >= 0.45) {
      return 'vi2en'
    }
  }
  return 'en2vi'
}

/**
 * Clean outer decorative punctuation while preserving 100% of Vietnamese diacritics,
 * English words, apostrophes, hyphens, and inner sentence punctuation.
 */
function normalizeQuery(raw) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s"'“”‘’«»()[\]{}<>,;:•·—–|→←]+|[\s"'“”‘’«»()[\]{}<>,;:•·—–|→←]+$/g, '')
    .trim()
}

function isLikelyLookupPhrase(text) {
  if (!text || text.length < 1 || text.length > 500) return false
  return /\p{L}/u.test(text)
}

function clampBarCoords(rawX, rawY) {
  const vw = window.innerWidth || 390
  const vh = window.innerHeight || 844
  const estWidth = selectionBarRef.value?.offsetWidth || 256
  const estHeight = 46
  const x = Math.min(Math.max(12, rawX - estWidth / 2), Math.max(12, vw - estWidth - 12))
  const y = rawY - estHeight - 10 < 12 ? Math.min(vh - estHeight - 12, rawY + 28) : rawY - estHeight - 10
  return { x, y }
}

function getActiveSelectionInfo(eventTarget = null) {
  // 1. Standard DOM selection anywhere on the page
  const sel = window.getSelection?.()
  if (sel && !sel.isCollapsed) {
    const anchorNode = sel.anchorNode
    const anchorEl = anchorNode?.nodeType === 1 ? anchorNode : anchorNode?.parentElement
    if (anchorEl && (dialogRef.value?.contains(anchorEl) || selectionBarRef.value?.contains(anchorEl))) {
      return null
    }
    const cleaned = normalizeQuery(sel.toString())
    if (isLikelyLookupPhrase(cleaned)) {
      try {
        const range = sel.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        if (rect && (rect.width > 0 || rect.height > 0)) {
          return { text: cleaned, x: rect.left + rect.width / 2, y: rect.top }
        }
      } catch (_) {}
    }
  }

  // 2. Highlighted text inside <input> or <textarea> (outside QuickLookup modal itself)
  const el = eventTarget && (eventTarget.tagName === 'INPUT' || eventTarget.tagName === 'TEXTAREA')
    ? eventTarget
    : document.activeElement
  if (
    el &&
    (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') &&
    !dialogRef.value?.contains(el) &&
    !selectionBarRef.value?.contains(el) &&
    typeof el.selectionStart === 'number' &&
    typeof el.selectionEnd === 'number' &&
    el.selectionEnd > el.selectionStart
  ) {
    const type = (el.getAttribute('type') || 'text').toLowerCase()
    if (el.tagName === 'TEXTAREA' || ['text', 'search', 'url', 'email'].includes(type)) {
      const cleaned = normalizeQuery(el.value.slice(el.selectionStart, el.selectionEnd))
      if (isLikelyLookupPhrase(cleaned)) {
        const rect = el.getBoundingClientRect()
        if (rect && (rect.width > 0 || rect.height > 0)) {
          return { text: cleaned, x: rect.left + rect.width / 2, y: rect.top }
        }
      }
    }
  }

  return null
}

function updateSelectionBarFromDOM(eventTarget = null) {
  if (modalOpen.value) return
  if (eventTarget && (selectionBarRef.value?.contains(eventTarget) || dialogRef.value?.contains(eventTarget))) {
    return
  }

  const info = getActiveSelectionInfo(eventTarget)
  if (!info) {
    selectionBar.visible = false
    return
  }

  const coords = clampBarCoords(info.x, info.y)
  selectionBar.text = info.text
  selectionBar.direction = detectDirectionClient(info.text)
  selectionBar.x = coords.x
  selectionBar.y = coords.y
  selectionBar.visible = true

  nextTick(() => {
    if (!selectionBar.visible || !selectionBarRef.value) return
    const adjusted = clampBarCoords(info.x, info.y)
    selectionBar.x = adjusted.x
    selectionBar.y = adjusted.y
  })
}

function handleTextSelection(e) {
  if (modalOpen.value) return
  if (e?.target && (selectionBarRef.value?.contains(e.target) || dialogRef.value?.contains(e.target))) return
  clearTimeout(selectionDebounceTimer)
  selectionDebounceTimer = setTimeout(() => {
    updateSelectionBarFromDOM(e?.target || null)
  }, 30)
}

function handleSelectionChange() {
  if (modalOpen.value) return
  clearTimeout(selectionDebounceTimer)
  selectionDebounceTimer = setTimeout(() => {
    updateSelectionBarFromDOM(null)
  }, 180)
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
    toast.success(`Đã sao chép "${value.length > 40 ? value.slice(0, 40) + '…' : value}"`, 'Đã sao chép')
  } catch (_) {
    const ta = document.createElement('textarea')
    ta.value = value
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    toast.success('Đã sao chép văn bản!', 'Đã sao chép')
  }
  selectionBar.visible = false
}

function normalizeEntry(item, fallbackQuery = '', direction = 'en2vi') {
  if (!item) return null
  const dir = item.direction || direction || 'en2vi'
  const rawWordEn = String(item.word_en || item.word || item.term || item.phrase || '').trim()
  const rawMeaningVi = String(item.meaning_vi || item.definition || item.meaning || '').trim()
  const rawTranslated = String(item.translated_text || '').trim()
  const srcLower = String(item.source_text || fallbackQuery || '').trim().toLowerCase()

  let wordEn = rawWordEn || (dir === 'en2vi' ? fallbackQuery : '')
  let meaningVi = rawMeaningVi || (dir === 'vi2en' ? fallbackQuery : '')
  let translated = rawTranslated || (dir === 'vi2en' ? wordEn : meaningVi)

  if (dir === 'vi2en') {
    if (translated.toLowerCase() === srcLower && wordEn && wordEn.toLowerCase() !== srcLower) {
      translated = wordEn
    }
    if (!wordEn && translated && translated.toLowerCase() !== srcLower) {
      wordEn = translated
    }
  } else if (translated.toLowerCase() === srcLower && meaningVi && meaningVi.toLowerCase() !== srcLower) {
    translated = meaningVi
  }

  const examples = []
  if (Array.isArray(item.examples)) {
    for (const ex of item.examples) {
      if (typeof ex === 'string' && ex.trim()) {
        examples.push({ en: ex.trim(), vi: '' })
      } else if (ex && typeof ex === 'object' && ex.en) {
        examples.push({ en: String(ex.en).trim(), vi: String(ex.vi || '').trim() })
      }
    }
  }
  if (examples.length === 0 && (item.example_en || item.example)) {
    examples.push({
      en: String(item.example_en || item.example).trim(),
      vi: String(item.example_vi || '').trim()
    })
  }

  return {
    id: item.id || null,
    source: item.source || 'oxford_3000',
    direction: dir,
    detected_lang: item.detected_lang || (dir === 'vi2en' ? 'vi' : 'en'),
    source_text: item.source_text || fallbackQuery,
    word: wordEn,
    word_en: wordEn,
    translated_text: translated,
    matched_lemma: item.matched_lemma || '',
    queried_form: item.queried_form || '',
    phonetic_us: item.phonetic_us || item.phonetic || item.ipa || '',
    phonetic_uk: item.phonetic_uk || '',
    part_of_speech: item.part_of_speech || item.pos || item.type || '',
    cefr_level: item.cefr_level || item.level || '',
    meaning_vi: meaningVi,
    definition_en: item.definition_en || '',
    all_meanings: Array.isArray(item.all_meanings) ? item.all_meanings : [],
    alternative_translations: Array.isArray(item.alternative_translations) ? item.alternative_translations : [],
    word_breakdown: Array.isArray(item.word_breakdown) ? item.word_breakdown : [],
    grammar_note: item.grammar_note || '',
    collocations: Array.isArray(item.collocations) ? item.collocations : [],
    synonyms: Array.isArray(item.synonyms) ? item.synonyms : [],
    antonyms: Array.isArray(item.antonyms) ? item.antonyms : [],
    examples,
    example_en: examples[0]?.en || '',
    example_vi: examples[0]?.vi || ''
  }
}

const isAiEntry = computed(() => {
  const src = entry.value?.source || ''
  return src === 'gemini_ai' || src === 'ai_translate_fallback' || src === 'offline_fallback'
})

const sourceLabel = computed(() => {
  const src = entry.value?.source || ''
  if (src === 'gemini_ai') return 'Dịch chi tiết Gemini AI'
  if (src === 'ai_translate_fallback') return 'Dịch thông minh AI'
  if (src === 'curriculum') return 'Lộ trình 25 Chủ đề'
  if (src === 'phrasal_verb') return 'Kho Cụm từ OxVocab'
  return 'Từ điển OxVocab'
})

const displayExamples = computed(() => {
  if (!entry.value) return []
  if (Array.isArray(entry.value.examples) && entry.value.examples.length > 0) {
    return entry.value.examples
  }
  if (entry.value.example_en) {
    return [{ en: entry.value.example_en, vi: entry.value.example_vi || '' }]
  }
  return []
})

async function enrichOfflineViaBrowser(baseEntry, rawQuery, direction) {
  const sl = direction === 'vi2en' ? 'vi' : 'en'
  const tl = direction === 'vi2en' ? 'en' : 'vi'
  let translatedText = ''
  const allMeanings = []
  const alternatives = []
  let posDetected = baseEntry.part_of_speech || ''

  try {
    const tUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&dt=bd&q=${encodeURIComponent(rawQuery)}`
    const tResp = await fetch(tUrl)
    if (tResp.ok) {
      const json = await tResp.json()
      if (Array.isArray(json?.[0])) {
        translatedText = json[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('').trim()
      }
      if (Array.isArray(json?.[1])) {
        for (const group of json[1].slice(0, 4)) {
          if (!Array.isArray(group) || !group[0]) continue
          const gPos = String(group[0])
          if (!posDetected) posDetected = gPos
          const terms = Array.isArray(group[1]) ? group[1].slice(0, 5) : []
          if (terms.length > 0) {
            allMeanings.push({
              pos: gPos,
              meaning: terms.join(', '),
              nuance: direction === 'vi2en' ? 'Từ tương đương tiếng Anh' : 'Nghĩa thông dụng tiếng Việt'
            })
            for (const term of terms.slice(0, 3)) {
              if (term.toLowerCase() !== translatedText.toLowerCase() && !alternatives.includes(term)) {
                alternatives.push(term)
              }
            }
          }
        }
      }
    }
  } catch (_) {}

  if (!translatedText) return baseEntry

  const wordEn = direction === 'vi2en' ? translatedText : rawQuery
  const meaningVi = direction === 'en2vi' ? translatedText : rawQuery
  let phoneticUs = baseEntry.phonetic_us || ''
  let definitionEn = baseEntry.definition_en || ''
  let exampleEn = baseEntry.example_en || ''
  let synonyms = Array.isArray(baseEntry.synonyms) ? [...baseEntry.synonyms] : []

  if (/^[a-zA-Z-]{2,32}$/.test(wordEn.trim())) {
    try {
      const dResp = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(wordEn.trim())}`)
      if (dResp.ok) {
        const dJson = await dResp.json()
        const first = Array.isArray(dJson) ? dJson[0] : null
        if (first) {
          if (!phoneticUs) {
            phoneticUs = first.phonetic || first.phonetics?.find((p) => p.text)?.text || ''
          }
          const m0 = first.meanings?.[0]
          if (m0) {
            if (!posDetected && m0.partOfSpeech) posDetected = m0.partOfSpeech
            const d0 = m0.definitions?.[0]
            if (!definitionEn && d0?.definition) definitionEn = d0.definition
            if (!exampleEn && d0?.example) exampleEn = d0.example
            if (synonyms.length === 0 && Array.isArray(m0.synonyms)) {
              synonyms = m0.synonyms.slice(0, 5)
            }
          }
        }
      }
    } catch (_) {}
  }

  const examples = Array.isArray(baseEntry.examples) && baseEntry.examples.length > 0
    ? baseEntry.examples
    : (exampleEn ? [{ en: exampleEn, vi: '' }] : [])

  return {
    ...baseEntry,
    source: 'ai_translate_fallback',
    direction,
    source_text: rawQuery,
    word: wordEn,
    word_en: wordEn,
    translated_text: translatedText,
    meaning_vi: meaningVi,
    phonetic_us: phoneticUs,
    part_of_speech: posDetected,
    definition_en: definitionEn,
    all_meanings: allMeanings.length > 0 ? allMeanings : baseEntry.all_meanings,
    alternative_translations: alternatives.slice(0, 4),
    synonyms,
    examples,
    example_en: examples[0]?.en || '',
    example_vi: examples[0]?.vi || '',
    grammar_note: direction === 'vi2en'
      ? 'Bản dịch đầy đủ từ tiếng Việt sang tiếng Anh. Bạn có thể bấm nghe phát âm hoặc lưu ngay vào Sổ từ cá nhân.'
      : 'Bản dịch đầy đủ từ tiếng Anh sang tiếng Việt. Bấm "Hỏi sâu hơn với Gia sư AI" để xem phân tích câu chuyên sâu.'
  }
}

async function explainWithAi(rawText = searchQuery.value, direction = preferredDirection.value, seq = null) {
  const q = normalizeQuery(rawText)
  if (!q) return
  const activeSeq = seq ?? ++lookupSeq
  isAiLoading.value = true
  try {
    const res = await axios.post('/api/ai/translate', {
      text: q,
      direction: direction || 'auto'
    })
    if (activeSeq !== lookupSeq) return
    const data = res.data?.data || {}
    resolvedDirection.value = data.direction || (direction === 'auto' ? detectDirectionClient(q) : direction)
    let normalized = normalizeEntry(data, q, resolvedDirection.value)
    if (normalized?.source === 'offline_fallback') {
      normalized = await enrichOfflineViaBrowser(normalized, q, resolvedDirection.value)
      if (activeSeq !== lookupSeq) return
    }
    entry.value = normalized
  } catch (_) {
    if (activeSeq !== lookupSeq) return
    const fallbackDir = direction === 'auto' ? detectDirectionClient(q) : direction
    resolvedDirection.value = fallbackDir
    const base = normalizeEntry({ source: 'offline_fallback', source_text: q }, q, fallbackDir)
    const enriched = await enrichOfflineViaBrowser(base, q, fallbackDir)
    if (activeSeq !== lookupSeq) return
    if (enriched.source !== 'offline_fallback') {
      entry.value = enriched
    } else {
      toast.error('Không thể kết nối dịch AI lúc này, vui lòng thử lại.', 'Dịch AI OxVocab')
    }
  } finally {
    if (activeSeq === lookupSeq) {
      isAiLoading.value = false
    }
  }
}

async function performLookup(rawQuery, presetWordObj = null, requestedDir = preferredDirection.value) {
  const q = normalizeQuery(rawQuery)
  if (!q) return

  const mySeq = ++lookupSeq
  searchQuery.value = q
  const dirToUse = requestedDir || 'auto'
  resolvedDirection.value = dirToUse === 'auto' ? detectDirectionClient(q) : dirToUse

  isLoading.value = true
  isAiLoading.value = false
  entry.value = null
  relatedList.value = []

  try {
    if (
      presetWordObj &&
      normalizeQuery(presetWordObj.word || presetWordObj.term || presetWordObj.phrase).toLowerCase() === q.toLowerCase()
    ) {
      entry.value = normalizeEntry(presetWordObj, q, 'en2vi')
    }

    const res = await axios.get('/api/dictionary/lookup', {
      params: { q, direction: dirToUse }
    })
    if (mySeq !== lookupSeq) return

    const payload = res.data?.data || res.data || {}
    const serverDir = payload.direction || resolvedDirection.value
    resolvedDirection.value = serverDir

    const exact = payload.exact || null
    const suggestions = Array.isArray(payload.suggestions) ? payload.suggestions : []

    if (exact) {
      entry.value = normalizeEntry(exact, q, serverDir)
    }

    relatedList.value = suggestions
      .map((s) => normalizeEntry(s, s.word || '', serverDir))
      .filter((s) => s && s.word && s.word.toLowerCase() !== (entry.value?.word || '').toLowerCase())
      .slice(0, 6)

    // Automatically invoke rich AI translation whenever not in local dictionary (or full sentence / Vietnamese phrase)
    if (!entry.value || payload.needs_ai) {
      isLoading.value = false
      await explainWithAi(q, serverDir, mySeq)
      return
    }
  } catch (_) {
    if (mySeq !== lookupSeq) return
    if (!entry.value) {
      isLoading.value = false
      await explainWithAi(q, resolvedDirection.value, mySeq)
      return
    }
  } finally {
    if (mySeq === lookupSeq) {
      isLoading.value = false
    }
  }
}

function switchDirection(dirId) {
  preferredDirection.value = dirId
  if (searchQuery.value.trim()) {
    performLookup(searchQuery.value, null, dirId)
  }
}

function selectRelated(rel) {
  if (!rel?.word) return
  preferredDirection.value = 'en2vi'
  performLookup(rel.word, rel, 'en2vi')
}

function openDictionaryModal(queryText, presetWordObj = null, initialDirection = 'auto') {
  const cleaned = normalizeQuery(queryText || presetWordObj?.word || presetWordObj?.term || '')
  selectionBar.visible = false
  modalOpen.value = true
  preferredDirection.value = 'auto'
  if (cleaned) {
    performLookup(cleaned, presetWordObj, initialDirection || 'auto')
  }
}

function closeModal() {
  modalOpen.value = false
}

function askFullAiTutor() {
  const q = normalizeQuery(searchQuery.value)
  if (!q) return
  const dirLabel = resolvedDirection.value === 'vi2en' ? 'tiếng Việt sang tiếng Anh' : 'tiếng Anh sang tiếng Việt'
  closeModal()
  window.dispatchEvent(new CustomEvent('open-ai-chat', {
    detail: {
      prompt: `Hãy dịch chi tiết từ ${dirLabel}, phân tích ngữ pháp, sắc thái và cho 3 ví dụ song ngữ cho: "${q}"`
    }
  }))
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
  const targetWord = entry.value?.word_en || entry.value?.word
  if (!targetWord) return false
  const target = targetWord.toLowerCase()
  return readLocalNotebook().some((item) => String(item.word || '').toLowerCase() === target)
})

async function saveToNotebook(item) {
  const targetWord = item?.word_en || item?.word
  if (!targetWord) return
  isSavingNotebook.value = true
  try {
    const list = readLocalNotebook()
    const target = targetWord.toLowerCase()
    const existsIdx = list.findIndex((w) => String(w.word || '').toLowerCase() === target)

    const viMeaning = item.direction === 'vi2en'
      ? (item.source_text || item.meaning_vi || '')
      : (item.translated_text || item.meaning_vi || item.definition_en || '')

    const record = {
      id: item.id || `custom_${Date.now()}`,
      word: targetWord,
      phonetic: item.phonetic_us || '',
      phonetic_us: item.phonetic_us || '',
      pos: item.part_of_speech || 'từ vựng',
      part_of_speech: item.part_of_speech || 'vocab',
      cefr_level: item.cefr_level || 'B1',
      meaning: viMeaning,
      meaning_vi: viMeaning,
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
    toast.success(`Đã lưu "${targetWord}" vào Sổ từ cá nhân!`, 'Sổ từ OxVocab')
  } finally {
    isSavingNotebook.value = false
  }
}

function handleExternalQuickLookup(event) {
  const detail = event?.detail || {}
  openDictionaryModal(detail.query || detail.word || '', detail.wordObj || null, detail.direction || 'auto')
}

function handleEscapeKey(e) {
  if (e.key === 'Escape') {
    if (modalOpen.value) closeModal()
    else if (selectionBar.visible) selectionBar.visible = false
  }
}

onMounted(() => {
  document.addEventListener('mouseup', handleTextSelection)
  document.addEventListener('dblclick', handleTextSelection)
  document.addEventListener('keyup', handleTextSelection)
  document.addEventListener('touchend', handleTextSelection, { passive: true })
  document.addEventListener('selectionchange', handleSelectionChange)
  document.addEventListener('mousedown', handleDocumentMouseDown)
  window.addEventListener('oxvocab:quick-lookup', handleExternalQuickLookup)
  window.addEventListener('open-quick-lookup', handleExternalQuickLookup)
  window.addEventListener('keydown', handleEscapeKey)
})

onBeforeUnmount(() => {
  clearTimeout(selectionDebounceTimer)
  document.removeEventListener('mouseup', handleTextSelection)
  document.removeEventListener('dblclick', handleTextSelection)
  document.removeEventListener('keyup', handleTextSelection)
  document.removeEventListener('touchend', handleTextSelection)
  document.removeEventListener('selectionchange', handleSelectionChange)
  document.removeEventListener('mousedown', handleDocumentMouseDown)
  window.removeEventListener('oxvocab:quick-lookup', handleExternalQuickLookup)
  window.removeEventListener('open-quick-lookup', handleExternalQuickLookup)
  window.removeEventListener('keydown', handleEscapeKey)
})
</script>

<style scoped>
.ox-selection-bar {
  position: fixed !important;
  z-index: 10020 !important;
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
  position: fixed !important;
  inset: 0;
  z-index: 10030 !important;
  background: rgba(2, 18, 15, 0.62);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  padding: 0;
}

@media (min-width: 768px) {
  .ox-quick-dict-backdrop {
    padding: 1.25rem;
  }
}

.ox-quick-dict-dialog {
  max-width: 600px;
  max-height: 88dvh;
  background: var(--ox-surface-1, #ffffff);
  border: 1px solid var(--ox-border, #dceae7);
}

.ox-dict-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 16px;
  flex: 0 0 auto;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: linear-gradient(135deg, #022c22 0%, #065f46 65%, #047857 100%);
}

.ox-dict-controls {
  flex: 0 0 auto;
  flex-shrink: 0;
}

.ox-dict-header-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
}

.ox-dict-header-titles {
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
}

.ox-dict-close-btn {
  width: 32px !important;
  height: 32px !important;
  min-width: 32px !important;
  min-height: 32px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  flex-shrink: 0 !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.14);
}

.ox-dict-close-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

.ox-dict-search-form {
  width: 100%;
  min-width: 0;
}

.ox-dict-search-wrap {
  flex: 1 1 0%;
  min-width: 0;
}

.ox-dict-logo {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(251, 191, 36, 0.45);
}

.ox-dict-body {
  flex: 1 1 auto;
  min-height: 0;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.ox-dir-pill {
  padding: 5px 12px !important;
  font-size: 12px !important;
  line-height: 1.25 !important;
  white-space: nowrap;
  flex-shrink: 0;
}

.ox-dir-badge {
  background: rgba(14, 165, 233, 0.14);
  color: #0369a1;
  border: 1px solid rgba(14, 165, 233, 0.3);
}

.ox-ai-source-badge {
  background: linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%);
  color: #ffffff;
}

.ox-source-box {
  background: #f8fafc;
  border-color: #e2e8f0;
}

.ox-meaning-box {
  background: rgba(16, 185, 129, 0.09);
  border: 1px solid rgba(16, 185, 129, 0.26);
}

.ox-ai-upgrade-bar {
  background: rgba(99, 102, 241, 0.06);
  border: 1px dashed rgba(16, 185, 129, 0.35);
}

.ox-grammar-note-box {
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.28);
}

.ox-breakdown-row:last-child {
  border-bottom: none !important;
  padding-bottom: 0 !important;
}

.ox-chip-wrap {
  max-width: 100%;
  white-space: normal !important;
  text-align: left;
  overflow-wrap: anywhere;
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

<style>
[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-quick-dict-dialog {
  background: #14211f !important;
  border-color: #2a403c !important;
  color: #eef7f5 !important;
}

[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-meaning-box {
  background: rgba(16, 185, 129, 0.14) !important;
  border-color: rgba(52, 211, 153, 0.32) !important;
}

[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-source-box {
  background: #1b2c29 !important;
  border-color: #2b443f !important;
}

[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-dir-badge {
  background: rgba(56, 189, 248, 0.16) !important;
  color: #7dd3fc !important;
  border-color: rgba(56, 189, 248, 0.32) !important;
}

[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-grammar-note-box {
  background: rgba(245, 158, 11, 0.12) !important;
  border-color: rgba(251, 191, 36, 0.28) !important;
}

[data-bs-theme="dark"] .ox-quick-dict-backdrop .ox-ai-upgrade-bar {
  background: rgba(16, 185, 129, 0.08) !important;
  border-color: rgba(52, 211, 153, 0.3) !important;
}
</style>
