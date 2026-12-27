<template>
  <div class="arena-room-page container py-3 py-md-4 max-w-6xl">
    <!-- 1. TOP ROOM HEADER BANNER (High-contrast Emerald Dark & Gold) -->
    <div class="arena-room-banner rounded-4 p-3.5 p-md-4 mb-3.5 text-white shadow-sm position-relative overflow-hidden">
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-start align-items-lg-center gap-3 position-relative z-1">
        <div>
          <div class="d-flex align-items-center gap-2 flex-wrap mb-1.5">
            <span class="badge rounded-pill px-3 py-1 fw-black fs-8 ox-room-code-badge">
              <i class="bi bi-hash me-0.5"></i>{{ room?.room_code || roomCodeParam }}
            </span>

            <span
              class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold"
              :class="statusBadgeClass"
            >
              {{ statusLabel }}
            </span>

            <span v-if="room?.cefr_level" class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold ox-cefr-pill">
              CEFR {{ room.cefr_level }}
            </span>

            <span v-if="room?.is_private" class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fs-9 fw-bold">
              <i class="bi bi-lock-fill me-1"></i>Phòng kín
            </span>
          </div>

          <h2 class="h4 fw-black mb-1 text-white">
            {{ room?.room_name || room?.title || 'Phòng Đấu Trường OxVocab' }}
          </h2>
          <div class="d-flex flex-wrap align-items-center gap-3 fs-8" style="color: #d1fae5;">
            <span><i class="bi bi-person-workspace text-warning me-1"></i>Chủ phòng: <strong class="text-white">{{ room?.host_name || 'Đang tải...' }}</strong></span>
            <span><i class="bi bi-list-ol text-warning me-1"></i><strong class="text-white">{{ room?.question_count || 10 }}</strong> câu hỏi</span>
            <span><i class="bi bi-stopwatch text-warning me-1"></i><strong class="text-white">{{ room?.time_per_question ? `${room.time_per_question}s/câu` : 'Tự do' }}</strong></span>
            <span>
              <i class="bi bi-people-fill text-warning me-1"></i>Đang có mặt:
              <strong style="color: #fde047;">{{ participants.length }}{{ room?.max_players ? `/${room.max_players}` : '' }}</strong>
            </span>
          </div>
        </div>

        <!-- Room Action Controls -->
        <div class="d-flex flex-wrap align-items-center gap-2 w-100 w-lg-auto justify-content-start justify-content-lg-end">
          <button
            type="button"
            @click="copyRoomCode"
            class="btn btn-sm ox-glass-btn rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-copy text-warning"></i>
            <span>Copy mã</span>
          </button>

          <button
            type="button"
            @click="copyInviteLink"
            class="btn btn-sm ox-glass-btn rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 ox-nowrap-btn"
          >
            <i class="bi bi-link-45deg text-warning"></i>
            <span>Link mời</span>
          </button>

          <button
            type="button"
            @click="leaveRoomAndExit"
            class="btn btn-sm btn-danger text-white rounded-pill px-3.5 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 ox-nowrap-btn shadow-xs"
          >
            <i class="bi bi-box-arrow-left"></i>
            <span>Rời phòng</span>
          </button>
        </div>
      </div>
    </div>

    <!-- AUTH REQUIRED GATE -->
    <div v-if="!authStore.isAuthenticated" class="card p-4 p-md-5 rounded-4 border bg-card-custom text-center shadow-sm">
      <i class="bi bi-shield-lock-fill display-4 text-teal mb-2"></i>
      <h4 class="fw-black text-dark-emphasis mb-2">Đăng nhập để tham gia Phòng Thi Đấu</h4>
      <p class="text-muted fs-7 max-w-md mx-auto mb-4">
        Hệ thống Đấu trường Real-time cần định danh tài khoản để đồng bộ danh sách người chơi, chấm điểm tốc độ và cộng thưởng XP vào Bảng Vàng Cao Thủ.
      </p>
      <div class="d-flex justify-content-center gap-2 flex-wrap">
        <router-link :to="`/login?redirect=${encodeURIComponent(route.fullPath)}`" class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold">
          Đăng nhập ngay
        </router-link>
        <router-link to="/arena" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-semibold">
          Quay lại sảnh
        </router-link>
      </div>
    </div>

    <!-- INITIAL LOADING -->
    <div v-else-if="isInitialLoading" class="card p-5 rounded-4 border bg-card-custom text-center shadow-sm">
      <div class="spinner-border text-teal mx-auto mb-3" role="status"></div>
      <div class="fw-bold text-dark-emphasis">Đang kết nối vào phòng thi đấu {{ roomCodeParam }}...</div>
      <div class="fs-8 text-muted mt-1">Đồng bộ danh sách đấu thủ theo thời gian thực</div>
    </div>

    <!-- PASSWORD LOCKED GATE -->
    <div v-else-if="requiresPassword" class="card p-4 p-md-5 rounded-4 border bg-card-custom shadow-sm max-w-md mx-auto text-center">
      <div class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center mx-auto mb-3" style="width: 60px; height: 60px;">
        <i class="bi bi-key-fill fs-3"></i>
      </div>
      <h5 class="fw-black text-dark-emphasis mb-1">Phòng thi có mật khẩu</h5>
      <p class="text-muted fs-8 mb-3">Nhập mật khẩu do Chủ phòng cung cấp để vào sảnh chờ.</p>
      <div v-if="joinError" class="alert alert-danger py-2 px-3 fs-8 rounded-3 mb-3">{{ joinError }}</div>
      <form @submit.prevent="submitPasswordJoin" class="d-flex flex-column gap-2.5">
        <input
          v-model="passwordInput"
          type="password"
          class="form-control rounded-pill px-3.5 py-2 text-center"
          placeholder="Nhập mật khẩu phòng..."
          required
        />
        <button type="submit" :disabled="isJoining" class="btn btn-teal text-white rounded-pill py-2 fw-bold">
          <span v-if="isJoining" class="spinner-border spinner-border-sm me-1"></span>
          Xác nhận vào phòng
        </button>
      </form>
    </div>

    <!-- ROOM CLOSED / NOT FOUND -->
    <div v-else-if="!room || room.status === 'closed'" class="card p-5 rounded-4 border bg-card-custom text-center shadow-sm">
      <i class="bi bi-door-closed-fill display-4 text-muted mb-2"></i>
      <h4 class="fw-black text-dark-emphasis mb-1">Phòng thi đã đóng hoặc không tồn tại</h4>
      <p class="text-muted fs-7 mb-3">{{ joinError || 'Tất cả người chơi đã rời phòng hoặc chủ phòng đã kết thúc phiên thi đấu.' }}</p>
      <div>
        <router-link to="/arena" class="btn btn-teal text-white rounded-pill px-4 py-2 fw-bold">
          Về Sảnh Đấu Trường
        </router-link>
      </div>
    </div>

    <!-- ================= STATE A: WAITING LOBBY ================= -->
    <div v-else-if="room.status === 'waiting'" class="row g-3.5">
      <!-- Left: Real-time Online Players Grid -->
      <div class="col-12 col-lg-8">
        <div class="card p-3.5 p-md-4 rounded-4 border bg-card-custom shadow-sm h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
              <div class="d-flex align-items-center gap-2">
                <span class="ox-live-dot"></span>
                <h5 class="fw-black mb-0 text-dark-emphasis">
                  Đấu thủ trong phòng ({{ participants.length }}{{ room.max_players ? `/${room.max_players}` : '' }})
                </h5>
              </div>
              <span class="fs-8 text-muted">
                Đồng bộ trực tiếp mỗi 1.5s • {{ readyCount }}/{{ participants.length }} sẵn sàng
              </span>
            </div>

            <!-- Players Cards Grid -->
            <div class="row g-2.5 mb-4">
              <div
                v-for="p in participants"
                :key="p.user_id"
                class="col-12 col-sm-6"
              >
                <div
                  class="p-3 rounded-4 border d-flex align-items-center justify-content-between gap-2 transition-all"
                  :class="p.is_current_user ? 'ox-player-self' : 'bg-body-tertiary'"
                >
                  <div
                    class="d-flex align-items-center gap-2.5 min-w-0"
                    style="cursor: pointer;"
                    title="Xem hồ sơ công khai"
                    @click="openPublicProfile(p.user_id)"
                  >
                    <div class="position-relative shrink-0">
                      <img
                        :src="p.avatar_url"
                        :alt="p.name"
                        class="rounded-circle object-fit-cover border border-2"
                        :class="p.is_ready || p.is_host ? 'border-success' : 'border-secondary'"
                        style="width: 46px; height: 46px;"
                      />
                      <span
                        v-if="p.is_host"
                        class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark p-1"
                        title="Chủ phòng"
                        style="font-size: 10px;"
                      >
                        👑
                      </span>
                    </div>

                    <div class="min-w-0">
                      <div class="d-flex align-items-center gap-1.5 flex-wrap">
                        <span class="fw-bold text-dark-emphasis text-truncate" style="max-width: 145px;">{{ p.name }}</span>
                        <span v-if="p.is_current_user" class="badge bg-teal text-white rounded-pill px-2 py-0.5 fs-9">Bạn</span>
                      </div>
                      <div class="fs-9 text-muted d-flex align-items-center gap-1.5 mt-0.5">
                        <span>{{ p.tier_badge }} {{ p.tier_name }}</span>
                        <span>•</span>
                        <strong class="text-teal">{{ (p.xp || 0).toLocaleString() }} XP</strong>
                      </div>
                    </div>
                  </div>

                  <div class="d-flex align-items-center gap-1.5 shrink-0">
                    <span
                      v-if="p.is_host"
                      class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fs-9 fw-bold ox-nowrap-btn"
                    >
                      Chủ phòng
                    </span>
                    <span
                      v-else-if="p.is_ready"
                      class="badge bg-success text-white rounded-pill px-2.5 py-1 fs-9 fw-bold ox-nowrap-btn"
                    >
                      <i class="bi bi-check2-circle me-0.5"></i>Sẵn sàng
                    </span>
                    <span
                      v-else
                      class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2.5 py-1 fs-9 fw-semibold ox-nowrap-btn"
                    >
                      Đang chờ
                    </span>

                    <button
                      v-if="isHost && !p.is_current_user"
                      type="button"
                      @click="kickParticipant(p)"
                      class="btn btn-sm btn-outline-danger rounded-circle p-0 d-inline-flex align-items-center justify-content-center"
                      style="width: 28px; height: 28px;"
                      title="Mời người chơi này rời phòng"
                    >
                      <i class="bi bi-person-dash-fill fs-8"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Lobby Primary Action Bar (Host Start vs Player Ready) -->
          <div class="pt-3 border-top d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2.5">
            <div class="fs-8 text-muted">
              <template v-if="isHost">
                <i class="bi bi-lightning-charge-fill text-warning me-1"></i>
                Bạn là <strong>Chủ phòng</strong>. Bấm bắt đầu khi các thành viên đã vào đủ!
              </template>
              <template v-else>
                <i class="bi bi-hand-thumbs-up-fill text-teal me-1"></i>
                Hãy bấm <strong>Sẵn sàng</strong> để báo hiệu cho Chủ phòng bắt đầu trận đấu.
              </template>
            </div>

            <div class="d-flex gap-2 justify-content-end">
              <button
                v-if="!isHost"
                type="button"
                @click="handleToggleReady"
                :disabled="isActionBusy"
                class="btn rounded-pill px-4 py-2.5 fw-black fs-7 ox-nowrap-btn shadow-sm"
                :class="myParticipant?.is_ready ? 'btn-outline-secondary' : 'btn-teal text-white'"
              >
                <i class="bi me-1.5" :class="myParticipant?.is_ready ? 'bi-x-circle' : 'bi-check2-circle'"></i>
                <span>{{ myParticipant?.is_ready ? 'Hủy sẵn sàng' : 'Sẵn sàng thi đấu!' }}</span>
              </button>

              <button
                v-if="isHost"
                type="button"
                @click="handleStartMatch(false)"
                :disabled="isActionBusy || participants.length === 0"
                class="btn btn-warning text-dark rounded-pill px-4 py-2.5 fw-black fs-7 ox-nowrap-btn shadow-sm"
              >
                <span v-if="isActionBusy" class="spinner-border spinner-border-sm me-1.5"></span>
                <i v-else class="bi bi-play-circle-fill me-1.5"></i>
                <span>Bắt đầu trận đấu ({{ participants.length }} người)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Fast Lobby Chat -->
      <div class="col-12 col-lg-4">
        <div class="card p-3.5 rounded-4 border bg-card-custom shadow-sm h-100 d-flex flex-column overflow-hidden" style="min-height: 380px; max-height: 520px;">
          <div class="d-flex align-items-center justify-content-between pb-2.5 mb-2 border-bottom flex-shrink-0">
            <h6 class="fw-black mb-0 text-dark-emphasis">
              <i class="bi bi-chat-dots-fill text-teal me-1.5"></i>Chat Phòng Chờ
            </h6>
            <span class="badge bg-teal-subtle text-teal rounded-pill fs-9">Live</span>
          </div>

          <div ref="chatScrollRef" class="flex-grow-1 min-h-0 overflow-y-auto ox-thin-scroll pe-1 py-1 mb-2 d-flex flex-column gap-2" style="overscroll-behavior: contain;">
            <div v-if="messages.length === 0" class="text-center text-muted fs-8 my-auto py-4">
              <i class="bi bi-chat-heart fs-3 d-block mb-1 text-teal"></i>
              Gửi lời chào đến các đối thủ trong phòng!
            </div>

            <div
              v-for="m in messages"
              :key="m.id"
              class="d-flex align-items-start gap-2"
              :class="m.user_id === authStore.user?.id ? 'flex-row-reverse' : ''"
            >
              <img :src="m.user_avatar" class="rounded-circle flex-shrink-0 mt-0.5" style="width: 28px; height: 28px;" />
              <div
                class="px-3 py-1.5 rounded-3 fs-8"
                :class="m.user_id === authStore.user?.id ? 'bg-teal text-white' : 'bg-body-tertiary text-dark-emphasis border'"
                style="max-width: 82%;"
              >
                <div class="fw-bold fs-9 opacity-75 mb-0.5">{{ m.user_name }} • {{ m.created_at }}</div>
                <div style="word-break: break-word;">{{ m.message }}</div>
              </div>
            </div>
          </div>

          <!-- Quick Chat Chips -->
          <div class="d-flex align-items-center gap-1.5 overflow-x-auto no-scrollbar py-2 mb-1 flex-shrink-0 border-top" style="min-height: 44px;">
            <button
              v-for="chip in quickChatChips"
              :key="chip"
              type="button"
              @click="sendQuickChat(chip)"
              class="btn btn-xs btn-outline-secondary rounded-pill px-2.5 py-1 fs-9 ox-nowrap-btn flex-shrink-0"
            >
              {{ chip }}
            </button>
          </div>

          <form @submit.prevent="submitChat" class="d-flex gap-1.5 flex-shrink-0 pt-1">
            <input
              v-model="chatInput"
              type="text"
              maxlength="300"
              class="form-control form-control-sm rounded-pill px-3 py-1.5 fs-8"
              placeholder="Nhắn tin nhanh..."
            />
            <button type="submit" :disabled="!chatInput.trim()" class="btn btn-sm btn-teal text-white rounded-pill px-3 fw-bold ox-nowrap-btn">
              <i class="bi bi-send-fill"></i>
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- ================= STATE B: SYNCHRONIZED 3 - 2 - 1 COUNTDOWN ================= -->
    <div v-else-if="room.status === 'countdown'" class="card p-5 rounded-4 border-0 text-white text-center shadow-lg ox-countdown-card">
      <div class="py-4">
        <div class="text-uppercase fw-bold fs-7 mb-2" style="color: #fde68a; letter-spacing: 2px;">
          TẤT CẢ ĐẤU THỦ CHUẨN BỊ!
        </div>
        <div class="ox-countdown-number fw-black my-2">
          {{ displayCountdown > 0 ? displayCountdown : 'BẮT ĐẦU!' }}
        </div>
        <p class="fs-7 mb-0" style="color: #d1fae5;">
          Bộ đề chung {{ room.question_count }} câu đã sẵn sàng — trả lời càng nhanh điểm thưởng càng cao!
        </p>
      </div>
    </div>

    <!-- ================= STATE C: IN-MATCH GAMEPLAY + LIVE LEADERBOARD ================= -->
    <div v-else-if="room.status === 'playing'" class="row g-3.5">
      <!-- Left: Shared Question Deck OR Waiting-for-others Card -->
      <div class="col-12 col-lg-8">
        <!-- Player finished all questions early while others are still playing -->
        <div v-if="hasFinishedMyDeck" class="card p-4 p-md-5 rounded-4 border bg-card-custom shadow-sm text-center h-100 d-flex flex-column justify-content-center">
          <div class="fs-1 mb-2">🏁</div>
          <h4 class="fw-black text-teal mb-1">Bạn đã hoàn thành toàn bộ {{ questions.length }} câu hỏi!</h4>
          <p class="text-muted fs-7 mb-3">
            Tổng điểm hiện tại của bạn: <strong class="text-warning fs-5">{{ myParticipant?.score ?? localScore }} điểm</strong>.
            Hệ thống đang chờ các đấu thủ còn lại hoàn thành để công bố Bục Vinh Quang Top 1–2–3...
          </p>
          <div class="d-flex justify-content-center align-items-center gap-2 text-muted fs-8">
            <span class="spinner-grow spinner-grow-sm text-teal"></span>
            <span>Bảng điểm bên cạnh đang cập nhật trực tiếp mỗi 1.5s</span>
          </div>
        </div>

        <!-- Active Question Card -->
        <div v-else-if="currentQuestion" class="card p-3.5 p-md-4 rounded-4 border bg-card-custom shadow-sm">
          <!-- Progress & Timer Header -->
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-teal text-white rounded-pill px-3 py-1 fs-8 fw-bold">
                Câu {{ currentQuestionIdx + 1 }} / {{ questions.length }}
              </span>
              <span class="badge bg-body-tertiary text-muted border rounded-pill px-2.5 py-1 fs-9">
                {{ currentQuestion.type || 'Trắc nghiệm Arena' }}
              </span>
            </div>

            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-warning text-dark rounded-pill px-3 py-1 fs-8 fw-black">
                Điểm: {{ myParticipant?.score ?? localScore }}
              </span>
              <span
                v-if="room.time_per_question > 0"
                class="badge rounded-pill px-3 py-1 fs-8 fw-black"
                :class="questionTimeLeft <= 5 ? 'bg-danger text-white' : 'bg-dark text-white'"
              >
                <i class="bi bi-alarm me-1"></i>{{ questionTimeLeft }}s
              </span>
            </div>
          </div>

          <!-- Smooth Timer Bar -->
          <div v-if="room.time_per_question > 0" class="progress mb-3.5" style="height: 7px; border-radius: 999px;">
            <div
              class="progress-bar transition-timer"
              :class="questionTimeLeft <= 5 ? 'bg-danger' : 'bg-teal'"
              :style="{ width: `${timerPercent}%` }"
            ></div>
          </div>

          <!-- Question Prompt -->
          <div class="p-3.5 p-md-4 rounded-4 mb-3.5 ox-question-box d-flex align-items-start justify-content-between gap-3">
            <h4 class="h5 fw-black text-dark-emphasis mb-0 lh-base">
              {{ currentQuestion.prompt }}
            </h4>
            <button
              type="button"
              @click="speakQuestionPrompt(currentQuestion.prompt)"
              class="btn btn-sm btn-outline-teal rounded-circle shrink-0 d-inline-flex align-items-center justify-content-center"
              style="width: 38px; height: 38px;"
              title="Nghe câu hỏi"
            >
              <i class="bi bi-volume-up-fill"></i>
            </button>
          </div>

          <!-- 4 Options Grid -->
          <div class="row g-2.5">
            <div
              v-for="(opt, oIdx) in currentQuestion.options"
              :key="oIdx"
              class="col-12 col-md-6"
            >
              <button
                type="button"
                :disabled="answerFeedback !== null || isSubmittingAnswer"
                @click="selectOption(opt)"
                class="w-100 text-start p-3 rounded-4 border fw-semibold fs-7 d-flex align-items-center gap-2.5 transition-all ox-option-btn"
                :class="optionButtonClass(opt)"
              >
                <span class="ox-option-letter rounded-circle d-inline-flex align-items-center justify-content-center fw-black fs-8 shrink-0">
                  {{ ['A', 'B', 'C', 'D'][oIdx] || oIdx + 1 }}
                </span>
                <span class="flex-grow-1" style="word-break: break-word;">{{ opt }}</span>
              </button>
            </div>
          </div>

          <!-- Instant Server Feedback Banner -->
          <div
            v-if="answerFeedback"
            class="mt-3 p-3 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2"
            :class="answerFeedback.is_correct ? 'bg-success-subtle text-success-emphasis border border-success-subtle' : 'bg-danger-subtle text-danger-emphasis border border-danger-subtle'"
          >
            <div class="fw-bold fs-7">
              <i class="bi me-1.5" :class="answerFeedback.is_correct ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'"></i>
              <span v-if="answerFeedback.is_correct">Chính xác! +{{ answerFeedback.earned_points }} điểm tốc độ!</span>
              <span v-else>Chưa đúng! Đáp án chuẩn: <strong>{{ answerFeedback.correct_answer }}</strong></span>
            </div>
            <span v-if="answerFeedback.explanation" class="fs-8 opacity-85">{{ answerFeedback.explanation }}</span>
          </div>
        </div>
      </div>

      <!-- Right: Live Real-Time Match Leaderboard -->
      <div class="col-12 col-lg-4">
        <div class="card p-3.5 rounded-4 border bg-card-custom shadow-sm h-100">
          <div class="d-flex align-items-center justify-content-between pb-2.5 mb-3 border-bottom">
            <h6 class="fw-black mb-0 text-dark-emphasis">
              <i class="bi bi-trophy-fill text-warning me-1.5"></i>Bảng Điểm Trực Tiếp
            </h6>
            <span class="ox-live-dot"></span>
          </div>

          <div class="d-flex flex-column gap-2">
            <div
              v-for="(p, idx) in participants"
              :key="p.user_id"
              class="p-2.5 rounded-3 border d-flex align-items-center justify-content-between gap-2"
              :class="p.is_current_user ? 'ox-player-self' : 'bg-body-tertiary'"
            >
              <div class="d-flex align-items-center gap-2 min-w-0">
                <span
                  class="badge rounded-pill fw-black ox-nowrap-btn"
                  :class="idx === 0 ? 'bg-warning text-dark' : idx === 1 ? 'bg-secondary text-white' : idx === 2 ? 'bg-danger-subtle text-danger-emphasis' : 'bg-body-secondary text-dark-emphasis'"
                  style="min-width: 32px;"
                >
                  #{{ idx + 1 }}
                </span>
                <img :src="p.avatar_url" class="rounded-circle shrink-0" style="width: 32px; height: 32px;" />
                <div class="min-w-0">
                  <div class="fw-bold fs-8 text-dark-emphasis text-truncate" style="max-width: 120px;">{{ p.name }}</div>
                  <div class="fs-9 text-muted">
                    {{ p.status === 'finished' ? '🏁 Đã về đích' : `Câu ${Math.min(room.question_count, (p.current_question_index || 0) + 1)}/${room.question_count}` }}
                  </div>
                </div>
              </div>

              <div class="text-end shrink-0">
                <div class="fw-black text-teal fs-7">{{ p.score }} đ</div>
                <div class="fs-9 text-muted">✔ {{ p.correct_count }} đúng</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================= STATE D: FINISHED — TOP 1-2-3 PODIUM & SUMMARY ================= -->
    <div v-else-if="room.status === 'finished'" class="d-flex flex-column gap-3.5">
      <div class="card p-4 p-md-5 rounded-4 border bg-card-custom shadow-sm text-center">
        <div class="badge bg-warning text-dark rounded-pill px-3 py-1 fw-black fs-8 mx-auto mb-2">
          🏆 TỔNG KẾT TRẬN ĐẤU • ĐÃ CỘNG XP VÀO BẢNG VÀNG
        </div>
        <h3 class="fw-black text-dark-emphasis mb-1">Bục Vinh Quang Đấu Trường</h3>
        <p class="text-muted fs-7 mb-4">
          Chúc mừng các đấu thủ đã hoàn thành {{ room.question_count }} câu hỏi tại phòng <strong>{{ room.room_code }}</strong>!
        </p>

        <!-- Top 1 - 2 - 3 Podium -->
        <div class="row g-3 justify-content-center align-items-end mb-4">
          <div
            v-for="(p, idx) in participants.slice(0, 3)"
            :key="p.user_id"
            class="col-12 col-md-4"
            :class="idx === 0 ? 'order-md-2' : idx === 1 ? 'order-md-1' : 'order-md-3'"
          >
            <div
              class="p-3.5 rounded-4 border h-100 d-flex flex-column align-items-center"
              :class="idx === 0 ? 'ox-podium-1 shadow' : idx === 1 ? 'ox-podium-2' : 'ox-podium-3'"
            >
              <div class="fs-2 mb-1">{{ idx === 0 ? '👑' : idx === 1 ? '🥈' : '🥉' }}</div>
              <img
                :src="p.avatar_url"
                class="rounded-circle border border-3 border-warning mb-2"
                style="width: 64px; height: 64px; cursor: pointer;"
                title="Xem hồ sơ công khai"
                @click="openPublicProfile(p.user_id)"
              />
              <div
                class="fw-black fs-6 text-dark-emphasis"
                style="cursor: pointer;"
                @click="openPublicProfile(p.user_id)"
              >{{ p.name }}</div>
              <div class="fs-8 text-muted mb-2">
                Đúng {{ p.correct_count }}/{{ room.question_count }} câu ({{ calcAccuracy(p) }}%) • TB {{ ((p.avg_response_ms || 0) / 1000).toFixed(1) }}s
              </div>
              <div class="d-flex gap-1.5 flex-wrap justify-content-center">
                <span class="badge bg-teal text-white rounded-pill px-3 py-1 fw-bold fs-8">{{ p.score }} điểm</span>
                <span class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fw-bold fs-8">
                  +{{ idx === 0 ? 50 : idx === 1 ? 30 : 20 }} XP thưởng
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Full Standings Table -->
        <div class="table-responsive rounded-4 border text-start mb-4">
          <table class="table table-hover align-middle mb-0 fs-7">
            <thead class="table-light fs-8 text-uppercase">
              <tr>
                <th class="col-stt">Hạng</th>
                <th>Đấu thủ</th>
                <th class="text-center">Số câu đúng</th>
                <th class="text-center">Độ chính xác</th>
                <th class="text-center">Tốc độ TB</th>
                <th class="text-end pe-3">Điểm trận</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, idx) in participants" :key="p.user_id" :class="p.is_current_user ? 'table-active' : ''">
                <td class="col-stt fw-black">#{{ idx + 1 }}</td>
                <td>
                  <div
                    class="d-flex align-items-center gap-2"
                    style="cursor: pointer;"
                    title="Xem hồ sơ công khai"
                    @click="openPublicProfile(p.user_id)"
                  >
                    <img :src="p.avatar_url" class="rounded-circle" style="width: 30px; height: 30px;" />
                    <span class="fw-bold text-dark-emphasis">{{ p.name }}</span>
                    <span v-if="p.is_current_user" class="badge bg-teal text-white rounded-pill fs-9">Bạn</span>
                  </div>
                </td>
                <td class="text-center fw-bold text-success">{{ p.correct_count }} / {{ room.question_count }}</td>
                <td class="text-center">{{ calcAccuracy(p) }}%</td>
                <td class="text-center text-muted">{{ ((p.avg_response_ms || 0) / 1000).toFixed(1) }}s</td>
                <td class="text-end pe-3 fw-black text-teal">{{ p.score }} đ</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Post-Match Actions -->
        <div class="d-flex flex-wrap justify-content-center gap-2.5">
          <button
            v-if="isHost"
            type="button"
            @click="handleStartMatch(true)"
            :disabled="isActionBusy"
            class="btn btn-warning text-dark rounded-pill px-4 py-2.5 fw-black fs-7 ox-nowrap-btn shadow-sm"
          >
            <i class="bi bi-arrow-repeat me-1.5"></i>Chơi lại bộ đề mới
          </button>
          <router-link
            to="/arena"
            class="btn btn-teal text-white rounded-pill px-4 py-2.5 fw-bold fs-7 ox-nowrap-btn shadow-sm"
          >
            <i class="bi bi-grid-fill me-1.5"></i>Về Sảnh Đấu Trường
          </router-link>
        </div>
      </div>
    </div>

    <!-- Public Profile Modal (Click Avatar/Name in Arena Room) -->
    <PublicProfileModal
      :visible="publicProfileOpen"
      :user-id="publicProfileUserId"
      @close="publicProfileOpen = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'
