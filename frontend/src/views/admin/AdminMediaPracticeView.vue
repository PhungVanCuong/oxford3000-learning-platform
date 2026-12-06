<template>
  <div class="admin-media-practice">
    <!-- 1. TOP HEADER -->
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
      <div>
        <span class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-3 py-1 fs-8 fw-bold mb-2">
          <i class="bi bi-arrow-left-right me-1"></i> ĐỒNG BỘ THỜI GIAN THỰC ADMIN ↔ USER
        </span>
        <h2 class="fw-black text-dark-emphasis mb-1">Quản Lý Bài Nghe & Luyện Viết</h2>
        <p class="text-muted fs-7 mb-0">
          Thêm mới, chỉnh sửa hoặc gỡ bỏ bài Nghe chép chính tả (Dictation) và bài Luyện viết (HiDPI Canvas / IELTS Writing).
        </p>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <router-link
          :to="activeTab === 'dictation' ? '/dictation' : '/writing'"
          class="btn btn-outline-secondary rounded-pill px-3.5 py-2 fs-8 fw-semibold d-inline-flex align-items-center gap-1.5 text-decoration-none"
        >
          <i class="bi bi-box-arrow-up-right"></i>
          <span>Xem trang Học viên</span>
        </router-link>

        <button
          type="button"
          @click="openCreateModal"
          class="btn btn-teal text-white rounded-pill px-4 py-2 fs-8 fw-bold d-inline-flex align-items-center gap-1.5 shadow-sm"
        >
          <i class="bi bi-plus-circle-fill"></i>
          <span>{{ activeTab === 'dictation' ? 'Thêm bài Nghe mới' : 'Thêm bài Luyện viết' }}</span>
        </button>
      </div>
    </div>

    <!-- 2. MODULE SWITCHER & SEARCH -->
    <div class="card p-3 rounded-4 border bg-card-custom shadow-sm mb-4">
      <div class="row g-2.5 align-items-center justify-content-between">
        <div class="col-12 col-md-6">
          <div class="btn-group w-100 w-md-auto rounded-pill p-1 bg-body-tertiary border">
            <button
              type="button"
              @click="activeTab = 'dictation'"
              class="btn btn-sm rounded-pill px-3.5 py-1.5 fw-bold fs-8 d-inline-flex align-items-center justify-content-center gap-1.5"
              :class="activeTab === 'dictation' ? 'btn-teal text-white shadow-2xs' : 'border-0 text-secondary'"
            >
              <i class="bi bi-headphones"></i>
              <span>Bài Nghe ({{ dictationLessons.length }})</span>
            </button>
            <button
              type="button"
              @click="activeTab = 'writing'"
              class="btn btn-sm rounded-pill px-3.5 py-1.5 fw-bold fs-8 d-inline-flex align-items-center justify-content-center gap-1.5"
              :class="activeTab === 'writing' ? 'btn-teal text-white shadow-2xs' : 'border-0 text-secondary'"
            >
              <i class="bi bi-pen-fill"></i>
              <span>Bài Luyện Viết ({{ writingLessons.length }})</span>
            </button>
          </div>
        </div>

        <div class="col-12 col-md-6 col-lg-5">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary border-0 rounded-start-pill ps-3">
              <i class="bi bi-search text-muted"></i>
            </span>
            <input
              v-model="searchKeyword"
              type="text"
              class="form-control bg-body-tertiary border-0 rounded-end-pill py-2 fs-8"
              placeholder="Tìm kiếm tiêu đề bài học hoặc danh mục..."
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 3. LOADING STATE -->
    <div v-if="isLoading" class="card p-4 rounded-4 border bg-card-custom shadow-sm placeholder-glow">
      <div v-for="i in 4" :key="i" class="py-2.5 border-bottom d-flex justify-content-between align-items-center">
        <span class="placeholder col-6 rounded" style="height: 20px;"></span>
        <span class="placeholder col-2 rounded-pill" style="height: 28px;"></span>
      </div>
    </div>

    <!-- 4A. DICTATION LESSONS TABLE / MOBILE CARDS -->
    <div v-else-if="activeTab === 'dictation'" class="card rounded-4 border bg-card-custom shadow-sm overflow-hidden">
      <div v-if="filteredDictation.length === 0" class="p-5 text-center text-muted">
        <i class="bi bi-headphones fs-1 text-teal d-block mb-2"></i>
        <h6 class="fw-bold text-dark-emphasis">Không tìm thấy bài nghe nào</h6>
        <p class="fs-8 mb-0">Bấm "Thêm bài Nghe mới" để biên tập bài chép chính tả mới cho học viên.</p>
      </div>

      <div v-else class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="bg-body-tertiary fs-8 text-uppercase text-muted">
            <tr>
              <th class="ps-4 py-3">Tiêu đề bài nghe</th>
              <th class="py-3">Chủ đề</th>
              <th class="py-3 text-center">Cấp độ</th>
              <th class="py-3 text-center">Số câu</th>
              <th class="col-actions pe-4 py-3 text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredDictation" :key="item.id">
              <td class="ps-4 py-3">
                <div class="fw-bold text-dark-emphasis fs-7">{{ item.title }}</div>
                <div class="text-muted fs-9 font-monospace">ID: {{ item.id }}</div>
              </td>
              <td class="py-3">
                <span class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-2.5 py-1 fs-9">
                  {{ item.categoryName || item.categoryId }}
                </span>
              </td>
              <td class="py-3 text-center">
                <span class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fs-9 fw-bold">
                  Level {{ item.level || 1 }}
                </span>
              </td>
              <td class="py-3 text-center fw-bold fs-7">
                {{ item.totalChallenges || item.challenges?.length || 0 }}
              </td>
              <td class="pe-4 py-3 text-end">
                <div class="d-inline-flex align-items-center gap-1.5">
                  <button
                    type="button"
                    @click="openEditDictation(item)"
                    class="btn btn-sm btn-light border rounded-pill px-2.5 py-1 fs-8 fw-semibold"
                    title="Chỉnh sửa"
                  >
                    <i class="bi bi-pencil-square text-primary"></i>
                  </button>
                  <button
                    type="button"
                    @click="promptDelete('dictation', item)"
                    class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8"
                    title="Xóa bài nghe"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4B. WRITING LESSONS TABLE -->
    <div v-else class="card rounded-4 border bg-card-custom shadow-sm overflow-hidden">
      <div v-if="filteredWriting.length === 0" class="p-5 text-center text-muted">
        <i class="bi bi-pen fs-1 text-teal d-block mb-2"></i>
        <h6 class="fw-bold text-dark-emphasis">Chưa có bài luyện viết phù hợp</h6>
        <p class="fs-8 mb-0">Bấm "Thêm bài Luyện viết" để xuất bản đề luyện viết mới.</p>
      </div>

      <div v-else class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="bg-body-tertiary fs-8 text-uppercase text-muted">
            <tr>
              <th class="ps-4 py-3">Tiêu đề bài luyện viết</th>
              <th class="py-3">Chế độ</th>
              <th class="py-3 text-center">Trình độ</th>
              <th class="py-3 text-center">Số mục</th>
              <th class="col-actions pe-4 py-3 text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredWriting" :key="item.id">
              <td class="ps-4 py-3">
                <div class="fw-bold text-dark-emphasis fs-7">{{ item.title }}</div>
                <div class="text-muted fs-8 text-truncate" style="max-width: 380px;">{{ item.description }}</div>
              </td>
              <td class="py-3">
                <span
                  class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold"
                  :class="item.mode === 'canvas' ? 'bg-teal-subtle text-teal border border-teal-subtle' : 'bg-primary-subtle text-primary border border-primary-subtle'"
                >
                  {{ item.mode === 'canvas' ? 'Bảng HiDPI Canvas' : 'Viết câu & IELTS' }}
                </span>
              </td>
              <td class="py-3 text-center">
                <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2.5 py-1 fs-9 fw-bold">
                  {{ item.level || 'B1' }}
                </span>
              </td>
              <td class="py-3 text-center fw-bold fs-7">
                {{ item.total_items || item.items?.length || 0 }}
              </td>
              <td class="pe-4 py-3 text-end">
                <div class="d-inline-flex align-items-center gap-1.5">
                  <button
                    type="button"
                    @click="openEditWriting(item)"
                    class="btn btn-sm btn-light border rounded-pill px-2.5 py-1 fs-8 fw-semibold"
                    title="Chỉnh sửa"
                  >
                    <i class="bi bi-pencil-square text-primary"></i>
                  </button>
                  <button
                    type="button"
                    @click="promptDelete('writing', item)"
                    class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8"
                    title="Xóa bài viết"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL 1: DICTATION EDITOR -->
    <BaseModal
      v-model="dictationModal.open"
      :title="dictationModal.isEdit ? 'Chỉnh sửa bài Nghe chép chính tả' : 'Thêm bài Nghe chép chính tả mới'"
      icon="bi bi-headphones"
      maxWidth="680px"
    >
      <form @submit.prevent="saveDictationLesson">
        <div class="row g-3 mb-3">
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Tiêu đề bài nghe <span class="text-danger">*</span></label>
            <input v-model="dictationForm.title" type="text" class="form-control rounded-3 fs-7" placeholder="VD: Ordering Coffee in London" required />
          </div>
          <div class="col-12 col-sm-7">
            <label class="form-label fs-8 fw-bold">Danh mục chủ đề</label>
            <select v-model="dictationForm.categoryId" class="form-select rounded-3 fs-7">
              <option v-for="c in dictationCategories" :key="c.id" :value="c.id">{{ c.title }}</option>
            </select>
          </div>
          <div class="col-12 col-sm-5">
            <label class="form-label fs-8 fw-bold">Cấp độ (1 - 5)</label>
            <input v-model.number="dictationForm.level" type="number" min="1" max="5" class="form-control rounded-3 fs-7" required />
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center mb-2">
          <label class="form-label fs-8 fw-bold mb-0">Danh sách câu nghe ({{ dictationForm.challenges.length }} câu)</label>
          <button type="button" @click="addDictationChallengeRow" class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fs-9 fw-bold">
            + Thêm câu
          </button>
        </div>

        <div class="d-flex flex-column gap-2 max-h-300 overflow-y-auto pe-1">
          <div v-for="(ch, idx) in dictationForm.challenges" :key="idx" class="p-2.5 rounded-3 border bg-body-tertiary">
            <div class="d-flex justify-content-between align-items-center mb-1.5">
              <span class="badge bg-teal text-white rounded-pill fs-9">Câu #{{ idx + 1 }}</span>
              <button
                v-if="dictationForm.challenges.length > 1"
                type="button"
                @click="dictationForm.challenges.splice(idx, 1)"
                class="btn btn-link text-danger p-0 fs-8 text-decoration-none"
              >
                Xóa câu
              </button>
            </div>
            <input
              v-model="ch.content"
              type="text"
              class="form-control form-control-sm rounded-2 mb-1.5 fs-8"
              placeholder="Nội dung câu tiếng Anh chuẩn (VD: Could I have a cup of coffee, please?)"
              required
            />
            <input
              v-model="ch.audioSrc"
              type="text"
              class="form-control form-control-sm rounded-2 fs-8"
              placeholder="Link file MP3 (để trống sẽ tự động dùng giọng đọc AI bản xứ)"
            />
          </div>
        </div>
      </form>

      <template #footer>
        <button type="button" @click="dictationModal.open = false" class="btn btn-light border rounded-pill px-3.5 py-1.5 fs-8 fw-semibold">
          Hủy
        </button>
        <button type="button" @click="saveDictationLesson" :disabled="isSubmitting" class="btn btn-teal text-white rounded-pill px-4 py-1.5 fs-8 fw-bold">
          <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-1"></span>
          <span>Lưu & Đồng bộ</span>
        </button>
      </template>
    </BaseModal>

    <!-- MODAL 2: WRITING EDITOR -->
    <BaseModal
      v-model="writingModal.open"
      :title="writingModal.isEdit ? 'Chỉnh sửa bài Luyện viết' : 'Thêm bài Luyện viết mới'"
      icon="bi bi-pen-fill"
      maxWidth="700px"
    >
      <form @submit.prevent="saveWritingLesson">
        <div class="row g-3 mb-3">
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Tiêu đề bài luyện viết <span class="text-danger">*</span></label>
            <input v-model="writingForm.title" type="text" class="form-control rounded-3 fs-7" placeholder="VD: Từ vựng Công nghệ Cốt lõi" required />
          </div>
          <div class="col-12 col-sm-4">
            <label class="form-label fs-8 fw-bold">Chế độ luyện</label>
            <select v-model="writingForm.mode" class="form-select rounded-3 fs-7">
              <option value="canvas">Bảng HiDPI Canvas</option>
              <option value="sentence">Viết câu & IELTS</option>
            </select>
          </div>
          <div class="col-12 col-sm-4">
            <label class="form-label fs-8 fw-bold">Chuyên đề</label>
            <input v-model="writingForm.category" type="text" class="form-control rounded-3 fs-7" placeholder="VD: IELTS Academic" />
          </div>
          <div class="col-12 col-sm-4">
            <label class="form-label fs-8 fw-bold">Trình độ CEFR</label>
            <input v-model="writingForm.level" type="text" class="form-control rounded-3 fs-7" placeholder="VD: B1 - B2" />
          </div>
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Mô tả ngắn</label>
            <input v-model="writingForm.description" type="text" class="form-control rounded-3 fs-7" placeholder="Mô tả mục tiêu bài luyện viết..." />
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center mb-2">
          <label class="form-label fs-8 fw-bold mb-0">Danh sách mục luyện tập ({{ writingForm.items.length }})</label>
          <button type="button" @click="addWritingItemRow" class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fs-9 fw-bold">
            + Thêm mục
          </button>
        </div>

        <div class="d-flex flex-column gap-2 max-h-300 overflow-y-auto pe-1">
          <div v-for="(it, idx) in writingForm.items" :key="idx" class="p-2.5 rounded-3 border bg-body-tertiary">
            <div class="d-flex justify-content-between align-items-center mb-1.5">
              <span class="badge bg-primary text-white rounded-pill fs-9">Mục #{{ idx + 1 }}</span>
              <button
                v-if="writingForm.items.length > 1"
                type="button"
                @click="writingForm.items.splice(idx, 1)"
                class="btn btn-link text-danger p-0 fs-8 text-decoration-none"
              >
                Xóa mục
              </button>
            </div>

            <template v-if="writingForm.mode === 'canvas'">
              <div class="row g-1.5">
                <div class="col-6">
                  <input v-model="it.word" type="text" class="form-control form-control-sm fs-8" placeholder="Từ tiếng Anh (VD: innovate)" required />
                </div>
                <div class="col-6">
                  <input v-model="it.phonetic" type="text" class="form-control form-control-sm fs-8" placeholder="IPA (VD: /ˈɪnəveɪt/)" />
                </div>
                <div class="col-12">
                  <input v-model="it.meaning" type="text" class="form-control form-control-sm fs-8" placeholder="Nghĩa tiếng Việt" required />
                </div>
                <div class="col-12">
                  <input v-model="it.hint" type="text" class="form-control form-control-sm fs-8" placeholder="Gợi ý nét chữ..." />
                </div>
              </div>
            </template>

            <template v-else>
              <input v-model="it.prompt_vi" type="text" class="form-control form-control-sm fs-8 mb-1.5" placeholder="Đề bài tiếng Việt..." required />
              <input v-model="it.sample_en" type="text" class="form-control form-control-sm fs-8 mb-1.5" placeholder="Câu mẫu tiếng Anh chuẩn..." required />
              <input v-model="it.keywordsText" type="text" class="form-control form-control-sm fs-8" placeholder="Từ khóa cách nhau dấu phẩy (VD: technology, education)" />
            </template>
          </div>
        </div>
      </form>

      <template #footer>
        <button type="button" @click="writingModal.open = false" class="btn btn-light border rounded-pill px-3.5 py-1.5 fs-8 fw-semibold">
          Hủy
        </button>
        <button type="button" @click="saveWritingLesson" :disabled="isSubmitting" class="btn btn-teal text-white rounded-pill px-4 py-1.5 fs-8 fw-bold">
          <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-1"></span>
          <span>Lưu & Đồng bộ</span>
        </button>
      </template>
    </BaseModal>

    <!-- MODAL 3: DELETE CONFIRMATION -->
    <BaseModal
      v-model="deleteConfirm.open"
      title="Xác nhận xóa bài học"
      icon="bi bi-trash3-fill"
      maxWidth="440px"
    >
      <p class="fs-7 text-muted mb-0">
        Bạn có chắc chắn muốn xóa bài <strong>"{{ deleteConfirm.title }}"</strong>? Thay đổi này sẽ cập nhật ngay trên giao diện Học viên.
      </p>
      <template #footer>
        <button type="button" @click="deleteConfirm.open = false" class="btn btn-light border rounded-pill px-3.5 py-1.5 fs-8 fw-semibold">
          Hủy
        </button>
        <button type="button" @click="confirmDeleteExecution" :disabled="isSubmitting" class="btn btn-danger rounded-pill px-4 py-1.5 fs-8 fw-bold">
          <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-1"></span>
          <span>Xóa vĩnh viễn</span>
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useToast } from '@/composables/useToast'
import BaseModal from '@/components/BaseModal.vue'
import defaultDictation from '@/data/dictation_dataset.json'

