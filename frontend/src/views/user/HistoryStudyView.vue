<template>
  <div class="history-page min-vh-100 pb-5">
    <div class="container-fluid px-3 px-md-4 px-xl-5 pt-3 pt-md-4 max-w-7xl mx-auto">
      <!-- 1. TOP HEADER -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3 mb-md-4">
        <div>
          <div class="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-teal-subtle text-teal fw-bold fs-8 mb-2 border border-teal-subtle">
            <i class="bi bi-clock-history"></i>
            <span>Nhật ký học tập đồng bộ đám mây</span>
          </div>
          <h1 class="display-6 fw-black text-dark-emphasis mb-1 tracking-tight">
            Lịch sử học tập
          </h1>
          <p class="text-muted fs-7 mb-0">
            Theo dõi toàn bộ hoạt động Thẻ 3D, Nghe chép chính tả, Luyện viết, Ngữ pháp & Kiểm tra theo thời gian thực.
          </p>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap w-100 w-md-auto justify-content-start justify-content-md-end">
          <button
            @click="refreshHistory"
            :disabled="historyStore.isLoading"
            class="btn btn-outline-secondary rounded-pill px-3.5 py-2 fw-semibold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs touch-target-btn"
            :class="authStore.themeMode === 'dark' ? 'border-secondary text-white' : 'border-light-subtle bg-white text-dark'"
          >
            <i class="bi bi-arrow-clockwise" :class="{ 'spin-anim': historyStore.isLoading }"></i>
            <span>Làm mới</span>
          </button>

          <button
            @click="openClearAllModal"
            :disabled="historyStore.totalAttempts === 0 && historyStore.filteredRecords.length === 0"
            class="btn btn-outline-danger rounded-pill px-3.5 py-2 fw-semibold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs touch-target-btn"
          >
            <i class="bi bi-trash3"></i>
            <span>Xóa lịch sử</span>
          </button>

          <router-link
            to="/curriculum"
            class="btn btn-teal text-white rounded-pill px-3.5 py-2 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-sm text-decoration-none touch-target-btn"
          >
            <i class="bi bi-arrow-left"></i>
            <span>Về lộ trình</span>
          </router-link>
        </div>
      </div>

      <!-- 2. SUMMARY STATS CARDS -->
      <div class="row g-2.5 g-md-3 mb-4">
        <div class="col-6 col-lg-3">
          <div class="card p-3 p-md-3.5 rounded-4 shadow-sm border bg-card-custom h-100">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <span class="fs-8 fw-bold text-muted text-uppercase">Tổng hoạt động</span>
              <span class="rounded-circle bg-teal-subtle text-teal d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;">
                <i class="bi bi-layers-fill fs-8"></i>
              </span>
            </div>
            <div class="fs-2 fw-black text-dark-emphasis leading-tight">
              {{ historyStore.totalAttempts }}
            </div>
          </div>
        </div>

        <div class="col-6 col-lg-3">
          <div class="card p-3 p-md-3.5 rounded-4 shadow-sm border bg-card-custom h-100">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <span class="fs-8 fw-bold text-muted text-uppercase">Hoàn thành / Đạt</span>
              <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;">
                <i class="bi bi-check2-circle fs-7"></i>
              </span>
            </div>
            <div class="fs-2 fw-black text-success leading-tight">
              {{ historyStore.passedAttempts }}<span class="fs-6 text-muted fw-semibold">/{{ historyStore.totalAttempts }}</span>
            </div>
          </div>
        </div>

        <div class="col-6 col-lg-3">
          <div class="card p-3 p-md-3.5 rounded-4 shadow-sm border bg-card-custom h-100">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <span class="fs-8 fw-bold text-muted text-uppercase">Đang học dở</span>
              <span class="rounded-circle bg-warning-subtle text-warning-emphasis d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;">
                <i class="bi bi-hourglass-split fs-8"></i>
              </span>
            </div>
            <div class="fs-2 fw-black text-warning-emphasis leading-tight">
              {{ historyStore.inProgressCount }}
            </div>
          </div>
        </div>

        <div class="col-6 col-lg-3">
          <div class="card p-3 p-md-3.5 rounded-4 shadow-sm border bg-card-custom h-100">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <span class="fs-8 fw-bold text-muted text-uppercase">Hiệu suất TB</span>
              <span class="rounded-circle bg-info-subtle text-info-emphasis d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;">
                <i class="bi bi-graph-up-arrow fs-8"></i>
              </span>
            </div>
            <div class="fs-2 fw-black text-teal leading-tight">
              {{ historyStore.averageScore }}%
            </div>
          </div>
        </div>
      </div>

      <!-- 3. CATEGORY, PERIOD & SEARCH FILTER BAR -->
      <div class="card p-3 rounded-4 shadow-sm border bg-card-custom mb-3.5">
        <!-- Category Pills -->
        <div class="d-flex align-items-center gap-1.5 overflow-x-auto pb-2 mb-2.5 border-bottom custom-thin-scrollbar flex-nowrap">
          <button
            v-for="cat in categoryTabs"
            :key="cat.id"
            type="button"
            @click="selectCategory(cat.id)"
            class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 text-nowrap shrink-0 touch-target-pill"
            :class="historyStore.activeType === cat.id ? 'btn-teal text-white shadow-2xs' : 'btn-light border text-secondary'"
          >
            <i :class="cat.icon"></i>
            <span>{{ cat.label }}</span>
          </button>
        </div>

        <!-- Search + Time Period Row -->
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-6 col-lg-7">
            <div class="input-group">
              <span class="input-group-text border-0 bg-body-tertiary rounded-start-3 ps-3 text-muted">
                <i class="bi bi-search"></i>
              </span>
              <input
                v-model="historyStore.searchKeyword"
                type="text"
                class="form-control border-0 bg-body-tertiary rounded-end-3 fs-7 py-2"
                placeholder="Tìm theo tên bài học, chủ đề, kỹ năng hoặc mức độ..."
              />
              <button
                v-if="historyStore.searchKeyword"
                type="button"
                @click="historyStore.searchKeyword = ''"
                class="btn btn-link text-muted text-decoration-none px-2"
                title="Xóa tìm kiếm"
              >
                <i class="bi bi-x-circle-fill"></i>
              </button>
            </div>
          </div>

          <div class="col-12 col-md-6 col-lg-5 d-flex align-items-center justify-content-between justify-content-md-end gap-2 flex-wrap">
            <div class="btn-group btn-group-sm rounded-pill p-0.5 bg-body-tertiary border">
              <button
                v-for="p in periodTabs"
                :key="p.id"
                type="button"
                @click="selectPeriod(p.id)"
                class="btn btn-sm rounded-pill px-2.5 py-1 fs-8 fw-semibold"
                :class="historyStore.activePeriod === p.id ? 'btn-teal text-white' : 'border-0 text-secondary'"
              >
                {{ p.label }}
              </button>
            </div>

            <span class="badge bg-body-tertiary text-secondary border rounded-pill px-2.5 py-1.5 fs-8 fw-semibold">
              {{ historyStore.filteredRecords.length }} mục
            </span>
          </div>
        </div>
      </div>

      <!-- ERROR ALERT BANNER -->
      <div
        v-if="historyStore.errorMessage"
        class="alert alert-warning rounded-4 border d-flex align-items-center justify-content-between gap-3 py-2.5 px-3.5 mb-3.5"
        role="alert"
      >
        <div class="d-flex align-items-center gap-2 fs-8 fw-medium">
          <i class="bi bi-exclamation-triangle-fill text-warning fs-5"></i>
          <span>{{ historyStore.errorMessage }}</span>
        </div>
        <button type="button" @click="refreshHistory" class="btn btn-sm btn-warning rounded-pill px-3 fw-bold fs-8 shrink-0">
          Thử lại
        </button>
      </div>

      <!-- 4. LOADING SKELETON -->
      <div v-if="historyStore.isLoading" class="d-flex flex-column gap-3">
        <div
          v-for="n in 4"
          :key="`skel-${n}`"
          class="card rounded-4 border bg-card-custom shadow-sm p-3.5 placeholder-glow"
        >
          <div class="d-flex justify-content-between align-items-center gap-3">
            <div class="d-flex align-items-center gap-3 flex-grow-1">
              <span class="placeholder rounded-3" style="width: 46px; height: 46px;"></span>
              <div class="flex-grow-1">
                <span class="placeholder col-7 col-md-4 rounded mb-2 d-block" style="height: 18px;"></span>
                <span class="placeholder col-9 col-md-6 rounded d-block" style="height: 13px;"></span>
              </div>
            </div>
            <span class="placeholder rounded-pill" style="width: 96px; height: 34px;"></span>
          </div>
        </div>
      </div>

      <!-- 5. HISTORY RECORDS LIST -->
      <div v-else-if="historyStore.filteredRecords.length > 0" class="d-flex flex-column gap-3">
        <div
          v-for="rec in historyStore.filteredRecords"
          :key="rec.id"
          class="card rounded-4 border bg-card-custom shadow-sm overflow-hidden transition-all"
        >
          <!-- Record Header -->
          <div
            @click="toggleExpand(rec.id)"
            class="p-3 p-md-3.5 d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3 cursor-pointer select-none hover-bg-subtle"
          >
            <!-- Left Info -->
            <div class="d-flex align-items-start align-items-sm-center gap-3 min-w-0 flex-grow-1">
              <div
                class="rounded-3 d-flex flex-column align-items-center justify-content-center shrink-0 border"
                :class="getTypeStyle(rec.activity_type).badgeBg"
                style="width: 48px; height: 48px;"
              >
                <i :class="[getTypeStyle(rec.activity_type).icon, 'fs-5']"></i>
              </div>

              <div class="min-w-0 flex-grow-1">
                <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                  <span class="badge rounded-pill px-2 py-0.5 fs-9 fw-bold" :class="getTypeStyle(rec.activity_type).pillClass">
                    {{ getTypeStyle(rec.activity_type).label }}
                  </span>
                  <span class="badge rounded-pill px-2 py-0.5 fs-9 fw-bold" :class="getRecordStatusBadge(rec).class">
                    {{ getRecordStatusBadge(rec).label }}
                  </span>
                  <span v-if="rec.xp_earned > 0" class="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-0.5 fs-9 fw-bold">
                    +{{ rec.xp_earned }} XP
                  </span>
                </div>

                <h5 class="fw-black text-dark-emphasis mb-1 fs-6 text-truncate">
                  {{ rec.title }}
                </h5>

                <div class="text-muted fs-8 d-flex align-items-center gap-2 flex-wrap">
                  <span><i class="bi bi-calendar3 me-1"></i>{{ rec.date }}</span>
                  <span>•</span>
                  <span>{{ rec.status_note }}</span>
                </div>

                <!-- Mini Progress Bar -->
                <div class="d-flex align-items-center gap-2 mt-2" style="max-width: 320px;">
                  <div class="progress flex-grow-1 rounded-pill" style="height: 6px;">
                    <div
                      class="progress-bar rounded-pill"
                      :class="rec.passed ? 'bg-teal' : rec.status === 'in_progress' ? 'bg-warning' : 'bg-danger'"
                      :style="{ width: `${Math.min(100, Math.max(4, rec.progress_percent || rec.percentage || 0))}%` }"
                    ></div>
                  </div>
                  <span class="fs-9 fw-bold text-muted font-monospace">{{ rec.progress_percent || rec.percentage || 0 }}%</span>
                </div>
              </div>
            </div>

            <!-- Right Actions -->
            <div class="d-flex align-items-center justify-content-between justify-content-md-end gap-2 shrink-0 border-top border-md-0 pt-2.5 pt-md-0" @click.stop>
              <button
                type="button"
                @click="resumeActivity(rec)"
                class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-2xs touch-target-pill"
              >
                <i class="bi" :class="rec.status === 'in_progress' ? 'bi-play-circle-fill' : 'bi-box-arrow-up-right'"></i>
                <span>{{ rec.status === 'in_progress' ? 'Học tiếp' : 'Mở lại' }}</span>
              </button>

              <div class="d-flex align-items-center gap-1.5">
                <button
                  type="button"
                  @click="toggleExpand(rec.id)"
                  class="btn btn-sm btn-light border rounded-pill px-2.5 py-1.5 fs-8 fw-semibold text-secondary touch-target-pill"
                  :title="expandedIds.includes(rec.id) ? 'Thu gọn chi tiết' : 'Xem chi tiết'"
                >
                  <i class="bi" :class="expandedIds.includes(rec.id) ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
                </button>

                <button
                  type="button"
                  @click="openDeleteSingleModal(rec)"
                  class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1.5 fs-8 touch-target-pill"
                  title="Xóa mục này"
                >
                  <i class="bi bi-trash3"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Expanded Detail Breakdown -->
          <div v-if="expandedIds.includes(rec.id)" class="border-top p-3 p-md-4 bg-body-tertiary">
            <!-- Activity Metadata Summary -->
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2.5 border-bottom">
              <div class="d-flex flex-wrap align-items-center gap-2 fs-8">
                <span class="badge bg-card-custom text-dark-emphasis border px-2.5 py-1.5 rounded-pill">
                  Danh mục: <strong>{{ rec.category }}</strong>
                </span>
                <span class="badge bg-card-custom text-dark-emphasis border px-2.5 py-1.5 rounded-pill">
                  Mức độ: <strong>{{ rec.difficulty || 'Trung bình' }}</strong>
                </span>
                <span v-if="rec.meta?.audio_current_time !== undefined" class="badge bg-info-subtle text-info-emphasis border border-info-subtle px-2.5 py-1.5 rounded-pill">
                  <i class="bi bi-headphones me-1"></i>Mốc nghe: <strong>{{ formatSeconds(rec.meta.audio_current_time) }}</strong>
                </span>
                <span v-if="rec.meta?.stroke_count" class="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1.5 rounded-pill">
                  <i class="bi bi-vector-pen me-1"></i>Số nét viết: <strong>{{ rec.meta.stroke_count }}</strong>
                </span>
              </div>

              <button
                type="button"
                @click="resumeActivity(rec)"
                class="btn btn-sm btn-outline-teal rounded-pill px-3 fw-bold fs-8"
              >
                Đi tới bài học <i class="bi bi-arrow-right ms-1"></i>
              </button>
            </div>

            <!-- Detailed Questions Breakdown (if present) -->
            <div v-if="rec.questions && rec.questions.length > 0" class="d-flex flex-column gap-2.5">
              <div
                v-for="q in rec.questions"
                :key="q.num"
                class="card p-3 rounded-3 border bg-card-custom shadow-2xs"
              >
                <div class="d-flex align-items-start gap-2.5">
                  <div
                    class="rounded-2 d-flex align-items-center justify-content-center shrink-0 shadow-2xs mt-0.5 text-white fw-black"
                    :style="{ width: '28px', height: '28px', backgroundColor: getStatusColor(q.status) }"
                  >
                    <i :class="getStatusIcon(q.status)" style="font-size: 13px;"></i>
                  </div>

                  <div class="flex-grow-1 min-w-0 fs-8">
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <strong class="text-dark-emphasis">Câu {{ q.num }}</strong>
                      <span class="text-muted">•</span>
                      <span class="fw-bold" :style="{ color: getStatusColor(q.status) }">{{ q.status_label }}</span>
                    </div>

                    <div v-if="q.type_label" class="fw-bold text-dark-emphasis mb-1">
                      {{ q.type_label }}
                    </div>

                    <div v-if="q.prompt" class="text-muted mb-2 fs-7 fw-medium">
                      {{ q.prompt }}
                    </div>

                    <div class="d-flex align-items-center gap-3 flex-wrap mb-2 fs-8">
                      <span v-if="q.status === 'timeout'" class="text-danger fw-semibold">
                        Bạn bỏ trống
                      </span>
                      <span v-else-if="q.user_answer" :class="q.status === 'correct' ? 'text-success fw-semibold' : 'text-danger fw-semibold'">
                        Bạn trả lời: <span class="text-decoration-underline">{{ q.user_answer }}</span>
                      </span>

                      <span v-if="q.correct_answer" class="text-teal fw-bold">
                        Đáp án: <span>{{ q.correct_answer }}</span>
                      </span>
                    </div>

                    <div v-if="q.explanation" class="p-2.5 rounded-2 bg-body-tertiary border text-muted fs-8 leading-relaxed">
                      {{ q.explanation }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Non-question Activity Breakdown (Flashcard / Listening / Writing) -->
            <div v-else class="card p-3 rounded-3 border bg-card-custom fs-8 text-muted d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2">
              <div>
                <strong class="text-dark-emphasis d-block mb-0.5">{{ rec.title }}</strong>
                <span>Kết quả ghi nhận: {{ rec.status_note }}. Bấm <strong>"{{ rec.status === 'in_progress' ? 'Học tiếp' : 'Mở lại' }}"</strong> để tiếp tục ngay tại vị trí bài học.</span>
              </div>
              <span class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-3 py-1.5 fw-bold shrink-0">
                Độ hoàn thành: {{ rec.progress_percent || rec.percentage }}%
              </span>
            </div>
          </div>
        </div>

        <!-- Pagination / Load More -->
        <div v-if="historyStore.hasMorePages" class="text-center pt-2">
          <button
            type="button"
            @click="loadMore"
            :disabled="historyStore.isLoadingMore"
            class="btn btn-outline-teal rounded-pill px-4 py-2 fw-bold fs-7 shadow-2xs touch-target-btn"
          >
            <span v-if="historyStore.isLoadingMore" class="spinner-border spinner-border-sm me-2"></span>
            <span>{{ historyStore.isLoadingMore ? 'Đang tải thêm...' : `Tải thêm lịch sử (${historyStore.filteredRecords.length}/${historyStore.pagination.total})` }}</span>
          </button>
        </div>
      </div>

      <!-- 6. EMPTY STATE -->
      <div v-else class="card p-4 p-md-5 text-center rounded-4 border bg-card-custom shadow-sm">
        <div class="mx-auto mb-3 rounded-circle bg-teal-subtle text-teal d-flex align-items-center justify-content-center" style="width: 68px; height: 68px;">
          <i class="bi bi-journal-check fs-2"></i>
        </div>
        <h5 class="fw-black text-dark-emphasis mb-2">
          {{ hasActiveFilters ? 'Không tìm thấy hoạt động phù hợp bộ lọc' : 'Chưa có lịch sử hoạt động nào' }}
        </h5>
        <p class="fs-7 text-muted mx-auto mb-4" style="max-width: 520px;">
          {{
            hasActiveFilters
              ? 'Hãy thử chuyển sang danh mục "Tất cả" hoặc xóa từ khóa tìm kiếm để xem toàn bộ nhật ký học tập.'
              : 'Mọi tiến độ học Thẻ 3D, Nghe chép chính tả, Luyện viết và Bài kiểm tra đều sẽ tự động lưu lại tại đây theo thời gian thực.'
          }}
        </p>

        <div class="d-flex align-items-center justify-content-center gap-2 flex-wrap">
          <button
            v-if="hasActiveFilters"
            type="button"
            @click="resetFilters"
            class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold fs-8 touch-target-btn"
          >
            <i class="bi bi-arrow-counterclockwise me-1"></i> Đặt lại bộ lọc
          </button>
          <router-link to="/daily" class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold fs-8 text-decoration-none touch-target-btn">
            <i class="bi bi-layers-half me-1"></i> Học Thẻ 3D
          </router-link>
          <router-link to="/dictation" class="btn btn-outline-teal rounded-pill px-4 py-2 fw-bold fs-8 text-decoration-none touch-target-btn">
            <i class="bi bi-headphones me-1"></i> Luyện nghe
          </router-link>
          <router-link to="/writing" class="btn btn-outline-primary rounded-pill px-4 py-2 fw-bold fs-8 text-decoration-none touch-target-btn">
            <i class="bi bi-pen me-1"></i> Luyện viết
          </router-link>
        </div>
      </div>
    </div>

    <!-- CONFIRM DELETE MODAL (Single or All) -->
    <BaseModal
      v-model="confirmModal.open"
      :title="confirmModal.mode === 'all' ? 'Xác nhận xóa toàn bộ lịch sử' : 'Xóa mục lịch sử này'"
      icon="bi bi-trash3-fill"
      maxWidth="460px"
    >
      <p class="fs-7 text-muted mb-0 leading-relaxed">
        <template v-if="confirmModal.mode === 'all'">
          Bạn có chắc chắn muốn xóa <strong>toàn bộ lịch sử hoạt động</strong> đã lưu không? Thao tác này không thể hoàn tác.
        </template>
        <template v-else>
          Bạn muốn xóa mục <strong>"{{ confirmModal.targetTitle }}"</strong> khỏi danh sách lịch sử học tập?
        </template>
      </p>

      <template #footer>
        <button
          type="button"
          @click="confirmModal.open = false"
          :disabled="isDeleting"
          class="btn btn-light border rounded-pill px-3.5 py-1.5 fw-semibold fs-8"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          @click="executeConfirmedDelete"
          :disabled="isDeleting"
          class="btn btn-danger rounded-pill px-4 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5"
        >
          <span v-if="isDeleting" class="spinner-border spinner-border-sm"></span>
          <i v-else class="bi bi-trash3-fill"></i>
          <span>{{ confirmModal.mode === 'all' ? 'Xóa toàn bộ' : 'Xóa mục này' }}</span>
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useToast } from '@/composables/useToast'
import BaseModal from '@/components/BaseModal.vue'

