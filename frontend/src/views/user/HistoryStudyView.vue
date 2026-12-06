<template>
  <div class="history-page min-vh-100 pb-5">
    <div class="container-fluid px-3 px-md-4 px-xl-5 pt-3 pt-md-4 max-w-7xl mx-auto">
      <!-- 1. TOP HEADER WITH REAL-TIME LIVE INDICATOR -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div class="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-teal-subtle text-teal fw-bold fs-8 mb-2 border border-teal-subtle">
            <span class="ox-live-dot"></span>
            <span>Đang đồng bộ thời gian thực • MySQL Cloud</span>
          </div>
          <h1 class="display-6 fw-black text-dark-emphasis mb-1 tracking-tight">
            Lịch Sử Học Tập Chi Tiết
          </h1>
          <p class="text-muted fs-7 mb-0">
            Lưu trữ trọn vẹn từng từ Thẻ 3D, diff Nghe chép chính tả, toàn văn Luyện viết, câu hỏi Ngữ pháp &amp; Kiểm tra / Đấu trường.
          </p>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button
            type="button"
            @click="loadHistory(1)"
            :disabled="isLoading"
            class="btn btn-sm btn-outline-teal rounded-pill px-3 py-2 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-arrow-clockwise" :class="{ 'spin-anim': isLoading }"></i>
            <span>Làm mới</span>
          </button>

          <button
            v-if="authStore.isAuthenticated && summary.total_sessions > 0"
            type="button"
            @click="confirmClearHistory"
            class="btn btn-sm btn-outline-danger rounded-pill px-3 py-2 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-trash3"></i>
            <span>Xóa lịch sử</span>
          </button>

          <router-link
            to="/curriculum"
            class="btn btn-sm btn-teal text-white rounded-pill px-3.5 py-2 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-sm ox-nowrap-btn"
          >
            <i class="bi bi-signpost-split-fill"></i>
            <span>Tiếp tục học</span>
          </router-link>
        </div>
      </div>

      <!-- Guest Notice -->
      <div v-if="!authStore.isAuthenticated" class="card p-4 p-md-5 rounded-4 border bg-card-custom text-center mb-4">
        <i class="bi bi-cloud-check fs-1 text-teal d-block mb-2"></i>
        <h4 class="fw-black mb-1">Đăng nhập để xem Lịch sử học tập Real-Time</h4>
        <p class="text-muted fs-7 mb-3">Mọi bài tập Thẻ 3D, Nghe chép, Luyện viết, Ngữ pháp và Đấu trường sẽ tự động đồng bộ đầy đủ lên tài khoản của bạn.</p>
        <div>
          <router-link to="/login" class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold">
            Đăng nhập ngay
          </router-link>
        </div>
      </div>

      <template v-else>
        <!-- 2. 5 KPI SUMMARY CARDS -->
        <div class="row g-2.5 g-md-3 mb-4">
          <div class="col-6 col-md-4 col-xl">
            <div class="card p-3 rounded-4 shadow-sm border bg-card-custom h-100">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fs-9 fw-bold text-muted text-uppercase">Tổng phiên học</span>
                <span class="rounded-circle bg-teal-subtle text-teal d-inline-flex align-items-center justify-content-center" style="width: 28px; height: 28px;">
                  <i class="bi bi-layers-fill fs-8"></i>
                </span>
              </div>
              <div class="fs-3 fw-black text-dark-emphasis">{{ summary.total_sessions }}</div>
              <div class="fs-9 text-muted">Đạt chuẩn: <strong class="text-success">{{ summary.passed_count }}</strong></div>
            </div>
          </div>

          <div class="col-6 col-md-4 col-xl">
            <div class="card p-3 rounded-4 shadow-sm border bg-card-custom h-100">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fs-9 fw-bold text-muted text-uppercase">XP tích lũy</span>
                <span class="rounded-circle bg-warning-subtle text-warning-emphasis d-inline-flex align-items-center justify-content-center" style="width: 28px; height: 28px;">
                  <i class="bi bi-lightning-charge-fill fs-8"></i>
                </span>
              </div>
              <div class="fs-3 fw-black text-warning">{{ (summary.total_xp || 0).toLocaleString() }}</div>
              <div class="fs-9 text-success fw-bold">+{{ summary.today_xp || 0 }} XP hôm nay</div>
            </div>
          </div>

          <div class="col-6 col-md-4 col-xl">
            <div class="card p-3 rounded-4 shadow-sm border bg-card-custom h-100">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fs-9 fw-bold text-muted text-uppercase">Chính xác TB</span>
                <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width: 28px; height: 28px;">
                  <i class="bi bi-bullseye fs-8"></i>
                </span>
              </div>
              <div class="fs-3 fw-black text-teal">{{ Math.round(summary.avg_accuracy || 0) }}%</div>
              <div class="fs-9 text-muted">Trên toàn bộ bài làm</div>
            </div>
          </div>

          <div class="col-6 col-md-6 col-xl">
            <div class="card p-3 rounded-4 shadow-sm border bg-card-custom h-100">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fs-9 fw-bold text-muted text-uppercase">Thời gian học</span>
                <span class="rounded-circle bg-info-subtle text-info-emphasis d-inline-flex align-items-center justify-content-center" style="width: 28px; height: 28px;">
                  <i class="bi bi-stopwatch-fill fs-8"></i>
                </span>
              </div>
              <div class="fs-3 fw-black text-info">{{ formatTotalTime(summary.total_duration_seconds) }}</div>
              <div class="fs-9 text-muted">Thời lượng thực tế</div>
            </div>
          </div>

          <div class="col-12 col-md-6 col-xl">
            <div class="card p-3 rounded-4 shadow-sm border bg-card-custom h-100">
              <div class="fs-9 fw-bold text-muted text-uppercase mb-1.5">Phân bổ 5 kỹ năng</div>
              <div class="d-flex flex-wrap gap-1">
                <span class="badge bg-teal-subtle text-teal rounded-pill fs-9">Thẻ 3D: {{ summary.counts_by_module?.flashcard_3d || 0 }}</span>
                <span class="badge bg-info-subtle text-info-emphasis rounded-pill fs-9">Nghe: {{ summary.counts_by_module?.dictation || 0 }}</span>
                <span class="badge bg-primary-subtle text-primary rounded-pill fs-9">Viết: {{ summary.counts_by_module?.writing || 0 }}</span>
                <span class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill fs-9">Ngữ pháp: {{ summary.counts_by_module?.grammar || 0 }}</span>
                <span class="badge bg-warning-subtle text-warning-emphasis rounded-pill fs-9">Quiz/Đấu: {{ summary.counts_by_module?.quiz_arena || 0 }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. MODULE TABS & ADVANCED FILTER BAR -->
        <div class="card p-3 rounded-4 shadow-sm border bg-card-custom mb-4">
          <!-- 6 Module Tabs with Counts -->
          <div v-drag-scroll class="d-flex align-items-center gap-1.5 overflow-x-auto pb-2.5 mb-2.5 border-bottom no-scrollbar drag-scroll-x">
            <button
              v-for="tab in moduleTabs"
              :key="tab.id"
              type="button"
              @click="selectModuleTab(tab.id)"
              class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 text-nowrap flex-shrink-0 border"
              :class="activeModule === tab.id ? 'btn-teal text-white border-teal shadow-xs' : 'history-tab-idle'"
            >
              <i :class="['bi', tab.icon]"></i>
              <span>{{ tab.label }}</span>
              <span class="badge rounded-pill px-1.5 py-0.5 fs-9" :class="activeModule === tab.id ? 'bg-white text-teal' : 'bg-secondary-subtle text-secondary-emphasis'">
                {{ summary.counts_by_module?.[tab.id] || 0 }}
              </span>
            </button>
          </div>

          <!-- Search + Period + Date Range + Status + View Mode -->
          <div class="row g-2 align-items-center">
            <div class="col-12 col-lg-4">
              <div class="input-group input-group-sm">
                <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-teal"></i></span>
                <input
                  v-model="searchQuery"
                  @input="debouncedSearch"
                  type="text"
                  class="form-control border-start-0 fs-8 history-filter-input"
                  placeholder="Tìm theo tên bài, chủ đề, từ vựng..."
                />
                <button v-if="searchQuery" type="button" @click="searchQuery = ''; loadHistory(1)" class="btn btn-outline-secondary border-start-0">
                  <i class="bi bi-x"></i>
                </button>
              </div>
            </div>

            <div class="col-6 col-md-3 col-lg-2">
              <select v-model="activePeriod" @change="onPeriodChange" class="form-select form-select-sm fs-8 history-filter-input">
                <option value="all">Mọi thời gian</option>
                <option value="today">Hôm nay</option>
                <option value="7d">7 ngày qua</option>
                <option value="30d">30 ngày qua</option>
              </select>
            </div>

            <div class="col-6 col-md-3 col-lg-2">
              <select v-model="activeStatus" @change="loadHistory(1)" class="form-select form-select-sm fs-8 history-filter-input">
                <option value="all">Mọi trạng thái</option>
                <option value="completed">Hoàn thành / Đạt</option>
                <option value="in_progress">Đang học dở</option>
                <option value="needs_review">Cần ôn lại</option>
              </select>
            </div>

            <div class="col-12 col-md-6 col-lg-4 d-flex align-items-center justify-content-between justify-content-lg-end gap-2 flex-wrap">
              <!-- Optional Custom Dates -->
              <div class="d-flex align-items-center gap-1">
                <input v-model="dateFrom" @change="loadHistory(1)" type="date" class="form-control form-control-sm fs-9 history-filter-input" style="max-width: 122px;" title="Từ ngày" />
                <span class="text-muted fs-9">→</span>
                <input v-model="dateTo" @change="loadHistory(1)" type="date" class="form-control form-control-sm fs-9 history-filter-input" style="max-width: 122px;" title="Đến ngày" />
              </div>

              <!-- View Mode Switcher: Timeline Cards vs Table -->
              <div class="btn-group btn-group-sm rounded-pill border p-0.5 flex-shrink-0">
                <button
                  type="button"
                  @click="viewMode = 'timeline'"
                  class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-9"
                  :class="viewMode === 'timeline' ? 'btn-teal text-white' : 'btn-link text-muted text-decoration-none'"
                  title="Xem dạng Thẻ Timeline"
                >
                  <i class="bi bi-view-list"></i>
                </button>
                <button
                  type="button"
                  @click="viewMode = 'table'"
                  class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-9"
                  :class="viewMode === 'table' ? 'btn-teal text-white' : 'btn-link text-muted text-decoration-none'"
                  title="Xem dạng Bảng thống kê"
                >
                  <i class="bi bi-table"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. LOADING / EMPTY STATE -->
        <div v-if="isLoading && items.length === 0" class="card p-5 rounded-4 border bg-card-custom text-center">
          <div class="spinner-border text-teal mx-auto mb-2"></div>
          <div class="text-muted fs-7">Đang tải dữ liệu lịch sử học tập từ MySQL...</div>
        </div>

        <div v-else-if="items.length === 0" class="card p-5 rounded-4 border bg-card-custom text-center">
          <i class="bi bi-journal-text fs-1 text-muted opacity-50 d-block mb-2"></i>
          <h5 class="fw-bold mb-1">Chưa có hoạt động học tập nào khớp bộ lọc</h5>
          <p class="text-muted fs-8 mb-3">Hãy bắt đầu học Thẻ 3D, Nghe chép chính tả, Luyện viết, Ngữ pháp hoặc Đấu trường — kết quả sẽ hiện tức thì tại đây!</p>
          <div class="d-flex justify-content-center gap-2 flex-wrap">
            <router-link to="/curriculum" class="btn btn-sm btn-teal text-white rounded-pill px-3.5 fw-bold">Học Lộ trình 3D</router-link>
            <router-link to="/dictation" class="btn btn-sm btn-outline-teal rounded-pill px-3.5 fw-bold">Luyện Nghe chép</router-link>
            <router-link to="/writing" class="btn btn-sm btn-outline-primary rounded-pill px-3.5 fw-bold">Luyện Viết</router-link>
            <router-link to="/grammar" class="btn btn-sm btn-outline-secondary rounded-pill px-3.5 fw-bold">Học Ngữ pháp</router-link>
          </div>
        </div>

        <!-- 5A. TIMELINE CARDS VIEW -->
        <div v-else-if="viewMode === 'timeline'" class="d-flex flex-column gap-3 mb-4">
          <div
            v-for="rec in items"
            :key="rec.id"
            class="history-timeline-card card p-3.5 rounded-4 border bg-card-custom shadow-sm transition-all"
          >
            <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
              <!-- Left Info -->
              <div class="d-flex align-items-start gap-3 min-w-0 flex-grow-1">
                <div class="history-module-icon rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" :class="`mod-${rec.module_type}`">
                  <i :class="['bi', moduleIcon(rec.module_type), 'fs-5']"></i>
                </div>
                <div class="min-w-0 flex-grow-1">
                  <div class="d-flex align-items-center flex-wrap gap-1.5 mb-1">
                    <span class="badge rounded-pill px-2.5 py-0.5 fw-bold fs-9 text-nowrap" :class="moduleBadgeClass(rec.module_type)">
                      {{ rec.module_label }}
                    </span>
                    <span class="badge rounded-pill px-2 py-0.5 fw-bold fs-9 text-nowrap" :class="statusBadgeClass(rec.status)">
                      {{ statusLabel(rec.status) }}
                    </span>
                    <span v-if="rec.xp_earned > 0" class="badge history-xp-pill rounded-pill px-2 py-0.5 fw-black fs-9 text-nowrap">
                      +{{ rec.xp_earned }} XP
                    </span>
                    <span class="text-muted fs-9 text-nowrap">
                      <i class="bi bi-clock me-0.5"></i>{{ rec.formatted_date }}
                    </span>
                  </div>

                  <h6 class="fw-black mb-0.5 text-dark-emphasis ox-text-break">{{ rec.title }}</h6>
                  <div class="text-muted fs-8 mb-2 ox-text-break">{{ rec.subtitle || 'Đã lưu đầy đủ dữ liệu chi tiết phiên học' }}</div>

                  <!-- Accuracy Progress Bar -->
                  <div class="d-flex align-items-center gap-2.5 flex-wrap">
                    <div class="progress flex-grow-1" style="height: 6px; max-width: 220px; border-radius: 999px;">
                      <div
                        class="progress-bar rounded-pill"
                        :class="rec.accuracy_percent >= 80 ? 'bg-success' : (rec.accuracy_percent >= 50 ? 'bg-teal' : 'bg-warning')"
                        :style="{ width: `${Math.min(100, Math.round(rec.accuracy_percent || 0))}%` }"
                      ></div>
                    </div>
                    <span class="fs-8 fw-bold" :class="rec.accuracy_percent >= 80 ? 'text-success' : 'text-teal'">
                      {{ rec.correct_count }}/{{ Math.max(1, rec.total_items) }} ({{ Math.round(rec.accuracy_percent || 0) }}%)
                    </span>
                    <span v-if="rec.duration_seconds > 0" class="text-muted fs-9">
                      • {{ formatDuration(rec.duration_seconds) }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Right Action Buttons (nowrap strictly enforced) -->
              <div class="d-flex align-items-center gap-1.5 flex-shrink-0 flex-wrap">
                <button
                  type="button"
                  @click="openDetailModal(rec.id)"
                  class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
                >
                  <i class="bi bi-eye-fill me-1"></i>Xem chi tiết
                </button>
                <router-link
                  v-if="rec.action_url"
                  :to="rec.action_url"
                  class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
                >
                  <i class="bi bi-arrow-repeat me-1"></i>Làm lại
                </router-link>
                <button
                  type="button"
                  @click="deleteRecord(rec.id)"
                  class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1.5 fs-8 ox-nowrap-btn"
                  title="Xóa bản ghi"
                >
                  <i class="bi bi-trash3"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 5B. TABLE VIEW (Strict col-stt & nowrap buttons) -->
        <div v-else class="card rounded-4 border shadow-sm overflow-hidden bg-card-custom mb-4">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light fs-8 text-uppercase">
                <tr>
                  <th class="col-stt text-center">#</th>
                  <th>Loại bài</th>
                  <th style="min-width: 220px;">Tên bài học &amp; Nội dung</th>
                  <th class="text-center text-nowrap">Kết quả</th>
                  <th class="text-center text-nowrap">XP</th>
                  <th class="text-center text-nowrap">Trạng thái</th>
                  <th class="text-nowrap">Thời gian</th>
                  <th class="col-actions text-end pe-3">Thao tác</th>
                </tr>
              </thead>
              <tbody class="fs-8">
                <tr v-for="(rec, idx) in items" :key="rec.id">
                  <td class="col-stt text-center fw-bold text-muted">
                    {{ (pagination.current_page - 1) * pagination.per_page + idx + 1 }}
                  </td>
                  <td class="text-nowrap">
                    <span class="badge rounded-pill px-2.5 py-1 fw-bold" :class="moduleBadgeClass(rec.module_type)">
                      {{ rec.module_label }}
                    </span>
                  </td>
                  <td>
                    <div class="fw-bold text-dark-emphasis">{{ rec.title }}</div>
                    <div v-if="rec.subtitle" class="text-muted fs-9">{{ rec.subtitle }}</div>
                  </td>
                  <td class="text-center text-nowrap fw-bold">
                    <span :class="rec.accuracy_percent >= 80 ? 'text-success' : 'text-teal'">
                      {{ rec.correct_count }}/{{ Math.max(1, rec.total_items) }} ({{ Math.round(rec.accuracy_percent || 0) }}%)
                    </span>
                  </td>
                  <td class="text-center text-nowrap">
                    <span v-if="rec.xp_earned > 0" class="badge history-xp-pill rounded-pill px-2 py-0.5 fw-black">+{{ rec.xp_earned }} XP</span>
                    <span v-else class="text-muted">0</span>
                  </td>
                  <td class="text-center text-nowrap">
                    <span class="badge rounded-pill px-2.5 py-1 fw-bold" :class="statusBadgeClass(rec.status)">
                      {{ statusLabel(rec.status) }}
                    </span>
                  </td>
                  <td class="text-nowrap text-muted">{{ rec.formatted_date }}</td>
                  <td class="col-actions text-end pe-3">
                    <div class="d-inline-flex align-items-center gap-1 flex-nowrap">
                      <button type="button" @click="openDetailModal(rec.id)" class="btn btn-xs btn-teal text-white rounded-pill px-2.5 py-1 fw-bold ox-nowrap-btn">
                        Xem
                      </button>
                      <router-link v-if="rec.action_url" :to="rec.action_url" class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fw-bold ox-nowrap-btn">
                        Làm lại
                      </router-link>
                      <button type="button" @click="deleteRecord(rec.id)" class="btn btn-xs btn-outline-danger rounded-pill px-2 py-1 ox-nowrap-btn">
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 6. PAGINATION -->
        <div v-if="pagination.total_pages > 1" class="d-flex justify-content-center mt-3">
          <BasePagination
            :current-page="pagination.current_page"
            :total-pages="pagination.total_pages"
            :total-items="pagination.total"
            @page-change="loadHistory"
          />
        </div>
      </template>
    </div>

    <!-- Detail Modal -->
    <HistoryDetailModal
      :visible="isDetailOpen"
      :loading="isDetailLoading"
      :item="selectedDetail"
      @close="closeDetailModal"
    />
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/composables/useToast'
import BasePagination from '@/components/BasePagination.vue'
import HistoryDetailModal from '@/components/HistoryDetailModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const items = ref([])
const summary = ref({
  total_sessions: 0,
  passed_count: 0,
  in_progress_count: 0,
  total_xp: 0,
  today_xp: 0,
  avg_accuracy: 0,
  total_duration_seconds: 0,
  counts_by_module: { all: 0, flashcard_3d: 0, dictation: 0, writing: 0, grammar: 0, quiz: 0, arena: 0, quiz_arena: 0 },
})
const pagination = ref({ current_page: 1, per_page: 15, total: 0, total_pages: 1 })
const latestId = ref(0)

const isLoading = ref(false)
const activeModule = ref('all')
const activePeriod = ref('all')
const activeStatus = ref('all')
const searchQuery = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const viewMode = ref('timeline') // 'timeline' | 'table'

// Detail modal state
const isDetailOpen = ref(false)
const isDetailLoading = ref(false)
const selectedDetail = ref(null)

let searchTimer = null
let livePollTimer = null

const moduleTabs = [
  { id: 'all', label: 'Tất cả', icon: 'bi-grid-fill' },
  { id: 'flashcard_3d', label: 'Thẻ 3D', icon: 'bi-layers-fill' },
  { id: 'dictation', label: 'Nghe chép chính tả', icon: 'bi-headphones' },
  { id: 'writing', label: 'Luyện viết', icon: 'bi-pen-fill' },
  { id: 'grammar', label: 'Ngữ pháp', icon: 'bi-journal-bookmark-fill' },
  { id: 'quiz_arena', label: 'Kiểm tra & Đấu trường', icon: 'bi-trophy-fill' },
]

const loadHistory = async (page = 1) => {
  if (!authStore.isAuthenticated) return
  isLoading.value = true
  try {
    const res = await axios.get('/api/learning-history', {
      params: {
        module_type: activeModule.value,
        period: activePeriod.value,
        status: activeStatus.value,
        date_from: dateFrom.value || undefined,
        date_to: dateTo.value || undefined,
        search: searchQuery.value.trim() || undefined,
        page,
        per_page: 15,
      },
    })
    if (res.data?.status === 'success' && res.data?.data) {
      const d = res.data.data
      items.value = d.items || []
      if (d.summary) summary.value = d.summary
      if (d.pagination) pagination.value = d.pagination
      if (d.latest_id) latestId.value = Math.max(latestId.value, Number(d.latest_id))
    }
  } catch (err) {
    console.error('Lỗi tải lịch sử học tập:', err)
  } finally {
    isLoading.value = false
  }
}

const pollLatestHistory = async () => {
  if (!authStore.isAuthenticated || document.hidden || pagination.value.current_page !== 1) return
  try {
    const res = await axios.get('/api/learning-history/latest', {
      params: { after_id: latestId.value },
    })
    if (res.data?.status === 'success' && res.data?.data) {
      const d = res.data.data
      if (d.summary) summary.value = d.summary
      if (Array.isArray(d.items) && d.items.length > 0) {
        latestId.value = Math.max(latestId.value, Number(d.latest_id || 0))
        loadHistory(1)
      }
    }
  } catch (e) {}
}

const handleRealtimeEvent = (e) => {
  const newItem = e?.detail
  if (!newItem || !newItem.id) return
  latestId.value = Math.max(latestId.value, Number(newItem.id))
  loadHistory(pagination.value.current_page || 1)
}

const openDetailModal = async (id) => {
  isDetailOpen.value = true
  isDetailLoading.value = true
  selectedDetail.value = null
  try {
    const res = await axios.get(`/api/learning-history/${id}`)
    if (res.data?.status === 'success') {
      selectedDetail.value = res.data.data
    }
  } catch (err) {
    toast.error('Không thể tải chi tiết bài học này.', 'Lỗi tải chi tiết')
    isDetailOpen.value = false
  } finally {
    isDetailLoading.value = false
  }
}

const closeDetailModal = () => {
  isDetailOpen.value = false
  if (route.query.open_id) {
    const q = { ...route.query }
    delete q.open_id
    router.replace({ query: q }).catch(() => {})
  }
}

const selectModuleTab = (tabId) => {
  activeModule.value = tabId
  loadHistory(1)
}

const onPeriodChange = () => {
  if (activePeriod.value !== 'all') {
    dateFrom.value = ''
    dateTo.value = ''
  }
  loadHistory(1)
}

const debouncedSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadHistory(1), 300)
}