import PublicProfileModal from '@/components/PublicProfileModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const audioStore = useAudioStore()
const toast = useToast()

const publicProfileOpen = ref(false)
const publicProfileUserId = ref(null)
const openPublicProfile = (uid) => {
  if (!uid) return
  publicProfileUserId.value = uid
  publicProfileOpen.value = true
}

const roomCodeParam = computed(() => String(route.params.idOrCode || route.params.id || '').trim().toUpperCase())

const isInitialLoading = ref(true)
const isJoining = ref(false)
const isActionBusy = ref(false)
const requiresPassword = ref(false)
const passwordInput = ref(String(route.query.pwd || ''))
const joinError = ref('')

const room = ref(null)
const participants = ref([])
const questions = ref([])
const messages = ref([])

// Chat
const chatInput = ref('')
const chatScrollRef = ref(null)
const quickChatChips = ['Sẵn sàng nhé! 🔥', 'Bắt đầu thôi! 🚀', 'Chúc thi tốt! 💪', 'Hay quá! 👏']

// Countdown & In-game Quiz State
const displayCountdown = ref(3)
const currentQuestionIdx = ref(0)
const selectedOptionValue = ref(null)
const answerFeedback = ref(null)
const isSubmittingAnswer = ref(false)
const localScore = ref(0)
const localFinished = ref(false)
const questionTimeLeft = ref(15)
let questionStartTimeMs = Date.now()