const router = useRouter()
const authStore = useAuthStore()
const historyStore = useHistoryStore()
const toast = useToast()

const expandedIds = ref([])
const isDeleting = ref(false)
const confirmModal = ref({
  open: false,
  mode: 'single', // 'single' | 'all'
  targetId: null,
  targetTitle: ''
})

const categoryTabs = [
  { id: 'all', label: 'Tất cả', icon: 'bi bi-grid-fill' },
  { id: 'flashcard', label: 'Thẻ 3D', icon: 'bi bi-layers-half' },
  { id: 'listening', label: 'Luyện nghe', icon: 'bi bi-headphones' },
  { id: 'writing', label: 'Luyện viết', icon: 'bi bi-pen-fill' },
  { id: 'quiz', label: 'Trắc nghiệm', icon: 'bi bi-patch-check-fill' },
  { id: 'grammar', label: 'Ngữ pháp', icon: 'bi bi-journal-bookmark-fill' },
  { id: 'curriculum', label: 'Lộ trình', icon: 'bi bi-signpost-split-fill' }
]

const periodTabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'today', label: 'Hôm nay' },
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' }
]

const hasActiveFilters = computed(() => {
  return (
    historyStore.activeType !== 'all' ||
    historyStore.activePeriod !== 'all' ||
    Boolean(historyStore.searchKeyword.trim())
  )
})

