<template>
  <div class="grammar-detail-page min-vh-100 pb-5">
    <div class="container-fluid px-3 px-md-4 px-xl-5 pt-3 pt-md-4 max-w-7xl mx-auto">
      <!-- 1. UNIFIED TOP NAVIGATION HEADER (Matches CEFR & Curriculum) -->
      <LearningNavHeader
        category="CHUYÊN ĐỀ NGỮ PHÁP • 4 KỸ NĂNG CHUẨN CEFR"
        :title="grammar?.title || 'Chi Tiết Chuyên Đề Ngữ Pháp'"
        :description="grammar?.summary || 'Học trọn bộ công thức, thẻ Flashcard 3D, luyện nghe viết câu có AI chấm điểm, luyện phát âm AI và trắc nghiệm bài tập nhận XP.'"
        activeTab="grammar"
      />

      <!-- Mobile Quick Controls (< 992px) -->
      <div class="d-flex d-lg-none align-items-center justify-content-between gap-2 mb-3">
        <button
          type="button"
          @click="isMobileDrawerOpen = true"
          class="btn btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 shadow-sm text-truncate"
          style="max-width: 65%;"
        >
          <i class="bi bi-list-ul"></i>
          <span class="text-truncate">{{ grammar?.title || 'Chọn chuyên đề' }}</span>
        </button>
        <router-link to="/grammar" class="btn btn-outline-secondary rounded-pill px-3 py-1.5 fw-bold fs-8 flex-shrink-0">
          ← Danh sách
        </router-link>
      </div>

      <!-- 2. MAIN 2-COLUMN CEFR-STYLE STUDIO LAYOUT -->
      <div class="row g-4 align-items-start">
        <!-- LEFT SIDEBAR (Desktop >= 992px): All Grammar Lessons Switcher -->
        <div class="col-lg-3 d-none d-lg-block">
          <div class="card rounded-4 border shadow-sm bg-card-custom sticky-top p-3 overflow-hidden" style="top: 84px; max-height: calc(100vh - 104px); display: flex; flex-direction: column;">
            <div class="mb-2.5 flex-shrink-0">
              <div class="text-uppercase text-teal fw-bold fs-9 letter-spacing-1">CHUYÊN ĐỀ NGỮ PHÁP</div>
              <h5 class="fw-black text-dark-emphasis mb-0.5">Chọn bài ngữ pháp</h5>
              <div class="text-muted fs-8">{{ allGrammars.length }} chuyên đề • Đủ 4 kỹ năng</div>
            </div>

            <!-- Search Lessons -->
            <div class="position-relative mb-2.5 flex-shrink-0">
              <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-teal fs-8"></i>
              <input
                v-model="searchGrammarQuery"
                type="text"
                class="form-control form-control-sm rounded-pill ps-5 pe-3 py-1.5 fs-8 grammar-search-input"
                placeholder="Tìm thì / chuyên đề..."
              />
            </div>

            <!-- Scrollable Lessons List -->
            <div class="d-flex flex-column gap-2 overflow-y-auto flex-grow-1 min-h-0 pe-1 custom-sidebar-scroll" style="overscroll-behavior: contain;">
              <button
                v-for="(g, gIdx) in filteredAllGrammars"
                :key="g.id"
                type="button"
                @click="switchGrammar(g.id)"
                class="grammar-lesson-pill card p-2.5 rounded-3 border text-start transition-all w-100"
                :class="Number(g.id) === Number(route.params.id) ? 'active-grammar-pill' : 'bg-transparent hover-shadow'"
              >
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <div
                      class="rounded-2 d-flex align-items-center justify-content-center text-white fw-black fs-8 flex-shrink-0"
                      style="width: 34px; height: 34px;"
                      :style="{ backgroundColor: g.badge_color || '#00b074' }"
                    >
                      {{ String(gIdx + 1).padStart(2, '0') }}
                    </div>
                    <div class="min-w-0">
                      <div class="fw-bold fs-8 text-dark-emphasis text-truncate">{{ g.title }}</div>
                      <div class="text-muted text-truncate" style="font-size: 11px;">
                        {{ g.level || 'A1-B2' }} • {{ g.total_exercises || g.questions_count || 10 }} bài tập
                      </div>
                    </div>
                  </div>
                  <i v-if="g.is_completed" class="bi bi-check-circle-fill text-success flex-shrink-0"></i>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- RIGHT MAIN WORKSPACE (col-lg-9 — Synchronized with CefrVocabularyView!) -->
        <div class="col-12 col-lg-9">
          <!-- Top View Breadcrumb Bar (Desktop only to avoid duplicating mobile drawer header) -->
          <div class="d-none d-lg-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <router-link to="/grammar" class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5">
                <i class="bi bi-grid-fill"></i>
                <span>Tất cả chuyên đề ({{ allGrammars.length }})</span>
              </router-link>
              <span class="btn btn-sm btn-teal text-white rounded-pill px-3 py-1.5 fw-bold fs-8 d-inline-flex align-items-center gap-1.5 pe-none">
                <i class="bi bi-journal-bookmark-fill"></i>
                <span class="text-truncate" style="max-width: 240px;">Luyện tập: {{ grammar?.title || '...' }}</span>
              </span>
            </div>

            <router-link to="/grammar" class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fs-8 fw-semibold">
              ← Về danh sách ngữ pháp
            </router-link>
          </div>

          <!-- Loading State -->
          <div v-if="isLoading" class="card p-5 rounded-4 border bg-card-custom text-center my-3">
            <div class="spinner-border text-teal mx-auto" role="status"></div>
            <div class="text-muted fs-7 mt-2">Đang tải toàn bộ dữ liệu ngữ pháp chi tiết...</div>
          </div>

          <template v-else-if="grammar">
            <!-- ACTIVE GRAMMAR HEADER CARD (Exact CEFR Studio Bar) -->
            <div class="card p-3.5 rounded-4 shadow-sm border bg-card-custom mb-3">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
                <div>
                  <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                    <span class="badge rounded-pill text-white px-2.5 py-1 fw-bold fs-8" :style="{ backgroundColor: grammar.badge_color || '#00b074' }">
                      {{ grammar.level || 'A1-B2' }}
                    </span>
                    <h5 class="fw-black text-dark-emphasis mb-0">{{ grammar.title }}</h5>
                    <span v-if="grammar.is_completed || isAllCompleted" class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 fs-9">
                      <i class="bi bi-check-circle-fill me-1"></i>Đã hoàn thành
                    </span>
                  </div>
                  <div class="text-muted fs-8 d-flex align-items-center flex-wrap gap-2">
                    <span>{{ grammarFlashcards.length }} thẻ 3D & ví dụ</span>
                    <span>•</span>
                    <span>{{ totalExercisesCount }} câu viết & AI</span>
                    <span>•</span>
                    <span class="fw-bold text-teal">Tiến độ viết: {{ completedCount }}/{{ totalExercisesCount }} ({{ progressPercent }}%)</span>
                  </div>
                </div>

                <!-- Quick Grammar Dropdown Switcher -->
                <div class="dropdown flex-shrink-0">
                  <button
                    class="btn btn-sm btn-outline-teal rounded-pill px-3 py-1.5 fw-bold fs-8 dropdown-toggle"
                    type="button"
                    data-bs-toggle="dropdown"
                  >
                    Chuyển nhanh bài ({{ allGrammars.length }} bài)
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end shadow-lg border rounded-3" style="max-height: 300px; overflow-y: auto;">
                    <li v-for="(g, idx) in allGrammars" :key="g.id">
                      <button
                        type="button"
                        class="dropdown-item fs-8 d-flex justify-content-between align-items-center gap-2"
                        :class="{ 'active bg-teal text-white': Number(g.id) === Number(grammar.id) }"
                        @click="switchGrammar(g.id)"
                      >
                        <span class="text-truncate" style="max-width: 220px;">{{ String(idx + 1).padStart(2, '0') }}. {{ g.title }}</span>
                        <i v-if="g.is_completed" class="bi bi-check-circle-fill" :class="Number(g.id) === Number(grammar.id) ? 'text-white' : 'text-success'"></i>
                      </button>
                    </li>
                  </ul>
                </div>
              </div>

              <!-- Horizontal Quick Lesson Strip -->
              <div v-if="allGrammars.length > 0" v-drag-scroll class="d-flex align-items-center gap-1.5 overflow-x-auto pb-2 mb-2.5 border-bottom no-scrollbar drag-scroll-x">
                <button
                  v-for="(g, idx) in allGrammars"
                  :key="g.id"
                  type="button"
                  @click="switchGrammar(g.id)"
                  class="btn btn-sm rounded-pill px-3 py-1 fw-bold fs-8 text-nowrap flex-shrink-0 d-inline-flex align-items-center gap-1.5 transition-all"
                  :class="Number(g.id) === Number(grammar.id) ? 'btn-teal text-white shadow-xs' : (g.is_completed ? 'btn-outline-success' : 'btn-outline-secondary')"
                >
                  <span>Bài {{ String(idx + 1).padStart(2, '0') }}</span>
                  <i v-if="g.is_completed" class="bi bi-check-circle-fill" :class="Number(g.id) === Number(grammar.id) ? 'text-white' : 'text-success'" style="font-size: 11px;"></i>
                </button>
              </div>

              <!-- 5 SYNCHRONIZED CEFR MODE TABS (4 Core Skills + Full PDF Theory) -->
              <div v-drag-scroll class="d-flex align-items-center gap-2 overflow-x-auto pb-1 no-scrollbar drag-scroll-x">
                <button
                  type="button"
                  @click="setActiveTab('flashcard')"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                  :class="activeStudioTab === 'flashcard' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
                >
                  <i class="bi bi-layers-fill me-1"></i> Thẻ Flashcard 3D & Công thức
                </button>
                <button
                  type="button"
                  @click="setActiveTab('dictation')"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                  :class="activeStudioTab === 'dictation' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
                >
                  <i class="bi bi-headphones me-1"></i> Luyện Nghe & Viết
                </button>
                <button
                  type="button"
                  @click="setActiveTab('speech')"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                  :class="activeStudioTab === 'speech' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
                >
                  <i class="bi bi-mic-fill me-1"></i> Luyện Phát Âm AI
                </button>
                <button
                  type="button"
                  @click="setActiveTab('quiz')"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                  :class="activeStudioTab === 'quiz' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
                >
                  <i class="bi bi-patch-check-fill me-1 text-warning"></i> Trắc Nghiệm (+XP)
                </button>
                <button
                  type="button"
                  @click="setActiveTab('theory')"
                  class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold text-nowrap border flex-shrink-0"
                  :class="activeStudioTab === 'theory' ? 'btn-teal text-white border-teal shadow-xs' : 'btn-outline-secondary'"
                >
                  <i class="bi bi-book-half me-1"></i> Lý Thuyết PDF Đầy Đủ
                </button>
              </div>
            </div>

            <!-- ================= TAB 1: THẺ FLASHCARD 3D & CÔNG THỨC ================= -->
            <div v-if="activeStudioTab === 'flashcard'">
              <FlashcardPlayer
                v-if="grammarFlashcards.length > 0"
                :words="grammarFlashcards"
                :deck-key="`grammar_${grammar.id}`"
                :categoryTitle="`NGỮ PHÁP • ${grammar.title.toUpperCase()}`"
                :allow-guest-status="true"
                @status-updated="handleGrammarFlashcardStatus"
              />

              <!-- Compact Formula Reference Strip right below Flashcard -->
              <div class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom mt-3">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <h6 class="fw-black text-teal mb-0">
                    <i class="bi bi-diagram-3-fill me-1.5"></i> Tóm Tắt Công Thức Trọng Tâm — {{ grammar.title }}
                  </h6>
                  <button type="button" @click="setActiveTab('theory')" class="btn btn-xs btn-outline-teal rounded-pill px-3 py-1 fw-bold fs-9">
                    Xem toàn bộ Lý thuyết PDF →
                  </button>
                </div>

                <div class="row g-3">
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-4 border h-100 grammar-formula-pos">
                      <div class="d-flex align-items-center gap-2 mb-2">
                        <span class="badge bg-success rounded-circle p-1"><i class="bi bi-plus-lg text-white"></i></span>
                        <span class="fw-black text-success fs-8 text-uppercase">Khẳng định (+)</span>
                      </div>
                      <code class="grammar-formula-code d-block fs-8 p-2 rounded-3 fw-bold border mb-1.5">{{ grammar.formula_positive || 'S + V...' }}</code>
                      <div class="fs-9 text-muted">Cấu trúc câu khẳng định chuẩn.</div>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-4 border h-100 grammar-formula-neg">
                      <div class="d-flex align-items-center gap-2 mb-2">
                        <span class="badge bg-danger rounded-circle p-1"><i class="bi bi-dash text-white"></i></span>
                        <span class="fw-black text-danger fs-8 text-uppercase">Phủ định (-)</span>
                      </div>
                      <code class="grammar-formula-code d-block fs-8 p-2 rounded-3 fw-bold border mb-1.5">{{ grammar.formula_negative || 'S + not + V...' }}</code>
                      <div class="fs-9 text-muted">Thêm not sau trợ động từ / To Be.</div>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3 rounded-4 border h-100 grammar-formula-q">
                      <div class="d-flex align-items-center gap-2 mb-2">
                        <span class="badge bg-info rounded-circle p-1"><i class="bi bi-question text-white"></i></span>
                        <span class="fw-black text-info-emphasis fs-8 text-uppercase">Nghi vấn (?)</span>
                      </div>
                      <code class="grammar-formula-code d-block fs-8 p-2 rounded-3 fw-bold border mb-1.5">{{ grammar.formula_question || 'Aux + S + V...?' }}</code>
                      <div class="fs-9 text-muted">Đảo trợ động từ lên trước chủ ngữ.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ================= TAB 2: LUYỆN NGHE & VIẾT (DICTATION + ALL 4 PDF WRITING EXERCISES) ================= -->
            <div v-else-if="activeStudioTab === 'dictation'" class="d-flex flex-column gap-3">
              <!-- Part 2A: Audio Dictation of Grammar Example Sentences -->
              <StudioDictationPanel
                :items="grammarPracticeItems"
                :reset-key="`grammar_dict_${grammar.id}`"
                :title="`🎧 Nghe Chép Chính Tả Mẫu Câu • ${grammar.title}`"
                subtitle="Nghe câu ví dụ tiếng Anh theo đúng cấu trúc ngữ pháp và gõ lại chuẩn xác!"
                hint-label="Gợi ý nghĩa tiếng Việt"
                placeholder="Gõ lại câu tiếng Anh bạn vừa nghe..."
              />

              <!-- Part 2B: Full AI-Graded PDF Writing Exercises -->
              <section v-if="totalExercisesCount > 0" id="translation-section" class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3 border-bottom pb-3">
                  <div>
                    <div class="d-flex align-items-center gap-2 mb-1 flex-wrap">
                      <span class="badge bg-teal text-white rounded-pill px-2.5 py-1 fs-9">BÀI TẬP VIẾT & DỊCH CÂU PDF</span>
                      <span class="badge bg-warning-subtle text-warning-emphasis border rounded-pill px-2.5 py-1 fs-9">AI CHẤM ĐIỂM TỰ ĐỘNG</span>
                      <span v-if="isAllCompleted" class="badge bg-success text-white rounded-pill px-2.5 py-1 fs-9 fw-bold">
                        <i class="bi bi-check-circle-fill me-1"></i>✓ ĐÃ XONG TOÀN BỘ
                      </span>
                    </div>
                    <h5 class="fw-black text-teal mb-0">
                      <i class="bi bi-stars text-warning me-1.5"></i> Luyện Viết Câu & Chấm Điểm AI Thực Chiến
                    </h5>
                  </div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="badge bg-teal text-white fs-8 px-3 py-1.5 rounded-pill shadow-xs">
                      {{ completedCount }}/{{ totalExercisesCount }} câu ({{ progressPercent }}%)
                    </span>
                    <button
                      v-if="completedCount > 0"
                      type="button"
                      @click="resetAllExercises"
                      class="btn btn-sm btn-outline-danger rounded-pill px-3 py-1 fs-8 fw-semibold"
                    >
                      <i class="bi bi-arrow-counterclockwise me-1"></i> Làm lại
                    </button>
                  </div>
                </div>

                <!-- Segmented Exercise Type Tabs -->
                <div class="d-flex gap-2 flex-wrap mb-3 p-1.5 rounded-4 bg-body-tertiary border">
                  <button
                    v-if="translationExercises.length"
                    type="button"
                    @click="activeExerciseTab = 'translations'"
                    class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 transition-all flex-grow-1"
                    :class="activeExerciseTab === 'translations' ? 'btn-teal text-white shadow-xs' : 'btn-link text-muted text-decoration-none'"
                  >
                    <i class="bi bi-translate me-1"></i>
                    1. Dịch Việt → Anh ({{ translationExercises.length }})
                  </button>
                  <button
                    v-if="verbConjugationExercises.length"
                    type="button"
                    @click="activeExerciseTab = 'verb_conjugations'"
                    class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 transition-all flex-grow-1"
                    :class="activeExerciseTab === 'verb_conjugations' ? 'btn-teal text-white shadow-xs' : 'btn-link text-muted text-decoration-none'"
                  >
                    <i class="bi bi-pencil-fill me-1"></i>
                    2. Chia Động Từ ({{ verbConjugationExercises.length }})
                  </button>
                  <button
                    v-if="sentenceBuildingExercises.length"
                    type="button"
                    @click="activeExerciseTab = 'sentence_buildings'"
                    class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 transition-all flex-grow-1"
                    :class="activeExerciseTab === 'sentence_buildings' ? 'btn-teal text-white shadow-xs' : 'btn-link text-muted text-decoration-none'"
                  >
                    <i class="bi bi-puzzle-fill me-1"></i>
                    3. Hoàn Thành Câu ({{ sentenceBuildingExercises.length }})
                  </button>
                  <button
                    v-if="passiveConversionsExercises.length"
                    type="button"
                    @click="activeExerciseTab = 'passive_conversions'"
                    class="btn btn-sm rounded-pill px-3 py-1.5 fw-bold fs-8 transition-all flex-grow-1"
                    :class="activeExerciseTab === 'passive_conversions' ? 'btn-teal text-white shadow-xs' : 'btn-link text-muted text-decoration-none'"
                  >
                    <i class="bi bi-arrow-left-right me-1"></i>
                    4. Bị Động ({{ passiveConversionsExercises.length }})
                  </button>
                </div>

                <!-- EXERCISE SUBTAB 1: TRANSLATIONS -->
                <div v-if="activeExerciseTab === 'translations'" class="d-flex flex-column gap-3">
                  <div
                    v-for="(item, idx) in translationExercises"
                    :key="item.id || idx"
                    class="grammar-ex-card card p-3.5 rounded-4 border transition-all"
                    :class="{
                      'border-success': results[idx]?.passed,
                      'border-warning': results[idx] && !results[idx]?.passed
                    }"
                  >
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="badge rounded-pill px-2.5 py-1 fw-bold fs-8" :class="results[idx]?.passed ? 'bg-success text-white' : 'bg-secondary text-white'">
                        Câu {{ String(idx + 1).padStart(2, '0') }}
                      </span>
                      <div v-if="results[idx]">
                        <span v-if="results[idx].passed" class="badge bg-success text-white rounded-pill px-2.5 py-1 fs-8 fw-bold">
                          <i class="bi bi-check-circle-fill me-1"></i>Đạt ({{ results[idx].similarity_score }}%)
                        </span>
                        <span v-else class="badge bg-warning text-dark rounded-pill px-2.5 py-1 fs-8">
                          Chưa đạt ({{ results[idx].similarity_score }}%)
                        </span>
                      </div>
                    </div>

                    <div class="fs-6 fw-bold text-dark-emphasis mb-2.5">
                      <span class="text-teal me-1">🇻🇳</span> {{ item.vi || item.active }}
                    </div>

                    <div class="input-group mb-2">
                      <input
                        type="text"
                        v-model="userAnswers[idx]"
                        @keydown.enter.prevent="checkAnswer(idx, item)"
                        class="form-control fs-7 rounded-start-pill ps-3 grammar-ex-input"
                        :placeholder="'Gõ câu dịch tiếng Anh... (VD: ' + getPlaceholder(item) + ')'"
                        :disabled="loadingCheck[idx]"
                      />
                      <button
                        type="button"
                        @click="checkAnswer(idx, item)"
                        class="btn btn-teal px-3.5 fw-bold text-white fs-8 rounded-end-pill d-inline-flex align-items-center gap-1"
                        :disabled="loadingCheck[idx] || !userAnswers[idx]?.trim()"
                      >
                        <span v-if="loadingCheck[idx]" class="spinner-border spinner-border-sm"></span>
                        <i v-else class="bi bi-stars"></i>
                        <span>{{ loadingCheck[idx] ? 'AI chấm...' : 'Chấm điểm' }}</span>
                      </button>
                    </div>

                    <div v-if="results[idx]" class="grammar-feedback-box p-3 rounded-3 border mt-1.5">
                      <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1.5">
                        <span class="fw-bold fs-8" :class="results[idx].passed ? 'text-success' : 'text-warning'">
                          {{ results[idx].passed ? '🎉 Chính xác (+15 XP)' : '💡 Góp ý hoàn thiện' }}
                        </span>
                        <button type="button" @click="speech.speak(results[idx].ai_result?.corrected_answer || item.expected)" class="btn btn-xs btn-outline-teal rounded-pill px-2.5 py-0.5 fs-9">
                          <i class="bi bi-volume-up-fill me-1"></i> Nghe câu chuẩn
                        </button>
                      </div>
                      <div class="fs-8 mb-1">
                        <strong class="text-success">Đáp án chuẩn:</strong>
                        <span class="fst-italic ms-1 text-teal fw-semibold">{{ results[idx].ai_result?.corrected_answer || item.expected }}</span>
                      </div>
                      <div class="fs-8 text-muted">
                        {{ results[idx].ai_result?.simple_explanation || 'Bạn đã vận dụng tốt cấu trúc ngữ pháp này!' }}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- EXERCISE SUBTAB 2: VERB CONJUGATIONS -->
                <div v-else-if="activeExerciseTab === 'verb_conjugations'" class="d-flex flex-column gap-3">
                  <div
                    v-for="(vItem, vIdx) in verbConjugationExercises"
                    :key="vItem.id || vIdx"
                    class="grammar-ex-card card p-3.5 rounded-4 border"
                    :class="{
                      'border-success': verbResults[vIdx]?.passed,
                      'border-danger': verbResults[vIdx] && !verbResults[vIdx]?.passed
                    }"
                  >
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="badge bg-secondary text-white rounded-pill px-2.5 py-1 fs-8">Câu {{ String(vIdx + 1).padStart(2, '0') }}</span>
                      <span v-if="verbResults[vIdx]" class="badge rounded-pill px-2.5 py-1 fs-8" :class="verbResults[vIdx].passed ? 'bg-success text-white' : 'bg-danger text-white'">
                        {{ verbResults[vIdx].passed ? '✓ Đạt (+10 XP)' : '✗ Chưa đúng' }}
                      </span>
                    </div>
                    <div class="fs-6 fw-bold text-dark-emphasis mb-2.5">{{ vItem.prompt }}</div>
                    <div class="input-group mb-2">
                      <input
                        type="text"
                        v-model="verbAnswers[vIdx]"
                        @keydown.enter.prevent="checkVerbConjugation(vIdx, vItem)"
                        class="form-control rounded-start-pill ps-3 grammar-ex-input"
                        :placeholder="'Nhập dạng đúng của (' + vItem.verb + ')...'"
                      />
                      <button type="button" @click="checkVerbConjugation(vIdx, vItem)" class="btn btn-teal px-3.5 fw-bold text-white rounded-end-pill" :disabled="!verbAnswers[vIdx]?.trim()">
                        Kiểm tra
                      </button>
                    </div>
                    <div v-if="verbResults[vIdx]" class="grammar-feedback-box p-2.5 rounded-3 border fs-8">
                      <div><strong class="text-success">Đáp án:</strong> <strong class="text-teal">{{ vItem.expected }}</strong></div>
                      <div class="text-muted mt-0.5">{{ vItem.explain }}</div>
                    </div>
                  </div>
                </div>

                <!-- EXERCISE SUBTAB 3: SENTENCE BUILDINGS -->
                <div v-else-if="activeExerciseTab === 'sentence_buildings'" class="d-flex flex-column gap-3">
                  <div
                    v-for="(bItem, bIdx) in sentenceBuildingExercises"
                    :key="bItem.id || bIdx"
                    class="grammar-ex-card card p-3.5 rounded-4 border"
                    :class="{
                      'border-success': buildResults[bIdx]?.passed,
                      'border-danger': buildResults[bIdx] && !buildResults[bIdx]?.passed
                    }"
                  >
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="badge bg-secondary text-white rounded-pill px-2.5 py-1 fs-8">Câu {{ String(bIdx + 1).padStart(2, '0') }}</span>
                      <span v-if="buildResults[bIdx]" class="badge rounded-pill px-2.5 py-1 fs-8" :class="buildResults[bIdx].passed ? 'bg-success text-white' : 'bg-danger text-white'">
                        {{ buildResults[bIdx].passed ? '✓ Đạt (+15 XP)' : '✗ Cần sửa lại' }}
                      </span>
                    </div>
                    <div class="fs-6 fw-bold text-dark-emphasis mb-2.5">{{ bItem.prompt }}</div>
                    <div class="input-group mb-2">
                      <input
                        type="text"
                        v-model="buildAnswers[bIdx]"
                        @keydown.enter.prevent="checkSentenceBuilding(bIdx, bItem)"
                        class="form-control rounded-start-pill ps-3 grammar-ex-input"
                        placeholder="Gõ lại câu hoàn chỉnh..."
                      />
                      <button type="button" @click="checkSentenceBuilding(bIdx, bItem)" class="btn btn-teal px-3.5 fw-bold text-white rounded-end-pill" :disabled="!buildAnswers[bIdx]?.trim()">
                        Kiểm tra
                      </button>
                    </div>
                    <div v-if="buildResults[bIdx]" class="grammar-feedback-box p-2.5 rounded-3 border fs-8">
                      <div class="d-flex justify-content-between align-items-center">
                        <span><strong class="text-success">Đáp án chuẩn:</strong> <strong class="text-teal">{{ bItem.expected }}</strong></span>
                        <button type="button" @click="speech.speak(bItem.expected)" class="btn btn-xs btn-outline-teal rounded-pill px-2 py-0.5 fs-9">
                          <i class="bi bi-volume-up-fill"></i> Nghe
                        </button>
                      </div>
                      <div class="text-muted mt-0.5">{{ bItem.explain }}</div>
                    </div>
                  </div>
                </div>

                <!-- EXERCISE SUBTAB 4: PASSIVE CONVERSIONS -->
                <div v-else-if="activeExerciseTab === 'passive_conversions'" class="d-flex flex-column gap-3">
                  <div
                    v-for="(pItem, pIdx) in passiveConversionsExercises"
                    :key="pItem.id || pIdx"
                    class="grammar-ex-card card p-3.5 rounded-4 border"
                    :class="{
                      'border-success': passiveResults[pIdx]?.passed,
                      'border-warning': passiveResults[pIdx] && !passiveResults[pIdx]?.passed
                    }"
                  >
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="badge rounded-pill px-2.5 py-1 fw-bold fs-8" :class="passiveResults[pIdx]?.passed ? 'bg-success text-white' : 'bg-secondary text-white'">
                        Câu {{ String(pIdx + 1).padStart(2, '0') }} • Active → Passive
                      </span>
                      <span v-if="passiveResults[pIdx]" class="badge rounded-pill px-2.5 py-1 fs-8" :class="passiveResults[pIdx].passed ? 'bg-success text-white' : 'bg-warning text-dark'">
                        {{ passiveResults[pIdx].passed ? `Đạt (${passiveResults[pIdx].similarity_score}%)` : `Chưa đạt (${passiveResults[pIdx].similarity_score}%)` }}
                      </span>
                    </div>
                    <div class="grammar-feedback-box p-2.5 rounded-3 border mb-2.5">
                      <div class="text-muted fs-9 fw-bold text-uppercase">Câu chủ động:</div>
                      <div class="fs-6 fw-bold text-teal">"{{ pItem.active }}"</div>
                    </div>
                    <div class="input-group mb-2">
                      <input
                        type="text"
                        v-model="passiveAnswers[pIdx]"
                        @keydown.enter.prevent="checkPassiveConversion(pIdx, pItem)"
                        class="form-control fs-7 rounded-start-pill ps-3 grammar-ex-input"
                        placeholder="Viết lại câu ở thể bị động..."
                        :disabled="loadingPassiveCheck[pIdx]"
                      />
                      <button
                        type="button"
                        @click="checkPassiveConversion(pIdx, pItem)"
                        class="btn btn-teal px-3.5 fw-bold text-white fs-8 rounded-end-pill"
                        :disabled="loadingPassiveCheck[pIdx] || !passiveAnswers[pIdx]?.trim()"
                      >
                        {{ loadingPassiveCheck[pIdx] ? 'AI chấm...' : 'Chấm điểm' }}
                      </button>
                    </div>
                    <div v-if="passiveResults[pIdx]" class="grammar-feedback-box p-2.5 rounded-3 border fs-8">
                      <div class="d-flex justify-content-between align-items-center mb-1">
                        <strong class="text-success">Bị động chuẩn: <span class="text-teal">{{ passiveResults[pIdx].ai_result?.corrected_answer || pItem.expected }}</span></strong>
                        <button type="button" @click="speech.speak(passiveResults[pIdx].ai_result?.corrected_answer || pItem.expected)" class="btn btn-xs btn-outline-teal rounded-pill px-2 py-0.5 fs-9">
                          <i class="bi bi-volume-up-fill"></i> Nghe
                        </button>
                      </div>
                      <div class="text-muted">{{ passiveResults[pIdx].ai_result?.simple_explanation }}</div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <!-- ================= TAB 3: LUYỆN PHÁT ÂM AI ================= -->
            <div v-else-if="activeStudioTab === 'speech'" class="d-flex flex-column gap-3">
              <StudioSpeechPanel
                :items="grammarPracticeItems"
                key-prefix="gram_"
                :reset-key="`grammar_speech_${grammar.id}`"
                :title="`🎙️ Luyện Phát Âm Mẫu Câu Ngữ Pháp Với AI • ${grammar.title}`"
                subtitle="Nghe chuẩn US và đọc to câu ví dụ vào Micro để AI chấm điểm độ chuẩn ngữ âm (>= 80% qua bài)!"
              />

              <!-- Phonetics Rules from PDF if present -->
              <section v-if="grammar.pronunciation_notes" class="card p-3.5 p-md-4 rounded-4 shadow-sm border bg-card-custom">
                <h5 class="fw-black text-teal mb-3">
                  <i class="bi bi-volume-up-fill me-1.5 text-warning"></i> Quy Tắc Ngữ Âm & Phát Âm Đuôi (PDF)
                </h5>
                <div class="pronunciation-html-content" v-html="grammar.pronunciation_notes"></div>
              </section>
            </div>

            <!-- ================= TAB 4: TRẮC NGHIỆM BÀI TẬP (+XP) ================= -->
            <div v-else-if="activeStudioTab === 'quiz'">
              <div v-if="isLoadingQuiz" class="card p-5 rounded-4 border bg-card-custom text-center">
                <div class="spinner-border text-teal mx-auto" role="status"></div>
                <div class="text-muted fs-7 mt-2">Đang chuẩn bị bộ câu hỏi trắc nghiệm ngữ pháp...</div>
              </div>
              <StudioQuizPanel
                v-else
                :questions="normalizedGrammarQuizQuestions"
                :reset-key="`grammar_quiz_${grammar.id}_${quizReloadSeed}`"
                :title="`📝 Trắc Nghiệm Bài Tập Ngữ Pháp • ${grammar.title}`"
                :subtitle="`Trả lời ${normalizedGrammarQuizQuestions.length} câu hỏi trắc nghiệm để củng cố cấu trúc và nhận +30 XP khi đạt >= 80%!`"
                :xp-per-correct="10"
                :next-action-label="nextGrammarLesson ? `Sang bài: ${nextGrammarLesson.title}` : 'Về Danh Sách Ngữ Pháp'"
                @quiz-completed="handleInlineQuizCompleted"
                @next-action="goToNextGrammar"
                @reset-requested="quizReloadSeed++"
              />
            </div>

            <!-- ================= TAB 5: LÝ THUYẾT PDF ĐẦY ĐỦ ================= -->
            <div v-else-if="activeStudioTab === 'theory'" class="d-flex flex-column gap-4">
              <section class="card p-4 rounded-4 shadow-sm border bg-card-custom">
                <div class="border-bottom pb-3 mb-3">
                  <span class="badge bg-primary-subtle text-primary border border-primary-subtle fs-9 mb-1">MỤC 01</span>
                  <h4 class="fw-black text-teal mb-0">
                    <i class="bi bi-book-fill me-2"></i> Lý Thuyết & Công Thức Chi Tiết
                  </h4>
                </div>

                <div class="theory-html-content" v-html="grammar.theory_html"></div>

                <!-- 3 Formula Cards -->
                <div class="row g-3 mt-3">
                  <div class="col-12 col-md-4">
                    <div class="p-3.5 rounded-4 border h-100 grammar-formula-pos">
                      <div class="fw-black text-success fs-7 text-uppercase mb-2">+ Khẳng định</div>
                      <code class="grammar-formula-code d-block fs-7 p-2 rounded-3 fw-bold border">{{ grammar.formula_positive || 'S + V...' }}</code>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3.5 rounded-4 border h-100 grammar-formula-neg">
                      <div class="fw-black text-danger fs-7 text-uppercase mb-2">- Phủ định</div>
                      <code class="grammar-formula-code d-block fs-7 p-2 rounded-3 fw-bold border">{{ grammar.formula_negative || 'S + not + V...' }}</code>
                    </div>
                  </div>
                  <div class="col-12 col-md-4">
                    <div class="p-3.5 rounded-4 border h-100 grammar-formula-q">
                      <div class="fw-black text-info-emphasis fs-7 text-uppercase mb-2">? Nghi vấn</div>
                      <code class="grammar-formula-code d-block fs-7 p-2 rounded-3 fw-bold border">{{ grammar.formula_question || 'Aux + S + V...?' }}</code>
                    </div>
                  </div>
                </div>
              </section>

              <section v-if="grammar.active_passive_html" class="card p-4 rounded-4 shadow-sm border bg-card-custom">
                <div class="border-bottom pb-3 mb-3">
                  <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle fs-9 mb-1">MỤC 02</span>
                  <h4 class="fw-black text-teal mb-0">
                    <i class="bi bi-arrow-left-right me-2"></i> Chuyển Đổi Chủ Động → Bị Động
                  </h4>
                </div>
                <div class="passive-html-content" v-html="grammar.active_passive_html"></div>
              </section>

              <section v-if="grammar.pronunciation_notes" class="card p-4 rounded-4 shadow-sm border bg-card-custom">
                <div class="border-bottom pb-3 mb-3">
                  <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle fs-9 mb-1">MỤC 03</span>
                  <h4 class="fw-black text-teal mb-0">
                    <i class="bi bi-volume-up-fill me-2"></i> Quy Tắc Ngữ Âm & Phát Âm Đuôi
                  </h4>
                </div>
                <div class="pronunciation-html-content" v-html="grammar.pronunciation_notes"></div>
              </section>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Mobile Grammar Drawer (< 992px) -->
    <div v-if="isMobileDrawerOpen" class="grammar-drawer-overlay" @click="isMobileDrawerOpen = false"></div>
    <aside class="grammar-drawer-panel d-flex flex-column p-3 shadow-lg" :class="{ show: isMobileDrawerOpen }">
      <div class="d-flex align-items-center justify-content-between pb-2.5 mb-2.5 border-bottom">
        <div>
          <h6 class="fw-black mb-0 text-teal">CHUYÊN ĐỀ NGỮ PHÁP</h6>
          <span class="text-muted fs-8">Chọn bài để luyện 4 kỹ năng</span>
        </div>
        <button type="button" @click="isMobileDrawerOpen = false" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1 fs-8 fw-bold">
          <i class="bi bi-x-lg"></i> Đóng
        </button>
      </div>
      <div class="position-relative mb-2.5">
        <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-teal fs-8"></i>
        <input v-model="searchGrammarQuery" type="text" class="form-control form-control-sm rounded-pill ps-5 pe-3 py-1.5 fs-8" placeholder="Tìm chuyên đề..." />
      </div>
      <div class="d-flex flex-column gap-2 overflow-y-auto flex-grow-1">
        <button
          v-for="(g, gIdx) in filteredAllGrammars"
          :key="g.id"
          type="button"
          @click="switchGrammar(g.id)"
          class="grammar-lesson-pill card p-2.5 rounded-3 border text-start w-100"
          :class="Number(g.id) === Number(route.params.id) ? 'active-grammar-pill' : 'bg-transparent'"
        >
          <div class="fw-bold fs-7 text-truncate">{{ String(gIdx + 1).padStart(2, '0') }}. {{ g.title }}</div>
          <div class="text-muted fs-8">{{ g.level || 'A1-B2' }} • {{ g.total_exercises || 10 }} bài tập</div>
        </button>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useSpeech } from '@/composables/useSpeech'
