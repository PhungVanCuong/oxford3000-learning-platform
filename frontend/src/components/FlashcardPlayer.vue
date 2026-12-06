<template>
  <div ref="playerRootRef" class="flashcard-player w-100 mx-auto" :class="compact ? 'my-1 is-compact-player' : 'my-3'" style="max-width: 920px;">
    <!-- 1. Helper Tips Banner (Desktop: Phím tắt đầy đủ; Mobile: Chỉ dẫn chạm ngón tay) -->
    <div class="flashcard-tip-banner alert alert-primary bg-primary-subtle border-primary-subtle text-primary-emphasis d-none d-md-flex align-items-center justify-content-between py-2 px-3 mb-3 rounded-3 shadow-xs fs-7">
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <i class="bi bi-lightbulb-fill text-warning fs-6"></i>
        <span>
          <strong>Phím tắt:</strong>
          <code>Space</code>: Lật thẻ |
          <code>A / ←</code>: Trước |
          <code>D / →</code>: Tiếp |
          <code>Q</code>: Nghe |
          <code>E</code>: Luyện nói |
          <code>S</code>: Đã nhớ |
          <code>W</code>: Cần ôn
        </span>
      </div>
      <div class="badge bg-primary text-white ms-2 fs-7 px-2.5 py-1 rounded-pill flex-shrink-0">
        {{ words.length > 0 ? currentIndex + 1 : 0 }} / {{ words.length }}
      </div>
    </div>

    <!-- Mobile Touch Hint Banner -->
    <div class="d-flex d-md-none align-items-center justify-content-between py-1.5 px-3 mb-2 rounded-3 bg-primary-subtle text-primary-emphasis fs-8 shadow-2xs">
      <div class="d-flex align-items-center gap-1.5">
        <i class="bi bi-hand-index-thumb-fill text-warning"></i>
        <span><strong>Chạm thẻ bất kỳ đâu</strong> để lật xem nghĩa & gõ từ</span>
      </div>
      <div class="badge bg-primary text-white fs-8 px-2 py-0.5 rounded-pill">
        {{ currentIndex + 1 }} / {{ words.length }}
      </div>
    </div>

    <!-- 2. THE 3D CARD SCENE (Hỗ trợ lật thẻ khi bấm gọn vào vùng trống; bôi đen chữ KHÔNG bị lật thẻ) -->
    <div
      class="card-scene perspective-1000 w-100 mb-3 flashcard-3d-box"
      @pointerdown="handlePointerDown"
      @pointerup="handlePointerUp"
      @click="handleCardClick"
      title="Bấm vào vùng trống để lật thẻ 3D (Phím Space) • Bôi đen chữ để Copy hoặc Tra nhanh OxVocab"
    >
      <div
        class="flashcard-3d-inner position-relative w-100 rounded-4 shadow-lg border-0 transform-style-preserve-3d"
        :class="{ 'rotate-y-180': isFlipped }"
      >
        <!-- ================= FRONT FACE (Mặt Trước: Tiếng Anh, Phiên âm IPA, Audio US, Luyện nói AI, Ví dụ) ================= -->
        <div
          class="card-face card-face-front position-absolute top-0 start-0 w-100 h-100 rounded-4 p-4 p-md-5 d-flex flex-column justify-content-between text-white border-0 overflow-hidden"
          style="background: linear-gradient(145deg, #02231d 0%, #04382f 40%, #064e40 100%);"
        >
          <!-- Top Bar: Category / Badge & Status Indicator -->
          <div class="d-flex justify-content-between align-items-center position-relative z-1 flex-wrap gap-2">
            <span class="fs-8 fw-bold letter-spacing-1 text-uppercase text-truncate" style="color: #5eead4; max-width: 260px;">
              {{ currentCategoryLabel }}
            </span>

            <div class="d-flex align-items-center gap-1.5 shrink-0 interactive-zone flex-wrap justify-content-end" @click.stop>
              <button
                type="button"
                @click.stop="copyWord(currentWordText)"
                class="btn btn-xs rounded-pill px-2.5 py-1 fs-9 fw-bold text-white border d-inline-flex align-items-center gap-1"
                style="background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.28) !important;"
                title="Sao chép từ vựng"
              >
                <i class="bi bi-clipboard-check"></i>
                <span class="d-none d-sm-inline">Copy</span>
              </button>
              <button
                type="button"
                @click.stop="openQuickLookup(currentWordText, $event)"
                class="btn btn-xs rounded-pill px-2.5 py-1 fs-9 fw-bold text-dark bg-warning border-0 d-inline-flex align-items-center gap-1 shadow-2xs"
                title="Mở Từ điển tra nhanh OxVocab"
              >
                <i class="bi bi-search-heart-fill"></i>
                <span>Tra nhanh</span>
              </button>
              <span v-if="currentWord?.cefr_level" class="badge px-2.5 py-1 rounded-pill fw-bold fs-9" style="background-color: rgba(94, 234, 212, 0.2); color: #5eead4; border: 1px solid rgba(94, 234, 212, 0.35);">
                {{ currentWord.cefr_level }}
              </span>
              <span 
                class="badge px-3 py-1.5 rounded-pill fw-bold fs-9 shadow-xs"
                :class="isCurrentMastered ? 'bg-success text-white' : 'text-white'"
                :style="!isCurrentMastered ? 'background: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.25);' : ''"
              >
                {{ isCurrentMastered ? '✔ ĐÃ GHI NHỚ' : currentWord?.status === 'learning' ? 'CẦN ÔN' : 'CHƯA HỌC' }}
              </span>
            </div>
          </div>

          <!-- Main Term & Phonetics Body (Scrollable if long, selectable text) -->
          <div class="card-face-body flex-grow-1 overflow-y-auto custom-card-scrollbar py-2 text-center position-relative z-1 d-flex flex-column justify-content-center">
            <h1 class="display-5 display-md-4 fw-black text-white mb-2 tracking-tight card-selectable-text" style="letter-spacing: -0.5px; word-break: break-word;">
              {{ currentWordText }}
            </h1>

            <!-- Phonetics & Pronunciation Audio -->
            <div class="d-flex justify-content-center align-items-center gap-2 flex-wrap mb-2 interactive-zone">
              <span v-if="currentWordPhonetic" class="fs-6 fst-italic card-selectable-text" style="color: #a7f3d0;">
                {{ currentWordPhonetic }}
              </span>
              <span v-if="currentWordPartOfSpeech" class="badge px-3 py-1 rounded-pill text-uppercase fs-8 fw-bold" style="background-color: rgba(94, 234, 212, 0.2); color: #5eead4; border: 1px solid rgba(94, 234, 212, 0.35);">
                {{ currentWordPartOfSpeech }}
              </span>
              <button
                type="button"
                @click.stop="speakCurrent"
                class="btn btn-sm text-white rounded-pill px-3 py-1 fw-bold d-inline-flex align-items-center gap-1.5 shadow-xs border"
                style="background-color: #032b24; border-color: rgba(255,255,255,0.3) !important;"
                title="Nghe phát âm chuẩn US"
              >
                <i class="bi bi-volume-up-fill text-warning"></i>
                <span>NGHE US</span>
              </button>
            </div>

            <!-- English Example Sentence Shown on Front -->
            <div
              v-if="currentWordExampleEn"
              class="interactive-zone p-2.5 p-md-3 rounded-3 text-start my-1.5 shadow-xs"
              style="background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); backdrop-filter: blur(4px);"
              @click.stop
            >
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="badge px-2.5 py-0.5 rounded-pill fs-9 fw-bold text-uppercase" style="background-color: rgba(94, 234, 212, 0.25); color: #5eead4;">
                  CÂU VÍ DỤ SONG NGỮ
                </span>
                <button
                  @click.stop="speech.speak(currentWordExampleEn)"
                  class="btn btn-sm text-white py-0 px-2 rounded-pill fs-8 border border-white-50"
                  style="background-color: rgba(0,0,0,0.3);"
                  title="Nghe câu ví dụ"
                >
                  <i class="bi bi-volume-up-fill text-warning"></i> Nghe câu
                </button>
              </div>
              <p class="fs-6 fw-semibold mb-0 text-white card-selectable-text" v-html="highlightWord(currentWordExampleEn, currentWordText)"></p>
            </div>

            <!-- Speech practice transcript feedback (if user spoke) -->
            <div 
              v-if="speech.transcript.value || speech.isListening.value" 
              class="interactive-zone mt-2 px-3 py-1.5 rounded-pill d-inline-flex align-items-center gap-2 shadow-sm"
              style="background-color: rgba(0, 0, 0, 0.65); border: 1px solid rgba(255, 255, 255, 0.25); backdrop-filter: blur(8px);"
              @click.stop
            >
              <i class="bi" :class="speech.isListening.value ? 'bi-mic-fill text-danger animate-mic-pulse' : 'bi-check-circle-fill text-warning'"></i>
              <span v-if="speech.isListening.value" class="fw-bold fs-8 text-warning">
                Đang lắng nghe phát âm của bạn... Hãy nói to rõ!
              </span>
              <span v-else class="fw-bold fs-8 text-white">
                Bạn đọc: <strong class="text-warning font-monospace">"{{ speech.transcript.value }}"</strong> ({{ speech.pronunciationScore.value }}%
                <span :class="speech.pronunciationFeedback.value === 'excellent' ? 'text-success fw-bold' : speech.pronunciationFeedback.value === 'good' ? 'text-warning fw-bold' : 'text-danger fw-bold'">
                  {{ speech.pronunciationFeedback.value === 'excellent' ? '• Chuẩn xác! 🎉' : speech.pronunciationFeedback.value === 'good' ? '• Tốt 👍' : '• Thử lại' }}
                </span>)
              </span>
            </div>
          </div>

          <!-- Bottom Visual Indicator for Flipping -->
          <div class="d-flex align-items-center justify-content-between pt-2 border-top text-white-50 fs-8 position-relative z-1" style="border-top-color: rgba(255,255,255,0.15) !important;">
            <span><i class="bi bi-arrow-repeat text-warning me-1"></i>Chạm thẻ để lật xem nghĩa tiếng Việt & gõ lại</span>
            <span class="d-none d-md-inline text-muted fs-9">Nhấn <strong>[Space]</strong> để lật nhanh</span>
          </div>

          <!-- Decorative SVG Wave Background -->
          <div class="position-absolute end-0 bottom-0 pointer-events-none" style="width: 240px; height: 180px; opacity: 0.85;">
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
              <path fill="#00b074" d="M47.5,-57.2C59.7,-48.1,66.8,-32.1,68.9,-15.8C71,0.5,68,17.2,59.9,30.8C51.8,44.4,38.6,55,23.6,61.4C8.6,67.8,-8.2,70,-23.7,65.3C-39.2,60.6,-53.4,49,-62.4,34.2C-71.4,19.4,-75.2,1.3,-71.4,-14.8C-67.7,-30.9,-56.3,-45,-42.6,-53.8C-28.9,-62.6,-14.5,-66.1,1.1,-67.4C16.6,-68.7,35.2,-66.3,47.5,-57.2Z" transform="translate(100 100)" />
            </svg>
          </div>
        </div>

        <!-- ================= BACK FACE (Mặt Sau: Nghĩa Tiếng Việt, Cấu Trúc/Mẫu Câu, Ô GÕ LẠI TỪ & NÚT XEM KẾT QUẢ) ================= -->
        <div
          class="card-face card-face-back position-absolute top-0 start-0 w-100 h-100 rounded-4 p-3.5 p-md-5 d-flex flex-column justify-content-between shadow-lg"
        >
          <!-- Top Bar Mặt Sau: Có nhãn, Copy, Tra nhanh & Nút Lật Về Mặt Trước -->
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span class="back-badge-pill badge bg-success-subtle text-success fw-bold fs-8 px-3 py-1.5 rounded-pill border border-success-subtle shadow-2xs">
              MẶT SAU • NGHĨA & BẢN DỊCH
            </span>
            <div class="d-inline-flex align-items-center gap-1.5 interactive-zone" @click.stop>
              <button
                type="button"
                @click.stop="copyWord(currentWordMeaning)"
                class="back-action-ghost btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 fs-9 fw-bold d-inline-flex align-items-center gap-1"
                title="Sao chép nghĩa tiếng Việt"
              >
                <i class="bi bi-clipboard"></i>
                <span class="d-none d-sm-inline">Copy</span>
              </button>
              <button
                type="button"
                @click.stop="openQuickLookup(currentWordText, $event)"
                class="btn btn-sm btn-warning text-dark rounded-pill px-2.5 py-1 fs-9 fw-bold d-inline-flex align-items-center gap-1"
                title="Mở Từ điển tra nhanh OxVocab"
              >
                <i class="bi bi-search-heart-fill"></i>
                <span class="d-none d-sm-inline">Tra nhanh</span>
              </button>
              <button
                type="button"
                @click.stop="toggleFlip"
                class="back-action-ghost interactive-zone btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1.5 shadow-2xs transition-all hover-shadow"
                title="Lật thẻ về mặt trước"
              >
                <i class="bi bi-arrow-return-left"></i>
                <span>Lật về mặt trước</span>
              </button>
            </div>
          </div>

          <!-- Meaning & Vietnamese Translation Section (Scrollable with Compact Input) -->
          <div class="card-face-body flex-grow-1 overflow-y-auto custom-card-scrollbar py-1 text-center d-flex flex-column justify-content-center">
            <div class="back-eyebrow fs-9 mb-0.5 fw-bold text-uppercase letter-spacing-1">Dịch nghĩa tiếng Việt:</div>
            <h2 class="back-meaning-heading fw-bold mb-1 card-selectable-text" style="font-size: clamp(1.3rem, 3.2vw, 2rem); line-height: 1.25; word-break: break-word;">
              {{ currentWordMeaning }}
            </h2>

            <!-- Grammar Pattern / Structure (if present in curriculum data) -->
            <div v-if="currentWord?.pattern" class="back-info-box p-1.5 px-2.5 rounded-3 fs-9 mb-1.5 border text-start interactive-zone shadow-2xs" @click.stop>
              <i class="bi bi-diagram-2 me-1 text-teal"></i>
              <strong>Mẫu câu / Cấu trúc:</strong> <span class="back-info-text font-monospace card-selectable-text">{{ currentWord.pattern }}</span>
            </div>

            <!-- Vietnamese translation / Examples list -->
            <div v-if="currentWord?.example_vi" class="back-info-box p-2 rounded-3 text-start border my-1 interactive-zone shadow-2xs" @click.stop>
              <span class="back-info-badge badge fs-9 mb-0.5 py-0.5 px-2">BẢN DỊCH CÂU VÍ DỤ</span>
              <p class="back-info-text fs-8 mb-0 fst-italic card-selectable-text">
                "{{ currentWord.example_vi }}"
              </p>
            </div>

            <!-- Multiple Curriculum Examples (if split by |) -->
            <div v-if="curriculumExamplesList.length > 0" class="back-info-box p-2 rounded-3 text-start border my-1 interactive-zone shadow-2xs" @click.stop>
              <span class="back-info-badge badge fs-9 mb-0.5 py-0.5 px-2">CÂU VÍ DỤ THỰC TẾ ({{ curriculumExamplesList.length }})</span>
              <ul class="list-unstyled mb-0 fs-9">
                <li v-for="(ex, exIdx) in curriculumExamplesList" :key="exIdx" class="back-info-text mb-0.5 card-selectable-text">
                  • <em>{{ ex }}</em>
                </li>
              </ul>
            </div>

            <!-- ================= COMPACT TYPING INPUT (ACTIVE RECALL: 38px - 42px) ================= -->
            <div
              v-if="showTypingInput"
              class="interactive-zone no-flip compact-recall-wrapper mt-2 mb-1 text-start position-relative z-3"
              @click.stop
            >
              <!-- Slim Pill Input Container -->
              <div
                class="compact-recall-bar d-flex align-items-center gap-1.5 px-2 py-1 rounded-pill border shadow-xs transition-all"
                :class="{
                  'is-correct': isSpellCorrect === true,
                  'is-wrong': isSpellCorrect === false
                }"
              >
                <i class="bi bi-pencil-fill text-teal fs-8 ms-1"></i>
                <input
                  ref="recallInputRef"
                  type="text"
                  v-model="typedRecallWord"
                  @input="checkSpellRecall"
                  @keyup.enter.stop="submitSpellRecall"
                  @keydown.space.stop
                  @keydown.stop
                  @click.stop
                  class="compact-recall-input form-control form-control-sm border-0 bg-transparent p-0 fs-8 flex-grow-1"
                  placeholder="Gõ lại từ tiếng Anh..."
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="off"
                  spellcheck="false"
                />
                <button
                  type="button"
                  @click.stop="submitSpellRecall"
                  class="btn btn-xs btn-teal text-white rounded-pill px-2.5 py-1 fw-bold flex-shrink-0 shadow-2xs d-inline-flex align-items-center gap-1"
                  style="font-size: 11px; height: 28px;"
                  title="Kiểm tra chính tả"
                >
                  <i class="bi bi-check2"></i>
                  <span>Kiểm tra</span>
                </button>
                <button
                  type="button"
                  @click.stop="revealResultNow"
                  class="btn-reveal-answer btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fw-bold flex-shrink-0 shadow-2xs d-inline-flex align-items-center gap-1 hover-bg-teal"
                  style="font-size: 11px; height: 28px;"
                  title="Xem đáp án ngay không bị lật thẻ"
                >
                  <i class="bi bi-eye-fill"></i>
                  <span class="d-none d-sm-inline">Xem kết quả</span>
                </button>
              </div>

              <!-- Compact Feedback Badges (Slim & Non-disruptive) -->
              <div v-if="isSpellCorrect === true" class="mt-1 d-inline-flex align-items-center gap-1 text-success fs-9 fw-bold px-2 py-0.5 rounded-pill bg-success-subtle border border-success-subtle">
                <i class="bi bi-check-circle-fill"></i>
                <span>Chính xác! Đáp án: <strong class="font-monospace">{{ currentWordText }}</strong></span>
              </div>

              <div v-else-if="isSpellCorrect === false" class="mt-1 d-inline-flex align-items-center gap-1 text-danger fs-9 fw-semibold px-2 py-0.5 rounded-pill bg-danger-subtle border border-danger-subtle">
                <i class="bi bi-x-circle-fill"></i>
                <span>Chưa đúng! Thử lại hoặc bấm "Xem kết quả".</span>
              </div>

              <!-- Answer Reveal Banner (When 'Xem kết quả' is pressed) -->
              <div v-if="showAnswer" class="back-answer-pill mt-1 d-inline-flex align-items-center gap-1.5 px-2.5 py-1 rounded-pill bg-teal-subtle text-teal border border-teal shadow-2xs">
                <span class="badge bg-teal text-white rounded-pill px-1.5 py-0.5" style="font-size: 8px;">ĐÁP ÁN</span>
                <strong class="font-monospace fs-8">{{ currentWordText }}</strong>
                <span v-if="currentWordPhonetic" class="back-eyebrow font-monospace" style="font-size: 10px;">({{ currentWordPhonetic }})</span>
                <button
                  type="button"
                  @click.stop="speakCurrent"
                  class="btn btn-xs btn-teal text-white rounded-pill p-0 px-1.5 ms-1"
                  style="font-size: 10px; height: 22px;"
                  title="Phát âm"
                >
                  <i class="bi bi-volume-up-fill"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Bottom hint to flip back: Click anywhere on whitespace to flip -->
          <div class="back-footer-hint text-center pt-2 border-top fs-8">
            <i class="bi bi-arrow-repeat me-1"></i>Chạm vào bất kỳ vùng trống nào của thẻ để lật lại mặt trước
          </div>
        </div>
      </div>
    </div>

    <!-- 3. MOBILE-ONLY 2-ROW CONTROL KEYPAD (Thiết kế công thái học vừa khít 100% màn hình điện thoại) -->
    <div class="d-flex d-md-none flex-column gap-1.5 w-100">
      <!-- Row 1: Điều hướng trước / lật thẻ / tiếp theo -->
      <div class="d-flex align-items-center gap-1.5 w-100">
        <button
          @click="prevCard"
          :disabled="currentIndex === 0"
          class="btn btn-outline-secondary btn-sm flex-fill py-2 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 border"
        >
          <i class="bi bi-chevron-left"></i>
          <span>Trước</span>
        </button>

        <button
          @click="toggleFlip"
          class="btn btn-teal btn-sm flex-fill py-2 rounded-3 shadow-2xs text-white d-flex align-items-center justify-content-center gap-1.5 fs-8 fw-bold"
          style="flex: 1.8;"
        >
          <i class="bi bi-arrow-repeat fs-7"></i>
          <span>Lật thẻ</span>
        </button>

        <button
          @click="nextCard"
          :disabled="currentIndex === words.length - 1"
          class="btn btn-outline-secondary btn-sm flex-fill py-2 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 border"
        >
          <span>Tiếp</span>
          <i class="bi bi-chevron-right"></i>
        </button>
      </div>

      <!-- Row 2: Nghe, Nói Micro, Thuộc từ, Cần ôn -->
      <div class="d-flex align-items-center gap-1.5 w-100">
        <button
          @click="speakCurrent"
          class="btn btn-outline-primary btn-sm flex-fill py-1.5 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 fw-bold border"
          title="Nghe phát âm chuẩn US"
        >
          <i class="bi bi-volume-up-fill"></i>
          <span>Nghe</span>
        </button>

        <button
          @click="recordCurrent"
          class="btn btn-sm flex-fill py-1.5 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 fw-bold border"
          :class="speech.isListening.value ? 'btn-danger animate-mic-pulse text-white' : 'btn-outline-info'"
          title="Luyện nói Micro"
        >
          <i class="bi" :class="speech.isListening.value ? 'bi-record-fill' : 'bi-mic-fill'"></i>
          <span>{{ speech.isListening.value ? 'Đang nghe...' : 'Nói' }}</span>
        </button>

        <button
          @click="markCurrentMastered"
          class="btn btn-outline-success btn-sm flex-fill py-1.5 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 fw-bold border"
          title="Đánh dấu đã nhớ từ này"
        >
          <i class="bi bi-check-circle-fill"></i>
          <span>Đã nhớ</span>
        </button>

        <button
          @click="markCurrentLearning"
          class="btn btn-outline-warning btn-sm flex-fill py-1.5 rounded-3 shadow-2xs d-flex align-items-center justify-content-center gap-1 fs-8 fw-bold border"
          title="Cần ôn lại từ này"
        >
          <i class="bi bi-arrow-clockwise"></i>
          <span>Cần ôn</span>
        </button>
      </div>
    </div>

    <!-- Inline Completion Notice when finishing the last card (never resets to card 1!) -->
    <div
      v-if="deckCompletedNotice && words.length > 0"
      class="flashcard-complete-banner d-flex align-items-center justify-content-between flex-wrap gap-2 px-3 py-2 mb-2.5 rounded-3 border shadow-2xs fs-8"
    >
      <div class="d-flex align-items-center gap-2">
        <i class="bi bi-trophy-fill text-warning fs-6"></i>
        <span>
          <strong>Hoàn thành lượt thẻ 3D!</strong>
          Đã ghi nhớ <strong class="text-success">{{ masteredDeckCount }} / {{ words.length }}</strong> thẻ trong bộ này.
        </span>
      </div>
      <button
        type="button"
        @click="restartDeck"
        class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-1 fw-bold fs-9"
      >
        <i class="bi bi-arrow-counterclockwise me-1"></i> Học lại từ thẻ 1
      </button>
    </div>

    <!-- 4. DESKTOP-ONLY SINGLE-ROW CONTROL BAR (>= 768px, chuẩn phím tắt WASD + Q/E + Space) -->
    <div class="d-none d-md-flex align-items-center justify-content-center gap-1.5 flex-nowrap py-1 w-100 flashcard-controls-row">
      <!-- [← / A] Prev -->
      <button
        type="button"
        @click="prevCard"
        :disabled="currentIndex === 0"
        class="btn btn-outline-secondary btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 border"
        title="Lùi thẻ (Phím A hoặc ←)"
      >
        <i class="bi bi-chevron-left"></i>
        <span>[A] Trước</span>
      </button>

      <!-- [Space] Flip -->
      <button
        type="button"
        @click="toggleFlip"
        class="btn btn-teal btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 fw-bold text-white border"
        title="Lật thẻ (Phím Space)"
      >
        <i class="bi bi-arrow-repeat"></i>
        <span>[Space] Lật thẻ</span>
      </button>

      <!-- [Q] Listen -->
      <button
        type="button"
        @click="speakCurrent"
        class="btn btn-primary btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 fw-bold border"
        title="Nghe phát âm chuẩn US (Phím Q)"
      >
        <i class="bi bi-volume-up-fill"></i>
        <span>[Q] Nghe US</span>
      </button>

      <!-- [E] Speak -->
      <button
        type="button"
        @click="recordCurrent"
        class="btn btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 fw-bold border"
        :class="speech.isListening.value ? 'btn-danger animate-mic-pulse text-white' : 'btn-info text-white'"
        title="Luyện nói Micro (Phím E)"
      >
        <i class="bi" :class="speech.isListening.value ? 'bi-record-fill' : 'bi-mic-fill'"></i>
        <span>[E] {{ speech.isListening.value ? 'Đang nghe...' : 'Luyện nói' }}</span>
      </button>

      <!-- [S] Mastered -->
      <button
        type="button"
        @click="markCurrentMastered"
        class="btn btn-success btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 fw-bold border"
        title="Đã nhớ từ này (Phím S)"
      >
        <i class="bi bi-check-circle-fill"></i>
        <span>[S] Đã nhớ</span>
      </button>

      <!-- [W] Need Review -->
      <button
        type="button"
        @click="markCurrentLearning"
        class="btn btn-warning btn-sm text-dark px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 fw-bold border"
        title="Cần ôn lại từ này (Phím W)"
      >
        <i class="bi bi-arrow-clockwise"></i>
        <span>[W] Cần ôn</span>
      </button>

      <!-- [→ / D] Next -->
      <button
        type="button"
        @click="nextCard"
        :disabled="currentIndex >= words.length - 1"
        class="btn btn-outline-secondary btn-sm px-2.5 py-1.5 rounded-3 shadow-sm d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 fs-8 border"
        title="Tiếp thẻ (Phím D hoặc →)"
      >
        <span>[D] Tiếp</span>
        <i class="bi bi-chevron-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useSpeech } from '@/composables/useSpeech'