let searchDebounceTimer = null

watch(
  () => historyStore.searchKeyword,
  () => {
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
    searchDebounceTimer = setTimeout(() => {
      historyStore.fetchHistory({ page: 1 })
    }, 280)
  }
)

const selectCategory = (catId) => {
  if (historyStore.activeType === catId) return
  historyStore.activeType = catId
  historyStore.fetchHistory({ page: 1 })
}

const selectPeriod = (periodId) => {
  if (historyStore.activePeriod === periodId) return
  historyStore.activePeriod = periodId
  historyStore.fetchHistory({ page: 1 })
}

const resetFilters = () => {
  historyStore.activeType = 'all'
  historyStore.activePeriod = 'all'
  historyStore.searchKeyword = ''
  historyStore.fetchHistory({ page: 1 })
}

const refreshHistory = () => {
  historyStore.fetchHistory({ page: 1 })
}

const loadMore = () => {
  if (!historyStore.hasMorePages || historyStore.isLoadingMore) return
  historyStore.fetchHistory({ page: historyStore.pagination.current_page + 1, append: true })
}

const toggleExpand = (id) => {
  if (expandedIds.value.includes(id)) {
    expandedIds.value = expandedIds.value.filter(i => i !== id)
  } else {
    expandedIds.value.push(id)
  }
}

