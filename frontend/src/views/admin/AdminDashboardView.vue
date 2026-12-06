<template>
  <div class="admin-dashboard-view pb-5">
    <!-- 1. Welcome Banner Header -->
    <div class="card p-4 rounded-4 border shadow-sm bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1.5 flex-wrap">
            <span class="badge px-3 py-1 rounded-pill fw-bold fs-8 ox-live-pill">
              ● HỆ THỐNG ĐỒNG BỘ MYSQL REAL-TIME
            </span>
            <span class="badge bg-body-tertiary text-muted border px-2.5 py-1 rounded-pill fs-8">
              Laravel API • Vue 3 • MySQL
            </span>
          </div>
          <h2 class="fw-black text-dark-emphasis mb-1">Tổng quan Bảng điều khiển Quản trị 📊</h2>
          <p class="text-muted fs-7 mb-0">
            Xin chào <strong>{{ authStore.userName }}</strong>. Hôm nay là <strong>{{ currentDateStr }}</strong>. Toàn bộ chỉ số học tập, XP và Đấu trường đang đồng bộ trực tiếp từ MySQL.
          </p>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <router-link
            v-if="authStore.isAdmin || authStore.canManageRoles || authStore.canManageUsers"
            to="/admin/settings"
            class="btn btn-outline-secondary rounded-pill px-3.5 py-2 fw-bold shadow-xs fs-7 d-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-sliders2 text-teal"></i>
            <span>Cấu hình AI &amp; Âm thanh</span>
          </router-link>
          <router-link
            v-if="authStore.canManageArena || authStore.isAdmin"
            to="/admin/arena"
            class="btn btn-outline-warning text-warning-emphasis rounded-pill px-3.5 py-2 fw-bold shadow-xs fs-7 d-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-trophy-fill text-warning"></i>
            <span>QL Đấu Trường ({{ stats.open_arena_rooms ?? 0 }} phòng mở)</span>
          </router-link>
          <router-link
            v-if="authStore.canManageUsers || authStore.isAdmin"
            to="/admin/users"
            class="btn btn-teal text-white rounded-pill px-3.5 py-2 fw-bold shadow-sm d-flex align-items-center gap-1.5 fs-7 ox-nowrap-btn"
          >
            <i class="bi bi-person-plus-fill"></i>
            <span>Quản lý Học Viên</span>
          </router-link>
        </div>
      </div>
    </div>

    <!-- 2. Real-time KPI Stat Cards -->
    <div class="row g-3 g-lg-4 mb-4">
      <div class="col-6 col-xl-3">
        <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="text-muted fs-8 text-uppercase fw-bold letter-spacing-05">Tổng Học Viên</span>
            <span class="rounded-3 p-2 bg-primary-subtle text-primary"><i class="bi bi-people-fill fs-5"></i></span>
          </div>
          <div class="display-6 fw-black text-teal">{{ stats.total_users ?? 0 }}</div>
          <div class="fs-8 text-muted mt-1">
            <strong class="text-success">+{{ stats.new_users_7d ?? 0 }}</strong> mới trong 7 ngày qua
          </div>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="text-muted fs-8 text-uppercase fw-bold letter-spacing-05">Hoạt Động Hôm Nay</span>
            <span class="rounded-3 p-2 bg-danger-subtle text-danger"><i class="bi bi-fire fs-5"></i></span>
          </div>
          <div class="display-6 fw-black text-danger">{{ stats.today_active_users ?? 0 }}</div>
          <div class="fs-8 text-muted mt-1">
            <strong>{{ stats.today_reviews ?? 0 }}</strong> lượt ôn thẻ &amp; bài tập hôm nay
          </div>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="text-muted fs-8 text-uppercase fw-bold letter-spacing-05">Tổng XP Toàn Hệ Thống</span>
            <span class="rounded-3 p-2 bg-warning-subtle text-warning"><i class="bi bi-stars fs-5"></i></span>
          </div>
          <div class="display-6 fw-black text-warning">{{ (stats.total_system_xp ?? 0).toLocaleString() }}</div>
          <div class="fs-8 text-muted mt-1">
            <strong>{{ stats.total_quizzes ?? 0 }}</strong> lượt bài trắc nghiệm hoàn thành
          </div>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <router-link to="/admin/arena" class="text-decoration-none">
          <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="text-muted fs-8 text-uppercase fw-bold letter-spacing-05">Phòng Đấu Đang Mở</span>
              <span class="rounded-3 p-2 bg-success-subtle text-success"><i class="bi bi-controller fs-5"></i></span>
            </div>
            <div class="display-6 fw-black text-success">{{ stats.open_arena_rooms ?? 0 }}</div>
            <div class="fs-8 text-muted mt-1">
              Kho học liệu: <strong>{{ stats.total_words ?? 0 }}</strong> Oxford • <strong>{{ stats.total_curriculum_terms ?? 0 }}</strong> IELTS
            </div>
          </div>
        </router-link>
      </div>
    </div>

    <!-- 3. 7-Day System XP & Learner Activity Chart -->
    <div class="card p-3.5 p-md-4 rounded-4 border shadow-sm bg-card-custom mb-4">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 class="fw-black mb-0.5 text-dark-emphasis">
            <i class="bi bi-graph-up-arrow text-teal me-1.5"></i>Biểu Đồ Tăng Trưởng &amp; Tích Lũy XP (7 Ngày Gần Nhất)
          </h6>
          <div class="fs-8 text-muted">Dữ liệu thực tổng hợp từ bảng <code>user_daily_activities</code> và <code>users</code></div>
        </div>
        <div class="d-flex gap-2 flex-wrap fs-8">
          <span class="badge bg-teal-subtle text-teal rounded-pill px-3 py-1">Tổng 7 ngày: +{{ totalGrowthXp.toLocaleString() }} XP</span>
        </div>
      </div>

      <div class="d-flex align-items-end gap-2 overflow-x-auto pt-3 pb-1 px-2 rounded-3 bg-body-tertiary border" style="height: 180px;">
        <div
          v-for="day in growthSeries"
          :key="day.date"
          class="d-flex flex-column align-items-center justify-content-end h-100 flex-fill"
          style="min-width: 64px;"
        >
          <div class="fs-9 fw-bold text-teal mb-1">+{{ day.xp_earned }} XP</div>
          <div
            class="w-100 rounded-top-3 transition-all"
            :style="{
              maxWidth: '42px',
              height: `${Math.max(8, Math.round((day.xp_earned / maxGrowthXp) * 105))}px`,
              background: day.xp_earned > 0 ? 'linear-gradient(180deg, #10b981 0%, #047857 100%)' : 'rgba(148, 163, 184, 0.28)'
            }"
            :title="`${day.date}: +${day.xp_earned} XP • ${day.active_users} học viên hoạt động • +${day.new_users} đăng ký mới`"
          ></div>
          <div class="fw-bold fs-8 text-dark-emphasis mt-1.5">{{ day.label }}</div>
          <div class="fs-9 text-muted">{{ day.active_users }} HV • +{{ day.new_users }} mới</div>
        </div>
      </div>
    </div>

    <!-- 4. Main Data Section: 2 Columns -->
    <div class="row g-4">
      <!-- Left Column: Top Học Viên & Báo cáo Lộ Trình 25 Chủ Đề -->
      <div class="col-12 col-lg-8">
        <!-- Bảng Top Học Viên -->
        <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden mb-4">
          <div class="card-header bg-card-custom py-3 px-3.5 px-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2 border-bottom">
            <h6 class="mb-0 fw-bold text-dark-emphasis d-flex align-items-center gap-2">
              <i class="bi bi-trophy-fill text-warning"></i>
              <span>Bảng Vinh Danh Top Học Viên Tích Cực</span>
            </h6>
            <router-link to="/admin/users" class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fs-8 fw-semibold ox-nowrap-btn">
              Quản lý học viên →
            </router-link>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light fs-8 text-uppercase">
                <tr>
                  <th class="col-stt ps-3">#</th>
                  <th>Học viên</th>
                  <th>Email</th>
                  <th class="text-center">Chuỗi học</th>
                  <th class="text-center">Từ đã nhớ</th>
                  <th class="text-end pe-4">Điểm tích lũy</th>
                </tr>
              </thead>
              <tbody class="fs-7">
                <tr v-for="(learner, idx) in stats.top_learners || []" :key="learner.id">
                  <td class="col-stt fw-bold text-muted ps-3">{{ idx + 1 }}</td>
                  <td>
                    <div class="d-flex align-items-center gap-2.5">
                      <div class="rounded-circle text-white d-flex align-items-center justify-content-center fw-bold fs-8 flex-shrink-0" style="width: 32px; height: 32px; background-color: #00b074;">
                        {{ (learner.name || 'H')[0].toUpperCase() }}
                      </div>
                      <span class="fw-bold text-dark-emphasis">{{ learner.name }}</span>
                    </div>
                  </td>
                  <td class="text-muted fs-8">{{ learner.email }}</td>
                  <td class="text-center text-warning fw-bold text-nowrap">🔥 {{ learner.streak_days }} ngày</td>
                  <td class="text-center text-success fw-bold text-nowrap">{{ learner.mastered_count }} từ</td>
                  <td class="text-end fw-black text-teal pe-4 text-nowrap">{{ learner.xp_points }} XP</td>
                </tr>
                <tr v-if="!stats.top_learners || stats.top_learners.length === 0">
                  <td colspan="6" class="text-center py-4 text-muted">Chưa có dữ liệu học viên.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Báo cáo 25 Chủ Đề Lộ Trình IELTS -->
        <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden">
          <div class="card-header bg-card-custom py-3 px-4 d-flex justify-content-between align-items-center border-bottom">
            <h6 class="mb-0 fw-bold text-dark-emphasis d-flex align-items-center gap-2">
              <i class="bi bi-bar-chart-line-fill text-teal"></i>
              <span>Tổng Quan 25 Chủ Đề Lộ Trình IELTS ({{ stats.total_curriculum_terms ?? 5000 }} Mục Từ)</span>
            </h6>
            <router-link to="/admin/curriculum" class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fs-8 fw-semibold ox-nowrap-btn">
              Xem tất cả →
            </router-link>
          </div>

          <div class="p-3.5 p-md-4">
            <div class="row g-2.5">
              <div
                v-for="item in (stats.curriculum_overview || []).slice(0, 6)"
                :key="item.id"
                class="col-12 col-md-6"
              >
                <div class="p-3 rounded-3 border bg-body-tertiary d-flex justify-content-between align-items-center gap-2">
                  <div class="text-truncate">
                    <div class="fw-bold fs-8 text-dark-emphasis text-truncate mb-0.5">
                      Chủ đề {{ String(item.order_num).padStart(2, '0') }}: {{ item.title }}
                    </div>
                    <div class="text-muted fs-8">{{ item.title_vi }} • Đã thuộc {{ item.total_remembered || 0 }} lượt</div>
                  </div>
                  <span class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-8 fw-bold shrink-0">
                    {{ item.total_terms || 200 }} từ
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Quick Management Modules -->
      <div class="col-12 col-lg-4">
        <div class="card p-4 rounded-4 border shadow-sm bg-card-custom mb-4">
          <h6 class="fw-bold text-dark-emphasis mb-3 d-flex align-items-center gap-2">
            <i class="bi bi-lightning-charge-fill text-warning"></i>
            <span>Điều Hành Nhanh Hệ Thống</span>
          </h6>

          <div class="d-flex flex-column gap-2.5">
            <router-link to="/admin/users" class="card p-3 rounded-3 border text-decoration-none hover-card bg-body-tertiary d-flex flex-row align-items-center justify-content-between" style="border-left: 4px solid #3b82f6 !important;">
              <div>
                <div class="fw-bold fs-7 text-primary">Quản Lý Học Viên &amp; Khóa/Mở</div>
                <div class="fs-8 text-muted mt-0.5">Xem biểu đồ XP, Heatmap 365 ngày &amp; phân quyền</div>
              </div>
              <i class="bi bi-chevron-right text-muted"></i>
            </router-link>

            <router-link to="/admin/vocabularies" class="card p-3 rounded-3 border text-decoration-none hover-card bg-body-tertiary d-flex flex-row align-items-center justify-content-between" style="border-left: 4px solid #10b981 !important;">
              <div>
                <div class="fw-bold fs-7 text-success">Kho 3000 Từ &amp; Gemini AI</div>
                <div class="fs-8 text-muted mt-0.5">Thêm/Sửa/Xóa đồng bộ trực tiếp sang Thẻ 3D</div>
              </div>
              <i class="bi bi-chevron-right text-muted"></i>
            </router-link>

            <router-link to="/admin/arena" class="card p-3 rounded-3 border text-decoration-none hover-card bg-body-tertiary d-flex flex-row align-items-center justify-content-between" style="border-left: 4px solid #f59e0b !important;">
              <div>
                <div class="fw-bold fs-7 text-warning-emphasis">Đấu Trường &amp; Ngân Hàng Đề</div>
                <div class="fs-8 text-muted mt-0.5">Giám sát phòng mở, đóng phòng kẹt &amp; soạn câu hỏi</div>
              </div>
              <i class="bi bi-chevron-right text-muted"></i>
            </router-link>

            <router-link to="/admin/settings" class="card p-3 rounded-3 border text-decoration-none hover-card bg-body-tertiary d-flex flex-row align-items-center justify-content-between" style="border-left: 4px solid #00b074 !important;">
              <div>
                <div class="fw-bold fs-7 text-teal">Cấu Hình Hệ Thống (AI &amp; Audio)</div>
                <div class="fs-8 text-muted mt-0.5">Tùy chỉnh Gia sư AI &amp; giọng đọc mặc định</div>
              </div>
              <i class="bi bi-chevron-right text-muted"></i>
            </router-link>

            <router-link to="/" class="btn btn-outline-teal rounded-pill py-2 px-3 d-flex align-items-center justify-content-between mt-1 fs-7 fw-bold">
              <span><i class="bi bi-box-arrow-up-right me-1.5"></i>Vào Cổng Học Viên</span>
              <i class="bi bi-arrow-right"></i>
            </router-link>
          </div>
        </div>

        <div class="card p-4 rounded-4 border shadow-sm bg-card-custom">
          <h6 class="fw-bold text-dark-emphasis mb-3 fs-7 d-flex align-items-center gap-2">
            <i class="bi bi-hdd-network text-teal"></i>
            <span>Thông Tin Hạ Tầng</span>
          </h6>
          <ul class="list-unstyled mb-0 fs-8 d-flex flex-column gap-2 text-muted">
            <li class="d-flex justify-content-between border-bottom pb-2">
              <span>Backend API:</span>
              <span class="fw-bold text-dark-emphasis">Laravel REST + Sanctum</span>
            </li>
            <li class="d-flex justify-content-between border-bottom pb-2">
              <span>Frontend SPA:</span>
              <span class="fw-bold text-dark-emphasis">Vue 3 + Pinia + Vite</span>
            </li>
            <li class="d-flex justify-content-between border-bottom pb-2">
              <span>Database:</span>
              <span class="fw-bold text-teal">MySQL (Single Source of Truth)</span>
            </li>
            <li class="d-flex justify-content-between">
              <span>Ngữ pháp &amp; Cụm từ:</span>
              <span class="fw-bold text-success">{{ stats.total_grammars ?? 15 }} bài • {{ stats.total_phrasal_verbs ?? 945 }} cụm</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
const stats = ref({})

const growthSeries = computed(() => (Array.isArray(stats.value?.daily_growth) ? stats.value.daily_growth : []))
const maxGrowthXp = computed(() => {
  const maxVal = Math.max(0, ...growthSeries.value.map((d) => Number(d.xp_earned || 0)))
  return maxVal > 0 ? maxVal : 100
})
const totalGrowthXp = computed(() =>
  growthSeries.value.reduce((sum, d) => sum + Number(d.xp_earned || 0), 0)
)

const currentDateStr = computed(() => {
  const d = new Date()
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
  return `${days[d.getDay()]}, ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
})

const fetchStats = async () => {
  try {
    const res = await axios.get('/api/admin/stats')
    if (res.data?.data) {
      stats.value = res.data.data
    }
  } catch (err) {
    console.error('Failed to load stats:', err)
  }
}

onMounted(() => {
  fetchStats()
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

.letter-spacing-05 {
  letter-spacing: 0.5px;
}

.hover-card {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.hover-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.09);
}
</style>
