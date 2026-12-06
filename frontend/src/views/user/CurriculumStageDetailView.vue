<template>
  <div class="curriculum-stage-detail-view min-vh-100 pb-5">
    <!-- 1. TOP PROGRESS RAIL -->
    <div class="w-100 bg-secondary-subtle" style="height: 4px;">
      <div
        class="h-100 bg-success transition-all"
        :style="{ width: topProgressPercent + '%', transition: 'width 0.3s ease' }"
      ></div>
    </div>

    <div class="container-fluid px-3 px-md-4 px-xl-5 pt-3 pt-md-4 max-w-7xl mx-auto">
      <!-- 2. UNIFIED TOP NAVIGATION HEADER (Matching CefrVocabularyView) -->
      <LearningNavHeader
        category="LỘ TRÌNH 25 CHỦ ĐỀ • 5.000 MỤC TỪ IELTS & OXFORD"
        :title="topic?.title ? `${topic.title} — ${topic.title_vi || ''}` : 'Lộ Trình Học Từ Vựng Theo Chủ Đề'"
        description="Hệ thống học tập 4 kỹ năng đồng bộ chuẩn CEFR: Thẻ Flashcard 3D & gõ từ, Luyện nghe & viết chính tả, Luyện phát âm AI và Trắc nghiệm bài tập nhận XP."
        activeTab="curriculum"
      />

      <!-- Mobile Quick Controls (< 992px) -->
      <div class="d-flex d-lg-none align-items-center justify-content-between gap-2 mb-3">
        <button
          type="button"
          @click="isTopicsDrawerOpen = true"
          class="btn btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-sm text-truncate"
          style="max-width: 56%;"
        >
          <i class="bi bi-list-ul"></i>
          <span class="text-truncate">{{ topic?.title || '25 Chủ đề' }}</span>
        </button>

        <button
          v-if="!isAllTermsMode"
          type="button"
          @click="isStagesDrawerOpen = true"
          class="btn btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 flex-shrink-0"
        >
          <i class="bi bi-signpost-split-fill"></i>
          <span>Chặng {{ String(currentStageNum).padStart(2, '0') }}/10</span>
        </button>
      </div>

      <!-- 3. MAIN 2-COLUMN CEFR-STYLE STUDIO LAYOUT -->
      <div class="row g-4 align-items-start">
        <!-- LEFT SIDEBAR (Desktop >= 992px): 25 Topics Switcher (Matches CEFR Left Sidebar) -->
        <div class="col-lg-3 d-none d-lg-block">
          <div class="card rounded-4 border shadow-sm bg-card-custom sticky-top p-3 overflow-hidden" style="top: 84px; max-height: calc(100vh - 104px); display: flex; flex-direction: column;">
            <div class="mb-2.5 flex-shrink-0">
              <div class="text-uppercase text-teal fw-bold fs-9 letter-spacing-1">LỘ TRÌNH CHỦ ĐỀ</div>
              <h5 class="fw-black text-dark-emphasis mb-0.5">Chọn chủ đề học</h5>
              <div class="text-muted fs-8">25 chủ đề thực chiến • 10 chặng/chủ đề</div>
            </div>

            <!-- Search Topics -->
            <div class="position-relative mb-2.5 flex-shrink-0">
              <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-teal fs-8"></i>
              <input
                v-model="searchTopicQuery"
                type="text"
                class="form-control form-control-sm rounded-pill ps-5 pe-3 py-1.5 fs-8 curriculum-search-input"
                placeholder="Tìm chủ đề..."
              />
            </div>

            <!-- Topics Scroll List -->
            <div class="d-flex flex-column gap-2 overflow-y-auto flex-grow-1 min-h-0 pe-1 custom-sidebar-scroll" style="overscroll-behavior: contain;">
              <button
                v-for="t in filteredTopics"
                :key="t.id"
                type="button"
                @click="selectTopic(t)"
                class="curriculum-topic-pill card p-2.5 rounded-3 border text-start transition-all w-100"
                :class="Number(topicId) === Number(t.id) ? 'active-topic-pill' : 'bg-transparent hover-shadow'"
              >
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <div
                      class="rounded-2 d-flex align-items-center justify-content-center text-white fw-black fs-8 flex-shrink-0"
                      style="width: 34px; height: 34px;"
                      :style="{ backgroundColor: Number(topicId) === Number(t.id) ? '#00b074' : '#0f4c3f' }"
                    >
                      {{ String(t.order_num).padStart(2, '0') }}
                    </div>
                    <div class="min-w-0">
                      <div class="fw-bold fs-8 text-dark-emphasis text-truncate">{{ t.title }}</div>
                      <div class="text-muted text-truncate" style="font-size: 11px;">
                        {{ t.completed_stages_count || 0 }}/10 chặng • {{ t.progress_percent || 0 }}%
                      </div>
                    </div>
                  </div>
                  <span class="badge rounded-pill px-2 py-0.5 flex-shrink-0" :class="Number(topicId) === Number(t.id) ? 'bg-teal text-white' : 'bg-secondary-subtle text-secondary-emphasis'" style="font-size: 10px;">
                    {{ t.total_terms || 200 }}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- RIGHT MAIN WORKSPACE (col-lg-9 — Synchronized with CefrVocabularyView!) -->
        <div class="col-12 col-lg-9">
          <!-- Top Breadcrumb & View Switcher Bar (Desktop only to avoid duplicating mobile header) -->
          <div class="d-none d-lg-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <router-link
                to="/curriculum"
                class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5"
              >
                <i class="bi bi-diagram-3-fill"></i>
                <span>Lộ trình 10 chặng</span>
              </router-link>
              <span class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 pe-none">
                <i class="bi bi-lightning-charge-fill text-warning"></i>
                <span>{{ isAllTermsMode ? 'Toàn bộ 200 thẻ' : `Luyện tập: Chặng ${currentStageNum}` }}</span>
              </span>
            </div>

            <div class="d-flex align-items-center gap-2">
              <span v-if="statusQueue.isSyncing.value" class="badge bg-info-subtle text-info-emphasis border border-info-subtle rounded-pill px-2.5 py-1 fs-9">
                <span class="spinner-border spinner-border-sm me-1" style="width: 10px; height: 10px;"></span>
                Đang đồng bộ...
              </span>
              <router-link
                to="/curriculum"
                class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fs-8 fw-semibold"
              >
                ← Về danh sách lộ trình
              </router-link>
            </div>
          </div>

          <!-- ACTIVE STAGE HEADER CARD (Exact CEFR Studio Aesthetic) -->
          <div class="card p-3.5 rounded-4 shadow-sm border bg-card-custom mb-3">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                  <span class="badge rounded-pill text-white px-2.5 py-1 fw-bold fs-8" style="background-color: #00b074;">
                    CHỦ ĐỀ {{ String(topic?.order_num || topicId).padStart(2, '0') }}
                  </span>
                  <h5 class="fw-black text-dark-emphasis mb-0">
                    {{ topic?.title || 'Chủ đề Lộ trình' }} • {{ isAllTermsMode ? 'Toàn bộ 200 từ' : `Chặng ${currentStageNum}` }}
                  </h5>
                </div>
                <div class="text-muted fs-8 d-flex align-items-center flex-wrap gap-2">
                  <span>{{ terms.length }} từ trọng tâm</span>
                  <span>•</span>
                  <span class="fw-bold text-teal">Đã thuộc: {{ masteredInStageCount }} / {{ terms.length }} từ ({{ stageMasteredPercent }}%)</span>
                  <span v-if="!isAllTermsMode && stagesProgress[currentStageNum]?.is_completed" class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 fs-9">
                    <i class="bi bi-check-circle-fill me-1"></i>Đã hoàn thành chặng
                  </span>
                </div>
              </div>

              <!-- Quick Stage Switcher Dropdown -->
              <div v-if="!isAllTermsMode" class="dropdown flex-shrink-0">
                <button
                  class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 dropdown-toggle"
                  type="button"
                  data-bs-toggle="dropdown"
                >
                  Chuyển nhanh chặng (10 chặng)
                </button>
                <ul class="dropdown-menu dropdown-menu-end shadow-lg border rounded-3" style="max-height: 300px; overflow-y: auto;">
                  <li v-for="s in 10" :key="s">
                    <button
                      type="button"
                      class="dropdown-item fs-8 d-flex justify-content-between align-items-center gap-3"
                      :class="{ 'active bg-teal text-white': s === currentStageNum }"
                      @click="switchStage(s)"
                    >
                      <span>Chặng {{ String(s).padStart(2, '0') }} ({{ getStageCount(s) }} từ)</span>
                      <i v-if="stagesProgress[s]?.is_completed" class="bi bi-check-circle-fill" :class="s === currentStageNum ? 'text-white' : 'text-success'"></i>
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            <!-- Horizontal Stage Pills Strip (Matching CEFR's Bài 01, Bài 02, Bài 03...) -->
            <div
              v-if="!isAllTermsMode"
              ref="stageScrollTrack"
              v-drag-scroll
              class="d-flex align-items-center gap-1.5 overflow-x-auto pb-2 mb-2.5 border-bottom no-scrollbar drag-scroll-x"
              style="scroll-behavior: smooth;"
            >
              <button
                v-for="s in 10"
                :key="s"
                :ref="el => { if (el) stageButtons[s] = el }"
                type="button"
                @click="switchStage(s)"
                class="btn btn-sm rounded-pill px-3 py-1 fw-bold fs-8 text-nowrap flex-shrink-0 d-inline-flex align-items-center gap-1.5 transition-all"
                :class="s === currentStageNum
                  ? 'btn-teal text-white shadow-xs'
                  : (stagesProgress[s]?.is_completed
                      ? 'btn-outline-success'
                      : 'btn-outline-secondary')"
              >
                <span>Chặng {{ String(s).padStart(2, '0') }}</span>
                <span class="opacity-75" style="font-size: 10px;">{{ getStageCount(s) }} từ</span>
                <i v-if="stagesProgress[s]?.is_completed" class="bi bi-check-circle-fill" :class="s === currentStageNum ? 'text-white' : 'text-success'" style="font-size: 11px;"></i>
              </button>
            </div>

            <!-- 5 SYNCHRONIZED CEFR STUDY MODE TABS (4 Core Skills + Vocabulary List) -->
            <div v-drag-scroll class="d-flex align-items-center gap-2 overflow-x-auto pb-1 no-scrollbar drag-scroll-x">
              <button
                type="button"
                @click="setActiveMode('flashcard')"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                :class="activeMode === 'flashcard' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
              >
                <i class="bi bi-layers-fill me-1"></i> Thẻ Flashcard 3D & Gõ từ
              </button>
              <button
                type="button"
                @click="setActiveMode('dictation')"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                :class="activeMode === 'dictation' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
              >
                <i class="bi bi-headphones me-1"></i> Luyện Nghe & Viết
              </button>
              <button
                type="button"
                @click="setActiveMode('speech')"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                :class="activeMode === 'speech' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
              >
                <i class="bi bi-mic-fill me-1"></i> Luyện Phát Âm AI
              </button>
              <button
                type="button"
                @click="setActiveMode('quiz')"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                :class="activeMode === 'quiz' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
              >
                <i class="bi bi-patch-check-fill me-1 text-warning"></i> Trắc Nghiệm (+XP)
              </button>
              <button
                type="button"
                @click="setActiveMode('list')"
                class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                :class="activeMode === 'list' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
              >
                <i class="bi bi-list-ul me-1"></i> Danh Sách Từ Vựng
              </button>
            </div>
          </div>

          <!-- Loading Spinner -->
          <div v-if="loading" class="card p-5 rounded-4 border bg-card-custom text-center my-3">
            <div class="spinner-border text-teal mx-auto" role="status"></div>
            <p class="text-muted mt-2 fs-7 mb-0">Đang nạp dữ liệu chặng học...</p>
          </div>

          <!-- ================= MODE 1: THẺ FLASHCARD 3D & GÕ TỪ ================= -->
          <div v-else-if="activeMode === 'flashcard'">
            <FlashcardPlayer
              :words="formattedCurriculumWords"
              :deck-key="currentDeckKey"
              :categoryTitle="topic?.title ? `CHỦ ĐỀ • ${topic.title.toUpperCase()} • CHẶNG ${currentStageNum}` : 'LỘ TRÌNH 25 CHỦ ĐỀ • THẺ 3D'"
              :initialIndex="currentCardIndex"
              @status-updated="handleCardStatusUpdated"
              @index-changed="idx => currentCardIndex = idx"
            />
          </div>

          <!-- ================= MODE 2: LUYỆN NGHE & VIẾT CHÍNH TẢ ================= -->
          <div v-else-if="activeMode === 'dictation'">
            <StudioDictationPanel
              :items="studioItems"
              :reset-key="currentDeckKey"
              :title="`🎧 Luyện Nghe & Viết Chính Tả • Chặng ${currentStageNum}`"
              subtitle="Nghe phát âm chuẩn US của từng từ/cụm từ trong chặng và gõ lại đúng chính tả!"
              @item-mastered="handlePracticeItemMastered"
            />
          </div>

          <!-- ================= MODE 3: LUYỆN PHÁT ÂM AI ================= -->
          <div v-else-if="activeMode === 'speech'">
            <StudioSpeechPanel
              :items="studioItems"
              key-prefix="curr_"
              :reset-key="currentDeckKey"
              :title="`🎙️ Luyện Phát Âm Trực Tiếp Với AI • Chặng ${currentStageNum}`"
              subtitle="Đọc to từ vựng / cụm từ vào Micro để AI chấm điểm độ chuẩn xác (>= 80% tự động lưu Đã nhớ)!"
              @item-passed="handlePracticeItemMastered"
            />
          </div>

          <!-- ================= MODE 4: TRẮC NGHIỆM BÀI TẬP (+XP) ================= -->
          <div v-else-if="activeMode === 'quiz'">
            <StudioQuizPanel
              :questions="normalizedQuizQuestions"
              :reset-key="`${currentDeckKey}_${quizReloadSeed}`"
              :title="`📝 Trắc Nghiệm Bài Tập • ${topic?.title || 'Chủ đề'} (Chặng ${currentStageNum})`"
              :subtitle="`Trả lời ${normalizedQuizQuestions.length} câu hỏi trắc nghiệm để kiểm tra trí nhớ và nhận +10 XP cho mỗi câu đúng!`"
              :xp-per-correct="10"
              :next-action-label="!isAllTermsMode && currentStageNum < 10 ? `Sang Chặng ${currentStageNum + 1} →` : 'Về Lộ Trình 25 Chủ Đề'"
              @answer-correct="handleQuizAnswerCorrect"
              @quiz-completed="handleQuizCompleted"
              @next-action="goToNextStage"
              @reset-requested="quizReloadSeed++"
            />
          </div>

          <!-- ================= MODE 5: DANH SÁCH TỪ VỰNG CHI TIẾT ================= -->
          <div v-else-if="activeMode === 'list'" class="card rounded-4 border shadow-sm overflow-hidden bg-card-custom mb-4">
            <div class="p-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div class="fw-bold text-teal fs-7">
                <i class="bi bi-table me-1.5"></i> Danh sách đầy đủ ({{ terms.length }} từ / cụm từ)
              </div>
              <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1 fs-8">
                Đã nhớ: {{ masteredInStageCount }} / {{ terms.length }}
              </span>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light fs-8 text-uppercase">
                  <tr>
                    <th class="text-center" style="width: 48px;">#</th>
                    <th>Từ / Cụm từ</th>
                    <th>Nghĩa tiếng Việt</th>
                    <th>Từ loại</th>
                    <th>Mẫu câu / Ví dụ</th>
                    <th class="text-center" style="width: 140px;">Trạng thái</th>
                  </tr>
                </thead>
                <tbody class="fs-7">
                  <tr v-for="(t, idx) in terms" :key="t.id">
                    <td class="text-center text-muted fw-bold">{{ idx + 1 }}</td>
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <button
                          type="button"
                          @click="speech.speak(t.term)"
                          class="btn btn-xs btn-outline-teal rounded-circle p-0 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                          style="width: 28px; height: 28px;"
                          title="Nghe phát âm"
                        >
                          <i class="bi bi-volume-up-fill fs-9"></i>
                        </button>
                        <strong class="text-teal">{{ t.term }}</strong>
                      </div>
                    </td>
                    <td class="fw-semibold text-success">{{ t.definition }}</td>
                    <td>
                      <span class="badge bg-secondary-subtle text-secondary-emphasis fs-9">{{ t.part_of_speech || 'Cụm từ' }}</span>
                    </td>
                    <td class="fs-8 text-muted">
                      <div v-if="t.pattern" class="font-monospace text-dark-emphasis">{{ t.pattern }}</div>
                      <div v-if="parsedExamples(t.examples).length" class="fst-italic">
                        "{{ parsedExamples(t.examples)[0] }}"
                      </div>
                    </td>
                    <td class="text-center">
                      <button
                        type="button"
                        @click="toggleTermRowStatus(t)"
                        class="btn btn-xs rounded-pill px-2.5 py-1 fw-bold fs-9"
                        :class="t.is_remembered ? 'btn-success text-white' : 'btn-outline-warning'"
                      >
                        <i class="bi me-1" :class="t.is_remembered ? 'bi-check-circle-fill' : 'bi-arrow-clockwise'"></i>
                        {{ t.is_remembered ? 'Đã nhớ' : 'Cần ôn' }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================= MOBILE DRAWER 1: 25 CHỦ ĐỀ ================= -->
    <div v-if="isTopicsDrawerOpen" class="curriculum-drawer-overlay" @click="isTopicsDrawerOpen = false"></div>
    <aside class="curriculum-drawer-panel d-flex flex-column p-3 shadow-lg" :class="{ show: isTopicsDrawerOpen }">
      <div class="d-flex align-items-center justify-content-between pb-2.5 mb-2.5 border-bottom">
        <div>
          <h6 class="fw-black mb-0 text-teal">25 CHỦ ĐỀ LỘ TRÌNH</h6>
          <span class="text-muted fs-8">Chọn chủ đề để chuyển bài</span>
        </div>
        <button type="button" @click="isTopicsDrawerOpen = false" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8 fw-bold">
          <i class="bi bi-x-lg"></i> Đóng
        </button>
      </div>
      <div class="position-relative mb-2.5">
        <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-teal fs-8"></i>
        <input v-model="searchTopicQuery" type="text" class="form-control form-control-sm rounded-pill ps-5 pe-3 py-1.5 fs-8" placeholder="Tìm chủ đề..." />
      </div>
      <div class="d-flex flex-column gap-2 overflow-y-auto flex-grow-1">
        <button
          v-for="t in filteredTopics"
          :key="t.id"
          type="button"
          @click="selectTopic(t)"
          class="curriculum-topic-pill card p-2.5 rounded-3 border text-start w-100"
          :class="Number(topicId) === Number(t.id) ? 'active-topic-pill' : 'bg-transparent'"
        >
          <div class="d-flex align-items-center justify-content-between gap-2">
            <div class="min-w-0">
              <div class="fw-bold fs-7 text-truncate">{{ String(t.order_num).padStart(2, '0') }}. {{ t.title }}</div>
              <div class="text-muted fs-8 text-truncate">{{ t.title_vi }}</div>
            </div>
            <span class="badge bg-teal-subtle text-teal rounded-pill fs-9">{{ t.progress_percent || 0 }}%</span>
          </div>
        </button>
      </div>
    </aside>

    <!-- ================= MOBILE DRAWER 2: 10 CHẶNG HỌC ================= -->
    <div v-if="isStagesDrawerOpen" class="curriculum-drawer-overlay" @click="isStagesDrawerOpen = false"></div>
    <aside class="curriculum-drawer-panel d-flex flex-column p-3 shadow-lg" :class="{ show: isStagesDrawerOpen }">
      <div class="d-flex align-items-center justify-content-between pb-2.5 mb-2.5 border-bottom">
        <div class="min-w-0">
          <h6 class="fw-black mb-0 text-teal text-truncate">10 CHẶNG HỌC</h6>
          <span class="text-muted fs-8 text-truncate d-block">{{ topic?.title }}</span>
        </div>
        <button type="button" @click="isStagesDrawerOpen = false" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8 fw-bold">
          <i class="bi bi-x-lg"></i> Đóng
        </button>
      </div>
      <div class="d-flex flex-column gap-2 overflow-y-auto flex-grow-1">
        <button
          v-for="s in 10"
          :key="s"
          type="button"
          @click="selectStage(s)"
          class="curriculum-topic-pill card p-2.5 rounded-3 border text-start w-100"
          :class="s === currentStageNum ? 'active-topic-pill' : 'bg-transparent'"
        >
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="fw-bold fs-7">Chặng {{ String(s).padStart(2, '0') }} • {{ getStageCount(s) }} từ</div>
              <div class="text-muted fs-8">
                {{ stagesProgress[s]?.is_completed ? `Hoàn thành (${stagesProgress[s]?.score || getStageCount(s)}/${getStageCount(s)})` : `Đã nhớ ${stagesProgress[s]?.remembered_count || 0}/${getStageCount(s)} từ` }}
              </div>
            </div>
            <i v-if="stagesProgress[s]?.is_completed" class="bi bi-check-circle-fill text-success"></i>
          </div>
        </button>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useSpeech } from '@/composables/useSpeech'
import { useToast } from '@/composables/useToast'
import { useHistoryStore } from '@/stores/historyStore'
import { useCardStatusQueue } from '@/composables/useCardStatusQueue'
import LearningNavHeader from '@/components/LearningNavHeader.vue'
import FlashcardPlayer from '@/components/FlashcardPlayer.vue'
import StudioDictationPanel from '@/components/StudioDictationPanel.vue'
import StudioSpeechPanel from '@/components/StudioSpeechPanel.vue'
import StudioQuizPanel from '@/components/StudioQuizPanel.vue'

const VALID_TABS = ['flashcard', 'dictation', 'speech', 'quiz', 'list']

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const speech = useSpeech()
const toast = useToast()
const historyStore = useHistoryStore()

const statusQueue = useCardStatusQueue({
  onError: () => {
    toast.warning('Mạng chập chờn — trạng thái thẻ vừa rồi sẽ được lưu lại khi kết nối ổn định!', 'Lỗi đồng bộ')
  }
})

const stageScrollTrack = ref(null)
const stageButtons = ref({})

const topic = ref(null)
const terms = ref([])
const quizQuestions = ref([])
const stagesProgress = ref({})
const loading = ref(true)
const quizReloadSeed = ref(0)

// Modes: 'flashcard' | 'dictation' | 'speech' | 'quiz' | 'list'
const resolveInitialTab = () => {
  const q = String(route.query.tab || '').toLowerCase()
  return VALID_TABS.includes(q) ? q : 'flashcard'
}
const activeMode = ref(resolveInitialTab())
const currentCardIndex = ref(0)

// Retractable Mobile Drawer States
const isTopicsDrawerOpen = ref(false)
const isStagesDrawerOpen = ref(false)
const allTopics = ref(window.__oxford_curriculum_cache || [])
const searchTopicQuery = ref('')

const currentStageNum = computed(() => parseInt(route.params.stageNum) || 1)
const topicId = computed(() => route.params.topicId)
const isAllTermsMode = computed(() => route.query.mode === 'all')

// Stable deck identity key: ONLY changes when topic/stage/mode actually changes — NEVER on status update!
const currentDeckKey = computed(() => `${topicId.value}_stage_${currentStageNum.value}_${isAllTermsMode.value ? 'all' : 'single'}`)

const stageCounts = [10, 12, 14, 16, 20, 24, 24, 26, 26, 28]
const getStageCount = (s) => stageCounts[s - 1] || 10

const filteredTopics = computed(() => {
  if (!searchTopicQuery.value.trim()) return allTopics.value
  const q = searchTopicQuery.value.toLowerCase().trim()
  return allTopics.value.filter(t =>
    (t.title && t.title.toLowerCase().includes(q)) ||
    (t.title_vi && t.title_vi.toLowerCase().includes(q))
  )
})

const masteredInStageCount = computed(() => {
  return terms.value.filter(t => t.is_remembered || t.status === 'mastered' || t.status === 'remembered').length
})

const stageMasteredPercent = computed(() => {
  if (!terms.value.length) return 0
  return Math.round((masteredInStageCount.value / terms.value.length) * 100)
})

const topProgressPercent = computed(() => {
  if (activeMode.value === 'flashcard' && terms.value.length > 0) {
    return Math.round(((currentCardIndex.value + 1) / terms.value.length) * 100)
  }
  return stageMasteredPercent.value
})

const parsedExamples = (raw) => {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  return String(raw).split('|').map(s => s.trim()).filter(Boolean)
}

// Formatted words for FlashcardPlayer (Single Source of Truth)
const formattedCurriculumWords = computed(() => {
  const catTitle = topic.value?.title ? `CHỦ ĐỀ • ${topic.value.title.toUpperCase()}` : 'COLLOCATION • IELTS & OXFORD 3000™'
  return (terms.value || []).map(t => ({
    id: t.id,
    word: t.term,
    term: t.term,
    phonetic_us: t.phonetic || `/${(t.term || '').toLowerCase()}/`,
    part_of_speech: t.part_of_speech || 'Cụm từ',
    meaning_vi: t.definition || '',
    definition: t.definition || '',
    pattern: t.pattern || '',
    examples: t.examples || '',
    category_label: catTitle,
    status: t.is_remembered ? 'mastered' : (t.status || 'unlearned'),
    is_remembered: !!t.is_remembered
  }))
})

// Normalized items for Dictation & AI Speech panels
const studioItems = computed(() => {
  return (terms.value || []).map(t => ({
    id: t.id,
    term: t.term,
    meaning_vi: t.definition || '',
    part_of_speech: t.part_of_speech || 'Cụm từ',
    pattern: t.pattern || '',
    phonetic: t.phonetic || '',
  }))
})

// Normalized quiz questions for StudioQuizPanel (uses API stage quiz or auto-generates from terms if mode=all)
const normalizedQuizQuestions = computed(() => {
  const _seed = quizReloadSeed.value
  if (quizQuestions.value && quizQuestions.value.length > 0) {
    return quizQuestions.value.map((q, idx) => ({
      id: q.question_id ?? q.id ?? idx,
      prompt: q.prompt || `Từ "${q.term}" có nghĩa tiếng Việt là gì?`,
      prompt_highlight: q.term || '',
      prompt_prefix: 'Từ / Cụm từ',
      prompt_suffix: 'có nghĩa tiếng Việt là gì?',
      audio_text: q.term || '',
      options: q.options || [],
      correct_index: typeof q.correct_index === 'number' ? q.correct_index : 0,
      explanation: q.explanation || q.pattern || '',
      badge: q.part_of_speech || 'Trắc nghiệm từ vựng',
    }))
  }

  // Fallback generator (e.g. when viewing ?mode=all 200 terms)
  const pool = terms.value || []
  if (!pool.length) return []
  const allDefs = pool.map(t => t.definition).filter(Boolean)
  return pool.slice(0, 12).map((t, idx) => {
    const distractors = allDefs
      .filter(d => d !== t.definition)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3)
    const options = [t.definition, ...distractors].sort(() => 0.5 - Math.random())
    return {
      id: t.id ?? idx,
      prompt: `Từ "${t.term}" có nghĩa tiếng Việt là gì?`,
      prompt_highlight: t.term,
      prompt_prefix: 'Từ / Cụm từ',
      prompt_suffix: 'có nghĩa tiếng Việt là gì?',
      audio_text: t.term,
      options,
      correct_index: options.indexOf(t.definition),
      explanation: t.pattern || parsedExamples(t.examples)[0] || '',
      badge: t.part_of_speech || 'Trắc nghiệm từ vựng',
    }
  })
})