import { useAuthStore } from '@/stores/authStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useToast } from '@/composables/useToast'
import LearningNavHeader from '@/components/LearningNavHeader.vue'
import FlashcardPlayer from '@/components/FlashcardPlayer.vue'
import StudioDictationPanel from '@/components/StudioDictationPanel.vue'
import StudioSpeechPanel from '@/components/StudioSpeechPanel.vue'
import StudioQuizPanel from '@/components/StudioQuizPanel.vue'

const VALID_TABS = ['flashcard', 'dictation', 'speech', 'quiz', 'theory']

const route = useRoute()
const router = useRouter()
const speech = useSpeech()
const authStore = useAuthStore()
const historyStore = useHistoryStore()
const toast = useToast()

const isLoading = ref(true)
const isLoadingQuiz = ref(false)
const grammar = ref(null)
const allGrammars = ref(window.__oxford_grammars_cache || [])
const searchGrammarQuery = ref('')
const isMobileDrawerOpen = ref(false)
const rawQuizQuestions = ref([])
const quizReloadSeed = ref(0)
const grammarCardStatuses = ref({})

const resolveInitialTab = () => {
  const q = String(route.query.tab || '').toLowerCase()
  return VALID_TABS.includes(q) ? q : 'flashcard'
}
const activeStudioTab = ref(resolveInitialTab())
const activeExerciseTab = ref('translations')

