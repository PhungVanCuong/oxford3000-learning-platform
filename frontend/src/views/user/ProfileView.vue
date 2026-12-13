<template>
  <div class="container py-4 max-w-5xl">
    <!-- 1. Header Banner (Dark teal #064e40, white text, exact layout) -->
    <div class="rounded-4 p-4 p-md-5 mb-4 shadow-sm text-white position-relative overflow-hidden" style="background-color: #064e40;">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-4 position-relative z-1">
        <!-- Avatar and Name info -->
        <div class="d-flex align-items-center gap-3">
          <div class="rounded-4 overflow-hidden border border-2 border-white shadow-sm shrink-0" style="width: 72px; height: 72px; background-color: #0d7362;">
            <img
              :src="authStore.user?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=CuongPhung'"
              alt="Avatar"
              class="w-100 h-100 object-fit-cover"
            />
          </div>
          <div>
            <div class="text-uppercase fw-bold fs-8 tracking-wider mb-1" style="color: #5eead4;">
              TRANG CÁ NHÂN
            </div>
            <h2 class="fw-black mb-0 fs-3">{{ authStore.userName }}</h2>
            <div class="text-white-50 fs-7 mt-0.5">{{ authStore.userEmail }}</div>
            <div class="d-flex flex-wrap align-items-center gap-2 mt-1.5">
              <span class="badge" :class="authStore.isAdmin ? 'bg-danger text-white' : 'bg-success text-white'" style="font-size: 11px;">
                {{ authStore.isAdmin ? 'Quản trị viên (Admin)' : 'Học viên' }}
              </span>
              <RankBadge :xp="authStore.user?.xp_points ?? 0" :rank-info="fullProgress?.rank_info" size="sm" />
              <StreakFlameBadge :days="authStore.user?.streak_days ?? 0" :flame-info="fullProgress?.streak_flame" :compact="false" size="sm" />
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            @click="handleDailyCheckin"
            :disabled="isCheckingIn || fullProgress?.checkin?.checked_in_today"
            class="btn rounded-pill px-3 py-2 fw-bold fs-7 d-flex align-items-center gap-1.5 shadow-sm"
            :class="fullProgress?.checkin?.checked_in_today ? 'btn-outline-light' : 'btn-warning text-dark'"
          >
            <i class="bi" :class="fullProgress?.checkin?.checked_in_today ? 'bi-check-circle-fill text-success' : 'bi-fire'"></i>
            <span>{{ fullProgress?.checkin?.checked_in_today ? 'Đã điểm danh hôm nay' : (isCheckingIn ? 'Đang điểm danh...' : 'Điểm danh +25 XP') }}</span>
          </button>

          <button
            type="button"
            @click="showRankRoadmap = true"
            class="btn btn-outline-light rounded-pill px-3 py-2 fw-semibold fs-7 d-flex align-items-center gap-1"
          >
            <i class="bi bi-shield-fill-check text-info"></i>
            <span>10 Bậc Rank</span>
          </button>
          <router-link
            to="/stats"
            class="btn btn-outline-light rounded-pill px-3 py-2 fw-semibold fs-7 d-flex align-items-center gap-1"
          >
            <i class="bi bi-bar-chart-fill text-warning"></i>
            <span>Báo cáo Năng suất</span>
          </router-link>

          <router-link
            to="/tree"
            class="btn btn-outline-light rounded-pill px-3 py-2 fw-semibold fs-7 d-flex align-items-center gap-1"
          >
            <i class="bi bi-tree-fill text-success"></i>
            <span>Cây Tri Thức</span>
          </router-link>

          <router-link
            to="/daily"
            class="btn btn-light rounded-pill px-3.5 py-2 fw-bold shadow-sm d-flex align-items-center gap-1.5"
            style="color: #064e40;"
          >
            <span>Tiếp tục học</span>
            <i class="bi bi-arrow-right"></i>
          </router-link>

          <button
            @click="handleLogout"
            class="btn btn-outline-light rounded-pill px-3 py-2 fw-semibold fs-7"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    </div>

    <!-- 2. Four Stat Cards Row -->
    <div class="row g-3 mb-4">
      <!-- Stat 1: XP đã tích luỹ -->
      <div class="col-6 col-lg-3">
        <div class="card p-3 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="text-muted fs-8 fw-semibold text-uppercase mb-1">XP đã tích luỹ</div>
          <div class="display-6 fw-black text-teal">{{ authStore.user?.xp_points ?? 0 }}</div>
        </div>
      </div>

      <!-- Stat 2: Bài đã hoàn thành -->
      <div class="col-6 col-lg-3">
        <div class="card p-3 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="text-muted fs-8 fw-semibold text-uppercase mb-1">Bài đã hoàn thành</div>
          <div class="display-6 fw-black text-teal">{{ authStore.stats?.total_quizzes ?? 0 }}</div>
        </div>
      </div>

      <!-- Stat 3: Độ chính xác -->
      <div class="col-6 col-lg-3">
        <div class="card p-3 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="text-muted fs-8 fw-semibold text-uppercase mb-1">Độ chính xác</div>
          <div class="display-6 fw-black text-teal">{{ authStore.stats?.avg_accuracy ? `${authStore.stats.avg_accuracy}%` : '0%' }}</div>
        </div>
      </div>

      <!-- Stat 4: Chuỗi học -->
      <div class="col-6 col-lg-3">
        <div class="card p-3 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 hover-card">
          <div class="text-muted fs-8 fw-semibold text-uppercase mb-1">Chuỗi học</div>
          <div class="display-6 fw-black text-teal">{{ authStore.user?.streak_days ?? 1 }} ngày</div>
        </div>
      </div>
    </div>

    <!-- 3. Two Columns: 01 THÔNG TIN CÁ NHÂN & 02 TIẾN ĐỘ HỌC TẬP -->
    <div class="row g-4 mb-4">
      <!-- Cột trái: Card 01 THÔNG TIN CÁ NHÂN -->
      <div class="col-12 col-lg-6">
        <div class="card p-4 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">01</span>
              <h5 class="fw-bold mb-0 text-teal">THÔNG TIN CÁ NHÂN & CẤU HÌNH</h5>
            </div>
            <div class="text-muted fs-7 mb-3">Thông tin được đồng bộ với tài khoản học tập của bạn.</div>

            <!-- Form -->
            <form @submit.prevent="saveProfile">
              <!-- Họ và tên -->
              <div class="mb-3">
                <label class="form-label fs-7 fw-bold mb-1">Họ và tên</label>
                <input
                  v-model="form.name"
                  type="text"
                  class="form-control rounded-3 py-2 fs-7"
                  placeholder="Nhập họ và tên..."
                  required
                />
              </div>

              <!-- Avatar Selector -->
              <div class="mb-3">
                <label class="form-label fs-7 fw-bold mb-1">Ảnh đại diện (Avatar)</label>
                <div class="d-flex align-items-center gap-2 mb-2 flex-wrap">
                  <div
                    v-for="ava in presetAvatars"
                    :key="ava"
                    @click="form.avatar_url = ava"
                    class="rounded-circle p-1 cursor-pointer border transition-all"
                    :class="form.avatar_url === ava ? 'border-success border-2 shadow-sm bg-success-subtle' : 'border-light-subtle'"
                    style="width: 44px; height: 44px; cursor: pointer;"
                  >
                    <img :src="ava" class="w-100 h-100 rounded-circle object-fit-cover" />
                  </div>
                </div>
                <input
                  v-model="form.avatar_url"
                  type="text"
                  class="form-control form-control-sm rounded-3 fs-8"
                  placeholder="Hoặc dán URL ảnh đại diện..."
                />
              </div>

              <!-- Ngày sinh -->
              <div class="mb-3">
                <label class="form-label fs-7 fw-bold mb-1">Ngày sinh</label>
                <input
                  v-model="form.birth_date"
                  type="date"
                  class="form-control rounded-3 py-2 fs-7"
                />
                <div class="form-text fs-8 text-muted">Nhập theo dạng ngày/tháng/năm (VD: 18/10/2005).</div>
              </div>

              <!-- Số từ vựng học mỗi ngày -->
              <div class="mb-4">
                <label class="form-label fs-7 fw-bold mb-1">Số từ vựng học mỗi ngày</label>
                <select v-model="form.words_per_day" class="form-select rounded-3 py-2 fs-7">
                  <option :value="10">10 từ/ngày (khoảng 300 ngày)</option>
                  <option :value="15">15 từ/ngày (khoảng 200 ngày - Khuyên dùng)</option>
                  <option :value="20">20 từ/ngày (khoảng 150 ngày)</option>
                  <option :value="25">25 từ/ngày (khoảng 120 ngày)</option>
                  <option :value="30">30 từ/ngày (khoảng 100 ngày)</option>
                  <option :value="50">50 từ/ngày (khoảng 60 ngày - Cấp tốc)</option>
                </select>
                <div class="form-text fs-8 text-muted">Hệ thống sẽ tự động tính lại số ngày và phân chia bộ từ vựng tương ứng mà không mất tiến độ từ đã thuộc.</div>
              </div>

              <div class="d-flex justify-content-end">
                <button
                  type="submit"
                  class="btn text-white rounded-pill px-4 py-2 fw-bold shadow-sm"
                  style="background-color: #064e40;"
                  :disabled="isSaving"
                >
                  <span v-if="isSaving" class="spinner-border spinner-border-sm me-1"></span>
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Cột phải: Card 02 TIẾN ĐỘ HỌC TẬP -->
      <div class="col-12 col-lg-6">
        <div class="card p-4 p-md-4 rounded-4 shadow-sm border bg-card-custom h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">02</span>
              <h5 class="fw-bold mb-0 text-teal">TIẾN ĐỘ HỌC TẬP</h5>
            </div>
            <div class="text-muted fs-7 mb-4">Các kết quả đã lưu trên toàn bộ lộ trình.</div>

            <!-- Progress 1: Lộ trình 25 Chủ đề IELTS (5.000 từ) -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <span class="fw-bold d-flex align-items-center gap-1.5">
                  <i class="bi bi-signpost-split-fill text-teal"></i>
                  <span>Lộ trình 25 Chủ đề IELTS (5.000 từ)</span>
                </span>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ curriculumRememberedCount }}/5000 từ</span>
                  <span class="fw-bold text-teal">{{ formatFloatPercent(curriculumPercent) }}%</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, curriculumPercent)}%`, backgroundColor: '#00b074' }"
                ></div>
              </div>
            </div>

            <!-- Progress 2: Từ vựng Oxford 3000 -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <span class="fw-bold d-flex align-items-center gap-1.5">
                  <i class="bi bi-journal-bookmark-fill text-success"></i>
                  <span>Kho Từ vựng Oxford 3000™</span>
                </span>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ authStore.stats?.mastered_words || 0 }}/3351 từ</span>
                  <span class="fw-bold text-teal">{{ formatFloatPercent(vocabPercent) }}%</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, vocabPercent)}%`, backgroundColor: '#10b981' }"
                ></div>
              </div>
            </div>

            <!-- Progress 3: Ngữ pháp -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <span class="fw-bold d-flex align-items-center gap-1.5">
                  <i class="bi bi-journal-bookmark-fill text-danger"></i>
                  <span>Ngữ pháp (12 thì & chuyên đề)</span>
                </span>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ authStore.stats?.completed_grammars || 0 }}/15 bài</span>
                  <span class="fw-bold text-teal">{{ formatFloatPercent(grammarPercent) }}%</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, grammarPercent)}%`, backgroundColor: '#0d7362' }"
                ></div>
              </div>
            </div>

            <!-- Progress 4: Cụm từ & Cụm động từ (Phrasal Verbs & 1000 Cụm từ) -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <span class="fw-bold d-flex align-items-center gap-1.5">
                  <i class="bi bi-puzzle-fill text-warning"></i>
                  <span>Cụm từ & Cụm động từ (945 câu & cụm)</span>
                </span>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ authStore.stats?.mastered_phrases || 0 }}/{{ authStore.stats?.total_phrases || 945 }} câu</span>
                  <span class="fw-bold text-teal">{{ formatFloatPercent(phrasesPercent) }}%</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, phrasesPercent)}%`, backgroundColor: '#f59e0b' }"
                ></div>
              </div>
            </div>
            <!-- Progress 5: Từ vựng CEFR (A1-C2) -->
            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <span class="fw-bold d-flex align-items-center gap-1.5">
                  <i class="bi bi-award-fill text-success"></i>
                  <span>Từ vựng CEFR (A1 - C2: 4.922 từ)</span>
                </span>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ cefrMasteredCount }}/4922 từ</span>
                  <span class="fw-bold text-teal">{{ formatFloatPercent(cefrPercent) }}%</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, cefrPercent)}%`, backgroundColor: '#0ea5e9' }"
                ></div>
              </div>
            </div>

            <!-- Progress 6: Chép chính tả (Listening) -->
            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <router-link to="/dictation" class="fw-bold d-flex align-items-center gap-1.5 text-decoration-none text-body">
                  <i class="bi bi-headphones text-info"></i>
                  <span>Luyện nghe chép chính tả (Dictation)</span>
                </router-link>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ dictationCompletedCount }} câu • {{ listeningLessonsCount }} bài xong</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar bg-info rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, listeningPercent)}%` }"
                ></div>
              </div>
            </div>

            <!-- Progress 7: Luyện viết (Writing Studio) -->
            <div class="mb-2">
              <div class="d-flex justify-content-between align-items-center mb-1 fs-7">
                <router-link to="/writing" class="fw-bold d-flex align-items-center gap-1.5 text-decoration-none text-body">
                  <i class="bi bi-pen-fill text-primary"></i>
                  <span>Luyện viết (HiDPI Canvas & IELTS)</span>
                </router-link>
                <div class="d-flex gap-2">
                  <span class="text-muted">{{ writingCompletedItemsCount }} mục • {{ writingLessonsCount }} bài xong</span>
                </div>
              </div>
              <div class="progress" style="height: 10px; border-radius: 999px;">
                <div
                  class="progress-bar bg-primary rounded-pill"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, writingPercent)}%` }"
                ></div>
              </div>
            </div>

            <div class="pt-2 text-end">
              <router-link to="/history" class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 fs-8 fw-bold text-decoration-none">
                <i class="bi bi-clock-history me-1 text-teal"></i> Xem nhật ký Lịch sử chi tiết →
              </router-link>
            </div>
          </div>

          <!-- Khung trạng thái giai đoạn cây dưới cùng (nền xanh nhạt) -->
          <div class="p-3 rounded-4 mt-3 d-flex justify-content-between align-items-center" style="background-color: rgba(13, 115, 98, 0.1); border: 1px solid rgba(13, 115, 98, 0.2);">
            <div class="d-flex align-items-center gap-2">
              <span class="fs-4">🌱</span>
              <div>
                <div class="fs-8 fw-semibold text-muted text-uppercase">Cây tri thức hiện tại</div>
                <div class="fw-bold text-teal">{{ plantStage }}</div>
              </div>
            </div>
            <div class="badge bg-teal text-white px-3 py-2 rounded-pill fs-7 fw-bold">
              {{ formatFloatPercent(vocabPercent) }}% từ đã nhớ
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2.5 FULL PROGRESS OVERVIEW & 10-TIER RANK BAR (SYNCED 1-1 WITH MOBILE) -->
    <div v-if="fullProgress" class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">TỔNG QUAN TIẾN ĐỘ</span>
            <h5 class="fw-bold mb-0 text-teal">RANK 10 BẬC, LỬA STREAK &amp; THANH TIẾN ĐỘ TOÀN HỆ THỐNG</h5>
          </div>
          <div class="text-muted fs-7">
            Cập nhật trực tiếp từ MySQL • Hạng toàn hệ thống: <strong>#{{ fullProgress.user?.global_rank }}</strong> • Kỷ lục Streak: <strong>{{ fullProgress.user?.longest_streak }} ngày</strong>
          </div>
        </div>
        <button type="button" @click="showRankRoadmap = true" class="btn btn-sm btn-outline-teal rounded-pill px-3 fw-bold fs-8">
          <i class="bi bi-trophy-fill me-1"></i>Xem 10 bậc Rank
        </button>
      </div>

      <!-- Rank bar -->
      <div class="p-3 rounded-4 mb-3 border" style="background: rgba(16, 185, 129, 0.06);">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <RankBadge :rank-info="fullProgress.rank_info" size="lg" />
          <div class="text-end">
            <div class="fw-black text-teal fs-5">{{ (fullProgress.rank_info?.current_points || 0).toLocaleString('vi-VN') }} XP</div>
            <div class="text-muted fs-8" v-if="fullProgress.rank_info?.points_to_next > 0">
              Còn <strong>{{ fullProgress.rank_info.points_to_next.toLocaleString('vi-VN') }} XP</strong> để thăng mốc tiếp theo
            </div>
            <div class="text-warning fs-8 fw-bold" v-else>Đỉnh cao Thách Đấu</div>
          </div>
        </div>
        <div class="progress" style="height: 10px; border-radius: 999px;">
          <div
            class="progress-bar"
            :style="{
              width: `${fullProgress.rank_info?.progress_percent || 0}%`,
              background: `linear-gradient(90deg, ${fullProgress.rank_info?.primary_color || '#059669'}, ${fullProgress.rank_info?.secondary_color || '#34D399'})`,
            }"
          ></div>
        </div>
      </div>

      <!-- All 7 Progress Bars -->
      <div class="row g-3 mb-3">
        <div v-for="bar in fullProgress.progress_bars" :key="bar.key" class="col-12 col-md-6">
          <div class="p-2.5 rounded-3 border bg-body-tertiary bg-opacity-50">
            <div class="d-flex justify-content-between align-items-center fs-8 mb-1">
              <span class="fw-bold">{{ bar.label }}</span>
              <span class="fw-bold" :style="{ color: bar.color }">{{ bar.completed }}/{{ bar.total }} {{ bar.unit }} ({{ bar.percent }}%)</span>
            </div>
            <div class="progress" style="height: 7px; border-radius: 999px;">
              <div class="progress-bar" :style="{ width: `${bar.percent}%`, backgroundColor: bar.color }"></div>
            </div>
            <div v-if="bar.extra" class="text-muted mt-1" style="font-size: 11px;">{{ bar.extra }}</div>
          </div>
        </div>
      </div>

      <!-- CEFR A1-C2 Progress Grid -->
      <div v-if="fullProgress.cefr_progress?.length" class="pt-2 border-top">
        <div class="fw-bold fs-7 mb-2">Tiến độ Từ vựng theo bậc CEFR (A1 → C2)</div>
        <div class="row g-2">
          <div v-for="c in fullProgress.cefr_progress" :key="c.level" class="col-4 col-md-2">
            <div class="p-2 rounded-3 border text-center bg-body-tertiary bg-opacity-50">
              <div class="fw-black text-teal">{{ c.level }}</div>
              <div class="text-muted" style="font-size: 11px;">{{ c.completed }}/{{ c.total }}</div>
              <div class="progress mt-1" style="height: 5px;">
                <div class="progress-bar bg-success" :style="{ width: `${c.percent}%` }"></div>
              </div>
              <div class="fw-bold mt-1" style="font-size: 11px;">{{ c.percent }}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- STUDIO ÂM THANH & GIỌNG ĐỌC ĐỒNG BỘ MYSQL (VOICE & AUDIO SETTINGS) -->
    <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">VOICE STUDIO</span>
            <h5 class="fw-bold mb-0 text-teal">CÀI ĐẶT ÂM THANH &amp; GIỌNG ĐỌC SONG NGỮ</h5>
          </div>
          <div class="text-muted fs-7">
            Tùy chỉnh giọng <strong>Tiếng Anh (US/UK/AU)</strong>, giọng <strong>Tiếng Việt</strong>, tốc độ, cao độ &amp; âm lượng — đồng bộ tức thì sang Flashcard 3D, Từ điển và AI Chatbot.
          </div>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            @click="testEnglishVoice"
            class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
          >
            <i class="bi bi-volume-up-fill me-1"></i>Thử Anh
          </button>
          <button
            type="button"
            @click="testVietnameseVoice"
            class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
          >
            <i class="bi bi-volume-up-fill me-1"></i>Thử Việt
          </button>
          <button
            type="button"
            @click="testBilingualVoice"
            class="btn btn-sm btn-warning text-dark rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
          >
            <i class="bi bi-soundwave me-1"></i>Thử Song ngữ
          </button>
          <button
            type="button"
            @click="testAiDialogVoice"
            class="btn btn-sm btn-outline-info rounded-pill px-3 py-1.5 fw-bold fs-8 ox-nowrap-btn"
          >
            <i class="bi bi-chat-dots-fill me-1"></i>Thử Hội thoại AI
          </button>
          <button
            type="button"
            @click="saveAudioSettingsToDb"
            :disabled="audioStore.isSaving"
            class="btn btn-sm btn-teal text-white rounded-pill px-3.5 py-1.5 fw-bold fs-8 shadow-sm ox-nowrap-btn"
          >
            <span v-if="audioStore.isSaving" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-cloud-check-fill me-1"></i>
            Lưu âm thanh
          </button>
        </div>
      </div>

      <!-- Gender Toggles (EN & VI Male / Female) -->
      <div class="row g-2.5 mb-3">
        <div class="col-12 col-md-6">
          <div class="p-2.5 rounded-3 border d-flex align-items-center justify-content-between gap-2">
            <span class="fs-8 fw-bold">Giới tính giọng Tiếng Anh:</span>
            <div class="btn-group btn-group-sm">
              <button type="button" class="btn fw-bold" :class="audioStore.enGender === 'female' ? 'btn-teal text-white' : 'btn-outline-secondary'" @click="audioStore.enGender = 'female'; audioStore.persistToLocalStorage()">👩 Nữ (Dễ thương)</button>
              <button type="button" class="btn fw-bold" :class="audioStore.enGender === 'male' ? 'btn-teal text-white' : 'btn-outline-secondary'" @click="audioStore.enGender = 'male'; audioStore.persistToLocalStorage()">👨 Nam (Trầm ấm)</button>
            </div>
          </div>
        </div>
        <div class="col-12 col-md-6">
          <div class="p-2.5 rounded-3 border d-flex align-items-center justify-content-between gap-2">
            <span class="fs-8 fw-bold">Giới tính giọng Tiếng Việt:</span>
            <div class="btn-group btn-group-sm">
              <button type="button" class="btn fw-bold" :class="audioStore.viGender === 'female' ? 'btn-teal text-white' : 'btn-outline-secondary'" @click="audioStore.viGender = 'female'; audioStore.persistToLocalStorage()">👩 Nữ (Dễ nghe)</button>
              <button type="button" class="btn fw-bold" :class="audioStore.viGender === 'male' ? 'btn-teal text-white' : 'btn-outline-secondary'" @click="audioStore.viGender = 'male'; audioStore.persistToLocalStorage()">👨 Nam (Rõ nét)</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 6 Emotion / Style Cards -->
      <div class="mb-3">
        <label class="form-label fs-7 fw-bold mb-1.5">Cảm xúc &amp; Phong cách giọng đọc (6 chế độ):</label>
        <div class="row g-2">
          <div v-for="emo in TTS_EMOTION_PRESETS" :key="emo.key" class="col-6 col-md-4 col-lg-2">
            <button
              type="button"
              @click="selectEmotionPreset(emo)"
              class="w-100 h-100 p-2 rounded-3 border text-start transition-all"
              :style="audioStore.emotionStyle === emo.key ? { borderColor: emo.color, background: `${emo.color}1F` } : { background: 'transparent' }"
            >
              <div class="fw-bold fs-8">{{ emo.badge }} {{ emo.label }}</div>
              <div class="text-muted mt-0.5" style="font-size: 10.5px; line-height: 1.3;">{{ emo.desc }}</div>
            </button>
          </div>
        </div>
      </div>

      <!-- Quick 9 Speed Presets (0.5x - 2.0x) -->
      <div class="mb-3">
        <label class="form-label fs-7 fw-bold mb-1.5">Chọn nhanh tốc độ đọc (9 mức):</label>
        <div class="d-flex flex-wrap gap-1.5">
          <button
            v-for="spd in TTS_SPEED_OPTIONS"
            :key="spd"
            type="button"
            @click="audioStore.speechRate = spd; audioStore.persistToLocalStorage()"
            class="btn btn-sm rounded-pill px-2.5 py-1 fw-bold fs-8"
            :class="Math.abs(Number(audioStore.speechRate) - spd) < 0.03 ? 'btn-teal text-white' : 'btn-outline-secondary'"
          >
            {{ spd }}x
          </button>
        </div>
      </div>

      <div class="row g-3">
        <!-- English Voice Selector -->
        <div class="col-12 col-md-6">
          <label class="form-label fs-7 fw-bold mb-1">Giọng đọc Tiếng Anh (US / UK / AU):</label>
          <div class="input-group">
            <span class="input-group-text bg-body-tertiary border-end-0"><i class="bi bi-globe2 text-teal"></i></span>
            <select
              v-model="audioStore.enVoice"
              @change="audioStore.persistToLocalStorage()"
              class="form-select border-start-0 py-2 fs-7"
            >
              <option value="">-- Tự động chọn giọng Anh chuẩn nhất --</option>
              <option
                v-for="v in audioStore.enVoices"
                :key="v.voiceURI"
                :value="v.voiceURI"
              >
                {{ v.label }}
              </option>
            </select>
          </div>
        </div>

        <!-- Vietnamese Voice Selector -->
        <div class="col-12 col-md-6">
          <label class="form-label fs-7 fw-bold mb-1">Giọng đọc Tiếng Việt (AI Chatbot &amp; Định nghĩa):</label>
          <div class="input-group">
            <span class="input-group-text bg-body-tertiary border-end-0"><i class="bi bi-mic-fill text-teal"></i></span>
            <select
              v-model="audioStore.viVoice"
              @change="audioStore.persistToLocalStorage()"
              class="form-select border-start-0 py-2 fs-7"
            >
              <option value="">-- Tự động giọng Việt hệ thống / OxVocab Cloud --</option>
              <option
                v-for="v in audioStore.viVoices"
                :key="v.voiceURI"
                :value="v.voiceURI"
              >
                {{ v.label }}
              </option>
            </select>
          </div>
        </div>

        <!-- Rate Slider (0.5x - 1.75x) -->
        <div class="col-12 col-md-4">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <label class="form-label fs-7 fw-bold mb-0">Tốc độ đọc</label>
            <span class="badge bg-teal-subtle text-teal fw-bold">{{ Number(audioStore.speechRate).toFixed(2) }}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.05"
            v-model.number="audioStore.speechRate"
            @input="audioStore.persistToLocalStorage()"
            class="form-range"
          />
          <div class="d-flex justify-content-between fs-9 text-muted">
            <span>0.5x Chậm</span><span>1.0x Chuẩn</span><span>2.0x Siêu nhanh</span>
          </div>
        </div>

        <!-- Pitch Slider (0.5 - 1.5) -->
        <div class="col-12 col-md-4">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <label class="form-label fs-7 fw-bold mb-0">Cao độ giọng (Pitch)</label>
            <span class="badge bg-teal-subtle text-teal fw-bold">{{ Number(audioStore.speechPitch).toFixed(2) }}</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.05"
            v-model.number="audioStore.speechPitch"
            @input="audioStore.persistToLocalStorage()"
            class="form-range"
          />
          <div class="d-flex justify-content-between fs-9 text-muted">
            <span>0.5 Trầm</span><span>1.0 Tự nhiên</span><span>1.5 Cao</span>
          </div>
        </div>

        <!-- Volume Slider (0 - 100%) -->
        <div class="col-12 col-md-4">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <label class="form-label fs-7 fw-bold mb-0">Âm lượng phát âm</label>
            <span class="badge bg-teal-subtle text-teal fw-bold">{{ Math.round(Number(audioStore.speechVolume) * 100) }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            v-model.number="audioStore.speechVolume"
            @input="audioStore.persistToLocalStorage()"
            class="form-range"
          />
          <div class="d-flex gap-3 mt-1">
            <div class="form-check form-switch mb-0">
              <input id="swAutoPlay" v-model="audioStore.autoPlay" class="form-check-input" type="checkbox" @change="audioStore.persistToLocalStorage()" />
              <label for="swAutoPlay" class="form-check-label fs-8 fw-semibold">Tự phát âm thẻ</label>
            </div>
            <div class="form-check form-switch mb-0">
              <input id="swSfx" v-model="audioStore.soundEffects" class="form-check-input" type="checkbox" @change="audioStore.persistToLocalStorage()" />
              <label for="swSfx" class="form-check-label fs-8 fw-semibold">Âm hiệu ứng</label>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- DASHBOARD TIẾN ĐỘ & HOẠT ĐỘNG THEO NGÀY (DAILY XP, LEVEL, HEATMAP 365 NGÀY, LOGS) -->
    <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">ACTIVITY</span>
            <h5 class="fw-bold mb-0 text-teal">TIẾN ĐỘ &amp; HOẠT ĐỘNG THEO NGÀY</h5>
          </div>
          <div class="text-muted fs-7">
            Theo dõi cấp độ Rank, biểu đồ tích lũy XP, lịch nhiệt 365 ngày thực tế và lịch sử điểm thưởng.
          </div>
        </div>

        <div class="btn-group btn-group-sm rounded-pill overflow-hidden border">
          <button
            v-for="r in ['7d', '30d', 'monthly']"
            :key="r"
            type="button"
            @click="changeDashboardRange(r)"
            class="btn px-3 py-1.5 fs-8 fw-bold ox-nowrap-btn"
            :class="dashboardRange === r ? 'btn-teal text-white' : 'btn-light text-dark-emphasis'"
          >
            {{ r === '7d' ? '7 ngày' : r === '30d' ? '30 ngày' : 'Theo tháng' }}
          </button>
        </div>
      </div>

      <!-- Level / Rank Banner + Daily Stats -->
      <div class="row g-3 mb-4">
        <div class="col-12 col-md-6">
          <div class="p-3 rounded-4 border bg-body-tertiary h-100">
            <div class="d-flex justify-content-between align-items-center mb-1.5">
              <span class="fw-black text-teal fs-6">
                Level {{ dailySummary?.level ?? 1 }} • {{ dailySummary?.rank_title ?? 'Tân Binh Oxford' }}
              </span>
              <span class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fw-bold fs-8">
                {{ dailySummary?.total_xp ?? (authStore.user?.xp_points ?? 0) }} XP
              </span>
            </div>
            <div class="progress mb-1.5" style="height: 10px; border-radius: 999px;">
              <div
                class="progress-bar bg-teal rounded-pill"
                :style="{ width: `${dailySummary?.level_progress_percent ?? 0}%` }"
              ></div>
            </div>
            <div class="d-flex justify-content-between fs-8 text-muted">
              <span>Tiến độ lên Level {{ (dailySummary?.level ?? 1) + 1 }}</span>
              <span>{{ dailySummary?.xp_into_level ?? 0 }} / {{ dailySummary?.xp_needed_for_next ?? 250 }} XP</span>
            </div>
          </div>
        </div>
        <div class="col-4 col-md-2">
          <div class="p-3 rounded-4 border bg-body-tertiary text-center h-100">
            <div class="fs-9 text-muted fw-bold text-uppercase">XP Hôm nay</div>
            <div class="fs-4 fw-black text-teal mt-1">+{{ dailySummary?.today_xp ?? 0 }}</div>
          </div>
        </div>
        <div class="col-4 col-md-2">
          <div class="p-3 rounded-4 border bg-body-tertiary text-center h-100">
            <div class="fs-9 text-muted fw-bold text-uppercase">Từ Hôm nay</div>
            <div class="fs-4 fw-black text-primary mt-1">{{ dailySummary?.today_words ?? 0 }}</div>
          </div>
        </div>
        <div class="col-4 col-md-2">
          <div class="p-3 rounded-4 border bg-body-tertiary text-center h-100">
            <div class="fs-9 text-muted fw-bold text-uppercase">Streak</div>
            <div class="fs-4 fw-black text-warning mt-1">{{ dailySummary?.streak_days ?? (authStore.user?.streak_days ?? 0) }}d</div>
          </div>
        </div>
      </div>

      <!-- Daily XP & Words Bar Chart -->
      <div class="mb-4 p-3 rounded-4 border bg-body-tertiary">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="fs-8 fw-bold text-uppercase text-muted">Biểu đồ XP theo {{ dashboardRange === '7d' ? '7 ngày gần nhất' : dashboardRange === '30d' ? '30 ngày gần nhất' : 'các tháng trong năm' }}</span>
          <span class="fs-8 text-teal fw-semibold">Tổng kỳ: +{{ rangeTotalXp }} XP</span>
        </div>
        <div class="ox-xp-chart-bars d-flex align-items-end gap-1.5 overflow-x-auto pb-1" style="height: 150px;">
          <div
            v-for="pt in dashboardSeries"
            :key="pt.date"
            class="d-flex flex-column align-items-center justify-content-end h-100 flex-fill"
            style="min-width: 24px;"
            :title="`${pt.label}: +${pt.xp_earned} XP • ${pt.words_learned} từ`"
          >
            <span class="fs-9 fw-bold text-teal mb-1" v-if="pt.xp_earned > 0">{{ pt.xp_earned }}</span>
            <div
              class="w-100 rounded-top-2 transition-all"
              :style="{
                height: `${Math.max(4, Math.round((pt.xp_earned / maxChartXp) * 100))}%`,
                maxWidth: '28px',
                background: pt.xp_earned > 0 ? 'linear-gradient(180deg, #10b981, #065f46)' : 'rgba(148,163,184,0.25)'
              }"
            ></div>
            <span class="text-muted mt-1 text-nowrap" style="font-size: 9px;">{{ pt.label }}</span>
          </div>
        </div>
      </div>

      <!-- 365-Day Activity Heatmap -->
      <div class="mb-4 p-3 rounded-4 border bg-body-tertiary">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-2">
          <span class="fs-8 fw-bold text-uppercase text-muted">
            <i class="bi bi-calendar3 text-teal me-1"></i>Lịch Nhiệt Hoạt Động 365 Ngày ({{ activeHeatmapDaysCount }} ngày học)
          </span>
          <div v-if="selectedHeatmapDay" class="badge bg-teal text-white rounded-pill px-3 py-1 fs-8">
            {{ selectedHeatmapDay.date }}: +{{ selectedHeatmapDay.xp_earned }} XP • {{ selectedHeatmapDay.words_learned }} từ • {{ selectedHeatmapDay.quizzes_completed }} bài
          </div>
        </div>
        <div class="ox-heatmap-grid overflow-x-auto pb-1">
          <div class="d-grid" style="grid-template-rows: repeat(7, 12px); grid-auto-flow: column; gap: 3px; width: max-content;">
            <button
              v-for="cell in heatmapCells"
              :key="cell.date"
              type="button"
              @click="selectedHeatmapDay = cell"
              @mouseenter="selectedHeatmapDay = cell"
              class="p-0 border-0 rounded-1"
              :style="{
                width: '12px',
                height: '12px',
                backgroundColor: heatmapColor(cell.level)
              }"
              :title="`${cell.date}: ${cell.xp_earned} XP, ${cell.words_learned} từ`"
            ></button>
          </div>
        </div>
      </div>

      <!-- Paginated XP Logs Table -->
      <div>
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-2.5">
          <h6 class="fw-bold mb-0 text-dark-emphasis">Lịch sử nhận XP &amp; Hoạt động chi tiết</h6>
          <div class="d-flex flex-wrap gap-2">
            <select v-model="xpActionFilter" @change="fetchXpLogs(1)" class="form-select form-select-sm w-auto fs-8 rounded-pill px-3">
              <option value="">Tất cả loại hoạt động</option>
              <option value="flashcard">Thẻ 3D Flashcard</option>
              <option value="stage_complete">Hoàn thành chặng</option>
              <option value="quiz">Trắc nghiệm</option>
              <option value="grammar">Ngữ pháp</option>
              <option value="dictation">Nghe chép chính tả</option>
              <option value="arena_win">Thắng Đấu trường</option>
              <option value="arena_play">Tham gia Đấu trường</option>
            </select>
            <input type="date" v-model="xpDateFrom" @change="fetchXpLogs(1)" class="form-control form-control-sm w-auto fs-8 rounded-pill px-3" />
          </div>
        </div>

        <div class="table-responsive rounded-3 border">
          <table class="table table-hover align-middle mb-0 fs-7">
            <thead class="table-light fs-8 text-uppercase">
              <tr>
                <th class="col-stt">STT</th>
                <th>Thời gian</th>
                <th>Hoạt động</th>
                <th>Chi tiết</th>
                <th class="text-end">XP Nhận</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(log, idx) in xpLogs" :key="log.id">
                <td class="col-stt fw-bold text-muted">{{ (xpPagination.page - 1) * xpPagination.per_page + idx + 1 }}</td>
                <td class="text-muted fs-8 text-nowrap">{{ formatDateTime(log.created_at) }}</td>
                <td>
                  <span class="badge bg-teal-subtle text-teal border border-teal-subtle rounded-pill px-2.5 py-1 fs-9">
                    {{ formatActionType(log.action_type) }}
                  </span>
                </td>
                <td class="text-dark-emphasis">{{ log.description || 'Hoạt động học tập OxVocab' }}</td>
                <td class="text-end fw-black text-success text-nowrap">+{{ log.xp_amount }} XP</td>
              </tr>
              <tr v-if="xpLogs.length === 0">
                <td colspan="5" class="text-center py-4 text-muted fs-8">Chưa có lịch sử XP nào khớp bộ lọc.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <BasePagination
          v-if="xpPagination.total > 0"
          v-model:page="xpPagination.page"
          v-model:perPage="xpPagination.per_page"
          :total="xpPagination.total"
          @change="fetchXpLogs($event.page)"
        />
      </div>
    </div>

    <!-- 3. TÙY CHỈNH THANH ĐIỀU HƯỚNG HEADER (ĐỒNG BỘ TRỰC TIẾP VỚI HEADER CHÍNH) -->
    <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">NAV</span>
            <h5 class="fw-bold mb-0 text-teal">TÙY CHỈNH THANH ĐIỀU HƯỚNG HEADER</h5>
          </div>
          <div class="text-muted fs-7">
            Thanh Header gồm: <strong>Trang chủ</strong> (Cố định vị trí 1), <strong>1–5 Mục bạn tự chọn</strong> (Vị trí 2 - 6), và <strong>Xem thêm ▾</strong> (Cố định cuối cùng chứa các mục phụ theo thứ tự bạn sắp xếp).
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button
            @click="resetHeaderNavToDefault"
            type="button"
            class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-semibold fs-8"
          >
            <i class="bi bi-arrow-counterclockwise me-1"></i>Mặc định
          </button>
          <button
            @click="saveHeaderNav"
            class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold fs-7 d-flex align-items-center gap-1.5 shadow-sm"
            :disabled="isSavingNav"
          >
            <span v-if="isSavingNav" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-check2-circle fs-6"></i>
            <span>Lưu Cấu Hình Menu ({{ selectedNavIds.length }}/{{ MAX_HEADER_NAV_ITEMS }})</span>
          </button>
        </div>
      </div>

      <!-- Live Preview of Header Bar -->
      <div class="p-3 rounded-4 mb-3 border" style="background-color: rgba(0, 176, 116, 0.06); border-style: dashed !important; border-color: rgba(0, 176, 116, 0.28) !important;">
        <div class="text-muted fs-8 fw-bold text-uppercase mb-2 d-flex align-items-center gap-1.5">
          <i class="bi bi-eye-fill text-teal"></i>
          <span>Mô Phỏng Giao Diện Thanh Header Của Bạn (Đồng bộ tức thì):</span>
        </div>
        <div class="d-flex align-items-center gap-2 flex-wrap mb-2">
          <!-- Fixed 1: Trang chủ -->
          <div class="badge bg-card-custom text-dark-emphasis border px-3 py-2 rounded-pill fs-7 fw-semibold d-flex align-items-center gap-1.5 shadow-xs">
            <i class="bi bi-house-door-fill text-primary"></i>
            <span>1. Trang chủ (Cố định)</span>
          </div>

          <!-- Dynamic Slots 2..6 -->
          <div
            v-for="(id, idx) in selectedNavIds"
            :key="id"
            class="badge text-white px-3 py-2 rounded-pill fs-7 fw-bold d-flex align-items-center gap-1.5 shadow-sm"
            style="background: linear-gradient(135deg, #00b074 0%, #064e40 100%);"
          >
            <i :class="[getNavOption(id)?.icon, 'text-warning']"></i>
            <span>{{ idx + 2 }}. {{ getNavOption(id)?.label }}</span>
            <div class="d-inline-flex gap-1 ms-1">
              <button
                v-if="idx > 0"
                @click.stop="moveHeaderItemUp(idx)"
                class="btn btn-sm btn-link p-0 text-white text-decoration-none lh-1"
                title="Di chuyển sang trái"
              >
                ◀
              </button>
              <button
                v-if="idx < selectedNavIds.length - 1"
                @click.stop="moveHeaderItemDown(idx)"
                class="btn btn-sm btn-link p-0 text-white text-decoration-none lh-1"
                title="Di chuyển sang phải"
              >
                ▶
              </button>
            </div>
            <button
              @click.stop="toggleNavItem(id)"
              class="btn-close btn-close-white p-0 ms-1"
              style="width: 8px; height: 8px;"
              title="Bỏ mục này"
            ></button>
          </div>

          <!-- Empty slot indicator -->
          <div
            v-if="selectedNavIds.length < MAX_HEADER_NAV_ITEMS"
            class="badge bg-body-tertiary text-muted border px-3 py-2 rounded-pill fs-7 fw-normal"
          >
            + Có thể chọn thêm {{ MAX_HEADER_NAV_ITEMS - selectedNavIds.length }} mục
          </div>

          <!-- Fixed End: Xem thêm -->
          <div class="badge bg-card-custom text-dark-emphasis border px-3 py-2 rounded-pill fs-7 fw-semibold d-flex align-items-center gap-1.5 shadow-xs">
            <i class="bi bi-grid-fill text-teal"></i>
            <span>{{ selectedNavIds.length + 2 }}. Xem thêm ▾ ({{ unselectedNavIds.length }} mục phụ)</span>
          </div>
        </div>

        <!-- More Menu Order Reordering Panel -->
        <div v-if="unselectedNavIds.length > 0" class="mt-2.5 pt-2 border-top">
          <div class="text-muted fs-8 fw-semibold mb-1.5">
            <i class="bi bi-sort-numeric-down text-teal me-1"></i>
            <span>Thứ tự các mục sẽ hiển thị trong dropdown "Xem thêm ▾" (Nhấp mũi tên để điều chỉnh thứ tự):</span>
          </div>
          <div class="d-flex gap-1.5 flex-wrap">
            <span
              v-for="(id, mIdx) in unselectedNavIds"
              :key="id"
              class="badge bg-card-custom text-dark-emphasis border px-2.5 py-1.5 rounded-pill fs-8 d-inline-flex align-items-center gap-1 shadow-2xs"
            >
              <i :class="[getNavOption(id)?.icon, 'text-teal']"></i>
              <span>#{{ mIdx + 1 }}. {{ getNavOption(id)?.label }}</span>
              <button
                v-if="mIdx > 0"
                @click="moveMoreItemUp(mIdx)"
                class="btn btn-sm btn-link p-0 text-muted ms-1 text-decoration-none"
                title="Lên trên"
              >
                ▲
              </button>
              <button
                v-if="mIdx < unselectedNavIds.length - 1"
                @click="moveMoreItemDown(mIdx)"
                class="btn btn-sm btn-link p-0 text-muted ms-1 text-decoration-none"
                title="Xuống dưới"
              >
                ▼
              </button>
            </span>
          </div>
        </div>
      </div>

      <!-- Selectable items grid -->
      <div class="row g-2.5">
        <div v-for="opt in availableNavOptions" :key="opt.id" class="col-12 col-sm-6 col-md-4 col-xl-3">
          <div
            @click="toggleNavItem(opt.id)"
            class="card p-3 rounded-4 border h-100 cursor-pointer transition-all user-select-none"
            :class="selectedNavIds.includes(opt.id) ? 'border-success bg-success-subtle shadow-xs' : 'bg-card-custom hover-card'"
            style="cursor: pointer;"
          >
            <div class="d-flex justify-content-between align-items-start mb-1.5">
              <div class="rounded-circle d-flex align-items-center justify-content-center" style="width: 34px; height: 34px;" :class="selectedNavIds.includes(opt.id) ? 'bg-success text-white' : 'bg-body-tertiary ' + opt.color">
                <i :class="opt.icon"></i>
              </div>
              <span v-if="selectedNavIds.includes(opt.id)" class="badge bg-success rounded-pill px-2 py-1 fs-8">
                <i class="bi bi-check-lg me-0.5"></i>Vị trí {{ selectedNavIds.indexOf(opt.id) + 2 }}
              </span>
              <span v-else class="badge bg-body-tertiary text-muted border rounded-pill px-2 py-1 fs-8">
                Xem thêm ▾
              </span>
            </div>
            <div class="fw-bold fs-7 text-dark-emphasis mb-0.5">{{ opt.label }}</div>
            <div class="text-muted fs-8 leading-tight">{{ opt.desc }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. TIẾN ĐỘ CHI TIẾT 25 CHỦ ĐỀ LỘ TRÌNH IELTS (5.000 TỪ) -->
    <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mb-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="badge bg-teal-dark text-white rounded-pill px-2.5 py-1 fs-8">03</span>
            <h5 class="fw-bold mb-0 text-teal">TIẾN ĐỘ 25 CHỦ ĐỀ LỘ TRÌNH IELTS (5.000 TỪ)</h5>
          </div>
          <div class="text-muted fs-7">Chi tiết từng chủ đề, số bài hoàn thành và tỷ lệ ghi nhớ được đồng bộ tự động.</div>
        </div>
        <router-link to="/curriculum" class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-flex align-items-center gap-1.5 shadow-xs">
          <i class="bi bi-signpost-split-fill"></i>
          <span>Vào học Lộ Trình →</span>
        </router-link>
      </div>

      <div class="row g-2.5">
        <div v-for="t in curriculumTopics" :key="t.id" class="col-12 col-sm-6 col-lg-4">
          <router-link :to="`/curriculum/stage/${t.id}/1`" class="card p-3 rounded-3 border text-decoration-none hover-card h-100 bg-card-custom">
            <div class="d-flex justify-content-between align-items-start mb-1.5">
              <span class="badge rounded-pill text-teal fw-bold bg-teal-subtle px-2 py-0.5" style="font-size: 10px;">
                CHỦ ĐỀ {{ String(t.order_num).padStart(2, '0') }}
              </span>
              <span 
                class="badge rounded-pill fw-bold" 
                :class="t.progress_percent >= 100 ? 'bg-success text-white' : (t.progress_percent > 0 ? 'bg-teal text-white' : 'bg-body-tertiary text-muted border')" 
                style="font-size: 10px;"
              >
                {{ t.progress_percent }}%
              </span>
            </div>
            <div class="fw-bold fs-7 text-dark-emphasis text-truncate">{{ t.title }}</div>
            <div class="text-muted fs-8 mb-2 text-truncate">{{ t.title_vi }}</div>
            <div class="d-flex justify-content-between align-items-center fs-8 text-muted mb-1">
              <span>{{ t.remembered_terms_count || 0 }}/200 từ đã nhớ</span>
              <span class="text-teal fw-semibold">{{ t.completed_stages_count || 0 }}/10 bài</span>
            </div>
            <div class="progress" style="height: 6px; border-radius: 999px;">
              <div 
                class="progress-bar rounded-pill" 
                :class="t.progress_percent >= 100 ? 'bg-success' : 'bg-teal'" 
                :style="{ width: `${t.progress_percent}%` }"
              ></div>
            </div>
          </router-link>
        </div>
      </div>
    </div>

    <!-- 4. Danger Zone: Reset Learning Progress Card -->
    <div class="card p-4 rounded-4 shadow-sm border border-danger-subtle bg-danger-subtle bg-opacity-25">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <h6 class="fw-bold text-danger mb-1 d-flex align-items-center gap-2">
            <i class="bi bi-exclamation-triangle-fill"></i> Thiết Lập Lại Quá Trình Học (Reset Progress)
          </h6>
          <p class="text-muted fs-7 mb-0">
            Nếu bạn muốn bắt đầu lại từ vựng và ngữ pháp từ đầu, tính năng này sẽ xóa sạch lịch sử làm bài kiểm tra và đưa số từ đã nhớ về 0.
          </p>
        </div>
        <button
          @click="showResetConfirm = true"
          class="btn btn-outline-danger btn-sm px-4 py-2 rounded-pill fw-bold text-nowrap shadow-sm"
        >
          <i class="bi bi-trash3 me-1"></i> Xóa & Làm lại từ đầu
        </button>
      </div>
    </div>

    <!-- Reset Confirmation Centered Modal -->
    <div
      v-if="showResetConfirm"
      class="modal fade show d-block"
      style="background: rgba(0, 0, 0, 0.65);"
      tabindex="-1"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow-lg bg-card-custom">
          <div class="modal-header border-bottom py-3">
            <h5 class="modal-title fw-bold text-danger d-flex align-items-center gap-2">
              <i class="bi bi-exclamation-triangle-fill"></i> Xác nhận Reset Tiến Độ
            </h5>
            <button @click="showResetConfirm = false" type="button" class="btn-close" aria-label="Close"></button>
          </div>
          <div class="modal-body p-4">
            <p class="fs-7 text-dark-emphasis mb-2">
              Bạn có chắc chắn muốn xóa toàn bộ tiến độ học từ vựng, ngữ pháp và lịch sử kiểm tra của tài khoản <strong>{{ authStore.userName }}</strong> không?
            </p>
            <div class="alert alert-warning py-2 px-3 fs-8 mb-0 rounded-3">
              <i class="bi bi-info-circle me-1"></i>Hành động này không thể hoàn tác. Điểm kinh nghiệm (XP) sẽ trở về 0 và chuỗi ngày học sẽ được đặt lại.
            </div>
          </div>
          <div class="modal-footer border-top py-2">
            <button @click="showResetConfirm = false" class="btn btn-secondary btn-sm px-3 rounded-pill">
              Hủy bỏ
            </button>
            <button
              @click="executeResetProgress"
              class="btn btn-danger btn-sm px-4 rounded-pill"
              :disabled="isResetting"
            >
              <span v-if="isResetting" class="spinner-border spinner-border-sm me-1"></span>
              Xác nhận Xóa Hết
            </button>
          </div>
        </div>
      </div>
    </div>
    <RankRoadmapModal
      :visible="showRankRoadmap"
      :current-xp="authStore.user?.xp_points ?? 0"
      @close="showRankRoadmap = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useAudioStore } from '@/stores/audioStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useSpeech } from '@/composables/useSpeech'
import { useToast } from '@/composables/useToast'
import BasePagination from '@/components/BasePagination.vue'
import RankBadge from '@/components/RankBadge.vue'
import StreakFlameBadge from '@/components/StreakFlameBadge.vue'
import RankRoadmapModal from '@/components/RankRoadmapModal.vue'
import { TTS_EMOTION_PRESETS, TTS_SPEED_OPTIONS } from '@/utils/rankTiers'
import { NAV_CATALOG, DEFAULT_HEADER_NAV_IDS, MAX_HEADER_NAV_ITEMS, MIN_HEADER_NAV_ITEMS, sanitizeHeaderNavIds, buildOrderedMoreItems } from '@/constants/navCatalog'
import axios from 'axios'

const authStore = useAuthStore()
const audioStore = useAudioStore()
const historyStore = useHistoryStore()
const router = useRouter()
const speech = useSpeech()
const toast = useToast()

const testEnglishVoice = () => speech.testVoice(null, 'en')
const testVietnameseVoice = () => speech.testVoice(null, 'vi')
const testBilingualVoice = () => speech.testVoice(null, 'bilingual')
const testAiDialogVoice = () =>
  speech.testVoice(
    'Xin chào! Hôm nay chúng ta học cụm từ "break the ice", nghĩa là phá vỡ sự ngại ngùng ban đầu. Ví dụ: She told a funny story to break the ice!',
    'bilingual'
  )

const selectEmotionPreset = (emo) => {
  audioStore.emotionStyle = emo.key
  audioStore.speechPitch = Math.min(1.4, Math.max(0.7, Number((1.0 + (emo.pitchOffset || 0)).toFixed(2))))
  audioStore.persistToLocalStorage()
}

const fullProgress = ref(null)
const showRankRoadmap = ref(false)
const isCheckingIn = ref(false)

const fetchFullProgress = async () => {
  try {
    const res = await axios.get('/api/profile/full-progress')
    if (res.data?.data) {
      fullProgress.value = res.data.data
    }
  } catch (_) {}
}

const handleDailyCheckin = async () => {
  if (isCheckingIn.value) return
  isCheckingIn.value = true
  try {
    const res = await axios.post('/api/activity/checkin')
    const data = res.data?.data
    if (data?.already_checked_in) {
      toast.info(res.data.message || 'Bạn đã điểm danh hôm nay rồi!')
    } else {
      toast.success(res.data?.message || 'Điểm danh thành công! Ngọn lửa Streak đã bùng cháy!')
    }
    await authStore.fetchMe()
    await fetchFullProgress()
    fetchDailyDashboard()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Không thể điểm danh lúc này.')
  } finally {
    isCheckingIn.value = false
  }
}

const saveAudioSettingsToDb = async () => {
  const ok = await audioStore.saveAudioSettings()
  if (ok) {
    toast.success('Đã lưu cài đặt giọng đọc Anh–Việt lên máy chủ và đồng bộ toàn hệ thống!', 'Audio Studio')
  } else {
    toast.error('Không thể lưu cấu hình âm thanh xuống máy chủ.', 'Lỗi')
  }
}

const dashboardRange = ref('7d')
const dailySummary = ref(null)
const dashboardSeries = ref([])
const heatmapCells = ref([])
const activeHeatmapDaysCount = ref(0)
const selectedHeatmapDay = ref(null)

const xpLogs = ref([])
const xpActionFilter = ref('')
const xpDateFrom = ref('')
const xpPagination = ref({ page: 1, per_page: 10, total: 0 })

const rangeTotalXp = computed(() =>
  dashboardSeries.value.reduce((sum, item) => sum + Number(item.xp_earned || 0), 0)
)
const maxChartXp = computed(() => Math.max(10, ...dashboardSeries.value.map(i => Number(i.xp_earned || 0))))

const heatmapColor = (level) => {
  if (level >= 4) return '#047857'
  if (level === 3) return '#10b981'
  if (level === 2) return '#34d399'
  if (level === 1) return '#a7f3d0'
  return 'rgba(148, 163, 184, 0.24)'
}

const formatActionType = (type) => {
  const map = {
    flashcard: 'Thẻ 3D',
    stage_complete: 'Chặng học',
    quiz: 'Trắc nghiệm',
    grammar: 'Ngữ pháp',
    dictation: 'Luyện nghe',
    arena_win: 'Vô địch Đấu trường',
    arena_play: 'Đấu trường',
    daily_checkin: 'Điểm danh'
  }
  return map[type] || type || 'Học tập'
}

const formatDateTime = (iso) => {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return String(iso)
  try {
    return dt.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return String(iso)
  }
}

const fetchDailyDashboard = async () => {
  try {
    const res = await axios.get('/api/user/daily-dashboard', { params: { range: dashboardRange.value } })
    const d = res.data?.data
    if (d) {
      dailySummary.value = d.summary || null
      dashboardSeries.value = d.series || []
      heatmapCells.value = d.heatmap || []
      activeHeatmapDaysCount.value = Number(d.active_days_count || 0)
    }
  } catch (err) {
    console.warn('Không tải được daily-dashboard:', err)
  }
}

const changeDashboardRange = (r) => {
  dashboardRange.value = r
  fetchDailyDashboard()
}

const fetchXpLogs = async (page = 1) => {
  try {
    const res = await axios.get('/api/user/xp-logs', {
      params: {
        page,
        per_page: xpPagination.value.per_page,
        action_type: xpActionFilter.value || undefined,
        date_from: xpDateFrom.value || undefined
      }
    })
    const d = res.data?.data
    if (d) {
      xpLogs.value = d.items || []
      if (d.pagination) {
        xpPagination.value = {
          page: d.pagination.page || page,
          per_page: d.pagination.per_page || xpPagination.value.per_page,
          total: d.pagination.total || 0
        }
      }
    }
  } catch (_) {}
}

const isSaving = ref(false)
const showResetConfirm = ref(false)
const isResetting = ref(false)
const isSavingNav = ref(false)

const availableNavOptions = NAV_CATALOG

const selectedNavIds = ref(sanitizeHeaderNavIds(authStore.headerNavItems || DEFAULT_HEADER_NAV_IDS))

const computeUnselectedNavIds = () => {
  return buildOrderedMoreItems(selectedNavIds.value, authStore.moreNavOrder).map(i => i.id)
}

const unselectedNavIds = ref(computeUnselectedNavIds())

watch(selectedNavIds, () => {
  unselectedNavIds.value = computeUnselectedNavIds()
}, { deep: true })

const getNavOption = (id) => availableNavOptions.find(opt => opt.id === id)

const toggleNavItem = (id) => {
  if (selectedNavIds.value.includes(id)) {
    if (selectedNavIds.value.length <= MIN_HEADER_NAV_ITEMS) {
      toast.warning(`Vui lòng giữ ít nhất ${MIN_HEADER_NAV_ITEMS} mục hiển thị trên thanh Header!`, 'Cấu hình Header')
      return
    }
    selectedNavIds.value = selectedNavIds.value.filter(item => item !== id)
  } else {
    if (selectedNavIds.value.length >= MAX_HEADER_NAV_ITEMS) {
      toast.warning(`Tối đa ${MAX_HEADER_NAV_ITEMS} mục tùy chỉnh trên thanh Header (kết hợp Trang chủ và Xem thêm)! Hãy bỏ bớt 1 mục trước.`, 'Giới hạn Header')
      return
    }
    selectedNavIds.value.push(id)
  }
}

const resetHeaderNavToDefault = () => {
  selectedNavIds.value = [...DEFAULT_HEADER_NAV_IDS]
  unselectedNavIds.value = buildOrderedMoreItems(selectedNavIds.value, []).map(i => i.id)
  toast.info('Đã đưa thanh điều hướng về cấu hình mặc định, nhấn Lưu để áp dụng.', 'Mặc định')
}

const moveHeaderItemUp = (idx) => {
  if (idx > 0) {
    const temp = selectedNavIds.value[idx]
    selectedNavIds.value[idx] = selectedNavIds.value[idx - 1]
    selectedNavIds.value[idx - 1] = temp
  }
}

const moveHeaderItemDown = (idx) => {
  if (idx < selectedNavIds.value.length - 1) {
    const temp = selectedNavIds.value[idx]
    selectedNavIds.value[idx] = selectedNavIds.value[idx + 1]
    selectedNavIds.value[idx + 1] = temp
  }
}

const moveMoreItemUp = (idx) => {
  if (idx > 0) {
    const temp = unselectedNavIds.value[idx]
    unselectedNavIds.value[idx] = unselectedNavIds.value[idx - 1]
    unselectedNavIds.value[idx - 1] = temp
  }
}

const moveMoreItemDown = (idx) => {
  if (idx < unselectedNavIds.value.length - 1) {
    const temp = unselectedNavIds.value[idx]
    unselectedNavIds.value[idx] = unselectedNavIds.value[idx + 1]
    unselectedNavIds.value[idx + 1] = temp
  }
}

const saveHeaderNav = async () => {
  if (selectedNavIds.value.length < MIN_HEADER_NAV_ITEMS || selectedNavIds.value.length > MAX_HEADER_NAV_ITEMS) {
    toast.warning(`Vui lòng chọn từ ${MIN_HEADER_NAV_ITEMS} đến ${MAX_HEADER_NAV_ITEMS} mục trên thanh Header!`, 'Cấu hình Header')
    return
  }
  isSavingNav.value = true
  try {
    await authStore.setHeaderNavAndMore(selectedNavIds.value, unselectedNavIds.value)
    toast.success('Đã lưu & đồng bộ cấu hình menu Header thành công!', 'Đã lưu cài đặt')
  } catch (err) {
    console.error(err)
    toast.error('Lỗi lưu cấu hình: ' + (err.response?.data?.message || err.message), 'Lỗi hệ thống')
  } finally {
    isSavingNav.value = false
  }
}

const presetAvatars = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=CuongPhung',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Bella',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Max',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Oliver',
]

const form = ref({
  name: '',
  avatar_url: '',
  birth_date: '',
  words_per_day: 15,
})

const curriculumTopics = ref([])

const curriculumRememberedCount = computed(() => {
  return authStore.stats?.curriculum_remembered_terms || 
    curriculumTopics.value.reduce((acc, t) => acc + (t.remembered_terms_count || 0), 0)
})

const formatFloatPercent = (val) => {
  if (val === null || val === undefined || isNaN(val)) return '0.00'
  const num = Number(val)
  if (num <= 0) return '0.00'
  if (num >= 100) return '100.00'
  return num.toFixed(2)
}

const curriculumPercent = computed(() => {
  if (authStore.stats?.curriculum_percent !== undefined) {
    return Number(authStore.stats.curriculum_percent)
  }
  return Math.min(100, ((curriculumRememberedCount.value || 0) / 5000) * 100)
})

const grammarPercent = computed(() => {
  const comp = authStore.stats?.completed_grammars || 0
  return Math.min(100, (comp / 15) * 100)
})

const vocabPercent = computed(() => {
  const comp = authStore.stats?.mastered_words || 0
  return Math.min(100, (comp / 3351) * 100)
})

const phrasesPercent = computed(() => {
  if (authStore.stats?.phrases_percent !== undefined) {
    return Number(authStore.stats.phrases_percent)
  }
  const comp = authStore.stats?.mastered_phrases || 0
  const total = authStore.stats?.total_phrases || 945
  return Math.min(100, (comp / total) * 100)
})

const cefrMasteredCount = computed(() => {
  try {
    const saved = JSON.parse(localStorage.getItem('oxford_cefr_words') || '{}')
    return Object.values(saved).filter(v => v === 'mastered').length
  } catch (e) {
    return 0
  }
})

const cefrPercent = computed(() => Math.min(100, (cefrMasteredCount.value / 4922) * 100))

const dictationCompletedCount = computed(() => {
  const serverVal = Number(authStore.stats?.listening_completed_sentences || 0)
  try {
    const saved = JSON.parse(localStorage.getItem('oxford_dictation_completed') || '{}')
    const localVal = Object.values(saved).filter(Boolean).length
    return Math.max(serverVal, localVal)
  } catch (e) {
    return serverVal
  }
})

const listeningLessonsCount = computed(() => {
  return Number(authStore.stats?.listening_completed_lessons || 0)
})

const listeningPercent = computed(() => {
  return Math.min(100, Math.round((dictationCompletedCount.value / 120) * 100))
})

const writingCompletedItemsCount = computed(() => {
  const serverItems = Number(authStore.stats?.writing_completed_items || 0)
  try {
    const localMap = JSON.parse(localStorage.getItem('oxford_writing_progress_v1') || '{}')
    const localItems = Object.values(localMap).reduce((sum, item) => sum + Number(item?.completed_count || 0), 0)
    return Math.max(serverItems, localItems)
  } catch (e) {
    return serverItems
  }
})

const writingLessonsCount = computed(() => {
  const serverLessons = Number(authStore.stats?.writing_completed_lessons || 0)
  try {
    const localMap = JSON.parse(localStorage.getItem('oxford_writing_progress_v1') || '{}')
    const localDone = Object.values(localMap).filter(item => item?.status === 'completed').length
    return Math.max(serverLessons, localDone)
  } catch (e) {
    return serverLessons
  }
})

const writingPercent = computed(() => {
  return Math.min(100, Math.round((writingCompletedItemsCount.value / 16) * 100))
})

const plantStage = computed(() => {
  const xp = authStore.user?.xp_points || 0
  if (xp < 150) return 'Hạt giống ươm mầm'
  if (xp < 400) return 'Mầm non nảy chồi'
  if (xp < 800) return 'Cây con phát triển'
  if (xp < 1500) return 'Thân cây vươn cành'
  if (xp < 2500) return 'Tán lá xanh mướt'
  return 'Đơm hoa kết trái (Master)'
})

const saveProfile = async () => {
  isSaving.value = true
  await authStore.updateProfile(form.value)
  isSaving.value = false
  toast.success('Đã cập nhật thông tin hồ sơ thành công!', 'Hồ sơ cá nhân')
}

const executeResetProgress = async () => {
  isResetting.value = true
  try {
    const res = await axios.post('/api/auth/reset-progress')
    localStorage.removeItem('oxford_dictation_completed')
    localStorage.removeItem('oxford_dictation_progress_v2')
    localStorage.removeItem('oxford_writing_progress_v1')
    localStorage.removeItem('oxford_study_history')
    historyStore.localRecords = []
    historyStore.serverRecords = []
    await authStore.fetchMe()
    showResetConfirm.value = false
    toast.success(res.data.message || 'Đã đặt lại toàn bộ tiến độ học thành công!', 'Đặt lại tiến độ')
  } catch (err) {
    toast.error('Lỗi đặt lại tiến độ: ' + (err.response?.data?.message || err.message), 'Lỗi hệ thống')
  } finally {
    isResetting.value = false
  }
}

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}

onMounted(async () => {
  await authStore.fetchMe()
  if (authStore.user) {
    form.value.name = authStore.user.name || 'Cường Phùng'
    form.value.avatar_url = authStore.user.avatar_url || presetAvatars[0]
    form.value.birth_date = authStore.user.birth_date ? authStore.user.birth_date.substring(0, 10) : '2005-10-18'
    form.value.words_per_day = authStore.user.words_per_day || 15
  }

  if (authStore.headerNavItems && Array.isArray(authStore.headerNavItems) && authStore.headerNavItems.length >= 1) {
    selectedNavIds.value = sanitizeHeaderNavIds(authStore.headerNavItems)
    unselectedNavIds.value = computeUnselectedNavIds()
  }

  audioStore.fetchAudioSettings()
  fetchFullProgress()
  fetchDailyDashboard()
  fetchXpLogs(1)

  // Load Curriculum 25 Topics Progress
  try {
    const token = localStorage.getItem('oxford_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    const cRes = await axios.get('/api/curriculum', { headers })
    if (cRes.data?.data) {
      curriculumTopics.value = cRes.data.data
    }
  } catch (e) {
    console.error('Lỗi tải tiến độ lộ trình:', e)
  }
})
</script>