const resumeActivity = (rec) => {
  const target = rec?.route_path || '/curriculum'
  router.push(target)
}

const openDeleteSingleModal = (rec) => {
  confirmModal.value = {
    open: true,
    mode: 'single',
    targetId: rec.id,
    targetTitle: rec.title
  }
}

const openClearAllModal = () => {
  confirmModal.value = {
    open: true,
    mode: 'all',
    targetId: null,
    targetTitle: ''
  }
}

const executeConfirmedDelete = async () => {
  isDeleting.value = true
  try {
    if (confirmModal.value.mode === 'all') {
      await historyStore.clearHistory()
      expandedIds.value = []
      toast.success('Đã xóa toàn bộ lịch sử hoạt động.', 'Lịch sử học tập')
    } else if (confirmModal.value.targetId !== null) {
      await historyStore.deleteRecord(confirmModal.value.targetId)
      expandedIds.value = expandedIds.value.filter(id => id !== confirmModal.value.targetId)
      toast.success('Đã xóa mục lịch sử đã chọn.', 'Lịch sử học tập')
    }
    confirmModal.value.open = false
  } catch (err) {
    toast.error('Không thể xóa mục lịch sử lúc này. Vui lòng thử lại.', 'Lỗi đồng bộ')
  } finally {
    isDeleting.value = false
  }
}