// PDF Writing exercise states
const userAnswers = ref({})
const loadingCheck = ref({})
const results = ref({})
const verbAnswers = ref({})
const verbResults = ref({})
const buildAnswers = ref({})
const buildResults = ref({})
const passiveAnswers = ref({})
const loadingPassiveCheck = ref({})
const passiveResults = ref({})

const defaultPassive10 = [
  { id: 1, active: 'My father waters this flower every morning.', expected: 'This flower is watered by my father every morning' },
  { id: 2, active: 'John invited Fiona to his birthday party last night.', expected: "Fiona was invited to John's birthday party last night" },
  { id: 3, active: 'Her mother is preparing the dinner in the kitchen.', expected: 'The dinner is being prepared in the kitchen by her mother' },
  { id: 4, active: 'We should clean our teeth twice a day.', expected: 'Our teeth should be cleaned twice a day' },
  { id: 5, active: 'Our teachers have explained the English grammar.', expected: 'The English grammar has been explained by our teachers' },
  { id: 6, active: 'Some drunk drivers caused the accident in this city.', expected: 'The accident was caused in this city by some drunk drivers' },
  { id: 7, active: 'Tom will visit Mary next month.', expected: 'Mary will be visited by Tom next month' },
  { id: 8, active: "The manager didn't phone the secretary this morning.", expected: 'The secretary was not phoned by the manager this morning' },
  { id: 9, active: 'The students have discussed the pollution problems since last week.', expected: 'The pollution problems have been discussed by the students since last week' },
  { id: 10, active: 'Some people will interview the new president on TV.', expected: 'The new president will be interviewed on TV' }
]

