<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
      <div>
        <span class="badge bg-danger text-white rounded-pill px-3 py-1 fs-8">QUẢN TRỊ TÀI KHOẢN &amp; TIẾN ĐỘ</span>
        <h2 class="fw-black text-teal mb-0">Quản Lý Học Viên, Phân Quyền &amp; Khóa/Mở</h2>
        <div class="text-muted fs-7">Giám sát biểu đồ XP theo ngày, lịch nhiệt 365 ngày, phân quyền RBAC và khóa/mở tài khoản trực tiếp trên MySQL</div>
      </div>

      <div class="d-flex gap-2 flex-wrap">
        <button
          v-if="authStore.canManageUsers || authStore.canManageRoles || authStore.isAdmin"
          type="button"
          @click="openBroadcastModal(null)"
          class="btn btn-warning text-dark btn-sm rounded-pill px-3.5 py-2 shadow-sm fw-bold ox-nowrap-btn"
        >
          <i class="bi bi-megaphone-fill me-1"></i> Gửi Thông Báo Hệ Thống
        </button>
        <router-link v-if="authStore.canManageRoles || authStore.isAdmin" to="/admin/roles" class="btn btn-outline-danger btn-sm rounded-pill px-3 py-2 shadow-sm fw-bold ox-nowrap-btn">
          <i class="bi bi-shield-lock-fill me-1"></i> Ma trận Chức vụ →
        </router-link>
        <button v-if="authStore.canManageUsers || authStore.isAdmin" @click="openCreateUserModal" class="btn btn-teal text-white btn-sm rounded-pill px-3.5 py-2 shadow-sm fw-bold ox-nowrap-btn">
          <i class="bi bi-person-plus-fill me-1"></i> Thêm tài khoản mới
        </button>
      </div>
    </div>

    <!-- Search & Server-Side Filters -->
    <div class="card p-3 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-body-tertiary border-end-0"><i class="bi bi-search text-teal"></i></span>
            <input
              v-model="searchUser"
              @input="debouncedFetchUsers"
              type="text"
              placeholder="Tìm theo họ tên hoặc email..."
              class="form-control border-start-0 py-2 fs-7"
            />
          </div>
        </div>

        <div class="col-6 col-md-3">
          <select v-model="roleFilter" @change="onFilterChange" class="form-select py-2 fs-7 rounded-3">
            <option value="all">Tất cả chức vụ</option>
            <option value="admin">Admin (Quản trị)</option>
            <option value="moderator">Moderator (Nội dung)</option>
            <option value="editor">Editor (Biên tập)</option>
            <option value="tutor">Tutor (Trợ giảng)</option>
            <option value="user">Learner (Học viên)</option>
          </select>
        </div>

        <div class="col-6 col-md-2">
          <select v-model="lockFilter" @change="onFilterChange" class="form-select py-2 fs-7 rounded-3">
            <option value="all">Mọi trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>

        <div class="col-12 col-md-2 text-md-end fs-8 text-muted">
          Tổng số: <strong class="text-teal fs-7">{{ totalUsers }}</strong>
        </div>
      </div>
    </div>

    <!-- Users Table -->
    <div class="card rounded-4 border shadow-sm bg-card-custom overflow-hidden mb-4">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light fs-8 text-uppercase">
            <tr>
              <th class="col-stt">ID</th>
              <th style="min-width: 210px;">Học viên &amp; Email</th>
              <th>Chức vụ &amp; Trạng thái</th>
              <th class="text-center">XP</th>
              <th class="text-center">Chuỗi</th>
              <th>Từ đã thuộc</th>
              <th class="col-actions text-end pe-3">Thao tác</th>
            </tr>
          </thead>
          <tbody class="fs-7">
            <tr v-for="u in users" :key="u.id" :class="u.is_locked ? 'opacity-75' : ''">
              <td class="col-stt text-muted fw-bold">{{ u.id }}</td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="rounded-circle bg-teal text-white d-flex align-items-center justify-content-center fw-bold fs-8 shrink-0" style="width: 32px; height: 32px;">
                    {{ (u.name || 'U')[0].toUpperCase() }}
                  </div>
                  <div class="min-w-0">
                    <div class="fw-bold text-teal">{{ u.name }}</div>
                    <div class="text-muted fs-8 text-nowrap">{{ u.email }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div class="d-flex align-items-center gap-1.5 flex-wrap">
                  <span
                    class="badge px-2.5 py-1 rounded-pill"
                    :class="
                      u.role === 'admin' ? 'bg-danger text-white' :
                      u.role === 'moderator' ? 'bg-warning text-dark' :
                      u.role === 'editor' ? 'bg-primary text-white' :
                      u.role === 'tutor' ? 'bg-info text-dark' : 'bg-secondary text-white'
                    "
                  >
                    {{ u.role === 'admin' ? 'Admin' : u.role === 'moderator' ? 'Moderator' : u.role === 'editor' ? 'Editor' : u.role === 'tutor' ? 'Tutor' : 'Learner' }}
                  </span>
                  <span v-if="u.is_locked" class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2 py-0.5 fs-9">
                    <i class="bi bi-lock-fill me-0.5"></i>Đã khóa
                  </span>
                  <span v-else class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 fs-9">
                    Hoạt động
                  </span>
                </div>
              </td>
              <td class="text-center fw-black text-primary text-nowrap">{{ (u.xp_points || 0).toLocaleString() }} XP</td>
              <td class="text-center text-warning fw-bold text-nowrap">🔥 {{ u.streak_days || 0 }}d</td>
              <td>
                <div class="d-flex align-items-baseline gap-1 text-nowrap">
                  <span class="fw-black text-success fs-6">{{ u.total_mastered_words ?? u.mastered_words ?? 0 }}</span>
                  <span class="fs-8 text-muted">từ</span>
                </div>
              </td>
              <td class="col-actions text-end pe-3">
                <div class="d-inline-flex align-items-center gap-1 flex-nowrap">
                  <button
                    @click="openUserDetailModal(u)"
                    class="btn btn-sm btn-outline-teal rounded-pill px-2 py-0.5 fs-8 fw-semibold ox-nowrap-btn"
                    title="Xem chi tiết tiến độ, biểu đồ XP & Lịch sử 5 kỹ năng"
                  >
                    <i class="bi bi-bar-chart-fill me-1"></i>Chi tiết
                  </button>
                  <button
                    v-if="authStore.canManageUsers || authStore.isAdmin"
                    type="button"
                    @click="openBroadcastModal(u)"
                    class="btn btn-sm btn-outline-warning rounded-pill px-2 py-0.5 fs-8 fw-semibold ox-nowrap-btn"
                    title="Gửi thông báo trực tiếp cho học viên này"
                  >
                    <i class="bi bi-bell-fill"></i>
                  </button>
                  <button
                    v-if="authStore.canManageUsers || authStore.isAdmin"
                    @click="openEditUserModal(u)"
                    class="btn btn-sm btn-outline-secondary rounded-pill px-2 py-0.5 fs-8 fw-semibold ox-nowrap-btn"
                    title="Sửa tài khoản"
                  >
                    Sửa
                  </button>
                  <button
                    v-if="authStore.canManageRoles || authStore.isAdmin"
                    @click="openRoleModal(u)"
                    class="btn btn-sm btn-outline-primary rounded-pill px-2 py-0.5 fs-8 ox-nowrap-btn"
                    title="Phân quyền RBAC"
                  >
                    <i class="bi bi-shield-lock"></i>
                  </button>
                  <button
                    v-if="(authStore.canManageUsers || authStore.isAdmin) && u.email !== 'cuongphung1810@gmail.com'"
                    @click="toggleLockAccount(u)"
                    class="btn btn-sm rounded-pill px-2 py-0.5 fs-8 fw-semibold ox-nowrap-btn"
                    :class="u.is_locked ? 'btn-success text-white' : 'btn-outline-warning'"
                    :title="u.is_locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'"
                  >
                    {{ u.is_locked ? 'Mở khóa' : 'Khóa' }}
                  </button>
                  <button
                    v-if="authStore.hasPermission('reset_progress') || authStore.canManageUsers || authStore.isAdmin"
                    @click="confirmResetProgress(u)"
                    class="btn btn-sm btn-outline-secondary rounded-pill px-2 py-0.5 fs-8 ox-nowrap-btn"
                    title="Reset tiến độ"
                  >
                    <i class="bi bi-arrow-counterclockwise"></i>
                  </button>
                  <button
                    v-if="(authStore.canManageUsers || authStore.isAdmin) && u.email !== 'cuongphung1810@gmail.com'"
                    @click="confirmDeleteUser(u)"
                    class="btn btn-sm btn-outline-danger rounded-pill px-2 py-0.5 fs-8 fw-semibold ox-nowrap-btn"
                    title="Xóa tài khoản"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="users.length === 0">
              <td colspan="7" class="text-center py-5 text-muted">
                {{ isLoading ? 'Đang tải danh sách học viên...' : 'Không tìm thấy học viên nào khớp bộ lọc.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <BasePagination
        v-if="totalUsers > 0"
        v-model:page="currentPage"
        v-model:perPage="pageSize"
        :total="totalUsers"
        :pageSizeOptions="[10, 20, 50, 100]"
        @change="onPageChange"
      />
    </div>

    <!-- MODAL: PHÂN QUYỀN & CHỨC VỤ -->
    <div v-if="selectedUserForRole" class="modal fade show d-block" style="background: rgba(0,0,0,0.6); z-index: 1085;" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow bg-card-custom">
          <div class="modal-header bg-teal text-white py-3">
            <h5 class="modal-title fw-bold">
              <i class="bi bi-shield-lock-fill me-1"></i> Phân Quyền Cho: {{ selectedUserForRole.name }}
            </h5>
            <button @click="selectedUserForRole = null" type="button" class="btn-close btn-close-white"></button>
          </div>
          <div class="modal-body p-4">
            <div class="mb-3">
              <label class="form-label fs-7 fw-bold mb-1">Chọn Chức Vụ (Role):</label>
              <select v-model="roleForm.role" class="form-select rounded-3 fs-7">
                <option value="admin">Quản trị viên Cấp cao (Super Admin)</option>
                <option value="moderator">Quản trị nội dung (Content Moderator)</option>
                <option value="editor">Biên tập viên (Vocabulary Editor)</option>
                <option value="tutor">Trợ giảng / Giáo viên (Tutor)</option>
                <option value="user">Học viên tiêu chuẩn (Standard Learner)</option>
              </select>
            </div>

            <div v-if="roleForm.role !== 'admin'" class="mb-3" style="max-height: 280px; overflow-y: auto;">
              <label class="form-label fs-7 fw-bold mb-2">Danh Sách Quyền Hạn Chi Tiết:</label>
              <div class="d-flex flex-column gap-2">
                <div v-for="p in availablePermissions" :key="p.key" class="form-check">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    :value="p.key"
                    v-model="roleForm.permissions"
                    :id="'perm_' + p.key"
                  />
                  <label class="form-check-label fs-7" :for="'perm_' + p.key">
                    <strong>{{ p.name }}</strong>
                    <span class="badge bg-secondary-subtle text-secondary-emphasis ms-1 fs-8">{{ p.category }}</span>
                  </label>
                </div>
              </div>
            </div>

            <div v-else class="alert alert-info py-2 px-3 fs-8 mb-0 rounded-3">
              <i class="bi bi-info-circle-fill me-1"></i> Quản trị viên (Admin) tự động được cấp toàn bộ quyền trong hệ thống.
            </div>
          </div>
          <div class="modal-footer border-top py-2.5">
            <button @click="selectedUserForRole = null" type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
              Hủy
            </button>
            <button @click="saveRoleAndPermissions" type="button" class="btn btn-teal text-white btn-sm rounded-pill px-4 fw-bold">
              Lưu Phân Quyền
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL: TẠO / CHỈNH SỬA HỌC VIÊN -->
    <BaseModal
      v-model="showUserFormModal"
      :title="editingUser ? `Chỉnh Sửa Tài Khoản: ${editingUser.name}` : 'Thêm Tài Khoản Mới'"
      icon="bi bi-person-badge-fill"
      maxWidth="620px"
      hideFooter
    >
      <form @submit.prevent="submitUserForm">
        <div class="row g-3">
          <div class="col-12 col-md-6">
            <label class="form-label fs-8 fw-bold">Họ và tên *</label>
            <input v-model="userForm.name" type="text" required class="form-control rounded-3 fs-7" placeholder="Nguyễn Văn A" />
          </div>
          <div class="col-12 col-md-6">
            <label class="form-label fs-8 fw-bold">Email *</label>
            <input v-model="userForm.email" type="email" required class="form-control rounded-3 fs-7" placeholder="email@example.com" />
          </div>
          <div class="col-12 col-md-6">
            <label class="form-label fs-8 fw-bold">{{ editingUser ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo *' }}</label>
            <input v-model="userForm.password" type="password" :required="!editingUser" minlength="6" class="form-control rounded-3 fs-7" placeholder="Tối thiểu 6 ký tự..." />
          </div>
          <div class="col-12 col-md-3">
            <label class="form-label fs-8 fw-bold">Chức vụ</label>
            <select v-model="userForm.role" class="form-select rounded-3 fs-7">
              <option value="user">Học viên</option>
              <option value="tutor">Trợ giảng</option>
              <option value="editor">Biên tập viên</option>
              <option value="moderator">Quản trị nội dung</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div class="col-12 col-md-3">
            <label class="form-label fs-8 fw-bold">Mục tiêu/ngày</label>
            <select v-model.number="userForm.words_per_day" class="form-select rounded-3 fs-7">
              <option :value="10">10 từ</option>
              <option :value="15">15 từ</option>
              <option :value="20">20 từ</option>
              <option :value="25">25 từ</option>
              <option :value="30">30 từ</option>
              <option :value="50">50 từ</option>
            </select>
          </div>
        </div>
        <div class="d-flex justify-content-end gap-2 border-top pt-3 mt-4">
          <button type="button" @click="showUserFormModal = false" class="btn btn-outline-secondary rounded-pill px-4 fs-7">Hủy</button>
          <button type="submit" class="btn btn-teal text-white rounded-pill px-4 fs-7 fw-bold" :disabled="isSubmittingUser">
            <span v-if="isSubmittingUser" class="spinner-border spinner-border-sm me-1"></span>
            {{ editingUser ? 'Cập nhật tài khoản' : 'Tạo tài khoản' }}
          </button>
        </div>
      </form>
    </BaseModal>

    <!-- MODAL: CHI TIẾT TIẾN ĐỘ, BIỂU ĐỒ XP 30 NGÀY, HEATMAP 365 & LỊCH SỬ XP -->
    <BaseModal
      v-model="showDetailModal"
      :title="`Hồ Sơ Chi Tiết Học Viên: ${detailUser?.name || ''}`"
      icon="bi bi-bar-chart-line-fill"
      maxWidth="860px"
      hideFooter
    >
      <div v-if="isLoadingDetail" class="text-center py-5">
        <div class="spinner-border text-teal"></div>
        <div class="fs-8 text-muted mt-2">Đang tải biểu đồ XP, Heatmap 365 ngày &amp; lịch sử học tập...</div>
      </div>

      <div v-else-if="detailData" class="d-flex flex-column gap-3.5">
        <!-- Detail Modal Tabs: Overview vs Detailed 5-Module Learning History -->
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 border-bottom pb-2.5 flex-shrink-0">
          <div class="btn-group btn-group-sm rounded-pill p-0.5 bg-body-tertiary border">
            <button
              type="button"
              @click="detailActiveTab = 'overview'"
              class="btn btn-sm rounded-pill px-3 py-1 fw-bold fs-8 ox-nowrap-btn"
              :class="detailActiveTab === 'overview' ? 'btn-teal text-white' : 'btn-link text-muted text-decoration-none'"
            >
              <i class="bi bi-bar-chart-fill me-1"></i>Tổng quan XP &amp; Heatmap
            </button>
            <button
              type="button"
              @click="switchToStudentHistoryTab"
              class="btn btn-sm rounded-pill px-3 py-1 fw-bold fs-8 ox-nowrap-btn"
              :class="detailActiveTab === 'history' ? 'btn-teal text-white' : 'btn-link text-muted text-decoration-none'"
            >
              <i class="bi bi-clock-history me-1"></i>Lịch sử học tập ({{ studentHistorySummary.total_sessions || 0 }})
            </button>
          </div>
          <button
            type="button"
            @click="openBroadcastModal(detailUser)"
            class="btn btn-xs btn-outline-warning rounded-pill px-3 py-1 fw-bold fs-9 ox-nowrap-btn"
          >
            <i class="bi bi-megaphone-fill me-1"></i>Gửi thông báo tới học viên
          </button>
        </div>

        <!-- TAB 1: OVERVIEW XP & HEATMAP -->
        <template v-if="detailActiveTab === 'overview'">
        <!-- Summary Metrics -->
        <div class="row g-2">
          <div class="col-6 col-md-3">
            <div class="p-2.5 rounded-3 bg-body-tertiary border text-center">
              <div class="fs-9 text-muted text-uppercase fw-bold">Tổng XP</div>
              <div class="fs-4 fw-black text-teal">{{ (detailData.user?.xp_points ?? 0).toLocaleString() }}</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2.5 rounded-3 bg-body-tertiary border text-center">
              <div class="fs-9 text-muted text-uppercase fw-bold">Chuỗi Streak</div>
              <div class="fs-4 fw-black text-warning">🔥 {{ detailData.user?.streak_days ?? 0 }}d</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2.5 rounded-3 bg-body-tertiary border text-center">
              <div class="fs-9 text-muted text-uppercase fw-bold">Từ Đã Thuộc</div>
              <div class="fs-4 fw-black text-success">{{ (detailData.stats?.mastered_words ?? 0) + (detailData.stats?.curriculum_remembered ?? 0) }}</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2.5 rounded-3 bg-body-tertiary border text-center">
              <div class="fs-9 text-muted text-uppercase fw-bold">Ngày Học / Năm</div>
              <div class="fs-4 fw-black text-primary">{{ detailData.stats?.active_days_365 ?? 0 }}</div>
            </div>
          </div>
        </div>

        <!-- 30-Day XP Bar Chart -->
        <div class="p-3 rounded-4 border bg-body-tertiary">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="fs-8 fw-bold text-uppercase text-muted">Biểu đồ XP 30 ngày gần nhất</span>
            <span class="badge bg-teal-subtle text-teal rounded-pill">+{{ detailData.stats?.xp_30d ?? 0 }} XP</span>
          </div>
          <div class="d-flex align-items-end gap-1 overflow-x-auto pb-1" style="height: 115px;">
            <div
              v-for="pt in detailData.daily_activities || []"
              :key="pt.date"
              class="d-flex flex-column align-items-center justify-content-end h-100 flex-fill"
              style="min-width: 18px;"
              :title="`${pt.date}: +${pt.xp_earned} XP • ${pt.words_learned} từ`"
            >
              <div
                class="w-100 rounded-top-1"
                :style="{
                  height: `${Math.max(4, Math.round((pt.xp_earned / detailMaxXp) * 85))}px`,
                  background: pt.xp_earned > 0 ? '#10b981' : 'rgba(148,163,184,0.25)'
                }"
              ></div>
              <span style="font-size: 8px;" class="text-muted mt-1">{{ pt.label }}</span>
            </div>
          </div>
        </div>

        <!-- 365-Day Activity Heatmap -->
        <div v-if="detailData.heatmap_365?.length" class="p-3 rounded-4 border bg-body-tertiary">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
            <span class="fs-8 fw-bold text-uppercase text-muted">Lịch nhiệt hoạt động 365 ngày</span>
            <span v-if="hoveredCell" class="badge bg-teal text-white rounded-pill fs-9">
              {{ hoveredCell.date }}: +{{ hoveredCell.xp_earned }} XP • {{ hoveredCell.words_learned }} từ
            </span>
          </div>
          <div class="overflow-x-auto pb-1">
            <div class="d-grid" style="grid-template-rows: repeat(7, 10px); grid-auto-flow: column; gap: 2.5px; width: max-content;">
              <span
                v-for="cell in detailData.heatmap_365"
                :key="cell.date"
                @mouseenter="hoveredCell = cell"
                class="rounded-1"
                :style="{ width: '10px', height: '10px', backgroundColor: heatmapColor(cell.level) }"
                :title="`${cell.date}: +${cell.xp_earned} XP`"
              ></span>
            </div>
          </div>
        </div>

        <!-- Recent XP Logs Table -->
        <div>
          <div class="fw-bold fs-7 text-teal mb-2">Nhật ký nhận XP gần nhất</div>
          <div class="table-responsive rounded-3 border" style="max-height: 220px;">
            <table class="table table-sm table-hover align-middle mb-0 fs-8">
              <thead class="table-light">
                <tr>
                  <th class="col-stt">STT</th>
                  <th>Thời gian</th>
                  <th>Loại</th>
                  <th>Mô tả</th>
                  <th class="text-end pe-3">XP</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(lg, idx) in detailData.xp_logs || []" :key="lg.id">
                  <td class="col-stt text-muted">{{ idx + 1 }}</td>
                  <td class="text-nowrap text-muted">{{ lg.created_at }}</td>
                  <td><span class="badge bg-teal-subtle text-teal rounded-pill">{{ lg.action_type }}</span></td>
                  <td class="text-dark-emphasis">{{ lg.description }}</td>
                  <td class="text-end pe-3 fw-bold text-success text-nowrap">+{{ lg.xp_amount }} XP</td>
                </tr>
                <tr v-if="!detailData.xp_logs?.length">
                  <td colspan="5" class="text-center py-3 text-muted">Chưa có log XP nào.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        </template>

        <!-- TAB 2: STUDENT DETAILED 5-MODULE LEARNING HISTORY -->
        <template v-else-if="detailActiveTab === 'history'">
          <div class="d-flex align-items-center gap-2 flex-wrap py-1.5 flex-shrink-0">
            <button
              v-for="mt in studentHistoryTabs"
              :key="mt.id"
              type="button"
              @click="selectStudentHistoryModule(mt.id)"
              class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-9 border ox-nowrap-btn"
              :class="studentHistoryModule === mt.id ? 'btn-teal text-white border-teal' : 'btn-outline-secondary'"
            >
              {{ mt.label }} ({{ studentHistorySummary.counts_by_module?.[mt.id] || 0 }})
            </button>
          </div>

          <div v-if="isLoadingStudentHistory" class="text-center py-4 text-muted fs-8">
            <div class="spinner-border spinner-border-sm text-teal mb-1"></div>
            <div>Đang tải lịch sử học tập chi tiết của học viên...</div>
          </div>

          <div v-else class="table-responsive rounded-3 border" style="max-height: 360px;">
            <table class="table table-sm table-hover align-middle mb-0 fs-8">
              <thead class="table-light">
                <tr>
                  <th class="col-stt text-center">#</th>
                  <th class="text-nowrap">Loại bài</th>
                  <th>Tiêu đề bài tập</th>
                  <th class="text-center text-nowrap">Kết quả</th>
                  <th class="text-center text-nowrap">XP</th>
                  <th class="text-nowrap">Thời gian</th>
                  <th class="col-actions text-end pe-2">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(h, hIdx) in studentHistoryItems" :key="h.id">
                  <td class="col-stt text-center text-muted fw-bold">{{ hIdx + 1 }}</td>
                  <td class="text-nowrap">
                    <span class="badge bg-teal-subtle text-teal rounded-pill">{{ h.module_label }}</span>
                  </td>
                  <td>
                    <div class="fw-bold text-dark-emphasis">{{ h.title }}</div>
                    <div v-if="h.subtitle" class="text-muted fs-9">{{ h.subtitle }}</div>
                  </td>
                  <td class="text-center text-nowrap fw-bold text-teal">
                    {{ h.correct_count }}/{{ Math.max(1, h.total_items) }} ({{ Math.round(h.accuracy_percent || 0) }}%)
                  </td>
                  <td class="text-center text-nowrap fw-bold text-warning">
                    +{{ h.xp_earned || 0 }} XP
                  </td>
                  <td class="text-nowrap text-muted">{{ h.formatted_date }}</td>
                  <td class="col-actions text-end pe-2">
                    <button
                      type="button"
                      @click="openAdminHistoryDetail(h)"
                      class="btn btn-xs btn-teal text-white rounded-pill px-2.5 py-0.5 fw-bold ox-nowrap-btn"
                    >
                      Xem
                    </button>
                  </td>
                </tr>
                <tr v-if="studentHistoryItems.length === 0">
                  <td colspan="7" class="text-center py-4 text-muted">Học viên chưa có bản ghi lịch sử nào ở mục này.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>
    </BaseModal>

    <!-- MODAL: GỬI THÔNG BÁO HỆ THỐNG (BROADCAST / SPECIFIC USER) -->
    <BaseModal
      v-model="showBroadcastModal"
      :title="broadcastForm.target_scope === 'specific' && broadcastTargetUser ? `Gửi Thông Báo Tới: ${broadcastTargetUser.name}` : 'Gửi Thông Báo Hệ Thống (Broadcast)'"
      icon="bi bi-megaphone-fill"
      maxWidth="580px"
      hideFooter
    >
      <form @submit.prevent="submitBroadcastNotification">
        <div class="row g-3">
          <div class="col-12 col-md-6">
            <label class="form-label fs-8 fw-bold">Phạm vi người nhận</label>
            <select v-model="broadcastForm.target_scope" class="form-select rounded-3 fs-7">
              <option value="all">Toàn bộ học viên trong hệ thống</option>
              <option value="specific">Chỉ định 1 học viên cụ thể</option>
            </select>
          </div>
          <div v-if="broadcastForm.target_scope === 'specific'" class="col-12 col-md-6">
            <label class="form-label fs-8 fw-bold">Chọn học viên *</label>
            <select v-model="broadcastForm.target_user_id" required class="form-select rounded-3 fs-7">
              <option value="" disabled>-- Chọn học viên --</option>
              <option v-for="u in users" :key="u.id" :value="u.id">
                #{{ u.id }} - {{ u.name }} ({{ u.email }})
              </option>
            </select>
          </div>
          <div class="col-6">
            <label class="form-label fs-8 fw-bold">Danh mục</label>
            <select v-model="broadcastForm.category" class="form-select rounded-3 fs-7">
              <option value="system">Hệ thống</option>
              <option value="achievement">Thành tích / Sự kiện</option>
              <option value="learning">Nhắc nhở học tập</option>
              <option value="arena">Đấu trường Tri thức</option>
            </select>
          </div>
          <div class="col-6">
            <label class="form-label fs-8 fw-bold">Mức độ hiển thị</label>
            <select v-model="broadcastForm.level" class="form-select rounded-3 fs-7">
              <option value="info">Thông tin (Xanh)</option>
              <option value="success">Tích cực (Xanh lá)</option>
              <option value="warning">Cảnh báo / Lưu ý (Vàng)</option>
              <option value="xp">Khuyến thưởng (Gold)</option>
            </select>
          </div>
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Tiêu đề thông báo *</label>
            <input v-model="broadcastForm.title" type="text" required maxlength="200" class="form-control rounded-3 fs-7" placeholder="VD: Cập nhật kho bài tập Ngữ pháp & Lộ trình mới!" />
          </div>
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Nội dung chi tiết *</label>
            <textarea v-model="broadcastForm.message" rows="3" required maxlength="1500" class="form-control rounded-3 fs-7" placeholder="Nhập nội dung thông báo sẽ hiển thị trên Chuông & Toast của học viên..."></textarea>
          </div>
          <div class="col-12">
            <label class="form-label fs-8 fw-bold">Đường dẫn chuyển hướng khi bấm (tùy chọn)</label>
            <input v-model="broadcastForm.action_url" type="text" class="form-control rounded-3 fs-7" placeholder="VD: /curriculum hoặc /history hoặc /grammar" />
          </div>
        </div>
        <div class="d-flex justify-content-end gap-2 border-top pt-3 mt-4">
          <button type="button" @click="showBroadcastModal = false" class="btn btn-outline-secondary rounded-pill px-4 fs-7">Hủy</button>
          <button type="submit" class="btn btn-teal text-white rounded-pill px-4 fs-7 fw-bold" :disabled="isSendingBroadcast">
            <span v-if="isSendingBroadcast" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-send-fill me-1"></i>
            Gửi thông báo ngay
          </button>
        </div>
      </form>
    </BaseModal>

    <!-- Admin Student History Item Full Detail Modal -->
    <HistoryDetailModal
      :visible="showAdminHistoryItemModal"
      :loading="false"
      :item="selectedAdminHistoryItem"
      :is-admin-preview="true"
      @close="showAdminHistoryItemModal = false"
    />

    <!-- MODAL: XÁC NHẬN THAO TÁC -->
    <BaseModal
      v-model="confirmModal.show"
      :title="confirmModal.title"
      icon="bi bi-exclamation-triangle-fill"
      maxWidth="480px"
      hideFooter
    >
      <p class="fs-7 mb-3 text-dark-emphasis">{{ confirmModal.message }}</p>
      <div class="d-flex justify-content-end gap-2">
        <button @click="confirmModal.show = false" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Hủy bỏ</button>
        <button @click="executeConfirmAction" class="btn btn-sm rounded-pill px-4 fw-bold text-white" :class="confirmModal.danger ? 'btn-danger' : 'btn-warning text-dark'">
          Xác nhận
        </button>
      </div>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/composables/useToast'
import BasePagination from '@/components/BasePagination.vue'
import BaseModal from '@/components/BaseModal.vue'
import HistoryDetailModal from '@/components/HistoryDetailModal.vue'

const authStore = useAuthStore()
const toast = useToast()

const users = ref([])
const totalUsers = ref(0)
const isLoading = ref(false)
const searchUser = ref('')
const roleFilter = ref('all')
const lockFilter = ref('all')
const currentPage = ref(1)
const pageSize = ref(20)
let searchTimer = null

const selectedUserForRole = ref(null)
const roleForm = ref({ role: 'user', permissions: [] })

const showUserFormModal = ref(false)
const editingUser = ref(null)
const isSubmittingUser = ref(false)
const userForm = ref({
  name: '',
  email: '',
  password: '',
  role: 'user',
  words_per_day: 15
})

const showDetailModal = ref(false)
const detailUser = ref(null)
const detailData = ref(null)
const isLoadingDetail = ref(false)
const hoveredCell = ref(null)
const detailActiveTab = ref('overview') // 'overview' | 'history'

// Student Detailed Learning History inside Admin Detail Modal
const studentHistoryItems = ref([])
const studentHistorySummary = ref({ total_sessions: 0, counts_by_module: {} })
const studentHistoryModule = ref('all')
const isLoadingStudentHistory = ref(false)
const showAdminHistoryItemModal = ref(false)
const selectedAdminHistoryItem = ref(null)

const studentHistoryTabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'flashcard_3d', label: 'Thẻ 3D' },
  { id: 'dictation', label: 'Nghe chép' },
  { id: 'writing', label: 'Luyện viết' },
  { id: 'grammar', label: 'Ngữ pháp' },
  { id: 'quiz_arena', label: 'Quiz & Đấu trường' },
]

// Admin Broadcast Notification Modal State
const showBroadcastModal = ref(false)
const broadcastTargetUser = ref(null)
const isSendingBroadcast = ref(false)
const broadcastForm = ref({
  target_scope: 'all',
  target_user_id: '',
  category: 'system',
  level: 'info',
  title: '',
  message: '',
  action_url: '',
})

const confirmModal = ref({
  show: false,
  title: '',
  message: '',
  danger: true,
  onConfirm: null
})

const availablePermissions = ref([
  { key: 'manage_vocab', name: 'Quản lý kho từ vựng (Thêm, Sửa, Xóa & AI)', category: 'Từ vựng' },
  { key: 'ai_generation', name: 'Tự động tạo ví dụ qua Gemini AI', category: 'Từ vựng & AI' },
  { key: 'manage_curriculum', name: 'Quản lý 25 chủ đề lộ trình', category: 'Lộ trình' },
  { key: 'manage_grammar', name: 'Quản lý chuyên đề Ngữ pháp', category: 'Ngữ pháp' },
  { key: 'manage_phrases', name: 'Quản lý cụm từ & Phrasal Verbs', category: 'Cụm từ' },
  { key: 'manage_arena', name: 'Quản lý Đấu trường Quiz', category: 'Đấu trường' },
  { key: 'view_students', name: 'Xem danh sách học viên', category: 'Học viên' },
  { key: 'view_student_progress', name: 'Xem chi tiết tiến độ học viên', category: 'Học viên' },
  { key: 'reset_progress', name: 'Quyền Reset tiến độ học viên', category: 'Học viên' },
  { key: 'manage_users', name: 'Quản lý tài khoản (Tạo/Sửa/Xóa/Khóa)', category: 'Hệ thống' },
  { key: 'manage_roles', name: 'Phân quyền & đóng gói chức vụ', category: 'Hệ thống' },
  { key: 'view_reports', name: 'Xem thống kê toàn hệ thống', category: 'Báo cáo' }
])

const detailMaxXp = computed(() => {
  const arr = detailData.value?.daily_activities || []
  const m = Math.max(0, ...arr.map((d) => Number(d.xp_earned || 0)))
  return m > 0 ? m : 50
})

function heatmapColor(level) {
  switch (Number(level || 0)) {
    case 4:
      return '#047857'
    case 3:
      return '#10b981'
    case 2:
      return '#34d399'
    case 1:
      return '#a7f3d0'
    default:
      return 'rgba(148, 163, 184, 0.22)'
  }
}

const fetchUsers = async (page = currentPage.value) => {
  isLoading.value = true
  try {
    const res = await axios.get('/api/admin/users', {
      params: {
        page,
        per_page: pageSize.value,
        search: searchUser.value.trim() || undefined,
        role: roleFilter.value !== 'all' ? roleFilter.value : undefined,
        lock_status: lockFilter.value !== 'all' ? lockFilter.value : undefined
      }
    })
    users.value = res.data?.data || []
    const pg = res.data?.pagination || {}
    totalUsers.value = pg.total ?? users.value.length
    currentPage.value = pg.page ?? page
  } catch (err) {
    console.error('Failed to load users:', err)
  } finally {
    isLoading.value = false
  }
}

const debouncedFetchUsers = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    fetchUsers(1)
  }, 300)
}