let syncIntervalId = null
let secondTickerId = null
let isSyncInFlight = false
let hasExplicitlyLeft = false

const isHost = computed(() => Boolean(room.value?.is_host))
const myParticipant = computed(() =>
  participants.value.find((p) => p.is_current_user || p.user_id === authStore.user?.id) || null
)
const readyCount = computed(() => participants.value.filter((p) => p.is_ready || p.is_host).length)

const currentQuestion = computed(() => questions.value[currentQuestionIdx.value] || null)

const hasFinishedMyDeck = computed(() => {
  if (localFinished.value) return true
  if (myParticipant.value?.status === 'finished') return true
  if (questions.value.length > 0 && currentQuestionIdx.value >= questions.value.length) return true
  return false
})

const timerPercent = computed(() => {
  const maxT = Number(room.value?.time_per_question || 15)
  if (maxT <= 0) return 100
  return Math.max(0, Math.min(100, Math.round((questionTimeLeft.value / maxT) * 100)))
})

const statusLabel = computed(() => {
  const st = room.value?.status
  if (st === 'waiting') return '🟢 Đang chờ đấu thủ'
  if (st === 'countdown') return '⏳ Đang đếm ngược'
  if (st === 'playing') return '🔴 Đang thi đấu'
  if (st === 'finished') return '🏁 Đã kết thúc'
  return 'Phòng đóng'
})