const setActiveMode = (mode) => {
  activeMode.value = mode
  if (route.query.tab !== mode) {
    router.replace({ query: { ...route.query, tab: mode } }).catch(() => {})
  }
}

const applyTermProgressFromResponse = (data) => {
  if (!data) return
  if (authStore.user && data.total_xp !== undefined) {
    authStore.user.xp_points = data.total_xp
  }
  const st = stagesProgress.value[currentStageNum.value]
  if (st) {
    st.score = data.stage_score ?? st.score
    st.is_completed = data.stage_completed ?? st.is_completed
    st.remembered_count = data.stage_remembered_count ?? data.stage_learned_count ?? st.remembered_count
  }
  const topicRow = allTopics.value.find(t => Number(t.id) === Number(topicId.value))
  if (topicRow && data.topic_progress_percent !== undefined) {
    topicRow.progress_percent = data.topic_progress_percent
  }
}

// Optimistic + sequential background sync (ZERO card index reset, ZERO race conditions!)
const syncTermStatus = (termId, isRemembered) => {
  const t = terms.value.find(term => term.id === termId)
  if (t) {
    t.is_remembered = isRemembered
    t.status = isRemembered ? 'mastered' : 'learning'
  }

  // Optimistically update stage remembered badge immediately
  const st = stagesProgress.value[currentStageNum.value]
  if (st) {
    const localCount = masteredInStageCount.value
    st.remembered_count = localCount
    if (isRemembered) {
      st.score = Math.max(st.score || 0, localCount)
    }
  }

  if (!authStore.isAuthenticated) return

  statusQueue.enqueue(`curr_term_${termId}`, () => {
    const token = localStorage.getItem('oxford_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    return axios.post('/api/curriculum/term-status', {
      term_id: termId,
      status: isRemembered ? 'remembered' : 'learning'
    }, { headers })
  }, {
    onSuccess: (res) => {
      applyTermProgressFromResponse(res?.data?.data)
    }
  })
}

