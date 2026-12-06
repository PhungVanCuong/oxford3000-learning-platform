<template>
  <div class="admin-arena-view pb-5">
    <!-- Header -->
    <div class="card p-4 rounded-4 border shadow-sm bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1.5 flex-wrap">
            <span class="badge px-3 py-1 rounded-pill fw-bold fs-8 ox-live-pill">
              ● TRUNG TÂM ĐẤU TRƯỜNG &amp; BẢNG VÀNG REAL-TIME
            </span>
            <span class="badge bg-warning-subtle text-warning-emphasis border rounded-pill px-2.5 py-1 fs-8">
              Đồng bộ MySQL 100%
            </span>
          </div>
          <h2 class="fw-black text-dark-emphasis mb-1">Quản Trị Đấu Trường, Phòng Thi &amp; Ngân Hàng Đề ⚔️🏆</h2>
          <p class="text-muted fs-7 mb-0">
            Giám sát Bảng Vàng Cao Thủ, cưỡng chế đóng phòng bị treo và biên soạn ngân hàng câu hỏi Đấu Trường trực tiếp.
          </p>
        </div>

        <div class="d-flex gap-2 flex-wrap">
          <router-link to="/arena" class="btn btn-outline-teal rounded-pill px-3.5 py-2 fw-bold fs-7 shadow-xs ox-nowrap-btn">
            <i class="bi bi-box-arrow-up-right me-1"></i> Sảnh Học viên
          </router-link>
          <button @click="refreshCurrentTab" class="btn btn-teal text-white rounded-pill px-3.5 py-2 fw-bold fs-7 shadow-sm ox-nowrap-btn">
            <i class="bi bi-arrow-clockwise me-1"></i> Làm mới
          </button>
        </div>
      </div>
    </div>

    <!-- Main Navigation Tabs: Leaderboard | Live Rooms | Question Bank -->
    <ul class="nav nav-pills gap-2 mb-4 border-bottom pb-2 fs-7 fw-bold flex-nowrap overflow-x-auto">
      <li class="nav-item">
        <button
          class="nav-link rounded-pill px-3.5 py-2 d-flex align-items-center gap-1.5 ox-nowrap-btn"
          :class="activeMainTab === 'leaderboard' ? 'active bg-teal text-white shadow-sm' : 'text-secondary bg-body-tertiary'"
          @click="switchMainTab('leaderboard')"
        >
          <i class="bi bi-trophy-fill text-warning"></i>
          <span>Bảng Vàng Cao Thủ ({{ totalLearners }})</span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link rounded-pill px-3.5 py-2 d-flex align-items-center gap-1.5 ox-nowrap-btn"
          :class="activeMainTab === 'rooms' ? 'active bg-teal text-white shadow-sm' : 'text-secondary bg-body-tertiary'"
          @click="switchMainTab('rooms')"
        >
          <i class="bi bi-controller"></i>
          <span>Quản Lý Phòng Đấu ({{ roomsPagination.total }})</span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link rounded-pill px-3.5 py-2 d-flex align-items-center gap-1.5 ox-nowrap-btn"
          :class="activeMainTab === 'questions' ? 'active bg-teal text-white shadow-sm' : 'text-secondary bg-body-tertiary'"
          @click="switchMainTab('questions')"
        >
          <i class="bi bi-patch-question-fill"></i>
          <span>Ngân Hàng Câu Hỏi ({{ questionBank.length }})</span>
        </button>
      </li>
    </ul>

    <!-- ================= TAB 1: BẢNG VÀNG CAO THỦ ================= -->
    <div v-if="activeMainTab === 'leaderboard'">
      <div class="card p-3 rounded-4 border shadow-sm bg-card-custom mb-3">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-3">
          <div class="d-flex flex-wrap gap-1.5">
            <button
              v-for="ft in leaderboardFilters"
              :key="ft.type"
              @click="setLeaderboardType(ft.type)"
              class="btn btn-sm rounded-pill px-3 py-1.5 fs-8 fw-bold ox-nowrap-btn"
              :class="leaderboardType === ft.type ? 'btn-teal text-white shadow-xs' : 'btn-outline-secondary'"
            >
              <i :class="ft.icon" class="me-1"></i>{{ ft.label }}
            </button>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <select v-model="selectedPeriod" @change="onLeaderboardFilterChange" class="form-select form-select-sm fs-8 rounded-pill w-auto">
              <option value="all">Toàn thời gian</option>
              <option value="week">Tuần này</option>
              <option value="month">Tháng này</option>
            </select>

            <select v-model="selectedTier" @change="onLeaderboardFilterChange" class="form-select form-select-sm fs-8 rounded-pill w-auto">
              <option value="all">Tất cả cấp bậc</option>
              <option value="grandmaster">💎 Đại Cao Thủ</option>
              <option value="diamond">💠 Kim Cương</option>
              <option value="platinum">🏅 Bạch Kim</option>
              <option value="gold">🌟 Vàng</option>
              <option value="silver">🥈 Bạc</option>
              <option value="bronze">🥉 Đồng</option>
            </select>

            <div class="input-group input-group-sm" style="max-width: 240px;">
              <input
                type="text"
                v-model="searchQuery"
                @keyup.enter="onLeaderboardFilterChange"
                class="form-control rounded-start-pill ps-3 fs-8"
                placeholder="Tìm tên, email..."
              />
              <button @click="onLeaderboardFilterChange" class="btn btn-outline-secondary rounded-end-pill px-3 fs-8">Tìm</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 fs-7">
            <thead class="table-light fs-8 text-uppercase">
              <tr>
                <th class="col-stt">Hạng</th>
                <th>Học viên</th>
                <th class="text-center">Cấp bậc</th>
                <th class="text-center">Chuỗi ngày 🔥</th>
                <th class="text-center">Từ nắm vững</th>
                <th class="text-center">Đấu trường</th>
                <th class="text-end pe-4">Tổng XP 🌟</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in leaderboardList" :key="u.user_id">
                <td class="col-stt fw-black">
                  <span v-if="u.rank === 1" class="badge bg-warning text-dark rounded-pill px-2.5 py-1">🥇 1</span>
                  <span v-else-if="u.rank === 2" class="badge bg-secondary text-white rounded-pill px-2.5 py-1">🥈 2</span>
                  <span v-else-if="u.rank === 3" class="badge bg-danger-subtle text-danger rounded-pill px-2.5 py-1">🥉 3</span>
                  <span v-else class="text-muted fw-bold">#{{ u.rank }}</span>
                </td>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img :src="u.avatar_url" class="rounded-circle border shrink-0" style="width: 34px; height: 34px; object-fit: cover;" />
                    <div>
                      <div class="fw-bold text-dark-emphasis">{{ u.name }}</div>
                      <div class="text-muted fs-8">{{ u.email }}</div>
                    </div>
                  </div>
                </td>
                <td class="text-center">
                  <span class="badge rounded-pill fs-8" :class="u.tier_class">{{ u.tier_badge }} {{ u.tier_name }}</span>
                </td>
                <td class="text-center fw-bold text-danger text-nowrap"><i class="bi bi-fire"></i> {{ u.streak_days }}d</td>
                <td class="text-center fw-semibold text-success text-nowrap">{{ u.mastered_words }} từ</td>
                <td class="text-center">
                  <span class="badge bg-body-tertiary text-dark-emphasis border rounded-pill px-2.5 py-1 fs-8">
                    {{ u.arena_score }} đ ({{ u.arena_matches }} trận)
                  </span>
                </td>
                <td class="text-end pe-4 fw-black text-warning fs-6 text-nowrap">{{ (u.xp_points || 0).toLocaleString() }} XP</td>
              </tr>
              <tr v-if="!leaderboardList.length">
                <td colspan="7" class="text-center py-5 text-muted">
                  {{ isLoadingLeaderboard ? 'Đang tải bảng xếp hạng...' : 'Không tìm thấy học viên nào.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BasePagination
          v-if="filteredCount > 0"
          v-model:page="currentPage"
          v-model:perPage="perPage"
          :total="filteredCount"
          :pageSizeOptions="[10, 20, 50]"
          @change="onLeaderboardPageChange"
        />
      </div>
    </div>

    <!-- ================= TAB 2: QUẢN LÝ PHÒNG THI ĐẤU ================= -->
    <div v-else-if="activeMainTab === 'rooms'">
      <div class="d-flex gap-2 mb-3 flex-wrap align-items-center">
        <span class="fs-8 fw-bold text-muted text-uppercase me-1">Trạng thái phòng:</span>
        <button
          v-for="st in statusFilters"
          :key="st.key"
          @click="changeRoomStatusFilter(st.key)"
          class="btn btn-sm rounded-pill px-3 py-1.5 fs-8 fw-bold ox-nowrap-btn"
          :class="activeStatus === st.key ? 'btn-teal text-white shadow-xs' : 'btn-outline-secondary'"
        >
          {{ st.label }}
        </button>
      </div>

      <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 fs-7">
            <thead class="table-light fs-8 text-uppercase">
              <tr>
                <th class="col-stt">STT</th>
                <th>Mã phòng</th>
                <th>Tiêu đề &amp; Chủ đề</th>
                <th>Chủ phòng</th>
                <th>Cấu hình</th>
                <th class="text-center">Đấu thủ</th>
                <th>Trạng thái</th>
                <th class="col-actions text-end pe-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, idx) in rooms" :key="r.id">
                <td class="col-stt text-muted fw-bold">{{ (roomsPagination.page - 1) * roomsPagination.per_page + idx + 1 }}</td>
                <td>
                  <span class="badge bg-primary-subtle text-primary border border-primary-subtle fw-bold font-monospace">
                    {{ r.room_code }}
                  </span>
                  <div v-if="r.has_password" class="fs-9 text-danger mt-0.5"><i class="bi bi-lock-fill"></i> Có mật khẩu</div>
                </td>
                <td>
                  <div class="fw-bold text-dark-emphasis">{{ r.title }}</div>
                  <span class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill fs-9">
                    {{ formatCategory(r.category) }} • {{ r.cefr_level || 'ALL' }}
                  </span>
                </td>
                <td>
                  <div class="fw-semibold text-dark-emphasis">{{ r.host_name }}</div>
                  <div class="text-muted fs-9">{{ r.host_email || 'Hệ thống' }}</div>
                </td>
                <td class="fs-8 text-nowrap">
                  <strong>{{ r.total_questions }}</strong> câu • <strong>{{ r.time_per_question ? `${r.time_per_question}s` : 'Tự do' }}</strong>
                </td>
                <td class="text-center">
                  <span class="badge bg-info-subtle text-info-emphasis border rounded-pill fs-8">
                    👥 {{ r.participants_count }} / {{ r.max_players }}
                  </span>
                </td>
                <td>
                  <span v-if="r.status === 'waiting'" class="badge bg-success-subtle text-success border rounded-pill px-2.5 py-1 fs-9">🟢 Đang chờ</span>
                  <span v-else-if="r.status === 'countdown' || r.status === 'playing'" class="badge bg-danger text-white rounded-pill px-2.5 py-1 fs-9">🔴 Đang thi đấu</span>
                  <span v-else-if="r.status === 'finished'" class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2.5 py-1 fs-9">🏁 Hoàn thành</span>
                  <span v-else class="badge bg-dark-subtle text-dark-emphasis rounded-pill px-2.5 py-1 fs-9">Đã đóng</span>
                </td>
                <td class="col-actions text-end pe-3">
                  <div class="d-inline-flex align-items-center gap-1.5 flex-nowrap">
                    <router-link :to="`/arena/${r.room_code}`" class="btn btn-sm btn-outline-teal rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-nowrap-btn">
                      <i class="bi bi-box-arrow-up-right me-1"></i>Xem
                    </router-link>
                    <button
                      v-if="r.status !== 'finished' && r.status !== 'closed'"
                      @click="closeRoom(r)"
                      class="btn btn-sm btn-outline-warning rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-nowrap-btn"
                    >
                      <i class="bi bi-stop-circle-fill me-1"></i>Đóng
                    </button>
                    <button
                      @click="deleteRoom(r)"
                      class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-nowrap-btn"
                    >
                      <i class="bi bi-trash3-fill me-1"></i>Xóa
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!rooms.length">
                <td colspan="8" class="text-center py-5 text-muted">
                  {{ isLoadingRooms ? 'Đang tải danh sách phòng...' : 'Chưa có phòng thi đấu nào khớp bộ lọc.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BasePagination
          v-if="roomsPagination.total > 0"
          v-model:page="roomsPagination.page"
          v-model:perPage="roomsPagination.per_page"
          :total="roomsPagination.total"
          :pageSizeOptions="[10, 20, 50]"
          @change="onRoomsPageChange"
        />
      </div>
    </div>

    <!-- ================= TAB 3: NGÂN HÀNG CÂU HỎI ĐẤU TRƯỜNG ================= -->
    <div v-else-if="activeMainTab === 'questions'">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div class="text-muted fs-7">
          Câu hỏi tùy chỉnh sẽ được ưu tiên nạp vào các phòng Đấu Trường thuộc danh mục Ngân hàng Arena.
        </div>
        <button @click="openQuestionModal(null)" class="btn btn-teal text-white btn-sm rounded-pill px-3.5 py-2 fw-bold ox-nowrap-btn shadow-sm">
          <i class="bi bi-plus-circle-fill me-1"></i> Thêm câu hỏi mới
        </button>
      </div>

      <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 fs-7">
            <thead class="table-light fs-8 text-uppercase">
              <tr>
                <th class="col-stt">STT</th>
                <th>Nội dung câu hỏi</th>
                <th>4 Phương án</th>
                <th>Đáp án đúng</th>
                <th class="col-actions text-end pe-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(q, idx) in paginatedQuestions" :key="q.id">
                <td class="col-stt text-muted fw-bold">{{ (qPage - 1) * qPerPage + idx + 1 }}</td>
                <td>
                  <div class="fw-bold text-dark-emphasis">{{ q.prompt }}</div>
                  <div v-if="q.explanation" class="fs-8 text-muted fst-italic mt-0.5">Giải thích: {{ q.explanation }}</div>
                </td>
                <td>
                  <div class="d-flex flex-wrap gap-1">
                    <span
                      v-for="(opt, oIdx) in q.options || []"
                      :key="oIdx"
                      class="badge rounded-pill px-2 py-1 fs-9"
                      :class="opt === q.correct_answer ? 'bg-success text-white' : 'bg-body-tertiary text-dark-emphasis border'"
                    >
                      {{ opt }}
                    </span>
                  </div>
                </td>
                <td class="fw-bold text-teal">{{ q.correct_answer }}</td>
                <td class="col-actions text-end pe-3">
                  <div class="d-inline-flex align-items-center gap-1.5 flex-nowrap">
                    <button @click="openQuestionModal(q)" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-nowrap-btn">
                      <i class="bi bi-pencil-square me-1"></i>Sửa
                    </button>
                    <button @click="removeQuestion(q)" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8 fw-semibold ox-nowrap-btn">
                      <i class="bi bi-trash3 me-1"></i>Xóa
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!questionBank.length">
                <td colspan="5" class="text-center py-5 text-muted">
                  Ngân hàng câu hỏi tùy chỉnh đang trống (Hệ thống tự động sinh câu hỏi từ Oxford 3000, IELTS 25 Chủ đề &amp; Ngữ pháp CEFR).
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BasePagination
          v-if="questionBank.length > 0"
          v-model:page="qPage"
          v-model:perPage="qPerPage"
          :total="questionBank.length"
          :pageSizeOptions="[10, 20, 50]"
        />
      </div>
    </div>

    <!-- QUESTION MODAL -->
    <BaseModal
      v-model="showQModal"
      :title="qForm.id ? 'Chỉnh sửa câu hỏi Đấu Trường' : 'Thêm câu hỏi Đấu Trường mới'"
      icon="bi bi-patch-question-fill"
      maxWidth="640px"
      hideFooter
    >
      <form @submit.prevent="saveQuestionForm">
        <div class="mb-3">
          <label class="form-label fs-8 fw-bold">Nội dung câu hỏi *</label>
          <textarea v-model="qForm.prompt" rows="2" required class="form-control rounded-3 fs-7" placeholder="VD: Choose the closest meaning of 'resilient'..."></textarea>
        </div>
        <div class="row g-2 mb-3">
          <div v-for="i in 4" :key="i" class="col-12 col-sm-6">
            <label class="form-label fs-8 fw-bold">Phương án {{ ['A', 'B', 'C', 'D'][i - 1] }} *</label>
            <input v-model="qForm.options[i - 1]" type="text" required class="form-control rounded-3 fs-7" />
          </div>
        </div>
        <div class="mb-3">
          <label class="form-label fs-8 fw-bold">Chọn đáp án đúng *</label>
          <select v-model="qForm.correct_answer" required class="form-select rounded-3 fs-7">
            <option v-for="(opt, idx) in qForm.options.filter(Boolean)" :key="idx" :value="opt">
              {{ opt }}
            </option>
          </select>
        </div>
        <div class="mb-4">
          <label class="form-label fs-8 fw-bold">Giải thích ngắn (hiển thị sau khi nộp)</label>
          <input v-model="qForm.explanation" type="text" class="form-control rounded-3 fs-7" placeholder="Giải thích ngữ cảnh..." />
        </div>
        <div class="d-flex justify-content-end gap-2 border-top pt-3">
          <button type="button" @click="showQModal = false" class="btn btn-outline-secondary rounded-pill px-4 fs-7">Hủy</button>
          <button type="submit" class="btn btn-teal text-white rounded-pill px-4 fs-7 fw-bold">Lưu câu hỏi</button>
        </div>
      </form>
    </BaseModal>

    <!-- CONFIRM MODAL -->
    <BaseModal
      v-model="confirmModal.show"
      :title="confirmModal.title"
      icon="bi bi-exclamation-triangle-fill"
      maxWidth="460px"
      hideFooter
    >
      <p class="fs-7 mb-3 text-dark-emphasis">{{ confirmModal.message }}</p>
      <div class="d-flex justify-content-end gap-2">
        <button @click="confirmModal.show = false" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Hủy</button>
        <button @click="executeConfirmRoomAction" class="btn btn-sm rounded-pill px-4 fw-bold text-white" :class="confirmModal.danger ? 'btn-danger' : 'btn-warning text-dark'">
          Xác nhận
        </button>
      </div>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import BasePagination from '@/components/BasePagination.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const confirmModal = ref({ show: false, title: '', message: '', danger: false, onConfirm: null })

const activeMainTab = ref('leaderboard')

// Tab 1: Leaderboard
const isLoadingLeaderboard = ref(true)
const leaderboardList = ref([])
const totalLearners = ref(0)
const filteredCount = ref(0)
const currentPage = ref(1)
const perPage = ref(20)
const searchQuery = ref('')
const selectedTier = ref('all')
const selectedPeriod = ref('all')
const leaderboardType = ref('all_xp')

const leaderboardFilters = [
  { type: 'all_xp', label: '🌟 Tổng XP', icon: 'bi-stars' },
  { type: 'streak', label: '🔥 Chuỗi Ngày', icon: 'bi-fire' },
  { type: 'arena', label: '⚔️ Đấu Trường', icon: 'bi-controller' },
  { type: 'words', label: '📚 Từ Nắm Vững', icon: 'bi-book-half' }
]

// Tab 2: Rooms
const isLoadingRooms = ref(true)
const rooms = ref([])
const activeStatus = ref('all')
const roomsPagination = ref({ page: 1, per_page: 20, total: 0 })

const statusFilters = [
  { key: 'all', label: 'Tất cả' },
  { key: 'waiting', label: 'Đang chờ' },
  { key: 'playing', label: 'Đang thi' },
  { key: 'finished', label: 'Hoàn thành' },
  { key: 'closed', label: 'Đã đóng' }
]

// Tab 3: Question Bank
const questionBank = ref([])
const qPage = ref(1)
const qPerPage = ref(10)
const showQModal = ref(false)
const qForm = ref({
  id: null,
  prompt: '',
  options: ['', '', '', ''],
  correct_answer: '',
  explanation: ''
})

const paginatedQuestions = computed(() => {
  const start = (qPage.value - 1) * qPerPage.value
  return questionBank.value.slice(start, start + qPerPage.value)
})

const switchMainTab = (tab) => {
  activeMainTab.value = tab
  if (tab === 'leaderboard') loadLeaderboard()
  else if (tab === 'rooms') loadRooms()
  else if (tab === 'questions') loadQuestionBank()
}

const refreshCurrentTab = () => {
  switchMainTab(activeMainTab.value)
}

const setLeaderboardType = (t) => {
  leaderboardType.value = t
  currentPage.value = 1
  loadLeaderboard()
}

const onLeaderboardFilterChange = () => {
  currentPage.value = 1
  loadLeaderboard()
}

const onLeaderboardPageChange = ({ page, per_page }) => {
  currentPage.value = page
  perPage.value = per_page
  loadLeaderboard()
}

const loadLeaderboard = async () => {
  isLoadingLeaderboard.value = true
  try {
    const res = await axios.get('/api/arena/leaderboard', {
      params: {
        type: leaderboardType.value,
        period: selectedPeriod.value,
        search: searchQuery.value || undefined,
        tier: selectedTier.value,
        page: currentPage.value,
        per_page: perPage.value
      }
    })
    const payload = res.data?.data || {}
    leaderboardList.value = payload.leaderboard || []
    totalLearners.value = payload.total_learners || 0
    filteredCount.value = payload.filtered_count || 0
    currentPage.value = payload.current_page || 1
  } catch (err) {
    console.error('Failed to load admin leaderboard:', err)
  } finally {
    isLoadingLeaderboard.value = false
  }
}

const formatCategory = (cat) => {
  const map = {
    vocab_3000: 'Oxford 3.000 từ',
    daily: 'Học theo Ngày',
    curriculum: '25 Chủ đề IELTS',
    grammar: 'Ngữ pháp CEFR',
    arena_bank: 'Ngân hàng Arena',
    custom: 'Tự chọn'
  }
  return map[cat] || cat
}

const changeRoomStatusFilter = (key) => {
  activeStatus.value = key
  roomsPagination.value.page = 1
  loadRooms()
}

const onRoomsPageChange = ({ page, per_page }) => {
  roomsPagination.value.page = page
  roomsPagination.value.per_page = per_page
  loadRooms()
}

const loadRooms = async () => {
  isLoadingRooms.value = true
  try {
    const res = await axios.get('/api/admin/arena/rooms', {
      params: {
        status: activeStatus.value !== 'all' ? activeStatus.value : undefined,
        page: roomsPagination.value.page,
        per_page: roomsPagination.value.per_page
      }
    })
    rooms.value = res.data?.data || []
    const pg = res.data?.pagination || {}
    roomsPagination.value.total = pg.total ?? rooms.value.length
    roomsPagination.value.page = pg.page ?? roomsPagination.value.page
  } catch (err) {
    console.error('Failed to load admin arena rooms:', err)
  } finally {
    isLoadingRooms.value = false
  }
}

const closeRoom = (room) => {
  confirmModal.value = {
    show: true,
    title: 'Cưỡng chế đóng phòng thi đấu',
    danger: false,
    message: `Bạn có chắc muốn cưỡng chế đóng phòng "${room.title}" (${room.room_code})?`,
    onConfirm: async () => {
      try {
        await axios.post(`/api/admin/arena/rooms/${room.id}/close`)
        room.status = 'closed'
        toast.success(`Đã đóng phòng "${room.room_code}" thành công!`, 'Quản trị Đấu trường')
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể đóng phòng lúc này.', 'Lỗi hệ thống')
      }
    }
  }
}

const deleteRoom = (room) => {
  confirmModal.value = {
    show: true,
    title: 'Xóa vĩnh viễn phòng thi',
    danger: true,
    message: `Bạn có chắc chắn muốn XÓA VĨNH VIỄN phòng "${room.title}" (${room.room_code})?`,
    onConfirm: async () => {
      try {
        await axios.delete(`/api/admin/arena/rooms/${room.id}`)
        toast.success(`Đã xóa phòng "${room.room_code}" thành công!`, 'Quản trị Đấu trường')
        loadRooms()
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể xóa phòng lúc này.', 'Lỗi hệ thống')
      }
    }
  }
}

const executeConfirmRoomAction = async () => {
  const fn = confirmModal.value.onConfirm
  confirmModal.value.show = false
  if (fn) await fn()
}

// Question Bank CRUD
const loadQuestionBank = async () => {
  try {
    const res = await axios.get('/api/admin/arena/questions')
    questionBank.value = Array.isArray(res.data?.data) ? res.data.data : []
  } catch (_) {}
}

const openQuestionModal = (q = null) => {
  if (q) {
    const padded = [...(q.options || [])]
    while (padded.length < 4) padded.push('')
    qForm.value = {
      id: q.id,
      prompt: q.prompt || '',
      options: padded.slice(0, 4),
      correct_answer: q.correct_answer || padded[0] || '',
      explanation: q.explanation || ''
    }
  } else {
    qForm.value = {
      id: null,
      prompt: '',
      options: ['', '', '', ''],
      correct_answer: '',
      explanation: ''
    }
  }
  showQModal.value = true
}

const saveQuestionForm = async () => {
  const validOpts = qForm.value.options.map((o) => o.trim()).filter(Boolean)
  if (validOpts.length < 2) {
    toast.warning('Vui lòng nhập ít nhất 2 phương án trả lời.', 'Ngân hàng đề')
    return
  }
  const correct = validOpts.includes(qForm.value.correct_answer) ? qForm.value.correct_answer : validOpts[0]
  try {
    const res = await axios.post('/api/admin/arena/questions', {
      id: qForm.value.id,
      prompt: qForm.value.prompt,
      options: validOpts,
      correct_answer: correct,
      explanation: qForm.value.explanation
    })
    questionBank.value = Array.isArray(res.data?.data) ? res.data.data : questionBank.value
    showQModal.value = false
    toast.success('Đã lưu câu hỏi vào ngân hàng Đấu trường!', 'Ngân hàng đề')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể lưu câu hỏi.', 'Lỗi hệ thống')
  }
}

const removeQuestion = async (q) => {
  try {
    await axios.delete(`/api/admin/arena/questions/${q.id}`)
    questionBank.value = questionBank.value.filter((item) => item.id !== q.id)
    toast.success('Đã xóa câu hỏi khỏi ngân hàng đề.', 'Ngân hàng đề')
  } catch (_) {
    toast.error('Không thể xóa câu hỏi.', 'Lỗi hệ thống')
  }
}

onMounted(() => {
  loadLeaderboard()
  loadRooms()
  loadQuestionBank()
})
</script>

<style scoped>
.ox-live-pill {
  background: rgba(16, 185, 129, 0.14);
  color: #047857;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

:global([data-bs-theme="dark"]) .ox-live-pill {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.tier-grandmaster {
  background: linear-gradient(135deg, #7e22ce, #dc2626);
  color: #fff;
}
.tier-diamond {
  background: linear-gradient(135deg, #0284c7, #38bdf8);
  color: #fff;
}
.tier-platinum {
  background: linear-gradient(135deg, #0d9488, #2dd4bf);
  color: #fff;
}
.tier-gold {
  background: linear-gradient(135deg, #d97706, #fbbf24);
  color: #1e1b4b;
  font-weight: 700;
}
.tier-silver {
  background: linear-gradient(135deg, #64748b, #94a3b8);
  color: #fff;
}
.tier-bronze {
  background: linear-gradient(135deg, #b45309, #d97706);
  color: #fff;
}
</style>