const formatSeconds = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec || 0)))
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

const getTypeStyle = (type) => {
  switch (type) {
    case 'flashcard':
      return {
        label: 'Thẻ 3D',
        icon: 'bi bi-layers-half text-teal',
        badgeBg: 'bg-teal-subtle border-teal-subtle',
        pillClass: 'bg-teal-subtle text-teal border border-teal-subtle'
      }
    case 'listening':
      return {
        label: 'Luyện nghe',
        icon: 'bi bi-headphones text-info',
        badgeBg: 'bg-info-subtle border-info-subtle',
        pillClass: 'bg-info-subtle text-info-emphasis border border-info-subtle'
      }
    case 'writing':
      return {
        label: 'Luyện viết',
        icon: 'bi bi-pen-fill text-primary',
        badgeBg: 'bg-primary-subtle border-primary-subtle',
        pillClass: 'bg-primary-subtle text-primary border border-primary-subtle'
      }
    case 'grammar':
      return {
        label: 'Ngữ pháp',
        icon: 'bi bi-journal-bookmark-fill text-danger',
        badgeBg: 'bg-danger-subtle border-danger-subtle',
        pillClass: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle'
      }
    case 'curriculum':
      return {
        label: 'Lộ trình',
        icon: 'bi bi-signpost-split-fill text-success',
        badgeBg: 'bg-success-subtle border-success-subtle',
        pillClass: 'bg-success-subtle text-success-emphasis border border-success-subtle'
      }
    default:
      return {
        label: 'Trắc nghiệm',
        icon: 'bi bi-patch-check-fill text-warning-emphasis',
        badgeBg: 'bg-warning-subtle border-warning-subtle',
        pillClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
      }
  }
}