const filteredAllGrammars = computed(() => {
  if (!searchGrammarQuery.value.trim()) return allGrammars.value
  const q = searchGrammarQuery.value.toLowerCase().trim()
  return allGrammars.value.filter(g => (g.title || '').toLowerCase().includes(q) || (g.level || '').toLowerCase().includes(q))
})

const nextGrammarLesson = computed(() => {
  const idx = allGrammars.value.findIndex(g => Number(g.id) === Number(grammar.value?.id))
  if (idx >= 0 && idx < allGrammars.value.length - 1) return allGrammars.value[idx + 1]
  return null
})

const translationExercises = computed(() => (grammar.value?.exercises || grammar.value?.exercises_json || {}).translations || [])
const verbConjugationExercises = computed(() => (grammar.value?.exercises || grammar.value?.exercises_json || {}).verb_conjugations || [])
const sentenceBuildingExercises = computed(() => (grammar.value?.exercises || grammar.value?.exercises_json || {}).sentence_buildings || [])
const passiveConversionsExercises = computed(() => {
  const ex = grammar.value?.exercises || grammar.value?.exercises_json || {}
  if (ex.passive_conversions && ex.passive_conversions.length > 0) return ex.passive_conversions
  const slug = grammar.value?.slug || ''
  const title = grammar.value?.title || ''
  if (slug.includes('bi-dong') || slug.includes('passive') || title.includes('Bị Động') || title.includes('Passive')) {
    return defaultPassive10
  }
  return []
})