// Handler emitted from FlashcardPlayer (single emit, zero double firing!)
const handleCardStatusUpdated = ({ wordId, status }) => {
  syncTermStatus(wordId, status === 'mastered')
}

const handlePracticeItemMastered = ({ id }) => {
  if (id) syncTermStatus(id, true)
}

const toggleTermRowStatus = (t) => {
  if (!authStore.isAuthenticated) {
    authStore.promptLogin('Vui lòng đăng nhập để lưu trạng thái từ vựng.')
    return
  }
  const nextRemembered = !t.is_remembered
  syncTermStatus(t.id, nextRemembered)
  toast.success(
    nextRemembered ? `Đã đánh dấu nhớ "${t.term}"` : `Đã chuyển "${t.term}" vào danh sách cần ôn`,
    nextRemembered ? 'Đã nhớ (+5 XP)' : 'Cần ôn tập'
  )
}

// Quiz callbacks
const handleQuizAnswerCorrect = ({ question }) => {
  if (question?.id) {
    syncTermStatus(question.id, true)
  }
}

const handleQuizCompleted = async ({ score, total, accuracy, masteredIds, answers }) => {
  try {
    if (authStore.isAuthenticated) {
      const token = localStorage.getItem('oxford_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await axios.post('/api/curriculum/stage-submit', {
        topic_id: topicId.value,
        stage_num: currentStageNum.value,
        score,
        total_questions: total,
        mastered_term_ids: masteredIds,
        questions: answers.map(a => ({
          question: a.prompt,
          user_answer: a.user_answer,
          correct_answer: a.correct_answer,
          is_correct: a.is_correct,
          explanation: a.explanation,
        })),
      }, { headers })

      const data = res?.data?.data
      if (data && authStore.user && data.total_xp !== undefined) {
        authStore.user.xp_points = data.total_xp
      }
      if (stagesProgress.value[currentStageNum.value]) {
        stagesProgress.value[currentStageNum.value].is_completed = true
        stagesProgress.value[currentStageNum.value].score = Math.max(stagesProgress.value[currentStageNum.value].score || 0, score)
      }
      toast.success(`Hoàn thành Chặng ${currentStageNum.value}: ${score}/${total} câu (${accuracy}%)!`, 'Đã lưu kết quả')
    }

    historyStore.addAttemptRecord({
      title: `${topic.value?.title || 'Chủ đề'} • Giai đoạn ${currentStageNum.value}`,
      category: 'Lộ trình',
      score,
      total,
      difficulty: currentStageNum.value <= 3 ? 'Dễ' : currentStageNum.value <= 7 ? 'Trung bình' : 'Khó',
      status_note: `${score}/${total} câu • ${accuracy >= 80 ? 'Đạt chuẩn' : 'Cần cải thiện'}`,
      questions: answers.map((a, idx) => ({
        num: idx + 1,
        status: a.is_correct ? 'correct' : 'incorrect',
        status_label: a.is_correct ? 'Đúng' : 'Sai',
        type_label: 'Chọn phương án đúng.',
        prompt: a.prompt,
        user_answer: a.user_answer,
        correct_answer: a.correct_answer,
        explanation: a.explanation,
      }))
    })
  } catch (err) {
    console.error('Lỗi nộp bài trắc nghiệm chặng:', err)
  }
}