const statusBadgeClass = computed(() => {
  const st = room.value?.status
  if (st === 'playing') return 'bg-danger text-white'
  if (st === 'countdown') return 'bg-warning text-dark'
  if (st === 'waiting') return 'bg-success text-white'
  return 'bg-secondary text-white'
})

function calcAccuracy(p) {
  const qTotal = Math.max(1, Number(room.value?.question_count || questions.value.length || 1))
  return Math.min(100, Math.round(((p.correct_count || 0) / qTotal) * 100))
}

function applyServerRoomState(data) {
  if (!data) return
  const prevStatus = room.value?.status
  const prevMsgLen = messages.value.length

  room.value = data
  participants.value = Array.isArray(data.participants) ? data.participants : []
  if (Array.isArray(data.questions) && data.questions.length > 0) {
    questions.value = data.questions
  }
  messages.value = Array.isArray(data.messages) ? data.messages : []

  if (data.status === 'countdown') {
    displayCountdown.value = Math.max(1, Number(data.countdown_seconds_left || 3))
    localFinished.value = false
    currentQuestionIdx.value = 0
    selectedOptionValue.value = null
    answerFeedback.value = null
  }

  // Transitioned into playing (or rematch started)
  if (data.status === 'playing' && prevStatus !== 'playing') {
    localFinished.value = data.my_status === 'finished'
    const serverQIdx = Number(data.my_question_index || 0)
    currentQuestionIdx.value = serverQIdx
    localScore.value = Number(data.my_score || 0)
    resetQuestionClock()
  }

  if (data.status === 'finished' && prevStatus !== 'finished') {
    authStore.fetchMe().catch(() => {})
  }

  if (messages.value.length > prevMsgLen) {
    nextTick(() => {
      if (chatScrollRef.value) {
        chatScrollRef.value.scrollTop = chatScrollRef.value.scrollHeight
      }
    })
  }
}

