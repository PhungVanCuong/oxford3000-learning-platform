<template>
  <section class="learning-content-section" :class="customClass">
    <div class="container max-w-7xl">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between mb-4 gap-2">
        <div>
          <span class="ox-section-kicker d-inline-flex align-items-center gap-1.5 px-3 py-1 rounded-pill fs-9 fw-bold text-uppercase mb-2">
            <i class="bi bi-stars text-warning"></i> Lộ trình chuẩn quốc tế OxVocab
          </span>
          <h2 class="fw-black text-dark-emphasis mb-1" style="font-size: clamp(1.35rem, 2.5vw, 1.85rem); letter-spacing: -0.02em;">
            Chọn nội dung học
          </h2>
          <p class="text-muted fs-7 mb-0">
            Hệ thống hóa toàn diện Ngữ pháp, Chủ đề thực chiến và Từ vựng phân tầng CEFR A1–C2.
          </p>
        </div>
        <router-link
          to="/curriculum"
          class="btn btn-sm btn-outline-teal rounded-pill px-3.5 py-1.5 fw-bold fs-8 align-self-start align-self-md-end ox-nowrap-btn"
        >
          Khám phá toàn bộ lộ trình <i class="bi bi-arrow-right ms-1"></i>
        </router-link>
      </div>

      <div class="row g-3 g-lg-4">
        <!-- CARD 1: NGỮ PHÁP THEO BẬC CEFR -->
        <div class="col-12 col-md-4">
          <router-link to="/grammar" class="learning-card group text-decoration-none d-flex flex-column h-100 rounded-4 overflow-hidden">
            <div class="learning-card-visual position-relative w-100 overflow-hidden">
              <svg
                viewBox="0 0 480 300"
                xmlns="http://www.w3.org/2000/svg"
                class="learning-svg w-100 h-100 d-block"
                role="img"
                aria-label="Minh họa Ngữ pháp theo bậc CEFR A1 đến C2"
              >
                <defs>
                  <linearGradient id="oxBgGrammar" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#02201a" />
                    <stop offset="52%" stop-color="#064e3b" />
                    <stop offset="100%" stop-color="#0b3b32" />
                  </linearGradient>
                  <radialGradient id="oxGlowGold1" cx="72%" cy="28%" r="55%">
                    <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.32" />
                    <stop offset="60%" stop-color="#10b981" stop-opacity="0.12" />
                    <stop offset="100%" stop-color="#02201a" stop-opacity="0" />
                  </radialGradient>
                  <linearGradient id="oxGoldBar" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fde68a" />
                    <stop offset="50%" stop-color="#fbbf24" />
                    <stop offset="100%" stop-color="#d97706" />
                  </linearGradient>
                  <linearGradient id="oxEmeraldCard" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#0f5142" />
                    <stop offset="100%" stop-color="#052e25" />
                  </linearGradient>
                </defs>

                <!-- Studio Backdrop & Subtle Blueprint Grid -->
                <rect width="480" height="300" fill="url(#oxBgGrammar)" />
                <rect width="480" height="300" fill="url(#oxGlowGold1)" />
                <g stroke="#34d399" stroke-opacity="0.1" stroke-width="1">
                  <line x1="0" y1="60" x2="480" y2="60" />
                  <line x1="0" y1="120" x2="480" y2="120" />
                  <line x1="0" y1="180" x2="480" y2="180" />
                  <line x1="0" y1="240" x2="480" y2="240" />
                  <line x1="80" y1="0" x2="80" y2="300" />
                  <line x1="160" y1="0" x2="160" y2="300" />
                  <line x1="240" y1="0" x2="240" y2="300" />
                  <line x1="320" y1="0" x2="320" y2="300" />
                  <line x1="400" y1="0" x2="400" y2="300" />
                </g>

                <!-- Top Tag -->
                <rect x="28" y="24" width="164" height="28" rx="14" fill="#042f26" stroke="#fbbf24" stroke-opacity="0.65" stroke-width="1.2" />
                <circle cx="44" cy="38" r="4.5" fill="#fbbf24" />
                <text x="56" y="42" fill="#fde68a" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8">
                  GRAMMAR ARCHITECTURE
                </text>

                <!-- Main Syntax Formula Card (S + V + O) -->
                <rect x="28" y="68" width="268" height="136" rx="18" fill="url(#oxEmeraldCard)" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.5" />
                <text x="46" y="94" fill="#6ee7b7" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" letter-spacing="0.6">
                  CẤU TRÚC CÂU CHUẨN HỌC THUẬT
                </text>

                <!-- S - V - O Nodes -->
                <rect x="46" y="110" width="64" height="44" rx="11" fill="#064e3b" stroke="#6ee7b7" stroke-width="1.5" />
                <text x="78" y="130" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="16" font-weight="900">S</text>
                <text x="78" y="145" text-anchor="middle" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Subject</text>

                <path d="M112 132 L128 132" stroke="url(#oxGoldBar)" stroke-width="2.5" stroke-linecap="round" />
                <circle cx="120" cy="132" r="3" fill="#fbbf24" />

                <rect x="130" y="110" width="64" height="44" rx="11" fill="url(#oxGoldBar)" />
                <text x="162" y="130" text-anchor="middle" fill="#02201a" font-family="system-ui, sans-serif" font-size="16" font-weight="900">V</text>
                <text x="162" y="145" text-anchor="middle" fill="#1e293b" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700">Verb/Tense</text>

                <path d="M196 132 L212 132" stroke="url(#oxGoldBar)" stroke-width="2.5" stroke-linecap="round" />
                <circle cx="204" cy="132" r="3" fill="#fbbf24" />

                <rect x="214" y="110" width="64" height="44" rx="11" fill="#064e3b" stroke="#6ee7b7" stroke-width="1.5" />
                <text x="246" y="130" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="16" font-weight="900">O</text>
                <text x="246" y="145" text-anchor="middle" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Object</text>

                <!-- Sub-tags inside syntax card -->
                <rect x="46" y="168" width="108" height="22" rx="11" fill="#03221c" stroke="#10b981" stroke-opacity="0.4" />
                <text x="100" y="183" text-anchor="middle" fill="#d1fae5" font-family="system-ui, sans-serif" font-size="10" font-weight="700">12 Thì Trọng Tâm</text>
                <rect x="162" y="168" width="116" height="22" rx="11" fill="#03221c" stroke="#fbbf24" stroke-opacity="0.45" />
                <text x="220" y="183" text-anchor="middle" fill="#fde68a" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Mệnh Đề &amp; Đảo Ngữ</text>

                <!-- Right Ascending CEFR Ladder (A1 -> C2) -->
                <g transform="translate(314, 44)">
                  <rect x="0" y="0" width="138" height="224" rx="18" fill="#03251e" fill-opacity="0.88" stroke="#fbbf24" stroke-opacity="0.4" stroke-width="1.3" />
                  <text x="69" y="25" text-anchor="middle" fill="#fde68a" font-family="system-ui, sans-serif" font-size="10.5" font-weight="800" letter-spacing="0.8">
                    6 BẬC CHUẨN CEFR
                  </text>
                  <!-- Bars -->
                  <g font-family="system-ui, sans-serif" font-size="11" font-weight="800">
                    <rect x="16" y="38" width="106" height="24" rx="7" fill="url(#oxGoldBar)" />
                    <text x="28" y="54" fill="#02201a">C2</text>
                    <text x="112" y="54" text-anchor="end" fill="#02201a" font-size="9.5">Mastery</text>

                    <rect x="16" y="69" width="98" height="24" rx="7" fill="#f59e0b" fill-opacity="0.9" />
                    <text x="28" y="85" fill="#02201a">C1</text>
                    <text x="104" y="85" text-anchor="end" fill="#02201a" font-size="9.5">Advanced</text>

                    <rect x="16" y="100" width="90" height="24" rx="7" fill="#10b981" />
                    <text x="28" y="116" fill="#02201a">B2</text>
                    <text x="98" y="116" text-anchor="end" fill="#02201a" font-size="9.5">Upper-Int</text>

                    <rect x="16" y="131" width="80" height="24" rx="7" fill="#059669" />
                    <text x="28" y="147" fill="#ffffff">B1</text>

                    <rect x="16" y="162" width="68" height="24" rx="7" fill="#047857" />
                    <text x="28" y="178" fill="#d1fae5">A2</text>

                    <rect x="16" y="193" width="56" height="22" rx="7" fill="#065f46" stroke="#34d399" stroke-opacity="0.5" />
                    <text x="28" y="208" fill="#a7f3d0">A1</text>
                  </g>
                </g>

                <!-- Bottom Practice Pill -->
                <rect x="28" y="220" width="268" height="48" rx="14" fill="#03221c" stroke="#34d399" stroke-opacity="0.35" />
                <circle cx="54" cy="244" r="14" fill="url(#oxGoldBar)" />
                <path d="M49 244 L53 248 L60 240" fill="none" stroke="#02201a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                <text x="78" y="241" fill="#ffffff" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Công thức + Ví dụ + Trắc nghiệm</text>
                <text x="78" y="256" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600">Giải thích song ngữ dễ hiểu từng bước</text>
              </svg>
            </div>

            <div class="learning-card-body p-3.5 p-lg-4 d-flex flex-column flex-grow-1 justify-content-between">
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold ox-card-pill">A1 → C2 Grammar</span>
                  <span class="fs-9 fw-bold text-teal">Có bài tập thực hành</span>
                </div>
                <h3 class="h5 fw-black text-dark-emphasis mb-1.5">Ngữ pháp theo bậc CEFR</h3>
                <p class="text-muted fs-8 mb-3">
                  Nắm chắc toàn bộ cấu trúc câu, các thì, mệnh đề quan hệ và ngữ pháp học thuật phân cấp từ cơ bản đến nâng cao.
                </p>
              </div>
              <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                <span class="fw-bold fs-8 text-teal">Vào học Ngữ pháp</span>
                <span class="learning-arrow rounded-circle d-inline-flex align-items-center justify-content-center">
                  <i class="bi bi-arrow-up-right"></i>
                </span>
              </div>
            </div>
          </router-link>
        </div>

        <!-- CARD 2: TỪ VỰNG THEO CHỦ ĐỀ -->
        <div class="col-12 col-md-4">
          <router-link to="/curriculum" class="learning-card group text-decoration-none d-flex flex-column h-100 rounded-4 overflow-hidden">
            <div class="learning-card-visual position-relative w-100 overflow-hidden">
              <svg
                viewBox="0 0 480 300"
                xmlns="http://www.w3.org/2000/svg"
                class="learning-svg w-100 h-100 d-block"
                role="img"
                aria-label="Minh họa Từ vựng theo chủ đề IELTS và giao tiếp"
              >
                <defs>
                  <linearGradient id="oxBgTopic" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#031e19" />
                    <stop offset="50%" stop-color="#065f46" />
                    <stop offset="100%" stop-color="#042f2e" />
                  </linearGradient>
                  <radialGradient id="oxGlowCenter" cx="50%" cy="52%" r="52%">
                    <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.34" />
                    <stop offset="55%" stop-color="#10b981" stop-opacity="0.18" />
                    <stop offset="100%" stop-color="#031e19" stop-opacity="0" />
                  </radialGradient>
                  <linearGradient id="oxGoldHub" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fef08a" />
                    <stop offset="55%" stop-color="#f59e0b" />
                    <stop offset="100%" stop-color="#b45309" />
                  </linearGradient>
                </defs>

                <rect width="480" height="300" fill="url(#oxBgTopic)" />
                <rect width="480" height="300" fill="url(#oxGlowCenter)" />

                <!-- Orbital Rings -->
                <ellipse cx="240" cy="156" rx="176" ry="92" fill="none" stroke="#6ee7b7" stroke-opacity="0.22" stroke-width="1.3" stroke-dasharray="5 5" />
                <ellipse cx="240" cy="156" rx="118" ry="62" fill="none" stroke="#fbbf24" stroke-opacity="0.35" stroke-width="1.4" />

                <!-- Top Header Badge -->
                <rect x="144" y="18" width="192" height="28" rx="14" fill="#03251f" stroke="#fbbf24" stroke-opacity="0.65" stroke-width="1.2" />
                <text x="240" y="36" text-anchor="middle" fill="#fde68a" font-family="system-ui, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8">
                  THEMATIC LEXICON • IELTS
                </text>

                <!-- Connector Lines from Hub to 4 Topic Pods -->
                <g stroke="#fbbf24" stroke-opacity="0.55" stroke-width="1.8">
                  <line x1="185" y1="132" x2="122" y2="96" />
                  <line x1="295" y1="132" x2="358" y2="96" />
                  <line x1="185" y1="180" x2="122" y2="218" />
                  <line x1="295" y1="180" x2="358" y2="218" />
                </g>

                <!-- Central 3D Golden Hexagon / Core Badge -->
                <rect x="174" y="114" width="132" height="84" rx="22" fill="#032821" stroke="url(#oxGoldHub)" stroke-width="2.5" />
                <rect x="184" y="124" width="112" height="64" rx="16" fill="url(#oxGoldHub)" />
                <text x="240" y="152" text-anchor="middle" fill="#02201a" font-family="system-ui, sans-serif" font-size="18" font-weight="900">20+ CHỦ ĐỀ</text>
                <text x="240" y="172" text-anchor="middle" fill="#1e293b" font-family="system-ui, sans-serif" font-size="10.5" font-weight="800">100 CHẶNG THỰC CHIẾN</text>

                <!-- Pod 1: Education & Academic -->
                <g transform="translate(26, 62)">
                  <rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" stroke-opacity="0.6" stroke-width="1.3" />
                  <circle cx="28" cy="29" r="15" fill="#10b981" fill-opacity="0.25" stroke="#6ee7b7" />
                  <path d="M20 28 L28 23 L36 28 L28 33 Z M23 31 V35 C23 37 33 37 33 35 V31" fill="none" stroke="#fde68a" stroke-width="1.6" stroke-linejoin="round" />
                  <text x="50" y="26" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11.5" font-weight="800">Education</text>
                  <text x="50" y="41" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Giáo dục &amp; Học thuật</text>
                </g>

                <!-- Pod 2: Science & Tech -->
                <g transform="translate(326, 62)">
                  <rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" stroke-opacity="0.6" stroke-width="1.3" />
                  <circle cx="28" cy="29" r="15" fill="#fbbf24" fill-opacity="0.2" stroke="#fbbf24" />
                  <rect x="22" y="23" width="12" height="12" rx="2.5" fill="none" stroke="#fde68a" stroke-width="1.7" />
                  <text x="50" y="26" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11.5" font-weight="800">Technology</text>
                  <text x="50" y="41" fill="#fde68a" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Khoa học &amp; AI</text>
                </g>

                <!-- Pod 3: Business & Career -->
                <g transform="translate(26, 194)">
                  <rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" stroke-opacity="0.6" stroke-width="1.3" />
                  <circle cx="28" cy="29" r="15" fill="#fbbf24" fill-opacity="0.2" stroke="#fbbf24" />
                  <rect x="21" y="25" width="14" height="10" rx="2" fill="none" stroke="#fde68a" stroke-width="1.6" />
                  <path d="M25 25 V22 H31 V25" fill="none" stroke="#fde68a" stroke-width="1.5" />
                  <text x="50" y="26" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11.5" font-weight="800">Work &amp; Biz</text>
                  <text x="50" y="41" fill="#fde68a" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Công sở &amp; Kinh tế</text>
                </g>

                <!-- Pod 4: Environment & Travel -->
                <g transform="translate(326, 194)">
                  <rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" stroke-opacity="0.6" stroke-width="1.3" />
                  <circle cx="28" cy="29" r="15" fill="#10b981" fill-opacity="0.25" stroke="#6ee7b7" />
                  <circle cx="28" cy="29" r="7.5" fill="none" stroke="#6ee7b7" stroke-width="1.5" />
                  <path d="M20.5 29 H35.5 M28 21.5 C30.5 24 30.5 34 28 36.5" fill="none" stroke="#6ee7b7" stroke-width="1.3" />
                  <text x="50" y="26" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11.5" font-weight="800">Global Life</text>
                  <text x="50" y="41" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600">Đời sống &amp; Xã hội</text>
                </g>

                <!-- Bottom Strip -->
                <rect x="148" y="262" width="184" height="24" rx="12" fill="#02201a" stroke="#34d399" stroke-opacity="0.4" />
                <text x="240" y="278" text-anchor="middle" fill="#d1fae5" font-family="system-ui, sans-serif" font-size="10" font-weight="700">
                  Collocations • Thẻ 3D • Quiz Mở Chặng
                </text>
              </svg>
            </div>

            <div class="learning-card-body p-3.5 p-lg-4 d-flex flex-column flex-grow-1 justify-content-between">
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold ox-card-pill">Topic Roadmap</span>
                  <span class="fs-9 fw-bold text-teal">Mở khóa từng chặng</span>
                </div>
                <h3 class="h5 fw-black text-dark-emphasis mb-1.5">Từ vựng theo chủ đề</h3>
                <p class="text-muted fs-8 mb-3">
                  Chinh phục từ vựng và cụm Collocations ăn điểm IELTS theo từng nhóm chủ đề thực tế kèm thẻ 3D &amp; bài kiểm tra.
                </p>
              </div>
              <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                <span class="fw-bold fs-8 text-teal">Chọn Chủ đề học ngay</span>
                <span class="learning-arrow rounded-circle d-inline-flex align-items-center justify-content-center">
                  <i class="bi bi-arrow-up-right"></i>
                </span>
              </div>
            </div>
          </router-link>
        </div>

        <!-- CARD 3: TỪ VỰNG THEO BẬC CEFR -->
        <div class="col-12 col-md-4">
          <router-link to="/cefr-vocabulary" class="learning-card group text-decoration-none d-flex flex-column h-100 rounded-4 overflow-hidden">
            <div class="learning-card-visual position-relative w-100 overflow-hidden">
              <svg
                viewBox="0 0 480 300"
                xmlns="http://www.w3.org/2000/svg"
                class="learning-svg w-100 h-100 d-block"
                role="img"
                aria-label="Minh họa Từ vựng Oxford 3000 theo bậc CEFR"
              >
                <defs>
                  <linearGradient id="oxBgCefr" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#021f1a" />
                    <stop offset="48%" stop-color="#064e3b" />
                    <stop offset="100%" stop-color="#0f3d33" />
                  </linearGradient>
                  <radialGradient id="oxGlowTopRight" cx="78%" cy="24%" r="52%">
                    <stop offset="0%" stop-color="#fde047" stop-opacity="0.36" />
                    <stop offset="60%" stop-color="#10b981" stop-opacity="0.14" />
                    <stop offset="100%" stop-color="#021f1a" stop-opacity="0" />
                  </radialGradient>
                  <linearGradient id="oxCard3d" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#0d6e57" />
                    <stop offset="100%" stop-color="#043329" />
                  </linearGradient>
                  <linearGradient id="oxGoldCrown" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fef08a" />
                    <stop offset="50%" stop-color="#fbbf24" />
                    <stop offset="100%" stop-color="#d97706" />
                  </linearGradient>
                </defs>

                <rect width="480" height="300" fill="url(#oxBgCefr)" />
                <rect width="480" height="300" fill="url(#oxGlowTopRight)" />

                <!-- Top Badge -->
                <rect x="28" y="24" width="182" height="28" rx="14" fill="#03261f" stroke="#fbbf24" stroke-opacity="0.65" stroke-width="1.2" />
                <circle cx="44" cy="38" r="4.5" fill="#34d399" />
                <text x="56" y="42" fill="#fde68a" font-family="system-ui, sans-serif" font-size="11" font-weight="800" letter-spacing="0.8">
                  OXFORD 3000™ • CEFR TIERS
                </text>

                <!-- 3D Flashcard Preview Floating Left -->
                <g transform="translate(28, 70)">
                  <!-- Shadow Back Card -->
                  <rect x="12" y="10" width="212" height="134" rx="18" fill="#021b16" fill-opacity="0.65" stroke="#fbbf24" stroke-opacity="0.3" />
                  <!-- Front 3D Card -->
                  <rect x="0" y="0" width="212" height="134" rx="18" fill="url(#oxCard3d)" stroke="#6ee7b7" stroke-opacity="0.65" stroke-width="1.5" />
                  <rect x="16" y="16" width="50" height="20" rx="10" fill="url(#oxGoldCrown)" />
                  <text x="41" y="30" text-anchor="middle" fill="#02201a" font-family="system-ui, sans-serif" font-size="10.5" font-weight="900">B2 • C1</text>
                  <text x="194" y="30" text-anchor="end" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="10" font-weight="700">3D CARD</text>

                  <text x="16" y="64" fill="#ffffff" font-family="system-ui, sans-serif" font-size="22" font-weight="900" letter-spacing="-0.3">resilient</text>
                  <text x="16" y="84" fill="#fde68a" font-family="monospace" font-size="12" font-weight="700">/rɪˈzɪl.jənt/ • adj</text>
                  <text x="16" y="108" fill="#d1fae5" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600">Kiên cường, phục hồi nhanh</text>
                </g>

                <!-- Ascending Milestone Curve & CEFR Steps Right -->
                <path
                  d="M262 232 C298 224, 314 196, 344 172 C374 148, 396 112, 428 66"
                  fill="none"
                  stroke="url(#oxGoldCrown)"
                  stroke-width="3.5"
                  stroke-linecap="round"
                />

                <!-- Milestone Nodes A1 -> C2 -->
                <g font-family="system-ui, sans-serif" font-weight="900" text-anchor="middle">
                  <g transform="translate(268, 228)">
                    <circle r="16" fill="#065f46" stroke="#6ee7b7" stroke-width="1.8" />
                    <text y="4" fill="#ffffff" font-size="11">A1</text>
                  </g>
                  <g transform="translate(302, 202)">
                    <circle r="16" fill="#047857" stroke="#6ee7b7" stroke-width="1.8" />
                    <text y="4" fill="#ffffff" font-size="11">A2</text>
                  </g>
                  <g transform="translate(336, 172)">
                    <circle r="17" fill="#059669" stroke="#a7f3d0" stroke-width="1.8" />
                    <text y="4" fill="#ffffff" font-size="11.5">B1</text>
                  </g>
                  <g transform="translate(368, 138)">
                    <circle r="18" fill="#10b981" stroke="#fde68a" stroke-width="2" />
                    <text y="4" fill="#02201a" font-size="12">B2</text>
                  </g>
                  <g transform="translate(398, 102)">
                    <circle r="19" fill="#f59e0b" stroke="#fef08a" stroke-width="2" />
                    <text y="4" fill="#02201a" font-size="12">C1</text>
                  </g>
                  <g transform="translate(428, 62)">
                    <circle r="22" fill="url(#oxGoldCrown)" stroke="#ffffff" stroke-width="2.2" />
                    <text y="5" fill="#02201a" font-size="13">C2</text>
                  </g>
                </g>

                <!-- Bottom Stats Pill -->
                <rect x="28" y="226" width="212" height="46" rx="14" fill="#03241d" stroke="#34d399" stroke-opacity="0.4" />
                <text x="44" y="246" fill="#fde68a" font-family="system-ui, sans-serif" font-size="12" font-weight="800">3.000+ Từ Cốt Lõi Oxford</text>
                <text x="44" y="262" fill="#a7f3d0" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600">Phát âm US • Luyện nói • Ôn SRS</text>
              </svg>
            </div>

            <div class="learning-card-body p-3.5 p-lg-4 d-flex flex-column flex-grow-1 justify-content-between">
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="badge rounded-pill px-2.5 py-1 fs-9 fw-bold ox-card-pill">Oxford 3000™</span>
                  <span class="fs-9 fw-bold text-teal">Đầy đủ IPA &amp; Giọng US</span>
                </div>
                <h3 class="h5 fw-black text-dark-emphasis mb-1.5">Từ vựng theo bậc CEFR</h3>
                <p class="text-muted fs-8 mb-3">
                  Học trọn bộ từ vựng cốt lõi phân tầng chuẩn châu Âu A1–C2 với thẻ lật 3D, nhận diện phát âm và kiểm tra phản xạ.
                </p>
              </div>
              <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                <span class="fw-bold fs-8 text-teal">Học theo bậc A1–C2</span>
                <span class="learning-arrow rounded-circle d-inline-flex align-items-center justify-content-center">
                  <i class="bi bi-arrow-up-right"></i>
                </span>
              </div>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