// Navigation
const selectTopic = (targetTopic) => {
  isTopicsDrawerOpen.value = false
  router.push({ path: `/curriculum/${targetTopic.id}/stage/1`, query: { tab: activeMode.value } })
}

const selectStage = (stageNum) => {
  isStagesDrawerOpen.value = false
  switchStage(stageNum)
}

const switchStage = (s) => {
  if (s < 1 || s > 10) return
  router.push({ path: `/curriculum/${topicId.value}/stage/${s}`, query: { tab: activeMode.value } })
  scrollToStage(s)
}

const goToNextStage = () => {
  if (!isAllTermsMode.value && currentStageNum.value < 10) {
    switchStage(currentStageNum.value + 1)
  } else {
    router.push('/curriculum')
  }
}

const scrollToStage = (stageNum) => {
  nextTick(() => {
    const btn = stageButtons.value[stageNum]
    const track = stageScrollTrack.value
    if (btn && track) {
      const targetScroll = btn.offsetLeft - (track.clientWidth / 2) + (btn.offsetWidth / 2)
      track.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' })
    }
  })
}

// Fetch Stage Data
const fetchData = async () => {
  loading.value = true
  currentCardIndex.value = 0

  try {
    const token = localStorage.getItem('oxford_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}

    if (isAllTermsMode.value) {
      const res = await axios.get(`/api/curriculum/${topicId.value}/all-terms`, { headers })
      if (res.data?.status === 'success') {
        topic.value = res.data.data.topic
        terms.value = res.data.data.terms || []
        quizQuestions.value = []
      }
    } else {
      const [stageRes, topicRes] = await Promise.all([
        axios.get(`/api/curriculum/${topicId.value}/stage/${currentStageNum.value}`, { headers }),
        axios.get(`/api/curriculum/${topicId.value}`, { headers }),
      ])

      if (stageRes.data?.status === 'success') {
        topic.value = stageRes.data.data.topic
        terms.value = stageRes.data.data.terms || []
        quizQuestions.value = stageRes.data.data.quiz_questions || []
      }

      if (topicRes.data?.data?.stages) {
        const pMap = {}
        topicRes.data.data.stages.forEach(st => {
          pMap[st.stage_num] = st
        })
        stagesProgress.value = pMap
      }
    }

    if (allTopics.value.length === 0) {
      const allRes = await axios.get('/api/curriculum', { headers })
      const list = allRes.data?.data?.topics || allRes.data?.data
      if (Array.isArray(list)) {
        allTopics.value = list
        window.__oxford_curriculum_cache = list
      }
    }
  } catch (err) {
    console.error('Lỗi nạp bài học lộ trình:', err)
  } finally {
    loading.value = false
  }
}

watch(() => route.query.tab, (newTab) => {
  const tab = String(newTab || '').toLowerCase()
  if (VALID_TABS.includes(tab) && activeMode.value !== tab) {
    activeMode.value = tab
  }
})

watch(() => [route.params.topicId, route.params.stageNum, route.query.mode], () => {
  fetchData().then(() => {
    scrollToStage(currentStageNum.value)
  })
})

onMounted(() => {
  fetchData().then(() => {
    scrollToStage(currentStageNum.value)
  })
})

onUnmounted(() => {
  speech.stopSpeech()
  speech.stopListening()
})
</script>

<style scoped>
.curriculum-stage-detail-view {
  min-height: calc(100vh - 100px);
}

.curriculum-topic-pill {
  border-color: rgba(0, 0, 0, 0.08);
  cursor: pointer;
}

.active-topic-pill {
  border-color: #00b074 !important;
  background-color: rgba(0, 176, 116, 0.1) !important;
  box-shadow: 0 4px 12px rgba(0, 176, 116, 0.14) !important;
}

.hover-shadow:hover {
  border-color: rgba(0, 176, 116, 0.4) !important;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.custom-sidebar-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 176, 116, 0.3) transparent;
}

.curriculum-drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  z-index: 1060;
}

.curriculum-drawer-panel {
  position: fixed;
  top: 0;
  left: 0;
  width: 84vw;
  max-width: 330px;
  height: 100vh;
  background: #ffffff;
  z-index: 1070;
  transform: translateX(-100%);
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}

.curriculum-drawer-panel.show {
  transform: translateX(0);
}
</style>

<style>
[data-bs-theme="dark"] .curriculum-stage-detail-view .curriculum-drawer-panel {
  background: #0d1f1b !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .curriculum-stage-detail-view .curriculum-topic-pill {
  border-color: rgba(52, 211, 153, 0.18) !important;
}

[data-bs-theme="dark"] .curriculum-stage-detail-view .active-topic-pill {
  background-color: rgba(16, 185, 129, 0.16) !important;
  border-color: #34d399 !important;
}

[data-bs-theme="dark"] .curriculum-stage-detail-view .curriculum-search-input {
  background-color: rgba(7, 20, 17, 0.85) !important;
  border-color: rgba(52, 211, 153, 0.28) !important;
  color: #f8fafc !important;
}
</style>