const getRecordStatusBadge = (rec) => {
  if (rec.status === 'completed' || rec.passed) {
    return { label: 'Hoàn thành', class: 'bg-success-subtle text-success border border-success-subtle' }
  }
  if (rec.status === 'in_progress') {
    return { label: 'Đang học', class: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' }
  }
  return { label: 'Cần cải thiện', class: 'bg-danger-subtle text-danger border border-danger-subtle' }
}

const getStatusColor = (status) => {
  switch (status) {
    case 'incorrect': return '#dc2626'
    case 'timeout': return '#f59e0b'
    case 'unanswered': return '#64748b'
    case 'correct': return '#059669'
    default: return '#64748b'
  }
}

const getStatusIcon = (status) => {
  switch (status) {
    case 'incorrect': return 'bi bi-x-lg'
    case 'timeout': return 'bi bi-clock-fill'
    case 'unanswered': return 'bi bi-dash-lg'
    case 'correct': return 'bi bi-check-lg'
    default: return 'bi bi-question-lg'
  }
}

onMounted(async () => {
  await historyStore.fetchHistory({ page: 1 })
  if (historyStore.filteredRecords.length > 0 && expandedIds.value.length === 0) {
    const firstWithQuestions = historyStore.filteredRecords.find(r => r.questions?.length > 0)
    if (firstWithQuestions) {
      expandedIds.value = [firstWithQuestions.id]
    }
  }
})

onUnmounted(() => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
})
</script>

<style scoped>
.hover-bg-subtle:hover {
  background-color: rgba(0, 176, 116, 0.04);
}

.btn-outline-teal {
  border: 1px solid var(--primary-teal, #00b074);
  color: var(--primary-teal, #00b074);
}

.btn-outline-teal:hover {
  background-color: var(--primary-teal, #00b074);
  color: #ffffff;
}

.touch-target-btn {
  min-height: 40px;
}

.touch-target-pill {
  min-height: 36px;
}

@media (max-width: 767.98px) {
  .touch-target-btn,
  .touch-target-pill {
    min-height: 44px;
  }
}

.spin-anim {
  animation: historySpin 0.8s linear infinite;
}

@keyframes historySpin {
  100% {
    transform: rotate(360deg);
  }
}
</style>