defineProps({
  customClass: {
    type: String,
    default: 'my-4'
  }
})
</script>

<style scoped>
.ox-section-kicker {
  background: rgba(0, 176, 116, 0.12);
  color: #047857;
  border: 1px solid rgba(0, 176, 116, 0.28);
}

.learning-card {
  background: var(--ox-surface-1, #ffffff);
  border: 1px solid var(--ox-border, #e2ece9);
  box-shadow: 0 8px 24px rgba(2, 32, 26, 0.06);
  transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.28s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.28s ease;
}

.learning-card:hover {
  transform: translateY(-6px);
  border-color: #10b981;
  box-shadow: 0 18px 36px rgba(6, 78, 59, 0.18), 0 0 0 1px rgba(251, 191, 36, 0.35);
}

.learning-card-visual {
  aspect-ratio: 16 / 10;
  background: #02201a;
}

.learning-svg {
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.learning-card:hover .learning-svg {
  transform: scale(1.03);
}

.ox-card-pill {
  background: rgba(0, 176, 116, 0.12);
  color: #065f46;
  border: 1px solid rgba(0, 176, 116, 0.25);
}

.learning-arrow {
  width: 32px;
  height: 32px;
  background: rgba(0, 176, 116, 0.12);
  color: #00b074;
  transition: all 0.24s ease;
}

.learning-card:hover .learning-arrow {
  background: linear-gradient(135deg, #10b981, #059669);
  color: #ffffff;
  transform: translate(2px, -2px);
}
</style>

<style>
[data-bs-theme="dark"] .learning-content-section .ox-section-kicker {
  background: rgba(16, 185, 129, 0.16) !important;
  color: #6ee7b7 !important;
  border-color: rgba(110, 231, 183, 0.3) !important;
}

[data-bs-theme="dark"] .learning-content-section .learning-card {
  background: #1c2826 !important;
  border-color: #283a37 !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36) !important;
}

[data-bs-theme="dark"] .learning-content-section .learning-card:hover {
  border-color: #34d399 !important;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(251, 191, 36, 0.45) !important;
}

[data-bs-theme="dark"] .learning-content-section .ox-card-pill {
  background: rgba(16, 185, 129, 0.18) !important;
  color: #6ee7b7 !important;
  border-color: rgba(110, 231, 183, 0.32) !important;
}

[data-bs-theme="dark"] .learning-content-section .learning-card .border-top {
  border-top-color: #283a37 !important;
}
</style>