const onFilterChange = () => {
  currentPage.value = 1
  fetchUsers(1)
}

const onPageChange = ({ page, per_page }) => {
  currentPage.value = page
  pageSize.value = per_page
  fetchUsers(page)
}

const fetchAvailablePermissions = async () => {
  try {
    const res = await axios.get('/api/admin/permissions')
    if (res.data?.data?.permissions?.length) {
      availablePermissions.value = res.data.data.permissions
    }
  } catch (_) {}
}

const toggleLockAccount = async (user) => {
  try {
    const res = await axios.post(`/api/admin/users/${user.id}/toggle-lock`)
    user.is_locked = Boolean(res.data?.data?.is_locked)
    toast.success(res.data?.message || 'Đã cập nhật trạng thái khóa tài khoản.', 'Quản lý Tài khoản')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể thay đổi trạng thái khóa.', 'Lỗi hệ thống')
  }
}

const openRoleModal = (user) => {
  selectedUserForRole.value = user
  roleForm.value = {
    role: user.role || 'user',
    permissions: Array.isArray(user.permissions) ? [...user.permissions] : []
  }
}

const saveRoleAndPermissions = async () => {
  if (!selectedUserForRole.value) return
  try {
    const res = await axios.put(`/api/admin/users/${selectedUserForRole.value.id}/role-permissions`, {
      role: roleForm.value.role,
      permissions: roleForm.value.permissions
    })
    toast.success(res.data.message || 'Cập nhật phân quyền thành công!', 'Phân quyền')
    selectedUserForRole.value = null
    fetchUsers()
  } catch (err) {
    toast.error(err.response?.data?.message || err.message, 'Lỗi phân quyền')
  }
}