const totalExercisesCount = computed(() => {
  return translationExercises.value.length + verbConjugationExercises.value.length + sentenceBuildingExercises.value.length + passiveConversionsExercises.value.length
})

const completedCount = computed(() => {
  return (
    Object.values(results.value).filter(r => r?.passed).length +
    Object.values(verbResults.value).filter(r => r?.passed).length +
    Object.values(buildResults.value).filter(r => r?.passed).length +
    Object.values(passiveResults.value).filter(r => r?.passed).length
  )
})

const progressPercent = computed(() => {
  if (!totalExercisesCount.value) return 0
  return Math.min(100, Math.round((completedCount.value / totalExercisesCount.value) * 100))
})

const isAllCompleted = computed(() => totalExercisesCount.value > 0 && completedCount.value >= totalExercisesCount.value)

// 1. Build rich 3D Flashcards from Grammar formulas + bilingual examples + key translations
const grammarFlashcards = computed(() => {
  if (!grammar.value) return []
  const cards = []
  const g = grammar.value
  const level = g.level || 'A1-B2'

  if (g.formula_positive) {
    cards.push({
      id: `gram_${g.id}_pos`,
      word: g.formula_positive,
      part_of_speech: 'Công thức (+)',
      meaning_vi: `Thể Khẳng Định (+) — ${g.title}`,
      example_en: g.examples?.[0]?.en || '',
      example_vi: g.examples?.[0]?.vi || '',
      cefr_level: level,
      status: grammarCardStatuses.value[`gram_${g.id}_pos`] || 'unlearned',
    })
  }
  if (g.formula_negative) {
    cards.push({
      id: `gram_${g.id}_neg`,
      word: g.formula_negative,
      part_of_speech: 'Công thức (-)',
      meaning_vi: `Thể Phủ Định (-) — ${g.title}`,
      example_en: g.examples?.[1]?.en || '',
      example_vi: g.examples?.[1]?.vi || '',
      cefr_level: level,
      status: grammarCardStatuses.value[`gram_${g.id}_neg`] || 'unlearned',
    })
  }
  if (g.formula_question) {
    cards.push({
      id: `gram_${g.id}_q`,
      word: g.formula_question,
      part_of_speech: 'Công thức (?)',
      meaning_vi: `Thể Nghi Vấn (?) — ${g.title}`,
      example_en: g.examples?.[2]?.en || '',
      example_vi: g.examples?.[2]?.vi || '',
      cefr_level: level,
      status: grammarCardStatuses.value[`gram_${g.id}_q`] || 'unlearned',
    })
  }

  ;(g.examples || []).forEach((ex, i) => {
    if (ex?.en) {
      const id = `gram_${g.id}_ex_${i}`
      cards.push({
        id,
        word: ex.en,
        part_of_speech: 'Mẫu câu ví dụ',
        meaning_vi: ex.vi || g.title,
        pattern: g.formula_positive || '',
        cefr_level: level,
        status: grammarCardStatuses.value[id] || 'unlearned',
      })
    }
  })

  translationExercises.value.slice(0, 8).forEach((t, i) => {
    if (t?.expected && t?.vi) {
      const id = `gram_${g.id}_tr_${i}`
      cards.push({
        id,
        word: t.expected,
        part_of_speech: 'Câu thực hành',
        meaning_vi: t.vi,
        pattern: g.formula_positive || '',
        cefr_level: level,
        status: grammarCardStatuses.value[id] || 'unlearned',
      })
    }
  })

  return cards
})