const toast = useToast()

const activeTab = ref('dictation')
const searchKeyword = ref('')
const isLoading = ref(false)
const isSubmitting = ref(false)

const dictationCategories = ref(defaultDictation.categories || [])
const dictationLessons = ref([])
const writingLessons = ref([])

const dictationModal = ref({ open: false, isEdit: false })
const dictationForm = ref({
  id: '',
  title: '',
  categoryId: 'short-stories',
  level: 1,
  challenges: [{ id: 1, content: '', audioSrc: '' }]
})

const writingModal = ref({ open: false, isEdit: false })
const writingForm = ref({
  id: '',
  title: '',
  mode: 'canvas',
  category: 'Từ vựng nền tảng',
  level: 'B1 - B2',
  description: '',
  items: [{ id: 1, word: '', phonetic: '', meaning: '', hint: '', prompt_vi: '', sample_en: '', keywordsText: '' }]
})

const deleteConfirm = ref({ open: false, type: 'dictation', id: '', title: '' })

const filteredDictation = computed(() => {
  const q = searchKeyword.value.trim().toLowerCase()
  if (!q) return dictationLessons.value
  return dictationLessons.value.filter(l =>
    (l.title && l.title.toLowerCase().includes(q)) ||
    (l.categoryName && l.categoryName.toLowerCase().includes(q))
  )
})