const deleteRecord = async (id) => {
  try {
    await axios.delete(`/api/learning-history/${id}`)
    items.value = items.value.filter(i => Number(i.id) !== Number(id))
    toast.info('Đã xóa bản ghi lịch sử học tập.', 'Đã xóa')
    loadHistory(pagination.value.current_page)
  } catch (e) {
    toast.error('Không thể xóa bản ghi này.', 'Lỗi')
  }
}

const isConfirmingClear = ref(false)
const confirmClearHistory = async () => {
  if (!isConfirmingClear.value) {
    isConfirmingClear.value = true
    toast.warning('Bấm "Xóa lịch sử" lần nữa trong 4 giây để xác nhận dọn toàn bộ lịch sử!', 'Xác nhận xóa')
    setTimeout(() => { isConfirmingClear.value = false }, 4000)
    return
  }
  isConfirmingClear.value = false
  try {
    await axios.delete('/api/learning-history')
    items.value = []
    loadHistory(1)
  } catch (e) {
    toast.error('Không thể xóa lịch sử học tập.', 'Lỗi')
  }
}

const formatDuration = (sec) => {
  const s = Number(sec || 0)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const r = s % 60
  return r > 0 ? `${m}p ${r}s` : `${m} phút`
}

const formatTotalTime = (sec) => {
  const mins = Math.round(Number(sec || 0) / 60)
  if (mins < 60) return `${mins} phút`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}g ${m}p`
}

const moduleIcon = (mt) => ({
  flashcard_3d: 'bi-layers-fill',
  dictation: 'bi-headphones',
  writing: 'bi-pen-fill',
  grammar: 'bi-journal-bookmark-fill',
  quiz: 'bi-patch-check-fill',
  arena: 'bi-trophy-fill',
}[mt] || 'bi-star-fill')

const moduleBadgeClass = (mt) => ({
  flashcard_3d: 'bg-teal text-white',
  dictation: 'bg-info text-dark',
  writing: 'bg-primary text-white',
  grammar: 'bg-purple text-white',
  quiz: 'bg-warning text-dark',
  arena: 'bg-danger text-white',
}[mt] || 'bg-secondary text-white')

const statusLabel = (st) => ({
  passed: '✓ Đạt chuẩn',
  completed: '✓ Hoàn thành',
  in_progress: '⏳ Đang học',
  needs_review: '↻ Cần ôn lại',
}[st] || 'Hoàn thành')

const statusBadgeClass = (st) => ({
  passed: 'bg-success text-white',
  completed: 'bg-success-subtle text-success border border-success-subtle',
  in_progress: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  needs_review: 'bg-danger-subtle text-danger border border-danger-subtle',
}[st] || 'bg-secondary-subtle text-secondary')

watch(() => route.query.open_id, (openId) => {
  if (openId && authStore.isAuthenticated) {
    openDetailModal(Number(openId))
  }
}, { immediate: true })

onMounted(() => {
  loadHistory(1)
  window.addEventListener('ox-history-recorded', handleRealtimeEvent)
  livePollTimer = setInterval(pollLatestHistory, 15000)
})

onUnmounted(() => {
  window.removeEventListener('ox-history-recorded', handleRealtimeEvent)
  if (livePollTimer) clearInterval(livePollTimer)
})
</script>

<style scoped>
.ox-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
  animation: oxLivePulse 1.8s infinite;
}

@keyframes oxLivePulse {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
  70% { box-shadow: 0 0 0 7px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}

.history-tab-idle {
  background: #f1f5f9;
  color: #475569;
  border-color: #e2e8f0 !important;
}

.history-module-icon {
  width: 44px;
  height: 44px;
}
.history-module-icon.mod-flashcard_3d { background: rgba(0, 176, 116, 0.16); color: #059669; }
.history-module-icon.mod-dictation { background: rgba(14, 165, 233, 0.16); color: #0284c7; }
.history-module-icon.mod-writing { background: rgba(59, 130, 246, 0.16); color: #2563eb; }
.history-module-icon.mod-grammar { background: rgba(124, 58, 237, 0.16); color: #7c3aed; }
.history-module-icon.mod-quiz { background: rgba(245, 158, 11, 0.18); color: #d97706; }
.history-module-icon.mod-arena { background: rgba(239, 68, 68, 0.16); color: #dc2626; }

.history-xp-pill {
  background: linear-gradient(135deg, #f59e0b 0%, #eab308 100%);
  color: #1f1600;
}

.history-timeline-card:hover {
  border-color: rgba(0, 176, 116, 0.45) !important;
}

.bg-purple {
  background-color: #7c3aed !important;
}

.spin-anim {
  animation: oxSpin 0.9s linear infinite;
}
@keyframes oxSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>

<style>
[data-bs-theme="dark"] .history-page .history-tab-idle {
  background: rgba(255, 255, 255, 0.07) !important;
  color: #cbd5e1 !important;
  border-color: rgba(52, 211, 153, 0.22) !important;
}

[data-bs-theme="dark"] .history-page .history-filter-input {
  background: rgba(7, 20, 17, 0.85) !important;
  border-color: rgba(52, 211, 153, 0.26) !important;
  color: #f8fafc !important;
}
</style>
