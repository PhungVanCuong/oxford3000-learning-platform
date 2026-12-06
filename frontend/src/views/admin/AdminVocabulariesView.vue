<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
      <div>
        <span class="badge bg-teal text-white rounded-pill px-3 py-1 fs-8">KHO TỪ VỰNG &amp; GEMINI AI</span>
        <h2 class="fw-black text-teal mb-0">Quản Lý 3000 Từ Vựng &amp; Sinh Ví Dụ Tự Động</h2>
        <div class="text-muted fs-7">Biên soạn kho từ Oxford 3000 trực tiếp trên MySQL — đồng bộ tức thì sang Thẻ 3D và Từ điển Học viên</div>
      </div>

      <div class="d-flex gap-2">
        <button @click="openVocabModal(null)" class="btn btn-teal text-white btn-sm rounded-pill px-3.5 py-2 shadow-sm fw-bold ox-nowrap-btn">
          <i class="bi bi-plus-circle-fill me-1"></i> Thêm từ vựng mới
        </button>
      </div>
    </div>

    <!-- Search & CEFR Filter Card -->
    <div class="card p-3 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-6">
          <div class="input-group">
            <span class="input-group-text bg-body-tertiary border-end-0">
              <i class="bi bi-search text-teal"></i>
            </span>
            <input
              v-model="vocabSearch"
              @input="handleSearch"
              type="text"
              class="form-control border-start-0 py-2 fs-7"
              placeholder="Tìm theo từ tiếng Anh hoặc nghĩa tiếng Việt..."
            />
          </div>
        </div>

        <div class="col-6 col-md-3">
          <select v-model="cefrFilter" @change="onFilterChange" class="form-select py-2 fs-7 rounded-3">
            <option value="all">Tất cả bậc CEFR</option>
            <option value="A1">Bậc A1</option>
            <option value="A2">Bậc A2</option>
            <option value="B1">Bậc B1</option>
            <option value="B2">Bậc B2</option>
            <option value="C1">Bậc C1</option>
            <option value="C2">Bậc C2</option>
          </select>
        </div>

        <div class="col-6 col-md-3 text-end text-muted fs-8">
          Tổng khớp: <strong class="text-teal fs-7">{{ totalCount }}</strong> từ
        </div>
      </div>
    </div>

    <!-- Vocabularies Table -->
    <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden mb-4">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light fs-8 text-uppercase">
            <tr>
              <th class="col-stt">ID</th>
              <th>Từ tiếng Anh</th>
              <th class="d-none d-lg-table-cell">Phiên âm US</th>
              <th>Loại từ</th>
              <th>Nghĩa tiếng Việt</th>
              <th class="d-none d-xl-table-cell">Ví dụ song ngữ</th>
              <th class="text-center">Cấp độ</th>
              <th class="col-actions text-end pe-3">Thao tác</th>
            </tr>
          </thead>
          <tbody class="fs-7">
            <tr v-for="w in vocabList" :key="w.id">
              <td class="col-stt text-muted fw-bold">{{ w.id }}</td>
              <td>
                <div class="d-flex align-items-center gap-1.5">
                  <span class="fw-bold text-teal fs-6">{{ w.word }}</span>
                  <button
                    type="button"
                    @click="audioStore.speak(w.word, null, 'en')"
                    class="btn btn-sm btn-link p-0 text-teal"
                    title="Nghe phát âm"
                  >
                    <i class="bi bi-volume-up-fill"></i>
                  </button>
                </div>
              </td>
              <td class="font-monospace text-muted text-nowrap d-none d-lg-table-cell">{{ w.phonetic_us }}</td>
              <td><span class="badge bg-secondary-subtle text-secondary-emphasis">{{ w.part_of_speech }}</span></td>
              <td class="fw-semibold text-success" style="max-width: 220px;">{{ w.meaning_vi }}</td>
              <td class="fs-8 text-muted d-none d-xl-table-cell" style="max-width: 210px;">
                <div class="text-dark-emphasis text-truncate">{{ w.example_en }}</div>
                <div class="fst-italic text-truncate">{{ w.example_vi }}</div>
              </td>
              <td class="text-center"><span class="badge bg-teal text-white">{{ w.cefr_level || 'B1' }}</span></td>
              <td class="col-actions text-end pe-3">
                <div class="d-inline-flex align-items-center gap-1 flex-nowrap">
                  <button @click="openVocabModal(w)" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-0.5 fs-8 fw-semibold ox-nowrap-btn">
                    Sửa
                  </button>
                  <button @click="deleteVocab(w.id)" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-0.5 fs-8 fw-semibold ox-nowrap-btn">
                    Xóa
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="vocabList.length === 0">
              <td colspan="8" class="text-center py-5 text-muted">
                {{ isLoading ? 'Đang tải dữ liệu từ vựng từ MySQL...' : 'Không tìm thấy từ vựng nào.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <BasePagination
        v-if="totalCount > 0"
        v-model:page="currentPage"
        v-model:perPage="pageSize"
        :total="totalCount"
        :pageSizeOptions="[10, 20, 50, 100]"
        @change="onPageChange"
      />
    </div>

    <!-- VOCABULARY MODAL WITH GEMINI AI GENERATION -->
    <BaseModal
      v-model="showVocabModal"
      :title="editingVocab?.id ? 'Chỉnh Sửa Từ Vựng' : 'Thêm Từ Vựng Mới'"
      icon="bi bi-book-half"
      maxWidth="780px"
      hideFooter
    >
      <form @submit.prevent="saveVocab">
        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label fs-7 fw-bold mb-1">Từ tiếng Anh (Word)</label>
            <input v-model="vocabForm.word" type="text" class="form-control rounded-3 fs-7" required />
          </div>
          <div class="col-md-6">
            <label class="form-label fs-7 fw-bold mb-1">Phiên âm US</label>
            <input v-model="vocabForm.phonetic_us" type="text" class="form-control rounded-3 fs-7" placeholder="/.../" />
          </div>
          <div class="col-md-6">
            <label class="form-label fs-7 fw-bold mb-1">Loại từ</label>
            <input v-model="vocabForm.part_of_speech" type="text" class="form-control rounded-3 fs-7" placeholder="noun, verb, adj..." />
          </div>
          <div class="col-md-6">
            <label class="form-label fs-7 fw-bold mb-1">Cấp độ CEFR</label>
            <select v-model="vocabForm.cefr_level" class="form-select rounded-3 fs-7">
              <option value="A1">A1</option>
              <option value="A2">A2</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
              <option value="C1">C1</option>
              <option value="C2">C2</option>
            </select>
          </div>
          <div class="col-12">
            <label class="form-label fs-7 fw-bold mb-1">Nghĩa tiếng Việt</label>
            <input v-model="vocabForm.meaning_vi" type="text" class="form-control rounded-3 fs-7" required />
          </div>
        </div>

        <div class="p-3 rounded-3 bg-body-tertiary border mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <strong class="text-teal fs-7"><i class="bi bi-stars text-warning me-1"></i> Gemini AI Tạo Ví Dụ Tự Động:</strong>
            <div class="text-muted fs-8">Tự động sinh câu ví dụ tiếng Anh tự nhiên &amp; bản dịch chuẩn xác.</div>
          </div>
          <button
            type="button"
            @click="generateAiExamples"
            class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 shadow-sm ox-nowrap-btn"
            :disabled="aiGenerating || !vocabForm.word"
          >
            <span v-if="aiGenerating" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-magic me-1"></i>
            <span>AI Tạo Ngay</span>
          </button>
        </div>

        <div class="mb-3">
          <label class="form-label fs-7 fw-bold mb-1">Câu ví dụ tiếng Anh</label>
          <textarea v-model="vocabForm.example_en" class="form-control rounded-3 fs-7" rows="2"></textarea>
        </div>

        <div class="mb-4">
          <label class="form-label fs-7 fw-bold mb-1">Dịch nghĩa câu ví dụ (Tiếng Việt)</label>
          <textarea v-model="vocabForm.example_vi" class="form-control rounded-3 fs-7" rows="2"></textarea>
        </div>

        <div class="d-flex justify-content-end gap-2 border-top pt-3">
          <button type="button" @click="showVocabModal = false" class="btn btn-outline-secondary rounded-pill px-3 fs-7">
            Hủy
          </button>
          <button type="submit" class="btn btn-teal text-white rounded-pill px-4 fs-7 fw-bold shadow-sm">
            Lưu từ vựng
          </button>
        </div>
      </form>
    </BaseModal>

    <BaseModal
      v-model="showDeleteConfirm"
      title="Xác nhận Xóa Từ Vựng"
      icon="bi bi-trash-fill"
      maxWidth="440px"
      hideFooter
    >
      <p class="fs-7 mb-3 text-dark-emphasis">Bạn có chắc chắn muốn xóa từ vựng này khỏi kho dữ liệu không?</p>
      <div class="d-flex justify-content-end gap-2">
        <button @click="showDeleteConfirm = false" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Hủy bỏ</button>
        <button @click="confirmDeleteVocab" class="btn btn-danger btn-sm rounded-pill px-4 fw-bold">Xóa ngay</button>
      </div>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import BasePagination from '@/components/BasePagination.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'

const audioStore = useAudioStore()
const toast = useToast()

const vocabList = ref([])
const totalCount = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const vocabSearch = ref('')
const cefrFilter = ref('all')
const isLoading = ref(false)

const showVocabModal = ref(false)
const editingVocab = ref(null)
const vocabForm = ref({
  word: '',
  phonetic_us: '',
  part_of_speech: 'noun',
  meaning_vi: '',
  example_en: '',
  example_vi: '',
  cefr_level: 'A1'
})
const aiGenerating = ref(false)
let searchTimeout = null

const fetchVocabs = async (page = currentPage.value) => {
  isLoading.value = true
  try {
    const res = await axios.get('/api/admin/vocabularies', {
      params: {
        search: vocabSearch.value || undefined,
        cefr_level: cefrFilter.value !== 'all' ? cefrFilter.value : undefined,
        page,
        per_page: pageSize.value
      }
    })
    const payload = res.data?.data || {}
    vocabList.value = payload.items || []
    const pg = payload.pagination || {}
    totalCount.value = pg.total ?? vocabList.value.length
    currentPage.value = pg.page ?? page
  } catch (err) {
    console.error('Failed to load admin vocabs:', err)
  } finally {
    isLoading.value = false
  }
}

const handleSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchVocabs(1)
  }, 300)
}