const filteredWriting = computed(() => {
  const q = searchKeyword.value.trim().toLowerCase()
  if (!q) return writingLessons.value
  return writingLessons.value.filter(l =>
    (l.title && l.title.toLowerCase().includes(q)) ||
    (l.category && l.category.toLowerCase().includes(q))
  )
})

const fetchAllMediaLessons = async () => {
  isLoading.value = true
  try {
    const [dRes, wRes] = await Promise.allSettled([
      axios.get('/api/dictation/lessons'),
      axios.get('/api/writing/lessons')
    ])

    const baseById = new Map((defaultDictation.lessons || []).map(item => [String(item.id), item]))
    if (dRes.status === 'fulfilled' && Array.isArray(dRes.value.data?.data)) {
      dictationLessons.value = dRes.value.data.data.map(item => {
        const local = baseById.get(String(item.id))
        return {
          ...(local || {}),
          ...item,
          challenges: item.challenges?.length ? item.challenges : (local?.challenges || [])
        }
      })
    } else {
      dictationLessons.value = defaultDictation.lessons || []
    }

    if (wRes.status === 'fulfilled') {
      const list = wRes.value.data?.data?.lessons || wRes.value.data?.data || []
      writingLessons.value = Array.isArray(list) ? list : []
    }
  } finally {
    isLoading.value = false
  }
}