function resetQuestionClock() {
  selectedOptionValue.value = null
  answerFeedback.value = null
  questionStartTimeMs = Date.now()
  const limit = Number(room.value?.time_per_question || 15)
  questionTimeLeft.value = limit > 0 ? limit : 0
}

async function joinAndInitRoom() {
  if (!authStore.isAuthenticated || !roomCodeParam.value) {
    isInitialLoading.value = false
    return
  }

  isInitialLoading.value = true
  joinError.value = ''
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/join`, {
      room_code: roomCodeParam.value,
      password: passwordInput.value || undefined
    })
    requiresPassword.value = false
    applyServerRoomState(res.data?.data)
    startRealtimeLoops()
  } catch (err) {
    const status = err.response?.status
    const msg = err.response?.data?.message || ''
    if (status === 403 && msg.toLowerCase().includes('mật khẩu')) {
      requiresPassword.value = true
      joinError.value = passwordInput.value ? msg : ''
    } else {
      // Fallback: try syncRoom (e.g. if match already finished and user is viewing standings)
      try {
        const syncRes = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/sync`, {
          auto_join: true,
          password: passwordInput.value || undefined
        })
        if (syncRes.data?.status === 'locked') {
          requiresPassword.value = true
        } else {
          requiresPassword.value = false
          applyServerRoomState(syncRes.data?.data)
          startRealtimeLoops()
        }
      } catch (syncErr) {
        joinError.value = syncErr.response?.data?.message || msg || 'Không thể kết nối vào phòng thi.'
      }
    }
  } finally {
    isInitialLoading.value = false
  }
}