import { useAuthStore } from '@/stores/authStore'
import { useReviewStore } from '@/stores/reviewStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useToast } from '@/composables/useToast'

const props = defineProps({
  words: {
    type: Array,
    required: true,
    default: () => [],
  },
  deckKey: {
    type: [String, Number],
    default: '',
  },
  initialIndex: {
    type: Number,
    default: 0,
  },
  categoryTitle: {
    type: String,
    default: '',
  },
  showTypingInput: {
    type: Boolean,
    default: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  allowGuestStatus: {
    type: Boolean,
    default: false,
  },
  autoAdvanceOnStatus: {
    type: Boolean,
    default: true,
  }
})

const emit = defineEmits(['status-updated', 'index-changed', 'deck-completed'])

const route = useRoute()
const speech = useSpeech()
const authStore = useAuthStore()
const historyStore = useHistoryStore()
const toast = useToast()
const playerRootRef = ref(null)

const currentIndex = ref(props.initialIndex || 0)
const isFlipped = ref(false)
const deckCompletedNotice = ref(false)
const recallInputRef = ref(null)

// Anti-double-trigger guard per cardId (150ms lock for same-card bounce while keeping rapid consecutive cards instant!)
let lastStatusActionAt = 0
let lastStatusCardKey = null

// Active recall spelling states
const typedRecallWord = ref('')
const showAnswer = ref(false)
const isSpellCorrect = ref(null) // null | true | false

// Stable deck identity signature — NEVER changes when only a card's status mutates!
const deckIdentity = computed(() => {
  if (props.deckKey !== '' && props.deckKey !== null && props.deckKey !== undefined) {
    return `key:${props.deckKey}`
  }
  const list = props.words || []
  return `ids:${list.map((w, i) => w?.id ?? w?.word ?? w?.term ?? i).join('|')}`
})

const masteredDeckCount = computed(() => {
  return (props.words || []).filter(
    w => w?.status === 'mastered' || w?.is_remembered === true || w?.mastered === true
  ).length
})

const currentWord = computed(() => {
  if (!props.words || props.words.length === 0) return null
  return props.words[currentIndex.value] || null
})

// Unified word fields extractor supporting all variations across the app
const currentWordText = computed(() => {
  if (!currentWord.value) return ''
  return currentWord.value.word || currentWord.value.term || currentWord.value.phrase || ''
})

const currentWordPhonetic = computed(() => {
  if (!currentWord.value) return ''
  return currentWord.value.phonetic_us || currentWord.value.phonetic || currentWord.value.ipa || ''
})

const currentWordPartOfSpeech = computed(() => {
  if (!currentWord.value) return ''
  return currentWord.value.part_of_speech || currentWord.value.pos || currentWord.value.type || ''
})

const currentWordMeaning = computed(() => {
  if (!currentWord.value) return ''
  return currentWord.value.meaning_vi || currentWord.value.definition || currentWord.value.meaning || ''
})

const currentWordExampleEn = computed(() => {
  if (!currentWord.value) return ''
  if (currentWord.value.example_en) return currentWord.value.example_en
  if (currentWord.value.example) return currentWord.value.example
  if (currentWord.value.examples) {
    return Array.isArray(currentWord.value.examples) ? currentWord.value.examples[0] : currentWord.value.examples.split('|')[0]
  }
  return ''
})

const curriculumExamplesList = computed(() => {
  if (!currentWord.value || !currentWord.value.examples) return []
  if (Array.isArray(currentWord.value.examples)) return currentWord.value.examples
  const parts = currentWord.value.examples.split('|').map(s => s.trim()).filter(Boolean)
  return parts.length > 1 ? parts : []
})

const currentCategoryLabel = computed(() => {
  if (props.categoryTitle) return props.categoryTitle
  if (currentWord.value?.category_label) return currentWord.value.category_label
  if (currentWord.value?.topic_title) return `CHỦ ĐỀ • ${currentWord.value.topic_title.toUpperCase()}`
  return 'COLLOCATION • IELTS & OXFORD 3000™'
})

const isCurrentMastered = computed(() => {
  return (
    currentWord.value?.status === 'mastered' ||
    currentWord.value?.is_remembered === true ||
    currentWord.value?.mastered === true
  )
})

let historySyncTimer = null
const recordFlashcardSessionHistory = () => {
  if (historySyncTimer) clearTimeout(historySyncTimer)
  historySyncTimer = setTimeout(() => {
    const total = props.words?.length || 1
    const masteredCount = (props.words || []).filter(
      w => w?.status === 'mastered' || w?.is_remembered === true || w?.mastered === true
    ).length
    const studiedCount = Math.max(masteredCount, Math.min(total, currentIndex.value + 1))
    const pct = total > 0 ? Math.round((studiedCount / total) * 100) : 0
    const currentPath = route?.fullPath || '/daily'
    const refKey = `flashcard:${route?.path || '/daily'}:${(props.categoryTitle || 'deck').slice(0, 40)}`

    historyStore.logActivity({
      activity_type: 'flashcard',
      reference_id: refKey,
      upsert_by_ref: true,
      title: props.categoryTitle || currentCategoryLabel.value || 'Học Thẻ 3D Flashcard',
      category: 'Thẻ 3D',
      route_path: currentPath,
      score: masteredCount,
      total_items: total,
      accuracy_percent: total > 0 ? Math.round((masteredCount / total) * 100) : pct,
      progress_percent: pct,
      xp_earned: masteredCount * 5,
      status: masteredCount >= total && total > 0 ? 'completed' : 'in_progress',
      status_note: `Đã thuộc ${masteredCount}/${total} thẻ 3D • Đang xem thẻ ${currentIndex.value + 1}/${total}`
    })
  }, 600)
}

const resetRecallState = () => {
  typedRecallWord.value = ''
  showAnswer.value = false
  isSpellCorrect.value = null
}

const toggleFlip = () => {
  isFlipped.value = !isFlipped.value
  if (!isFlipped.value) {
    resetRecallState()
  }
}

let pointerDownPos = null
let suppressNextCardFlip = false

const handlePointerDown = (e) => {
  pointerDownPos = { x: e.clientX ?? 0, y: e.clientY ?? 0 }
  suppressNextCardFlip = false
}

const handlePointerUp = (e) => {
  if (pointerDownPos) {
    const dx = Math.abs((e.clientX ?? 0) - pointerDownPos.x)
    const dy = Math.abs((e.clientY ?? 0) - pointerDownPos.y)
    if (dx > 5 || dy > 5) {
      suppressNextCardFlip = true
    }
  }
  const sel = window.getSelection()?.toString()?.trim()
  if (sel && sel.length > 0) {
    suppressNextCardFlip = true
  }
}

const copyWord = async (text) => {
  const val = String(text || '').trim()
  if (!val) return
  try {
    await navigator.clipboard.writeText(val)
    toast.success(`Đã sao chép "${val}"`, 'Sao chép thành công')
  } catch {
    toast.info(val, 'Nội dung từ vựng')
  }
}

const openQuickLookup = (text, event) => {
  const val = String(text || '').trim()
  if (!val) return
  const rect = event?.currentTarget?.getBoundingClientRect?.()
  window.dispatchEvent(new CustomEvent('open-quick-lookup', {
    detail: {
      word: val,
      wordObj: currentWord.value,
      rect: rect ? { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right } : null
    }
  }))
}

// Handler ensuring clicking any non-interactive empty part of the card flips it smoothly
// while dragging/selecting text NEVER triggers a flip.
const handleCardClick = (e) => {
  if (suppressNextCardFlip) {
    suppressNextCardFlip = false
    return
  }
  const activeSelection = window.getSelection()?.toString()?.trim()
  if (activeSelection && activeSelection.length > 0) {
    return
  }
  const interactiveEl = e.target.closest('input, button, textarea, select, a, .interactive-zone, .no-flip')
  if (interactiveEl) {
    return
  }
  toggleFlip()
}

const clean = (s) => (s || '').toLowerCase().trim().replace(/[.,?!:;"'_\-()\/\\\[\]]/g, '')

const isWordMatching = (input, target) => {
  if (!input || !target) return false
  const normInput = clean(input)
  const normTarget = clean(target)
  if (normInput === normTarget) return true
  // Allow variants separated by comma or slash e.g. "a, an" or "travel/trip"
  const parts = target.split(/[,/|]/).map(clean).filter(Boolean)
  if (parts.includes(normInput)) return true
  return false
}

const checkSpellRecall = () => {
  const target = currentWordText.value
  if (!target || !typedRecallWord.value) {
    isSpellCorrect.value = null
    return
  }
  if (isWordMatching(typedRecallWord.value, target)) {
    isSpellCorrect.value = true
  } else {
    isSpellCorrect.value = null
  }
}

const submitSpellRecall = (e) => {
  if (e) {
    e.stopPropagation()
    e.preventDefault()
  }
  const target = currentWordText.value
  if (!target) return
  if (isWordMatching(typedRecallWord.value, target)) {
    isSpellCorrect.value = true
    speech.speak(target)
    toast.success(`Chính xác: "${target}" (+10 XP)`, 'Phản xạ chuẩn xác')
  } else {
    isSpellCorrect.value = false
    toast.error(`Chưa đúng: "${typedRecallWord.value || '(để trống)'}". Thử lại hoặc bấm "Xem kết quả".`, 'Kiểm tra lại')
  }
}

// BẤM XEM KẾT QUẢ: Hiển thị ngay kết quả, điền từ chuẩn xác vào ô mà TUYỆT ĐỐI KHÔNG BỊ LẬT THẺ, KHÔNG CẦN NHẬP TRƯỚC
const revealResultNow = (e) => {
  if (e) {
    e.stopPropagation()
    e.preventDefault()
  }
  const target = currentWordText.value
  if (target) {
    typedRecallWord.value = target
    showAnswer.value = true
    isSpellCorrect.value = true
    speech.speak(target)
    toast.info(`Đáp án đúng là: "${target}"`, 'Kết quả từ vựng')
  }
}

const nextCard = () => {
  if (currentIndex.value < props.words.length - 1) {
    currentIndex.value++
    isFlipped.value = false
    deckCompletedNotice.value = false
    resetRecallState()
    emit('index-changed', currentIndex.value)
  }
}

const prevCard = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
    isFlipped.value = false
    deckCompletedNotice.value = false
    resetRecallState()
    emit('index-changed', currentIndex.value)
  }
}

const restartDeck = () => {
  currentIndex.value = 0
  isFlipped.value = false
  deckCompletedNotice.value = false
  resetRecallState()
  emit('index-changed', 0)
}

const speakCurrent = () => {
  const text = currentWordText.value
  if (text) {
    speech.speak(text)
  }
}

const recordCurrent = () => {
  const text = currentWordText.value
  if (text) {
    if (speech.isListening.value) {
      speech.stopListening()
      return
    }
    speech.startListening(text, 'player_' + (currentWord.value?.id || text))
  }
}

const canTriggerStatusAction = (cardKey) => {
  const now = Date.now()
  if (lastStatusCardKey === cardKey && now - lastStatusActionAt < 150) {
    return false
  }
  lastStatusCardKey = cardKey
  lastStatusActionAt = now
  return true
}

const markCurrentMastered = () => {
  if (!authStore.isAuthenticated && !props.allowGuestStatus) {
    authStore.promptLogin('Vui lòng đăng nhập để lưu tiến độ "Đã nhớ" vào tài khoản của bạn.')
    return
  }
  const targetCard = currentWord.value
  if (!targetCard) return

  const cardKey = targetCard.id ?? `${currentIndex.value}:${currentWordText.value}`
  if (!canTriggerStatusAction(cardKey)) return

  const wordText = currentWordText.value || 'từ vựng'
  const wasAlreadyMastered = isCurrentMastered.value
  const isLastCard = currentIndex.value >= props.words.length - 1

  // 1. Optimistic local state update on exact card
  targetCard.status = 'mastered'
  if ('is_remembered' in targetCard) {
    targetCard.is_remembered = true
  }
  if ('mastered' in targetCard) {
    targetCard.mastered = true
  }

  // 2. Advance IMMEDIATELY (never wait for API, never reset to index 0!)
  if (props.autoAdvanceOnStatus) {
    if (!isLastCard) {
      currentIndex.value = currentIndex.value + 1
      isFlipped.value = false
      deckCompletedNotice.value = false
      resetRecallState()
      emit('index-changed', currentIndex.value)
    } else {
      isFlipped.value = false
      deckCompletedNotice.value = true
      resetRecallState()
      emit('deck-completed', { total: props.words.length, mastered: masteredDeckCount.value })
    }
  }

  toast.mastered(`Tuyệt vời! Đã thuộc: "${wordText}"`, wasAlreadyMastered ? 'Đã ghi nhớ' : 'Đã nhớ (+5 XP)')
  emit('status-updated', { wordId: targetCard.id, status: 'mastered', word: targetCard })
  recordFlashcardSessionHistory()
}

const markCurrentLearning = () => {
  if (!authStore.isAuthenticated && !props.allowGuestStatus) {
    authStore.promptLogin('Vui lòng đăng nhập để lưu tiến độ "Cần ôn" vào tài khoản của bạn.')
    return
  }
  const targetCard = currentWord.value
  if (!targetCard) return

  const cardKey = targetCard.id ?? `${currentIndex.value}:${currentWordText.value}`
  if (!canTriggerStatusAction(cardKey)) return

  const wordText = currentWordText.value || 'từ vựng'
  const isLastCard = currentIndex.value >= props.words.length - 1

  // 1. Optimistic local state update on exact card
  targetCard.status = 'learning'
  if ('is_remembered' in targetCard) {
    targetCard.is_remembered = false
  }
  if ('mastered' in targetCard) {
    targetCard.mastered = false
  }

  // 2. Advance IMMEDIATELY (never wait for API, never reset to index 0!)
  if (props.autoAdvanceOnStatus) {
    if (!isLastCard) {
      currentIndex.value = currentIndex.value + 1
      isFlipped.value = false
      deckCompletedNotice.value = false
      resetRecallState()
      emit('index-changed', currentIndex.value)
    } else {
      isFlipped.value = false
      deckCompletedNotice.value = true
      resetRecallState()
      emit('deck-completed', { total: props.words.length, mastered: masteredDeckCount.value })
    }
  }

  try {
    const reviewStore = useReviewStore()
    reviewStore.addWordToReview(targetCard)
  } catch (e) {
    console.warn('Failed to sync to reviewStore:', e)
  }

  toast.review(`Đã đưa "${wordText}" vào danh sách cần ôn tập.`, 'Cần ôn tập')
  emit('status-updated', { wordId: targetCard.id, status: 'learning', word: targetCard })
  recordFlashcardSessionHistory()
}

const highlightWord = (sentence, word) => {
  if (!sentence || !word) return sentence || ''
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escaped})`, 'gi')
  return sentence.replace(regex, '<span class="text-decoration-underline fw-bold text-success">$1</span>')
}

// Global Keyboard Shortcuts (Uses event.code so Vietnamese Telex/VNI never breaks WASD/QE!)
const handleKeyDown = (e) => {
  // Never intercept browser/OS modifier shortcuts (Ctrl+C, Ctrl+A, Alt+..., Meta+...) or IME composition
  if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return

  const target = e.target
  const tag = (target?.tagName || '').toLowerCase()
  // When focus is inside an input, textarea, select, or contenteditable, NEVER trigger shortcuts!
  if (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target?.isContentEditable ||
    target?.closest?.('[contenteditable="true"]')
  ) {
    return
  }

  // Ignore when any modal or Quick Lookup popup is open above this player
  const openModal = document.querySelector('.modal.show, .base-modal-backdrop, .ox-quick-dict-backdrop')
  if (openModal && (!playerRootRef.value || !openModal.contains(playerRootRef.value))) return

  switch (e.code) {
    case 'Space':
      if (e.repeat) return
      e.preventDefault()
      toggleFlip()
      break
    case 'KeyA':
    case 'ArrowLeft':
      e.preventDefault()
      prevCard()
      break
    case 'KeyD':
    case 'ArrowRight':
      e.preventDefault()
      nextCard()
      break
    case 'KeyQ':
      if (e.repeat) return
      e.preventDefault()
      speakCurrent()
      break
    case 'KeyE':
      if (e.repeat) return
      e.preventDefault()
      recordCurrent()
      break
    case 'KeyS':
      if (e.repeat) return
      e.preventDefault()
      markCurrentMastered()
      break
    case 'KeyW':
      if (e.repeat) return
      e.preventDefault()
      markCurrentLearning()
      break
  }
}

// CRITICAL FIX: ONLY reset currentIndex when the actual deck identity changes (topic/stage/lesson switch),
// NEVER when props.words gets a new array reference after a status mutation!
watch(deckIdentity, (newSig, oldSig) => {
  if (newSig !== oldSig) {
    const maxIdx = Math.max(0, (props.words?.length || 1) - 1)
    currentIndex.value = Math.min(Math.max(0, props.initialIndex || 0), maxIdx)
    isFlipped.value = false
    deckCompletedNotice.value = false
    resetRecallState()
  }
})

// Safe clamp only if array shrinks below currentIndex (never jumps back to 0!)
watch(() => props.words?.length || 0, (newLen) => {
  if (newLen > 0 && currentIndex.value >= newLen) {
    currentIndex.value = newLen - 1
  }
})

watch(() => props.initialIndex, (newIdx) => {
  if (newIdx !== undefined && newIdx !== currentIndex.value && newIdx >= 0 && newIdx < (props.words?.length || 0)) {
    currentIndex.value = newIdx
    isFlipped.value = false
    deckCompletedNotice.value = false
    resetRecallState()
  }
})

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  if (historySyncTimer) clearTimeout(historySyncTimer)
  speech.stopSpeech()
  speech.stopListening()
})
</script>

<style scoped>
/* 3D SCENE & PERSPECTIVE (Safari iOS / Chrome / Android Zero-Flicker GPU Standard) */
.perspective-1000 {
  perspective: 1400px;
  -webkit-perspective: 1400px;
}

.card-scene {
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.flashcard-3d-box {
  min-height: 430px;
  position: relative;
}

.is-compact-player .flashcard-3d-box,
.is-compact-player .flashcard-3d-inner {
  min-height: 390px;
}

.flashcard-3d-inner {
  min-height: 430px;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
  transition: transform 0.52s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease;
  will-change: transform;
  border-radius: 1.25rem;
}

/* DESKTOP HOVER GLOW & ELEVATION EFFECT (Báo hiệu trực quan khi rê chuột vào) */
@media (hover: hover) and (pointer: fine) {
  .card-scene:hover .flashcard-3d-inner:not(.rotate-y-180) {
    transform: translateY(-5px);
    box-shadow: 0 20px 45px -8px rgba(0, 176, 116, 0.42), 0 0 0 2px rgba(94, 234, 212, 0.6) !important;
  }
  .card-scene:hover .flashcard-3d-inner.rotate-y-180 {
    transform: translateY(-5px) rotateY(180deg);
    box-shadow: 0 20px 45px -8px rgba(16, 185, 129, 0.35), 0 0 0 2px rgba(16, 185, 129, 0.45) !important;
  }
}

/* MOBILE TAP FEEDBACK (Không trễ 300ms) */
.card-scene:active .flashcard-3d-inner:not(.rotate-y-180) {
  transform: scale(0.992);
}
.card-scene:active .flashcard-3d-inner.rotate-y-180 {
  transform: scale(0.992) rotateY(180deg);
}

/* CARD FACES WITH SAFE HARDWARE ACCELERATION & ANTI-Z-FIGHTING */
.card-face {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: 1.25rem;
  overflow: hidden;
}

.card-face-front {
  transform: rotateY(0deg) translateZ(1px);
  -webkit-transform: rotateY(0deg) translateZ(1px);
  z-index: 2;
}

.card-face-back {
  background: linear-gradient(155deg, #F3F9F6 0%, #E8F3EE 100%);
  color: #0F2A24;
  border: 1px solid #CFE4DC;
  box-shadow: 0 16px 36px -10px rgba(6, 78, 64, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.7);
  transform: rotateY(180deg) translateZ(1px);
  -webkit-transform: rotateY(180deg) translateZ(1px);
  z-index: 1;
}

.back-eyebrow {
  color: #52736B;
}

.back-meaning-heading {
  color: #047857;
}

.back-info-box {
  background: rgba(255, 255, 255, 0.72);
  border-color: #CFE4DC !important;
  color: #1E3A34;
}

.back-info-badge {
  background-color: #476A61;
  color: #FFFFFF;
}

.back-info-text {
  color: #13352D;
}

.back-footer-hint {
  color: #52736B;
  border-top-color: #CFE4DC !important;
}

.flashcard-complete-banner {
  background: linear-gradient(135deg, #ECFDF5 0%, #F0FDF9 100%);
  border-color: #A7F3D0 !important;
  color: #064E3B;
}

.btn-reveal-answer {
  background: #F4FBF8;
  color: #047857;
  border-color: #99D6C0;
}

.rotate-y-180 {
  transform: rotateY(180deg);
  -webkit-transform: rotateY(180deg);
}

/* ISOLATED INTERACTIVE ZONES & INPUT */
.interactive-zone,
.interactive-zone * {
  cursor: default;
}
.interactive-zone input {
  cursor: text !important;
}
.interactive-zone button,
.interactive-zone a {
  cursor: pointer !important;
}

.spell-recall-input {
  font-size: 16px !important; /* Critical for iOS Safari auto-zoom prevention */
  cursor: text !important;
  pointer-events: auto !important;
}

.hover-bg-teal:hover {
  background-color: #00b074 !important;
  color: #ffffff !important;
  border-color: #00b074 !important;
}
.hover-bg-teal:hover i {
  color: #ffffff !important;
}

/* CARD FACE BODY (SMART SCROLLABLE INNER CONTAINER) */
.card-selectable-text,
.card-face-back .card-selectable-text,
.card-face-front .card-selectable-text,
.card-face-body p,
.card-face-body h1,
.card-face-body h2,
.card-face-body li {
  user-select: text !important;
  -webkit-user-select: text !important;
  cursor: text;
}

.card-face-body {
  max-height: calc(100% - 70px);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-right: 4px;
}

.custom-card-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 176, 116, 0.3) transparent;
}
.custom-card-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-card-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-card-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 176, 116, 0.3);
  border-radius: 4px;
}
.custom-card-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 176, 116, 0.6);
}

/* COMPACT RECALL BAR (38px - 42px) */
.compact-recall-bar {
  min-height: 38px;
  max-height: 44px;
  background: #FAFDFB;
  border-color: #B8DDD0 !important;
  box-shadow: 0 2px 8px rgba(6, 78, 64, 0.06);
  transition: all 0.2s ease;
}
.compact-recall-bar.is-correct {
  border-color: #10B981 !important;
  background: #ECFDF5;
}
.compact-recall-bar.is-wrong {
  border-color: #EF4444 !important;
  background: #FEF2F2;
}
.compact-recall-bar:focus-within {
  border-color: #00b074 !important;
  box-shadow: 0 0 0 3px rgba(0, 176, 116, 0.22) !important;
}

.compact-recall-input {
  font-size: 15px !important;
  color: #0F2A24;
  outline: none !important;
  box-shadow: none !important;
}
.compact-recall-input::placeholder {
  color: #6B8B82;
  font-size: 13px;
}

@media (max-width: 767.98px) {
  .flashcard-3d-box,
  .flashcard-3d-inner,
  .card-face {
    min-height: 420px !important;
  }
  .card-selectable-text,
  .card-face-back .card-selectable-text,
  .card-face-front .card-selectable-text,
  .card-face-body p,
  .card-face-body h1,
  .card-face-body h2,
  .card-face-body li {
    user-select: text !important;
    -webkit-user-select: text !important;
    cursor: text;
  }

  .card-face-body {
    max-height: calc(100% - 64px);
  }
}
</style>

<!-- Unscoped Dark Mode overrides (Vite 8 + LightningCSS safe: avoids broken :global() inside scoped CSS) -->
<style>
[data-bs-theme="dark"] .flashcard-player .flashcard-3d-inner {
  background-color: #0B1F1B;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back {
  background: linear-gradient(145deg, #102A24 0%, #163830 55%, #0E231E 100%) !important;
  color: #F1F5F9 !important;
  border: 1px solid rgba(52, 211, 153, 0.28) !important;
  box-shadow: 0 22px 48px -12px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(167, 243, 208, 0.1) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-badge-pill {
  background: rgba(16, 185, 129, 0.18) !important;
  color: #6EE7B7 !important;
  border-color: rgba(52, 211, 153, 0.34) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-action-ghost {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #E2F2EE !important;
  border-color: rgba(148, 210, 190, 0.28) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-action-ghost:hover {
  background: rgba(52, 211, 153, 0.18) !important;
  color: #FFFFFF !important;
  border-color: rgba(52, 211, 153, 0.45) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-eyebrow {
  color: #93B8AF !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-meaning-heading {
  color: #34D399 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-info-box {
  background: rgba(8, 23, 19, 0.68) !important;
  border-color: rgba(52, 211, 153, 0.22) !important;
  color: #E2F2EE !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-info-badge {
  background: rgba(52, 211, 153, 0.22) !important;
  color: #A7F3D0 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-info-text {
  color: #E6F4F0 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .compact-recall-bar {
  background: rgba(7, 20, 17, 0.9) !important;
  border-color: rgba(52, 211, 153, 0.34) !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .compact-recall-bar.is-correct {
  background: rgba(6, 78, 59, 0.55) !important;
  border-color: #34D399 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .compact-recall-bar.is-wrong {
  background: rgba(127, 29, 29, 0.45) !important;
  border-color: #F87171 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .compact-recall-input {
  color: #F8FAFC !important;
  caret-color: #34D399;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .compact-recall-input::placeholder {
  color: #8BB5AC !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .btn-reveal-answer {
  background: rgba(16, 185, 129, 0.14) !important;
  color: #6EE7B7 !important;
  border-color: rgba(52, 211, 153, 0.38) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .btn-reveal-answer:hover {
  background: #00b074 !important;
  color: #FFFFFF !important;
  border-color: #00b074 !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-answer-pill {
  background: rgba(16, 185, 129, 0.16) !important;
  color: #6EE7B7 !important;
  border-color: rgba(52, 211, 153, 0.4) !important;
}

[data-bs-theme="dark"] .flashcard-player .card-face-back .back-footer-hint {
  color: #8DB2A9 !important;
  border-top-color: rgba(148, 210, 190, 0.18) !important;
}

[data-bs-theme="dark"] .flashcard-player .flashcard-tip-banner {
  background: rgba(14, 38, 34, 0.88) !important;
  border-color: rgba(52, 211, 153, 0.26) !important;
  color: #D7EFE9 !important;
}

[data-bs-theme="dark"] .flashcard-player .flashcard-tip-banner code {
  background: rgba(52, 211, 153, 0.14);
  color: #6EE7B7;
  padding: 1px 6px;
  border-radius: 5px;
}

[data-bs-theme="dark"] .flashcard-player .flashcard-complete-banner {
  background: linear-gradient(135deg, rgba(16, 52, 43, 0.92) 0%, rgba(12, 39, 33, 0.92) 100%) !important;
  border-color: rgba(52, 211, 153, 0.35) !important;
  color: #E2F2EE !important;
}
</style>