const openCreateModal = () => {
  if (activeTab.value === 'dictation') {
    dictationForm.value = {
      id: '',
      title: '',
      categoryId: dictationCategories.value[0]?.id || 'short-stories',
      level: 1,
      challenges: [{ id: 1, content: '', audioSrc: '' }]
    }
    dictationModal.value = { open: true, isEdit: false }
  } else {
    writingForm.value = {
      id: '',
      title: '',
      mode: 'canvas',
      category: 'Từ vựng nền tảng',
      level: 'B1 - B2',
      description: '',
      items: [{ id: 1, word: '', phonetic: '', meaning: '', hint: '', prompt_vi: '', sample_en: '', keywordsText: '' }]
    }
    writingModal.value = { open: true, isEdit: false }
  }
}

const openEditDictation = async (item) => {
  let challenges = item.challenges || []
  if (!challenges.length && item.slug) {
    try {
      const res = await axios.get(`/api/dictation/lesson/${item.slug}`)
      challenges = res.data?.data?.challenges || []
    } catch (_) {}
  }
  dictationForm.value = {
    id: item.id,
    title: item.title,
    categoryId: item.categoryId || 'short-stories',
    level: item.level || 1,
    challenges: challenges.length
      ? challenges.map((c, idx) => ({ id: c.id || idx + 1, content: c.content || '', audioSrc: c.audioSrc || '' }))
      : [{ id: 1, content: '', audioSrc: '' }]
  }
  dictationModal.value = { open: true, isEdit: true }
}