async function submitPasswordJoin() {
  isJoining.value = true
  joinError.value = ''
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/join`, {
      room_code: roomCodeParam.value,
      password: passwordInput.value.trim()
    })
    requiresPassword.value = false
    applyServerRoomState(res.data?.data)
    startRealtimeLoops()
  } catch (err) {
    joinError.value = err.response?.data?.message || 'Mật khẩu không đúng, vui lòng thử lại.'
  } finally {
    isJoining.value = false
  }
}

async function syncHeartbeat() {
  if (isSyncInFlight || hasExplicitlyLeft || !authStore.isAuthenticated || requiresPassword.value) return
  if (!roomCodeParam.value) return
  isSyncInFlight = true
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/sync`, {
      auto_join: room.value?.status === 'waiting',
      password: passwordInput.value || undefined
    })
    if (res.data?.status === 'kicked') {
      stopRealtimeLoops()
      toast.warning('Bạn đã được Chủ phòng mời rời khỏi phòng thi.', 'Đấu trường')
      router.push('/arena')
      return
    }
    if (res.data?.data) {
      applyServerRoomState(res.data.data)
    }
  } catch (err) {
    if (err.response?.status === 403 && err.response?.data?.status === 'kicked') {
      stopRealtimeLoops()
      toast.warning('Bạn đã được Chủ phòng mời rời khỏi phòng thi.', 'Đấu trường')
      router.push('/arena')
    }
  } finally {
    isSyncInFlight = false
  }
}