const onFilterChange = () => {
  currentPage.value = 1
  fetchVocabs(1)
}

const onPageChange = ({ page, per_page }) => {
  currentPage.value = page
  pageSize.value = per_page
  fetchVocabs(page)
}

const openVocabModal = (vocab = null) => {
  editingVocab.value = vocab
  vocabForm.value = vocab
    ? { ...vocab }
    : {
        word: '',
        phonetic_us: '',
        part_of_speech: 'noun',
        meaning_vi: '',
        example_en: '',
        example_vi: '',
        cefr_level: 'A1'
      }
  showVocabModal.value = true
}

const generateAiExamples = async () => {
  if (!vocabForm.value.word) return
  aiGenerating.value = true
  try {
    const res = await axios.post('/api/ai/generate-examples', {
      word: vocabForm.value.word,
      meaning_vi: vocabForm.value.meaning_vi,
      part_of_speech: vocabForm.value.part_of_speech
    })
    const data = res.data.data || {}
    vocabForm.value.example_en = data.example_en || vocabForm.value.example_en
    vocabForm.value.example_vi = data.example_vi || vocabForm.value.example_vi
    if (data.phonetic_us && !vocabForm.value.phonetic_us) {
      vocabForm.value.phonetic_us = data.phonetic_us
    }
  } catch (_) {
    toast.error('Không thể tạo ví dụ tự động qua AI.', 'Lỗi AI')
  } finally {
    aiGenerating.value = false
  }
}