const addDictationChallengeRow = () => {
  dictationForm.value.challenges.push({
    id: dictationForm.value.challenges.length + 1,
    content: '',
    audioSrc: ''
  })
}

const saveDictationLesson = async () => {
  if (!dictationForm.value.title.trim()) {
    toast.warning('Vui lòng nhập tiêu đề bài nghe.', 'Thiếu thông tin')
    return
  }
  const validChallenges = dictationForm.value.challenges
    .filter(c => c.content && c.content.trim())
    .map((c, idx) => ({
      id: idx + 1,
      content: c.content.trim(),
      audioSrc: c.audioSrc?.trim() || ''
    }))

  if (!validChallenges.length) {
    toast.warning('Bài nghe cần ít nhất 1 câu nội dung tiếng Anh.', 'Thiếu câu nghe')
    return
  }

  const catObj = dictationCategories.value.find(c => c.id === dictationForm.value.categoryId)
  isSubmitting.value = true
  try {
    await axios.post('/api/admin/dictation/lessons', {
      id: dictationForm.value.id || undefined,
      title: dictationForm.value.title.trim(),
      categoryId: dictationForm.value.categoryId,
      categoryName: catObj ? catObj.title.split('(')[0].trim() : dictationForm.value.categoryId,
      level: Number(dictationForm.value.level || 1),
      challenges: validChallenges
    })
    dictationModal.value.open = false
    toast.success('Đã lưu & đồng bộ bài Nghe sang giao diện Học viên!', 'Quản trị Nội dung')
    await fetchAllMediaLessons()
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể lưu bài nghe.', 'Lỗi lưu dữ liệu')
  } finally {
    isSubmitting.value = false
  }
}