function startRealtimeLoops() {
  stopRealtimeLoops()
  // 1.5s continuous sync heartbeat
  syncIntervalId = setInterval(() => {
    syncHeartbeat()
  }, 1500)

  // 1s ticker for countdown & per-question clock
  secondTickerId = setInterval(() => {
    if (!room.value) return
    if (room.value.status === 'countdown') {
      if (displayCountdown.value > 0) {
        displayCountdown.value -= 1
      }
      if (displayCountdown.value <= 0) {
        syncHeartbeat()
      }
    } else if (
      room.value.status === 'playing' &&
      !hasFinishedMyDeck.value &&
      answerFeedback.value === null &&
      !isSubmittingAnswer.value &&
      Number(room.value.time_per_question || 0) > 0
    ) {
      if (questionTimeLeft.value > 0) {
        questionTimeLeft.value -= 1
      }
      if (questionTimeLeft.value <= 0) {
        // Time expired on current question -> submit empty answer to advance
        selectOption('__TIMEOUT__')
      }
    }
  }, 1000)
}

function stopRealtimeLoops() {
  if (syncIntervalId) {
    clearInterval(syncIntervalId)
    syncIntervalId = null
  }
  if (secondTickerId) {
    clearInterval(secondTickerId)
    secondTickerId = null
  }
}

async function handleToggleReady() {
  if (isActionBusy.value) return
  isActionBusy.value = true
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/toggle-ready`)
    if (res.data?.data) applyServerRoomState(res.data.data)
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái sẵn sàng.', 'Đấu trường')
  } finally {
    isActionBusy.value = false
  }
}

async function kickParticipant(p) {
  if (!p?.user_id) return
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/kick`, {
      user_id: p.user_id
    })
    if (res.data?.data) applyServerRoomState(res.data.data)
    toast.info(`Đã mời ${p.name} rời phòng.`, 'Quản lý phòng')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể mời người chơi rời phòng.', 'Đấu trường')
  }
}

async function handleStartMatch(rematch = false) {
  if (isActionBusy.value) return
  isActionBusy.value = true
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/start`, {
      rematch
    })
    localFinished.value = false
    currentQuestionIdx.value = 0
    localScore.value = 0
    if (res.data?.data) applyServerRoomState(res.data.data)
  } catch (err) {
    toast.error(err.response?.data?.message || 'Không thể bắt đầu trận đấu.', 'Đấu trường')
  } finally {
    isActionBusy.value = false
  }
}

async function submitChat() {
  const msg = chatInput.value.trim()
  if (!msg) return
  chatInput.value = ''
  try {
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/chat`, {
      message: msg
    })
    if (res.data?.data) applyServerRoomState(res.data.data)
  } catch (_) {
    toast.error('Không gửi được tin nhắn.', 'Chat phòng chờ')
  }
}

function sendQuickChat(chip) {
  chatInput.value = chip
  submitChat()
}

function optionButtonClass(opt) {
  if (!answerFeedback.value) {
    return selectedOptionValue.value === opt ? 'border-teal bg-teal-subtle text-teal' : 'bg-body-tertiary text-dark-emphasis'
  }
  const isRight = String(opt).trim().toLowerCase() === String(answerFeedback.value.correct_answer || '').trim().toLowerCase()
  if (isRight) return 'ox-opt-correct'
  if (selectedOptionValue.value === opt && !answerFeedback.value.is_correct) return 'ox-opt-wrong'
  return 'bg-body-tertiary text-muted opacity-75'
}