const loadStudentHistory = async (userId, moduleType = studentHistoryModule.value) => {
  if (!userId) return
  isLoadingStudentHistory.value = true
  try {
    const res = await axios.get(`/api/admin/users/${userId}/learning-history`, {
      params: { module_type: moduleType, per_page: 25 }
    })
    if (res.data?.status === 'success' && res.data?.data) {
      studentHistoryItems.value = res.data.data.items || []
      if (res.data.data.summary) studentHistorySummary.value = res.data.data.summary
    }
  } catch (err) {
    console.error('Lỗi tải lịch sử học viên:', err)
  } finally {
    isLoadingStudentHistory.value = false
  }
}

const switchToStudentHistoryTab = () => {
  detailActiveTab.value = 'history'
  if (detailUser.value?.id) {
    loadStudentHistory(detailUser.value.id, studentHistoryModule.value)
  }
}

const selectStudentHistoryModule = (mt) => {
  studentHistoryModule.value = mt
  if (detailUser.value?.id) {
    loadStudentHistory(detailUser.value.id, mt)
  }
}

const openAdminHistoryDetail = (item) => {
  selectedAdminHistoryItem.value = item
  showAdminHistoryItemModal.value = true
}

const openBroadcastModal = (targetUser = null) => {
  broadcastTargetUser.value = targetUser
  broadcastForm.value = {
    target_scope: targetUser ? 'specific' : 'all',
    target_user_id: targetUser ? targetUser.id : '',
    category: 'system',
    level: 'info',
    title: '',
    message: '',
    action_url: '/history',
  }
  showBroadcastModal.value = true
}