// 2. Items for Dictation & AI Speech tabs
const grammarPracticeItems = computed(() => {
  if (!grammar.value) return []
  const items = []
  ;(grammar.value.examples || []).forEach((ex, idx) => {
    if (ex?.en) {
      items.push({
        id: `ex_${idx}`,
        term: ex.en,
        meaning_vi: ex.vi || grammar.value.title,
        part_of_speech: 'Ví dụ chuẩn',
        pattern: grammar.value.formula_positive || '',
      })
    }
  })
  translationExercises.value.slice(0, 10).forEach((tr, idx) => {
    if (tr?.expected) {
      items.push({
        id: `tr_${idx}`,
        term: tr.expected,
        meaning_vi: tr.vi || tr.active || grammar.value.title,
        part_of_speech: 'Câu ứng dụng',
        pattern: grammar.value.formula_positive || '',
      })
    }
  })
  return items
})

// 3. Normalized MCQ Questions for inline StudioQuizPanel
const normalizedGrammarQuizQuestions = computed(() => {
  const _seed = quizReloadSeed.value
  const seeded = (rawQuizQuestions.value || []).filter(q => Array.isArray(q.options) && q.options.length >= 2)
  if (seeded.length > 0) {
    return seeded.map((q, idx) => {
      const opts = q.options
      let correctIdx = opts.findIndex(o => String(o).trim().toLowerCase() === String(q.correct_answer || '').trim().toLowerCase())
      if (correctIdx < 0) correctIdx = 0
      return {
        id: q.id ?? idx,
        prompt: q.prompt || q.question,
        audio_text: q.audio_text || '',
        options: opts,
        correct_index: correctIdx,
        explanation: q.explanation || '',
        badge: q.title || 'Trắc nghiệm ngữ pháp',
      }
    })
  }

  // Fallback generator if a grammar topic has only fill-in-the-blank or translations
  const pool = grammarPracticeItems.value
  if (!pool.length) return []
  const allVi = pool.map(p => p.meaning_vi).filter(Boolean)
  return pool.slice(0, 10).map((item, idx) => {
    const distractors = allVi.filter(v => v !== item.meaning_vi).sort(() => 0.5 - Math.random()).slice(0, 3)
    const options = [item.meaning_vi, ...distractors].sort(() => 0.5 - Math.random())
    return {
      id: `fallback_${idx}`,
      prompt: `Câu "${item.term}" diễn đạt ý nghĩa nào sau đây?`,
      audio_text: item.term,
      options,
      correct_index: Math.max(0, options.indexOf(item.meaning_vi)),
      explanation: item.pattern ? `Áp dụng công thức: ${item.pattern}` : '',
      badge: 'Trắc nghiệm phản xạ',
    }
  })
})

const setActiveTab = (tab) => {
  activeStudioTab.value = tab
  if (route.query.tab !== tab) {
    router.replace({ query: { ...route.query, tab } }).catch(() => {})
  }
}

const switchGrammar = (id) => {
  isMobileDrawerOpen.value = false
  router.push({ path: `/grammar/${id}`, query: { tab: activeStudioTab.value } })
}

const goToNextGrammar = () => {
  if (nextGrammarLesson.value) {
    switchGrammar(nextGrammarLesson.value.id)
  } else {
    router.push('/grammar')
  }
}

const handleGrammarFlashcardStatus = ({ wordId, status }) => {
  grammarCardStatuses.value[wordId] = status
  try {
    localStorage.setItem(`ox_grammar_cards_${grammar.value?.id}`, JSON.stringify(grammarCardStatuses.value))
  } catch (e) {}
}