async function selectOption(opt) {
  if (!currentQuestion.value || isSubmittingAnswer.value || answerFeedback.value !== null) return
  isSubmittingAnswer.value = true
  selectedOptionValue.value = opt === '__TIMEOUT__' ? '' : opt
  const elapsedMs = Math.max(250, Date.now() - questionStartTimeMs)

  try {
    const qOrder = currentQuestion.value.question_order || currentQuestionIdx.value + 1
    const res = await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/answer`, {
      question_order: qOrder,
      selected_option: opt === '__TIMEOUT__' ? '' : opt,
      time_taken_ms: elapsedMs
    })
    const payload = res.data?.data || {}
    answerFeedback.value = {
      is_correct: Boolean(payload.is_correct),
      correct_answer: payload.correct_answer || '',
      earned_points: Number(payload.earned_points || 0),
      explanation: payload.explanation || ''
    }
    localScore.value = Number(payload.total_score ?? localScore.value)
    if (payload.room_state) {
      room.value = payload.room_state
      participants.value = payload.room_state.participants || participants.value
    }

    setTimeout(() => {
      if (currentQuestionIdx.value + 1 >= questions.value.length) {
        localFinished.value = true
        syncHeartbeat()
      } else {
        currentQuestionIdx.value += 1
        resetQuestionClock()
      }
      isSubmittingAnswer.value = false
    }, 1150)
  } catch (_) {
    isSubmittingAnswer.value = false
    resetQuestionClock()
  }
}

function speakQuestionPrompt(prompt) {
  const cleaned = String(prompt || '').replace(/_{2,}/g, ' blank ')
  audioStore.speak(cleaned, null, 'auto')
}

async function copyRoomCode() {
  const code = room.value?.room_code || roomCodeParam.value
  if (!code) return
  await navigator.clipboard?.writeText(code).catch(() => {})
  toast.success(`Đã sao chép mã phòng: ${code}`, 'Sao chép thành công')
}

async function copyInviteLink() {
  const url = window.location.href
  await navigator.clipboard?.writeText(url).catch(() => {})
  toast.success('Đã sao chép đường dẫn mời bạn bè vào phòng!', 'Link mời thi đấu')
}

function sendBeaconLeave() {
  if (hasExplicitlyLeft || !roomCodeParam.value || !authStore.token) return
  hasExplicitlyLeft = true
  const url = `/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/leave`
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify({ token: authStore.token })], { type: 'application/json' })
      navigator.sendBeacon(url, blob)
      return
    }
  } catch (_) {}
  axios.post(url).catch(() => {})
}

async function leaveRoomAndExit() {
  hasExplicitlyLeft = true
  stopRealtimeLoops()
  if (authStore.isAuthenticated && roomCodeParam.value) {
    await axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/leave`).catch(() => {})
  }
  router.push('/arena')
}

watch(
  () => authStore.isAuthenticated,
  (loggedIn) => {
    if (loggedIn && !room.value) {
      joinAndInitRoom()
    }
  }
)

onMounted(() => {
  window.addEventListener('beforeunload', sendBeaconLeave)
  window.addEventListener('pagehide', sendBeaconLeave)
  joinAndInitRoom()
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', sendBeaconLeave)
  window.removeEventListener('pagehide', sendBeaconLeave)
  stopRealtimeLoops()
  if (!hasExplicitlyLeft && authStore.isAuthenticated && roomCodeParam.value) {
    hasExplicitlyLeft = true
    axios.post(`/api/arena/rooms/${encodeURIComponent(roomCodeParam.value)}/leave`).catch(() => {})
  }
})
</script>

<style scoped>
.arena-room-banner {
  background: linear-gradient(135deg, #022c22 0%, #065f46 58%, #047857 100%);
  border: 1px solid rgba(251, 191, 36, 0.35);
}

.ox-room-code-badge {
  background: rgba(251, 191, 36, 0.2);
  color: #fde68a;
  border: 1px solid rgba(251, 191, 36, 0.55);
  letter-spacing: 0.5px;
}

.ox-cefr-pill {
  background: rgba(110, 231, 183, 0.2);
  color: #a7f3d0;
  border: 1px solid rgba(110, 231, 183, 0.4);
}

.ox-glass-btn {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.28);
}

.ox-glass-btn:hover {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}

.ox-live-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.22);
  display: inline-block;
  animation: oxPulse 1.6s infinite;
}

@keyframes oxPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.18); opacity: 0.72; }
}

.ox-player-self {
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.45) !important;
}

.ox-countdown-card {
  background: radial-gradient(circle at center, #065f46 0%, #022c22 100%);
  border: 2px solid rgba(251, 191, 36, 0.5) !important;
}

.ox-countdown-number {
  font-size: clamp(3.5rem, 9vw, 6rem);
  color: #fde047;
  text-shadow: 0 8px 28px rgba(251, 191, 36, 0.45);
}

.ox-question-box {
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.ox-option-btn:hover:not(:disabled) {
  border-color: #10b981 !important;
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.12);
}

.ox-option-letter {
  width: 30px;
  height: 30px;
  background: rgba(16, 185, 129, 0.16);
  color: #047857;
}

:global([data-bs-theme="dark"]) .ox-option-letter {
  background: rgba(52, 211, 153, 0.2);
  color: #6ee7b7;
}

.ox-opt-correct {
  background: rgba(16, 185, 129, 0.2) !important;
  border-color: #10b981 !important;
  color: #065f46 !important;
}

:global([data-bs-theme="dark"]) .ox-opt-correct {
  color: #a7f3d0 !important;
}

.ox-opt-wrong {
  background: rgba(239, 68, 68, 0.18) !important;
  border-color: #ef4444 !important;
  color: #b91c1c !important;
}

:global([data-bs-theme="dark"]) .ox-opt-wrong {
  color: #fca5a5 !important;
}

.transition-timer {
  transition: width 0.9s linear;
}

.ox-podium-1 {
  background: linear-gradient(155deg, rgba(251, 191, 36, 0.18) 0%, rgba(217, 119, 6, 0.05) 100%);
  border-color: rgba(251, 191, 36, 0.5) !important;
}

.ox-podium-2 {
  background: linear-gradient(155deg, rgba(148, 163, 184, 0.16) 0%, rgba(100, 116, 139, 0.05) 100%);
  border-color: rgba(148, 163, 184, 0.4) !important;
}

.ox-podium-3 {
  background: linear-gradient(155deg, rgba(217, 119, 6, 0.14) 0%, rgba(180, 83, 9, 0.04) 100%);
  border-color: rgba(217, 119, 6, 0.35) !important;
}
</style>