const submitBroadcastNotification = async () => {
  if (!broadcastForm.value.title.trim() || !broadcastForm.value.message.trim()) return
  isSendingBroadcast.value = true
  try {
    const payload = {
      title: broadcastForm.value.title.trim(),
      message: broadcastForm.value.message.trim(),
      category: broadcastForm.value.category,
      level: broadcastForm.value.level,
      action_url: broadcastForm.value.action_url.trim() || null,
      target_scope: broadcastForm.value.target_scope,
      user_ids: broadcastForm.value.target_scope === 'specific' && broadcastForm.value.target_user_id
        ? [Number(broadcastForm.value.target_user_id)]
        : [],
    }
    const res = await axios.post('/api/admin/notifications/broadcast', payload)
    toast.success(res.data?.message || 'Đã gửi thông báo hệ thống thành công!', 'Broadcast Thông Báo')
    showBroadcastModal.value = false
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể gửi thông báo hệ thống.', 'Lỗi gửi thông báo')
  } finally {
    isSendingBroadcast.value = false
  }
}

const openUserDetailModal = async (user) => {
  detailUser.value = user
  detailData.value = null
  hoveredCell.value = null
  detailActiveTab.value = 'overview'
  studentHistoryModule.value = 'all'
  studentHistoryItems.value = []
  studentHistorySummary.value = { total_sessions: 0, counts_by_module: {} }
  showDetailModal.value = true
  isLoadingDetail.value = true
  try {
    const [detailRes, histRes] = await Promise.all([
      axios.get(`/api/admin/users/${user.id}`),
      axios.get(`/api/admin/users/${user.id}/learning-history`, { params: { per_page: 25 } }).catch(() => null),
    ])
    if (histRes?.data?.status === 'success' && histRes.data?.data) {
      studentHistoryItems.value = histRes.data.data.items || []
      if (histRes.data.data.summary) studentHistorySummary.value = histRes.data.data.summary
    }
    const res = detailRes
    detailData.value = res.data?.data || { user, stats: {}, daily_activities: [], xp_logs: [] }
  } catch (_) {
    detailData.value = { user, stats: {}, daily_activities: [], xp_logs: [] }
  } finally {
    isLoadingDetail.value = false
  }
}