const handleInlineQuizCompleted = async ({ score, total, accuracy, answers }) => {
  try {
    const res = await axios.post(`/api/grammars/${grammar.value.id}/quiz`, {
      score_percent: accuracy,
      correct_count: score,
      total_questions: total,
      difficulty: grammar.value.level || 'Trung bình',
      questions: answers.map(a => ({
        question: a.prompt,
        user_answer: a.user_answer,
        correct_answer: a.correct_answer,
        is_correct: a.is_correct,
        explanation: a.explanation,
      })),
    })
    const data = res?.data?.data
    if (data && authStore.user && data.total_xp !== undefined) {
      authStore.user.xp_points = data.total_xp
    }
    if (data?.is_completed && grammar.value) {
      grammar.value.is_completed = true
      const item = allGrammars.value.find(g => Number(g.id) === Number(grammar.value.id))
      if (item) item.is_completed = true
    }
    toast.success(`Hoàn thành trắc nghiệm ${grammar.value.title}: ${score}/${total} (${accuracy}%)!`, 'Đã lưu điểm ngữ pháp')

    historyStore.addAttemptRecord({
      title: `${grammar.value.title} (Trắc nghiệm)`,
      category: 'Ngữ pháp',
      score,
      total,
      difficulty: grammar.value.level || 'Cơ bản',
      status_note: `${score}/${total} câu • ${accuracy >= 80 ? 'Đạt chuẩn' : 'Cần ôn thêm'}`,
      questions: answers.map((a, idx) => ({
        num: idx + 1,
        status: a.is_correct ? 'correct' : 'incorrect',
        status_label: a.is_correct ? 'Đúng' : 'Sai',
        type_label: 'Trắc nghiệm ngữ pháp',
        prompt: a.prompt,
        user_answer: a.user_answer,
        correct_answer: a.correct_answer,
        explanation: a.explanation,
      }))
    })
  } catch (err) {
    console.error('Lỗi lưu kết quả quiz ngữ pháp:', err)
  }
}