const saveVocab = async () => {
  try {
    if (editingVocab.value?.id) {
      await axios.put(`/api/admin/vocabularies/${editingVocab.value.id}`, vocabForm.value)
      toast.success('Đã cập nhật từ vựng thành công!', 'Quản trị Từ vựng')
    } else {
      await axios.post('/api/admin/vocabularies', vocabForm.value)
      toast.success('Đã thêm từ vựng mới thành công!', 'Quản trị Từ vựng')
    }
    showVocabModal.value = false
    fetchVocabs(currentPage.value)
  } catch (err) {
    toast.error('Lỗi lưu từ: ' + (err.response?.data?.message || err.message), 'Lỗi hệ thống')
  }
}

const showDeleteConfirm = ref(false)
const pendingDeleteId = ref(null)

const deleteVocab = (id) => {
  pendingDeleteId.value = id
  showDeleteConfirm.value = true
}

const confirmDeleteVocab = async () => {
  if (!pendingDeleteId.value) return
  try {
    await axios.delete(`/api/admin/vocabularies/${pendingDeleteId.value}`)
    toast.success('Đã xóa từ vựng thành công!', 'Quản trị Từ vựng')
    showDeleteConfirm.value = false
    pendingDeleteId.value = null
    fetchVocabs(currentPage.value)
  } catch (_) {
    toast.error('Lỗi khi xóa từ vựng.', 'Lỗi hệ thống')
  }
}

onMounted(() => {
  fetchVocabs(1)
})
</script>