const openCreateUserModal = () => {
  editingUser.value = null
  userForm.value = { name: '', email: '', password: '', role: 'user', words_per_day: 15 }
  showUserFormModal.value = true
}

const openEditUserModal = (user) => {
  editingUser.value = user
  userForm.value = {
    name: user.name || '',
    email: user.email || '',
    password: '',
    role: user.role || 'user',
    words_per_day: user.words_per_day || 15
  }
  showUserFormModal.value = true
}

const submitUserForm = async () => {
  isSubmittingUser.value = true
  try {
    if (editingUser.value) {
      const payload = {
        name: userForm.value.name,
        email: userForm.value.email,
        role: userForm.value.role,
        words_per_day: userForm.value.words_per_day
      }
      if (userForm.value.password) payload.password = userForm.value.password
      await axios.put(`/api/admin/users/${editingUser.value.id}`, payload)
      toast.success(`Đã cập nhật tài khoản "${userForm.value.name}" thành công!`, 'Quản lý Học viên')
    } else {
      await axios.post('/api/admin/users', userForm.value)
      toast.success(`Đã tạo tài khoản "${userForm.value.name}" thành công!`, 'Quản lý Học viên')
    }
    showUserFormModal.value = false
    fetchUsers()
  } catch (err) {
    toast.error(err.response?.data?.message || err.message, 'Lỗi lưu tài khoản')
  } finally {
    isSubmittingUser.value = false
  }
}