// Local offline grader for writing exercises
const evaluateTranslationLocally = (userAns, expected) => {
  const norm = (s) => (s || '').toLowerCase().replace(/[.,?!:;"'`\-_()]/g, ' ').replace(/\s+/g, ' ').trim()
  const cleanUser = norm(userAns)
  const cleanExp = norm(expected)
  if (cleanUser === cleanExp) {
    return { passed: true, similarity_score: 100, ai_result: { corrected_answer: expected, simple_explanation: 'Chính xác 100%! Bạn đã vận dụng chuẩn cấu trúc ngữ pháp.' } }
  }
  const stopWords = ['and', '&', 'or', 'a', 'an', 'the', 'with', 'to']
  const uTokens = cleanUser.split(' ').filter(t => t && !stopWords.includes(t))
  const eTokens = cleanExp.split(' ').filter(t => t && !stopWords.includes(t))
  const eSet = new Set(eTokens)
  let matched = 0
  uTokens.forEach(t => { if (eSet.has(t)) matched++ })
  const score = eTokens.length > 0 ? Math.min(100, Math.round((matched / eTokens.length) * 100)) : 0
  const passed = score >= 80
  return {
    passed,
    similarity_score: score,
    ai_result: {
      corrected_answer: expected,
      simple_explanation: passed
        ? `Đạt yêu cầu (${score}%)! Câu dịch thể hiện đúng cấu trúc cốt lõi.`
        : `Chưa đạt (${score}%). Hãy đối chiếu với đáp án chuẩn bên trên nhé.`
    }
  }
}

const getProgressStorageKey = () => `ox_grammar_${grammar.value?.id}_progress`

const saveLocalProgress = () => {
  if (!grammar.value?.id) return
  const data = {
    userAnswers: userAnswers.value,
    results: results.value,
    verbAnswers: verbAnswers.value,
    verbResults: verbResults.value,
    buildAnswers: buildAnswers.value,
    buildResults: buildResults.value,
    passiveAnswers: passiveAnswers.value,
    passiveResults: passiveResults.value,
    completedCount: completedCount.value,
    totalExercisesCount: totalExercisesCount.value,
    savedAt: new Date().toISOString()
  }
  localStorage.setItem(getProgressStorageKey(), JSON.stringify(data))
  try {
    const allProgress = JSON.parse(localStorage.getItem('ox_all_grammar_progress') || '{}')
    allProgress[grammar.value.id] = {
      completedCount: completedCount.value,
      totalCount: totalExercisesCount.value,
      isFinished: isAllCompleted.value,
      percent: progressPercent.value,
      updatedAt: new Date().toISOString()
    }
    localStorage.setItem('ox_all_grammar_progress', JSON.stringify(allProgress))
  } catch (e) {}
}

const loadLocalProgress = () => {
  userAnswers.value = {}
  results.value = {}
  verbAnswers.value = {}
  verbResults.value = {}
  buildAnswers.value = {}
  buildResults.value = {}
  passiveAnswers.value = {}
  passiveResults.value = {}
  grammarCardStatuses.value = {}

  if (!grammar.value?.id) return
  try {
    const savedCards = localStorage.getItem(`ox_grammar_cards_${grammar.value.id}`)
    if (savedCards) grammarCardStatuses.value = JSON.parse(savedCards)
    const saved = localStorage.getItem(getProgressStorageKey())
    if (saved) {
      const data = JSON.parse(saved)
      if (data.userAnswers) userAnswers.value = data.userAnswers
      if (data.results) results.value = data.results
      if (data.verbAnswers) verbAnswers.value = data.verbAnswers
      if (data.verbResults) verbResults.value = data.verbResults
      if (data.buildAnswers) buildAnswers.value = data.buildAnswers
      if (data.buildResults) buildResults.value = data.buildResults
      if (data.passiveAnswers) passiveAnswers.value = data.passiveAnswers
      if (data.passiveResults) passiveResults.value = data.passiveResults
    }
  } catch (e) {}
}

const isConfirmingReset = ref(false)
const resetAllExercises = () => {
  if (!isConfirmingReset.value) {
    isConfirmingReset.value = true
    toast.warning('Bấm lại lần nữa trong 4 giây để xác nhận làm lại bài tập!', 'Xác nhận làm lại')
    setTimeout(() => { isConfirmingReset.value = false }, 4000)
    return
  }
  isConfirmingReset.value = false
  toast.info('Đã làm mới toàn bộ bài tập viết của chuyên đề này.', 'Đã reset')
  userAnswers.value = {}
  results.value = {}
  verbAnswers.value = {}
  verbResults.value = {}
  buildAnswers.value = {}
  buildResults.value = {}
  passiveAnswers.value = {}
  passiveResults.value = {}
  if (grammar.value?.id) {
    localStorage.removeItem(getProgressStorageKey())
    saveLocalProgress()
  }
}

const getPlaceholder = (item) => {
  if (!item?.expected) return '...'
  return item.expected.split(' ').slice(0, 2).join(' ') + '...'
}

const checkAnswer = async (idx, item) => {
  const ans = userAnswers.value[idx]?.trim()
  if (!ans) return
  loadingCheck.value[idx] = true
  try {
    const res = await axios.post('/api/grammars/check-translation', {
      grammar_id: grammar.value.id,
      vi_prompt: item.vi || item.active,
      user_answer: ans,
      expected_answer: item.expected,
      tense: item.tense || grammar.value.title
    })
    const payload = res.data.data || res.data
    const isPassed = Boolean(payload.passed ?? payload.is_passed ?? (payload.similarity_score >= 80) ?? (payload.score >= 80))
    const score = payload.similarity_score ?? payload.score ?? (isPassed ? 100 : 0)
    results.value[idx] = {
      passed: isPassed,
      similarity_score: score,
      ai_result: payload.ai_result || {
        corrected_answer: payload.corrected_answer || item.expected,
        simple_explanation: payload.explanation || (isPassed ? 'Chính xác!' : 'Hãy đối chiếu với đáp án chuẩn bên trên.')
      }
    }
    if (isPassed && authStore.user && (payload.user_xp || payload.user_total_xp)) {
      authStore.user.xp_points = payload.user_xp || payload.user_total_xp
    }
    saveLocalProgress()
  } catch (err) {
    const fallback = evaluateTranslationLocally(ans, item.expected)
    results.value[idx] = fallback
    saveLocalProgress()
  } finally {
    loadingCheck.value[idx] = false
  }
}

const checkPassiveConversion = async (idx, item) => {
  const ans = (passiveAnswers.value[idx] || '').trim()
  if (!ans) return
  loadingPassiveCheck.value[idx] = true
  try {
    const res = await axios.post('/api/grammars/check-translation', {
      grammar_id: grammar.value.id,
      vi_prompt: 'Chuyển sang bị động: ' + item.active,
      user_answer: ans,
      expected_answer: item.expected,
      tense: 'Thể bị động (Passive Voice)'
    })
    const payload = res.data.data || res.data
    const isPassed = Boolean(payload.passed ?? payload.is_passed ?? (payload.similarity_score >= 80) ?? (payload.score >= 80))
    const score = payload.similarity_score ?? payload.score ?? (isPassed ? 100 : 0)
    passiveResults.value[idx] = {
      passed: isPassed,
      similarity_score: score,
      ai_result: payload.ai_result || {
        corrected_answer: payload.corrected_answer || item.expected,
        simple_explanation: payload.explanation || (isPassed ? 'Chính xác!' : 'Hãy đối chiếu cấu trúc bị động chuẩn.')
      }
    }
    if (isPassed && authStore.user && (payload.user_xp || payload.user_total_xp)) {
      authStore.user.xp_points = payload.user_xp || payload.user_total_xp
    }
    saveLocalProgress()
  } catch (err) {
    passiveResults.value[idx] = evaluateTranslationLocally(ans, item.expected)
    saveLocalProgress()
  } finally {
    loadingPassiveCheck.value[idx] = false
  }
}

const checkVerbConjugation = (idx, item) => {
  const ans = (verbAnswers.value[idx] || '').trim().toLowerCase()
  if (!ans) return
  const expected = (item.expected || '').trim().toLowerCase()
  const clean = (s) => s.replace(/[.,?!:;"'\-]/g, '').replace(/\s+/g, ' ')
  const isMatch = clean(ans) === clean(expected) || clean(ans).includes(clean(expected))
  verbResults.value[idx] = { passed: isMatch, userAnswer: ans, expected: item.expected, explain: item.explain }
  saveLocalProgress()
}

const checkSentenceBuilding = (idx, item) => {
  const ans = (buildAnswers.value[idx] || '').trim().toLowerCase()
  if (!ans) return
  const expected = (item.expected || '').trim().toLowerCase()
  const clean = (s) => s.replace(/[.,?!:;"'\-]/g, '').replace(/\s+/g, ' ')
  const isMatch = clean(ans) === clean(expected) || clean(ans).includes(clean(expected).substring(0, 15))
  buildResults.value[idx] = { passed: isMatch, userAnswer: ans, expected: item.expected, explain: item.explain }
  saveLocalProgress()
}

const loadGrammarDetail = async (id) => {
  isLoading.value = true
  isLoadingQuiz.value = true
  try {
    const requests = [
      axios.get(`/api/grammars/${id}`),
      axios.get(`/api/grammars/quiz/${id}`).catch(() => ({ data: { data: { questions: [] } } })),
    ]
    if (allGrammars.value.length === 0) {
      requests.push(axios.get('/api/grammars').catch(() => ({ data: { data: [] } })))
    }

    const [detailRes, quizRes, listRes] = await Promise.all(requests)
    grammar.value = detailRes.data?.data || null
    rawQuizQuestions.value = quizRes.data?.data?.questions || []
    if (listRes?.data?.data && Array.isArray(listRes.data.data)) {
      allGrammars.value = listRes.data.data
      window.__oxford_grammars_cache = listRes.data.data
    }

    loadLocalProgress()
    // Ensure valid default exercise subtab
    if (translationExercises.value.length) activeExerciseTab.value = 'translations'
    else if (verbConjugationExercises.value.length) activeExerciseTab.value = 'verb_conjugations'
    else if (sentenceBuildingExercises.value.length) activeExerciseTab.value = 'sentence_buildings'
    else if (passiveConversionsExercises.value.length) activeExerciseTab.value = 'passive_conversions'
  } catch (err) {
    console.error('Failed to load grammar detail:', err)
  } finally {
    isLoading.value = false
    isLoadingQuiz.value = false
  }
}

watch(() => route.query.tab, (newTab) => {
  const tab = String(newTab || '').toLowerCase()
  if (VALID_TABS.includes(tab) && activeStudioTab.value !== tab) {
    activeStudioTab.value = tab
  }
})

watch(() => route.params.id, (newId) => {
  if (newId) loadGrammarDetail(newId)
})

onMounted(() => {
  loadGrammarDetail(route.params.id)
})

onUnmounted(() => {
  speech.stopSpeech()
  speech.stopListening()
})
</script>

<style scoped>
.grammar-detail-page {
  min-height: calc(100vh - 100px);
}

.grammar-lesson-pill {
  border-color: rgba(0, 0, 0, 0.08);
  cursor: pointer;
}

.active-grammar-pill {
  border-color: #00b074 !important;
  background-color: rgba(0, 176, 116, 0.1) !important;
  box-shadow: 0 4px 12px rgba(0, 176, 116, 0.14) !important;
}

.grammar-formula-pos {
  background-color: rgba(16, 185, 129, 0.08);
  border-color: rgba(16, 185, 129, 0.3) !important;
}
.grammar-formula-neg {
  background-color: rgba(239, 68, 68, 0.08);
  border-color: rgba(239, 68, 68, 0.3) !important;
}
.grammar-formula-q {
  background-color: rgba(14, 165, 233, 0.08);
  border-color: rgba(14, 165, 233, 0.3) !important;
}
.grammar-formula-code {
  background-color: #f4fbf8;
  color: #0f2a24;
  border-color: #cfe4dc !important;
}

.grammar-ex-card {
  background-color: #f8fcfb;
  border-color: #d6ebe3 !important;
}

.grammar-feedback-box {
  background-color: #ffffff;
  border-color: #d6ebe3 !important;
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

.grammar-drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  z-index: 1060;
}

.grammar-drawer-panel {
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

.grammar-drawer-panel.show {
  transform: translateX(0);
}

.theory-html-content :deep(table),
.passive-html-content :deep(table),
.pronunciation-html-content :deep(table) {
  width: 100%;
  margin-bottom: 1rem;
  border-collapse: collapse;
}

.theory-html-content :deep(table th),
.theory-html-content :deep(table td),
.passive-html-content :deep(table th),
.passive-html-content :deep(table td),
.pronunciation-html-content :deep(table th),
.pronunciation-html-content :deep(table td) {
  padding: 0.6rem 0.8rem;
  border: 1px solid #d6ebe3;
  font-size: 0.875rem;
}

.theory-html-content :deep(table thead),
.passive-html-content :deep(table thead),
.pronunciation-html-content :deep(table thead) {
  background-color: #eef7f4;
  font-weight: 700;
}
</style>

<style>
[data-bs-theme="dark"] .grammar-detail-page .grammar-drawer-panel {
  background: #0d1f1b !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .grammar-detail-page .grammar-lesson-pill {
  border-color: rgba(52, 211, 153, 0.18) !important;
}

[data-bs-theme="dark"] .grammar-detail-page .active-grammar-pill {
  background-color: rgba(16, 185, 129, 0.16) !important;
  border-color: #34d399 !important;
}

[data-bs-theme="dark"] .grammar-detail-page .grammar-formula-code {
  background-color: rgba(7, 20, 17, 0.85) !important;
  color: #6ee7b7 !important;
  border-color: rgba(52, 211, 153, 0.3) !important;
}

[data-bs-theme="dark"] .grammar-detail-page .grammar-ex-card {
  background: linear-gradient(155deg, #102722 0%, #14322b 100%) !important;
  border-color: rgba(52, 211, 153, 0.24) !important;
  color: #e6f4f0 !important;
}

[data-bs-theme="dark"] .grammar-detail-page .grammar-feedback-box {
  background: rgba(7, 20, 17, 0.8) !important;
  border-color: rgba(52, 211, 153, 0.24) !important;
  color: #e2f2ee !important;
}

[data-bs-theme="dark"] .grammar-detail-page .grammar-ex-input,
[data-bs-theme="dark"] .grammar-detail-page .grammar-search-input {
  background: rgba(7, 20, 17, 0.88) !important;
  border-color: rgba(52, 211, 153, 0.3) !important;
  color: #f8fafc !important;
}

[data-bs-theme="dark"] .grammar-detail-page table th,
[data-bs-theme="dark"] .grammar-detail-page table td {
  border-color: rgba(52, 211, 153, 0.22) !important;
  color: #e2f2ee !important;
}

[data-bs-theme="dark"] .grammar-detail-page table thead {
  background-color: rgba(16, 185, 129, 0.15) !important;
}
</style>