const openEditWriting = (item) => {
  writingForm.value = {
    id: item.id,
    title: item.title,
    mode: item.mode || 'canvas',
    category: item.category || 'Luyện viết',
    level: item.level || 'B1 - B2',
    description: item.description || '',
    items: (item.items || []).map((it, idx) => ({
      id: it.id || idx + 1,
      word: it.word || '',
      phonetic: it.phonetic || '',
      meaning: it.meaning || '',
      hint: it.hint || '',
      example: it.example || '',
      prompt_vi: it.prompt_vi || '',
      sample_en: it.sample_en || '',
      keywordsText: Array.isArray(it.keywords) ? it.keywords.join(', ') : '',
      tip: it.tip || ''
    }))
  }
  if (!writingForm.value.items.length) addWritingItemRow()
  writingModal.value = { open: true, isEdit: true }
}

const addWritingItemRow = () => {
  writingForm.value.items.push({
    id: writingForm.value.items.length + 1,
    word: '',
    phonetic: '',
    meaning: '',
    hint: '',
    prompt_vi: '',
    sample_en: '',
    keywordsText: ''
  })
}

const saveWritingLesson = async () => {
  if (!writingForm.value.title.trim()) {
    toast.warning('Vui lòng nhập tiêu đề bài luyện viết.', 'Thiếu thông tin')
    return
  }

  const formattedItems = writingForm.value.items
    .map((it, idx) => {
      if (writingForm.value.mode === 'canvas') {
        if (!it.word?.trim()) return null
        return {
          id: idx + 1,
          word: it.word.trim(),
          phonetic: it.phonetic?.trim() || '',
          meaning: it.meaning?.trim() || '',
          hint: it.hint?.trim() || '',
          example: it.example?.trim() || ''
        }
      }
      if (!it.prompt_vi?.trim() || !it.sample_en?.trim()) return null
      return {
        id: idx + 1,
        prompt_vi: it.prompt_vi.trim(),
        sample_en: it.sample_en.trim(),
        keywords: (it.keywordsText || '').split(',').map(s => s.trim()).filter(Boolean),
        tip: it.tip?.trim() || ''
      }
    })
    .filter(Boolean)

  if (!formattedItems.length) {
    toast.warning('Vui lòng nhập ít nhất 1 mục nội dung hợp lệ.', 'Thiếu mục luyện tập')
    return
  }

  isSubmitting.value = true
  try {
    await axios.post('/api/admin/writing/lessons', {
      id: writingForm.value.id || undefined,
      title: writingForm.value.title.trim(),
      mode: writingForm.value.mode,
      category: writingForm.value.category.trim() || 'Luyện viết',
      level: writingForm.value.level.trim() || 'B1',
      description: writingForm.value.description.trim(),
      items: formattedItems
    })
    writingModal.value.open = false
    toast.success('Đã lưu & đồng bộ bài Luyện viết sang giao diện Học viên!', 'Quản trị Nội dung')
    await fetchAllMediaLessons()
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể lưu bài luyện viết.', 'Lỗi lưu dữ liệu')
  } finally {
    isSubmitting.value = false
  }
}

const promptDelete = (type, item) => {
  deleteConfirm.value = {
    open: true,
    type,
    id: item.id,
    title: item.title
  }
}

const confirmDeleteExecution = async () => {
  isSubmitting.value = true
  try {
    if (deleteConfirm.value.type === 'dictation') {
      await axios.delete(`/api/admin/dictation/lessons/${deleteConfirm.value.id}`)
    } else {
      await axios.delete(`/api/admin/writing/lessons/${deleteConfirm.value.id}`)
    }
    deleteConfirm.value.open = false
    toast.success('Đã xóa bài học và đồng bộ toàn hệ thống.', 'Quản trị Nội dung')
    await fetchAllMediaLessons()
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể xóa bài học này.', 'Lỗi xóa')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  fetchAllMediaLessons()
})
</script>

<style scoped>
.max-h-300 {
  max-height: 300px;
}

.btn-outline-teal {
  border: 1px solid var(--primary-teal, #00b074);
  color: var(--primary-teal, #00b074);
}

.btn-outline-teal:hover {
  background-color: var(--primary-teal, #00b074);
  color: #ffffff;
}
</style>