const confirmResetProgress = (user) => {
  confirmModal.value = {
    show: true,
    title: 'Xác nhận Reset Tiến Độ',
    danger: false,
    message: `Bạn có chắc chắn muốn RESET toàn bộ quá trình học tập của học viên "${user.name}" không?`,
    onConfirm: async () => {
      try {
        const res = await axios.post(`/api/admin/users/${user.id}/reset-progress`)
        toast.success(res.data.message || 'Đã reset tiến độ học tập thành công!', 'Reset Tiến độ')
        fetchUsers()
      } catch (err) {
        toast.error(err.response?.data?.message || err.message, 'Lỗi hệ thống')
      }
    }
  }
}

const confirmDeleteUser = (user) => {
  confirmModal.value = {
    show: true,
    title: 'Xác nhận Xóa Tài Khoản',
    danger: true,
    message: `Bạn có chắc muốn xóa vĩnh viễn tài khoản "${user.name}" (${user.email}) khỏi hệ thống?`,
    onConfirm: async () => {
      try {
        await axios.delete(`/api/admin/users/${user.id}`)
        toast.success('Đã xóa tài khoản thành công!', 'Quản lý Học viên')
        fetchUsers()
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể xóa tài khoản này.', 'Lỗi hệ thống')
      }
    }
  }
}

const executeConfirmAction = async () => {
  const fn = confirmModal.value.onConfirm
  confirmModal.value.show = false
  if (fn) await fn()
}

onMounted(() => {
  fetchUsers(1)
  fetchAvailablePermissions()
})
</script>
