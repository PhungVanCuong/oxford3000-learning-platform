# 🎓 OXVOCAB™ — NỀN TẢNG HỌC TIẾNG ANH ĐA NỀN TẢNG TOÀN DIỆN (WEB + MOBILE + ADMIN)

### *Full-Stack Monorepo Architecture: Vue 3 (Vite 8) + React Native (Expo SDK 58 / Expo Go) + Laravel 13 API + MySQL 8 + Google Gemini AI + Google OAuth 2.0*

[![Vue 3](https://img.shields.io/badge/Web-Vue%203.5%20%2B%20Vite%208-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![React Native](https://img.shields.io/badge/Mobile-React%20Native%200.88%20%2B%20Expo%2058-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Laravel 13](https://img.shields.io/badge/Backend-Laravel%2013%20API-ff2d20?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com/)
[![MySQL 8](https://img.shields.io/badge/Database-MySQL%208.0-00758f?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Google Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini-4285f4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Google OAuth 2.0](https://img.shields.io/badge/Auth-Google%20OAuth%202.0-ea4335?style=for-the-badge&logo=google&logoColor=white)](https://developers.google.com/identity)
[![License](https://img.shields.io/badge/License-MIT-00b074?style=for-the-badge)](LICENSE)

---

## 📌 MỤC LỤC

1. [Tổng Quan Dự Án & Kiến Trúc Đa Nền Tảng](#1-tổng-quan-dự-án--kiến-trúc-đa-nền-tảng)
2. [Hệ Sinh Thái Tính Năng Đầy Đủ (Web & Mobile 1-1 Parity)](#2-hệ-sinh-thái-tính-năng-đầy-đủ-web--mobile-1-1-parity)
3. [Bảng Phím Tắt Thẻ 3D Chuẩn (Hỗ Trợ Telex/VNI)](#3-bảng-phím-tắt-thẻ-3d-chuẩn-hỗ-trợ-telexvni)
4. [Công Nghệ Sử Dụng (Tech Stack Chi Tiết)](#4-công-nghệ-sử-dụng-tech-stack-chi-tiết)
5. [Cơ Sở Dữ Liệu MySQL & Kho Học Liệu](#5-cơ-sở-dữ-liệu-mysql--kho-học-liệu)
6. [Hướng Dẫn Khởi Chạy Nhanh 1-Click Trên Windows (.bat)](#6-hướng-dẫn-khởi-chạy-nhanh-1-click-trên-windows-bat)
7. [Hướng Dẫn Cài Đặt & Khởi Chạy Thủ Công (Web, Backend, Mobile)](#7-hướng-dẫn-cài-đặt--khởi-chạy-thủ-công-web-backend-mobile)
8. [Cấu Hình Biến Môi Trường (.env) & Google OAuth 2.0](#8-cấu-hình-biến-môi-trường-env--google-oauth-20)
9. [Cấu Trúc Thư Mục Monorepo](#9-cấu-trúc-thư-mục-monorepo)
10. [Danh Mục RESTful API Endpoints Thực Tế](#10-danh-mục-restful-api-endpoints-thực-tế)
11. [Hệ Thống Quản Trị Admin (11 Mô-đun & RBAC 5 Vai Trò)](#11-hệ-thống-quản-trị-admin-11-mô-đun--rbac-5-vai-trò)
12. [Kiểm Thử & Xác Minh Chất Lượng](#12-kiểm-thử--xác-minh-chất-lượng)
13. [Xử Lý Sự Cố Thường Gặp (Troubleshooting)](#13-xử-lý-sự-cố-thường-gặp-troubleshooting)
14. [Thông Tin Tác Giả & Giấy Phép](#14-thông-tin-tác-giả--giấy-phép)

---

## 📖 1. TỔNG QUAN DỰ ÁN & KIẾN TRÚC ĐA NỀN TẢNG

**OXVOCAB™** là hệ sinh thái học tiếng Anh toàn diện theo kiến trúc **Monorepo tách biệt hoàn toàn 3 lớp** dùng chung một nguồn sự thật duy nhất là **Laravel REST API + MySQL**:

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│                           OXVOCAB™ FULL-STACK MONOREPO                           │
├──────────────────────────┬───────────────────────────┬───────────────────────────┤
│   WEB SPA (frontend/)    │   MOBILE APP (mobile/)    │    BACKEND (backend/)     │
│  Vue 3.5 + Vite 8 + Pinia│ React Native + Expo SDK 58│ Laravel 13 + Sanctum + AI │
│  • 23 Màn hình Học viên  │  • 100% JavaScript thuần  │  • 25 API Controllers     │
│  • 11 Mô-đun Admin       │  • Chạy thẳng Expo Go     │  • 4 Core Services        │
│  • Bootstrap 5 + Tailwind│  • 23 User + 11 Admin 1-1 │  • 17 Idempotent Migrations│
│  • Dark/Light + Teleport │  • LAN / Tunnel 1-Click   │  • MySQL 8 (oxford_english)│
└─────────────┬────────────┴─────────────┬─────────────┴─────────────┬─────────────┘
              │                          │                           │
              └──────────────────────────┴───────────────────────────┘
                     Đồng bộ Real-time: XP • Streak • Lịch sử • Thông báo
                     Sổ từ cá nhân • Tiến độ học • Phòng thi Đấu trường Web+Mobile
```

### Quy tắc kiến trúc Monorepo bắt buộc
- **`backend/`**: Chứa 100% mã nguồn Laravel API (PHP, Artisan, Controllers, Models, Services, Migrations, Seeders, Vendor). Mọi lệnh `php artisan` / `composer` chạy trong `backend/`.
- **`frontend/`**: Chứa 100% mã nguồn Web SPA Vue 3 + Vite (Components, Views, Pinia Stores, Composables, Router, Assets). Mọi lệnh `npm` cho Web chạy trong `frontend/`.
- **`mobile/`**: Chứa 100% mã nguồn Mobile React Native (JavaScript thuần `.js`/`.jsx`, Expo SDK 58 Managed Workflow, Expo Go 58.0.5) cùng các script hỗ trợ LAN/QR/Watchdog trong `mobile/scripts/`.
- **Thư mục gốc**: Chỉ chứa `backend/`, `frontend/`, `mobile/`, `Tài liệu tiếng Anh/`, các file cấu hình gốc và bộ launcher `.bat` (`start.bat`, `start-mobile.bat`, `start-mobile-tunnel.bat`).

---

## 🌟 2. HỆ SINH THÁI TÍNH NĂNG ĐẦY ĐỦ (WEB & MOBILE 1-1 PARITY)

### 2.1. Hệ thống Học Từ Vựng & Thẻ 3D Song Ngữ Đa Giác Quan
- **Thẻ Flashcard 3D thế hệ mới (Web & Mobile)**:
  - Mặt trước nền Emerald Dark sang trọng hiển thị từ tiếng Anh, phiên âm IPA Mỹ, từ loại, bậc CEFR, trạng thái ghi nhớ, nút nghe US/UK, câu ví dụ song ngữ (chạm từng từ để tra nhanh), nút Copy và Tra nhanh.
  - Mặt sau dịu mắt chuẩn tương phản **WCAG AA** (Dark Mode: `#102A24` / Light Mode: `#F1F7F5` — không chói trắng), hiển thị đầy đủ **Nghĩa tiếng Việt**, định nghĩa phụ, **Mẫu câu/Cấu trúc (`pattern`)**, **Bản dịch câu ví dụ song ngữ Anh–Việt**, danh sách ví dụ thực tế, và **ô Gõ lại từ (Active Recall) + nút Xem kết quả** mà không làm lật ngược thẻ.
  - **Cơ chế Cập nhật Lạc quan + Hàng đợi tuần tự (`useCardStatusQueue`)**: Bấm liên tục `Đã nhớ` / `Cần ôn` chuyển thẻ tức thì mà không bao giờ giật lùi về thẻ đầu tiên, đồng thời đồng bộ an toàn toàn bộ tiến độ & XP xuống MySQL.
  - Trên Android/iOS (Expo Go), áp dụng nội suy 3D `perspective: 1000` kết hợp `rotateY` + `frontOpacity`/`backOpacity` + `zIndex` để lật mượt 100% không bị trắng/mất mặt sau, và tự động chuyển sang **Chế độ Gõ Từ Linh Hoạt phía trên bàn phím** (`overflow: visible`, giữ nguyên focus `TextInput`) để không bao giờ bị cắt chữ khi mở bàn phím.
- **Lộ trình 25 Chủ đề IELTS (`CurriculumRoadmap` & `CurriculumStageDetail`)**: 25 chủ đề chuyên sâu x 10 chặng/chủ đề (~5.000 thuật ngữ & Collocations), tích hợp 5 tab Studio: *Thẻ 3D, Danh sách, Nghe & Viết, Luyện nói AI, Trắc nghiệm mở chặng*.
- **Từ vựng phân tầng CEFR 6 bậc A1–C2 (`CefrVocabulary`)**: Đầy đủ **4.922 từ vựng** (A1: 890 từ / 45 bài, A2: 792 từ / 40 bài, B1: 688 từ / 34 bài, B2: 530 từ / 27 bài, C1: 1.300 từ / 65 bài, C2: 722 từ / 36 bài) đồng bộ trực tiếp với bản chỉnh sửa/bổ sung từ Admin (`/api/cefr/overrides`).
- **Học theo ngày (`DailyStudy`)**: Phân bổ kho **Oxford 3000™** linh hoạt theo nhịp độ 15 hoặc 20 từ/ngày (150–200 ngày) kèm Thẻ 3D, Danh sách, Nghe viết, Luyện nói và Quiz ngày.
- **25 Chủ đề Từ vựng Oxford (`TopicRoadmap` & `TopicDetail`)**: Phân loại từ vựng theo 25 nhóm chủ đề cốt lõi kèm Quiz kiểm tra.
- **Cụm động từ & Thành ngữ (`PhrasalVerbs`)**: **945 cụm từ & Phrasal Verbs** kèm lọc danh mục, tìm kiếm, Thẻ 3D, Danh sách và bài tập điền cụm từ.

### 2.2. Kỹ Năng Nghe – Nói – Đọc – Viết – Ngữ Pháp – Phát Âm
- **Chuyên đề Ngữ pháp (`Grammar` & `GrammarDetail`)**: Hệ thống chuyên đề 12 thì & ngữ pháp trọng tâm có công thức `(+)/(-)/(?)`, lý thuyết chi tiết, thể chủ động/bị động, ghi chú phát âm đuôi `-ed`/`-s/es`, ví dụ song ngữ, **Luyện đặt câu & dịch câu chấm bằng AI Gemini**, và **Trắc nghiệm 3 cấp độ Dễ / Vừa / Khó**.
- **Nghe chép chính tả (`Dictation`)**: **6 danh mục, 7 bài luyện nghe, 293 câu** có dịch nghĩa tiếng Việt, tùy chỉnh tốc độ `0.7x / 0.9x / 1.0x`, đối chiếu sai khác từng từ (`dictationDiff`) và lưu tiến độ tự động.
- **Luyện viết Studio (`WritingPractice`)**: Bảng luyện viết 4 dòng kẻ HiDPI (`WritingCanvas` cảm ứng mượt trên cả Web & Mobile) + chế độ luyện viết câu theo từ khóa được AI đánh giá và góp ý chi tiết.
- **Bảng 44 Âm IPA Quốc tế (`Ipa`)**: Đủ 44 âm (12 nguyên âm đơn, 8 nguyên âm đôi, 15 phụ âm hữu thanh, 9 phụ âm vô thanh) kèm hướng dẫn khẩu hình tiếng Việt chi tiết và phát âm mẫu.
- **Mẹo học siêu tốc (`Tips`)**: Tổng hợp bí kíp ghi nhớ từ vựng, phát âm, ngữ pháp và làm bài trắc nghiệm theo chuyên mục.

### 2.3. Công Cụ Thông Minh, Cá Nhân Hóa & Gamification Real-Time
- **Từ điển Tra nhanh Song ngữ Anh ↔ Việt (`QuickLookupPopup` & `Dictionary`)**:
  - Trên Web: Bôi đen bất kỳ từ/cụm từ tiếng Anh hoặc tiếng Việt có dấu nào ở bất kỳ đâu -> bật popup tra nhanh tức thì.
  - Trên Mobile: Chạm trực tiếp vào từ trong thẻ/câu ví dụ hoặc tra trong màn hình Từ điển.
  - Tự động tìm từ điển cục bộ + MySQL; nếu chưa có sẽ gọi **AI Gemini (`/api/ai/translate`)** dịch chi tiết đầy đủ ngữ cảnh, ghi chú ngữ pháp và cho phép lưu 1 chạm vào Sổ tay cá nhân.
- **Gia sư AI Chatbot đa lượt theo ngữ cảnh (`AiAssistantModal` trên Web & Tab giữa `AiChatScreen` trên Mobile)**:
  - Hỗ trợ tạo/lưu/xem lại/xóa nhiều phiên hội thoại trong MySQL (`ai_chat_sessions`, `ai_chat_messages`).
  - Trên Web: kéo thả cố định trên viewport bằng `<Teleport to="body">`, không bị trôi khi cuộn trang hay đè lên thanh Menu Mobile.
  - Trên Mobile: tích hợp trực tiếp vào **Tab giữa nổi bật `AI Chat`** trên thanh Bottom Tab Bar 5 tab cố định (gỡ bỏ bong bóng tròn nổi, giữ nguyên thanh Menu đáy xuyên suốt mọi màn hình con trong Nested Tab Stacks).
- **Hệ thống Rank 10 Bậc chuẩn LMHT, BXH Đa Bộ Lọc & Hồ Sơ Công Khai (Web + Mobile)**:
  - Đủ **10 bậc Rank** (`Iron → Bronze → Silver → Gold → Platinum → Emerald → Diamond` chia đoàn `IV → I`, cùng `Master → Grandmaster → Challenger` tính điểm `LP`) kèm **Huy hiệu Cánh Giáp SVG sắc nét (`RankBadge`)** và **Modal Lộ trình 10 bậc Rank (`RankRoadmapModal`)**.
  - **Bảng Xếp Hạng đa bộ lọc (`/api/leaderboard`)**: lọc 5 chế độ (`Tổng XP`, `Đấu trường`, `Từ vựng`, `Chuỗi ngày`, `Ngữ pháp`), 4 mốc thời gian (`Hôm nay`, `Tuần`, `Tháng`, `Tất cả`), lọc 10 bậc Rank, tìm kiếm & phân trang SQL.
  - **Xem Hồ Sơ Công Khai (`PublicProfileModal` / `/api/users/{id}/public-profile`)**: bấm vào Avatar/Tên bất kỳ trên BXH hoặc phòng Đấu trường để xem ngay hạng Rank, ngọn lửa Streak, 7 thanh tiến độ học tập, CEFR A1–C2 và thành tích (tuyệt đối ẩn email/mật khẩu/thông tin riêng tư).
- **Điểm Danh Tích Lửa Streak Tiến Hóa 7 Cấp & Tổng Quan Hoạt Động (`/api/activity/checkin`, `/api/profile/full-progress`)**:
  - Điểm danh hằng ngày 1 chạm nhận `+25 XP` (kèm thưởng mốc 3/7/14/30/60/100 ngày), nuôi **Ngọn Lửa Streak 7 cấp độ** từ Tia Lửa Khởi Đầu → Lửa Rực Cháy → Siêu Tân Tinh → **Lửa Xanh Plasma (30+ ngày)** → **Hỏa Thần Huyền Thoại (60+ ngày)**.
- **Sổ tay Từ vựng Cá nhân (`VocabularyNotebook`) & Ôn tập Ngắt quãng SRS (`ReviewSpacedRepetition`)**: Lưu & chỉnh sửa từ cá nhân đồng bộ tài khoản, ôn lại bằng Thẻ 3D và lịch trình Spaced Repetition 4 mức độ (*Quên / Khó / Nhớ / Rất dễ*).
- **Đấu trường Trắc nghiệm Real-time Xuyên Nền Tảng (`Arena` & `ArenaRoom`)**:
  - Người chơi trên **Web** và **Mobile App** vào chung 1 phòng bằng mã phòng 6 ký tự (hỗ trợ phòng công khai & phòng riêng có mật khẩu, sửa cấu hình phòng trực tiếp & chuyển quyền chủ phòng).
  - Bộ đề đồng nhất cho mọi người chơi (`arena_room_questions`), heartbeat 1.5s gọi `session_write_close()` chống khóa chéo, sẵn sàng/đếm ngược/kick/chat phòng chờ, bảng xếp hạng Live Podium.
- **Trung tâm Thông báo Real-time (`NotificationBell`), Toast & Lịch sử học tập 6 nhóm (`HistoryStudy`)**:
  - Lưu chi tiết 100% bài đã làm (`learning_histories.detail_payload` JSON) cho Thẻ 3D, Nghe chép, Luyện viết, Ngữ pháp, Quiz và Đấu trường kèm Modal xem lại từng câu đúng/sai.
  - Gom nhóm thông báo thẻ 3D thông minh chống spam, hỗ trợ lọc tab (`Tất cả`, `Chưa đọc`, `XP & Bài học`, `Chỉnh sửa`, `Hệ thống`), tải cuốn chiếu phân trang và đẩy thông báo Broadcast từ Admin.
- **Studio Giọng Đọc Song Ngữ Đa Cảm Xúc & Thống Kê Năng Suất (`Profile`, `ActivityStats`, `KnowledgeTree`)**:
  - Tùy chỉnh riêng **giới tính Nam/Nữ** cho cả Tiếng Anh & Tiếng Việt, **6 cảm xúc** (*Dễ thương, Vui vẻ, Gia sư chuẩn, Ấm áp, Chậm luyện nghe, Nhanh phản xạ*), **9 mức tốc độ (`0.5x–2.0x`)**, cao độ & âm lượng đồng bộ MySQL (`user_audio_settings`) + proxy cache TTS (`/api/tts/speak`) + Smart Bilingual Segmenter.
  - Đầy đủ 7 thanh tiến độ học tập, CEFR A1–C2, biểu đồ 7/30 ngày, **GitHub Heatmap 365 ngày**, nhật ký XP (`user_xp_logs`) và Cây Tri Thức 30 cấp độ.

---

## ⌨️ 3. BẢNG PHÍM TẮT THẺ 3D CHUẨN (HỖ TRỢ TELEX/VNI)

Toàn bộ phím tắt xử lý theo **`event.code`** (hoạt động chính xác 100% ngay cả khi đang bật bộ gõ tiếng Việt Telex/VNI) và tự động tạm tắt khi người dùng đang gõ trong ô input, tìm kiếm hoặc AI Chatbot:

| Chức năng | Phím tắt chính | Phím phụ | Ghi chú |
| :--- | :---: | :---: | :--- |
| **Lật thẻ 3D** | `Space` | Click vùng trống | Tự chặn cuộn trang khi nhấn `Space` |
| **Thẻ trước** | `A` | `←` (ArrowLeft) | Di chuyển lùi thẻ |
| **Thẻ tiếp theo** | `D` | `→` (ArrowRight) | Di chuyển tới thẻ kế tiếp |
| **Nghe phát âm US** | `Q` | — | Phát âm tiếng Anh chuẩn |
| **Luyện nói AI** | `E` | — | Bật/tắt Microphone chấm phát âm |
| **Đánh dấu Đã nhớ** | `S` | — | Lưu tiến độ + tự chuyển thẻ kế tiếp |
| **Đánh dấu Cần ôn** | `W` | — | Đưa vào ôn tập + tự chuyển thẻ kế tiếp |

---

## 🛠️ 4. CÔNG NGHỆ SỬ DỤNG (TECH STACK CHI TIẾT)

### 4.1. Backend API (`backend/`)
| Công nghệ | Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **PHP** | `^8.2 \| ^8.3 \| ^8.4` | Runtime server |
| **Laravel Framework** | `^13.17` | RESTful API, Middleware, Eloquent ORM, Transactions |
| **Laravel Sanctum** | `^4.0` | Xác thực Bearer Token song song Session/Cookie cho Web + Mobile |
| **MySQL** | `8.0+` | CSDL quan hệ `oxford_english` (`utf8mb4_unicode_ci`) |
| **Google Gemini API** | `Gemini Flash` | Gia sư AI đa lượt, dịch song ngữ Anh↔Việt, chấm câu viết/dịch, tạo ví dụ Admin |
| **Google OAuth 2.0** | Native OAuth | Đăng nhập Google Popup (Web) & Expo AuthSession (Mobile) |

### 4.2. Web Frontend (`frontend/`)
| Công nghệ | Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **Vue 3** | `^3.5.44` | SPA Composition API (`<script setup>`) |
| **Vite** | `^8.3.4` | Bundler & HMR tốc độ cao |
| **Pinia** | `^4.1.0` | 9 Stores quản lý trạng thái toàn cục |
| **Vue Router** | `^5.4.0` | Điều hướng SPA + Route Guard cho User & Admin RBAC |
| **Bootstrap + Tailwind CSS** | `5.3.8` / `4.3.3` | Responsive UI, Emerald Dark & Light Mode, Icons |
| **Axios + Web Speech API** | `^1.20.0` / Native | Gọi API + TTS Anh/Việt & Speech Recognition |

### 4.3. Mobile App (`mobile/`)
| Công nghệ | Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **Expo SDK** | `~58.1.3` (Expo Go `58.0.5`) | Managed Workflow chạy trực tiếp bằng quét QR, không cần build native |
| **React Native & React** | `0.88.2` / `19.3.0` | 100% JavaScript thuần (`.js`/`.jsx`), không dùng TypeScript |
| **React Navigation** | `^7.x` (Native Stack + Bottom Tabs) | Điều hướng mượt cho 23 User + 11 Admin screens |
| **Expo Core Modules** | `expo-speech`, `expo-audio`, `expo-haptics`, `expo-clipboard`, `expo-linear-gradient`, `expo-auth-session` | Phát âm TTS, ghi âm luyện nói, rung phản hồi, gradient, Google Auth |
| **AsyncStorage + Axios** | `2.2.0` / `^1.7.9` | Lưu phiên Bearer Token, cấu hình IP LAN nóng, dữ liệu offline |

---

## 💾 5. CƠ SỞ DỮ LIỆU MYSQL & KHO HỌC LIỆU

Dự án có **17 file Migration idempotent** (`backend/database/migrations/`) và **13 Seeder** (`backend/database/seeders/`).

### Các bảng dữ liệu cốt lõi
| Nhóm nghiệp vụ | Bảng MySQL chính |
| :--- | :--- |
| **Tài khoản & RBAC** | `users`, `personal_access_tokens`, `email_otps`, `roles`, `user_audio_settings` |
| **Kho học liệu** | `vocabularies`, `topics`, `curriculum_topics`, `curriculum_terms`, `grammars`, `grammar_questions`, `phrasal_verbs`, `ipa_sounds`, `learning_tips` |
| **Tiến độ, XP & Lịch sử** | `user_vocabularies`, `user_curriculum_progress`, `user_xp_logs`, `user_daily_activities`, `learning_histories`, `user_notifications`, `study_logs` |
| **AI & Kỹ năng** | `ai_chat_sessions`, `ai_chat_messages`, `dictation_lessons`, `dictation_progress`, `writing_lessons`, `writing_progress` |
| **Đấu trường Real-time** | `arena_rooms`, `arena_room_participants`, `arena_room_questions`, `arena_room_messages` |

### Quy mô kho tri thức tích hợp sẵn
- **3.351 từ vựng Oxford 3000™** đầy đủ IPA, từ loại, CEFR, nghĩa tiếng Việt & ví dụ song ngữ.
- **5.000 thuật ngữ & Collocations Lộ trình IELTS** (25 chủ đề × 10 chặng).
- **4.922 từ vựng CEFR 6 bậc** (`a1.json`..`c2.json`, 100% có nghĩa tiếng Việt).
- **945 Cụm từ & Phrasal Verbs** kèm bài tập thực hành.
- **13+ Chuyên đề Ngữ pháp** (12 thì trọng tâm + thể bị động + quy tắc phát âm).
- **44 Âm IPA chuẩn quốc tế** có hướng dẫn khẩu hình tiếng Việt.
- **293 câu Nghe chép chính tả** (6 chủ đề, 7 bài nghe) kèm dịch tiếng Việt.

---

## 🚀 6. HƯỚNG DẪN KHỞI CHẠY NHANH 1-CLICK TRÊN WINDOWS (`.BAT`)

Bộ script khởi chạy tại thư mục gốc đã được chuẩn hóa **không có UTF-8 BOM**, xử lý an toàn 100% đường dẫn chứa khoảng trắng & dấu tiếng Việt (`Web English 3000 từ vựng`), và tích hợp **Watchdog tự động đóng toàn bộ cửa sổ terminal con khi bấm Stop trong VS Code**.

> **Điều kiện trước khi bấm:** Bật dịch vụ **MySQL** (qua Laragon hoặc XAMPP).

### 6.1. Chạy Web Full-Stack (Backend + Frontend) — `start.bat`
Nhấp đúp **`start.bat`** (hoặc chạy trong terminal):
1. Tự kiểm tra cổng `8000` (tái sử dụng nếu Backend đã chạy ở `0.0.0.0:8000`, tự nâng cấp nếu đang bind `127.0.0.1`).
2. Kiểm tra kết nối MySQL `oxford_english` và chạy `php artisan migrate --force` bên trong `backend\`.
3. Khởi động **Laravel API** trên `http://0.0.0.0:8000` và đợi `/api/health` trả `HTTP 200`.
4. Khởi động **Vue 3 Vite** trên `http://localhost:5173` và tự mở trình duyệt.
5. Hiện menu điều khiển nhanh:
   - Nhấn **`[M]`**: Mở song song **`start-mobile.bat`** (Expo Go LAN + mã QR) mà không xung đột Backend.
   - Nhấn **`[W]`**: Mở lại trình duyệt Web (`http://localhost:5173`).
   - Nhấn **`[Q]`**: Dọn sạch tiến trình Frontend & Backend rồi thoát.
   - Hỗ trợ chạy tự động không kẹt menu: `cmd /c "start.bat --no-menu"`.

### 6.2. Chạy Mobile App trên điện thoại (Wi-Fi LAN) — `start-mobile.bat`
Nhấp đúp **`start-mobile.bat`**:
1. Tự cài `mobile\node_modules` nếu chưa có và giải phóng cổng Expo `8081` cũ.
2. Chạy `mobile\scripts\detect-lan.ps1 -EnsureBackend`: tự dò IP Wi-Fi LAN thật (VD: `192.168.1.10`), tự khởi động Backend Laravel nếu chưa bật, và tự cập nhật `mobile\.env` (`EXPO_PUBLIC_API_URL=http://<IP_LAN>:8000`).
3. In mã QR sắc nét ra terminal bằng `mobile\scripts\print-qr.js` kèm địa chỉ `exp://<IP_LAN>:8081`.
4. Mở **Expo Go (v58.0.5)** trên Android hoặc **Camera** trên iPhone quét mã QR để dùng ngay.
   - Chế độ kiểm tra môi trường không chạy bundler: `cmd /c "start-mobile.bat --prepare-only"`.

### 6.3. Chạy Mobile App qua mạng khác Wi-Fi (Expo Tunnel) — `start-mobile-tunnel.bat`
Dùng khi điện thoại dùng 4G/5G hoặc mạng công ty/trường học chặn kết nối LAN nội bộ (`npx expo start --go --tunnel`).

---

## 💻 7. HƯỚNG DẪN CÀI ĐẶT & KHỞI CHẠY THỦ CÔNG (WEB, BACKEND, MOBILE)

### Yêu cầu tiên quyết
- **PHP** `8.2+` (extension: `pdo_mysql`, `mbstring`, `openssl`, `curl`, `fileinfo`) & **Composer** `2.x`
- **Node.js** `20.x+` & **npm**
- **MySQL** `8.0+` (hoặc MariaDB qua Laragon/XAMPP)
- **Expo Go 58.0.5** trên Android / iOS (nếu chạy Mobile)

### Bước 1: Clone mã nguồn
```bash
git clone https://gitlab.com/PhungVanCuong/beoxvocab-learning.git
cd "Web English 3000 từ vựng"
```

### Bước 2: Thiết lập Backend (`backend/`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# Tạo database MySQL tên `oxford_english`, sau đó:
php artisan migrate --force
php artisan db:seed --force
php artisan serve --host=0.0.0.0 --port=8000
```

### Bước 3: Thiết lập Web Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
# Truy cập: http://localhost:5173
```

### Bước 4: Thiết lập Mobile App (`mobile/`)
```bash
cd mobile
npm install
cp .env.example .env
# Sửa EXPO_PUBLIC_API_URL trong mobile/.env thành http://<IP_LAN_MAY_TINH>:8000
npx expo start --go --lan --port 8081
```

---

## ⚙️ 8. CẤU HÌNH BIẾN MÔI TRƯỜNG (`.ENV`) & GOOGLE OAUTH 2.0

### 8.1. Backend (`backend/.env`)
```env
APP_NAME=OxVocab
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=oxford_english
DB_USERNAME=root
DB_PASSWORD=

GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

GEMINI_API_KEY=your_gemini_api_key
```

### 8.2. Web Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
VITE_APP_NAME="OXVOCAB - Nền Tảng Học Tiếng Anh Toàn Diện"
```

### 8.3. Mobile App (`mobile/.env`)
```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
EXPO_PUBLIC_APP_NAME=OxVocab
EXPO_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```
> **Mẹo:** Trong Mobile App có thể đổi nóng địa chỉ Backend API bất kỳ lúc nào tại **Hồ sơ → Cấu hình Server API LAN / Tunnel** (biểu tượng bánh răng trên Header).

### 8.4. Cấu hình Google Cloud Console
Trong **Google Auth Platform → Clients (Web application)**, khai báo:
- **Authorized JavaScript origins**: `http://localhost:5173`, `http://localhost:8000` (và domain production nếu deploy).
- **Authorized redirect URIs**: `http://localhost:8000/auth/google/callback`, `http://localhost:5173/auth/google/callback`.

---

## 📁 9. CẤU TRÚC THƯ MỤC MONOREPO

```text
Web English 3000 từ vựng/
├── backend/                                      # LARAVEL 13 REST API + MYSQL
│   ├── app/
│   │   ├── Http/Controllers/Api/                 # 25 API Controllers (Auth, Curriculum, Daily, Grammar,
│   │   │                                         # PhrasalVerb, Dictation, Writing, Dictionary, Ai,
│   │   │                                         # Arena, Activity, LearningHistory, Notification,
│   │   │                                         # AudioSetting, Ipa, LearningTip, Admin...)
│   │   ├── Http/Middleware/MobileApiMiddleware.php
│   │   ├── Models/                               # Eloquent Models
│   │   └── Services/
│   │       ├── ActivityTrackerService.php        # Engine tính XP, Streak & Daily Activity Transaction
│   │       ├── GeminiApiService.php              # Tích hợp Google Gemini AI + Fallback
│   │       ├── LearningHistoryService.php        # Lưu chi tiết lịch sử 6 module học tập
│   │       └── NotificationService.php           # Đẩy thông báo + gom nhóm anti-spam
│   ├── database/
│   │   ├── migrations/                           # 17 Idempotent Migrations
│   │   └── seeders/                              # 13 Seeders dữ liệu học liệu
│   └── routes/api.php                            # Toàn bộ API routes
│
├── frontend/                                     # VUE 3 + VITE 8 WEB SPA
│   ├── public/images/
│   │   ├── branding/                             # Logo & Favicon OxVocab
│   │   └── learning-content/                     # Ảnh minh họa 3 thẻ Chọn nội dung học
│   └── src/
│       ├── components/                           # FlashcardPlayer, QuickLookupPopup, AiAssistantModal,
│       │                                         # NotificationBell, HistoryDetailModal, WritingCanvas,
│       │                                         # StudioDictation/Speech/QuizPanel, Toast...
│       ├── composables/                          # useCardStatusQueue, useGoogleAuth, useSpeech, useToast
│       ├── constants/navCatalog.js               # Danh mục 16 mục điều hướng chuẩn
│       ├── data/                                 # cefr/a1..c2.json, cefr_vocabularies.json, dictation_dataset.json
│       ├── layouts/                              # UserLayout.vue, AdminLayout.vue
│       ├── router/index.js                       # 46 Routes (Auth + User + Admin RBAC)
│       ├── stores/                               # 9 Pinia Stores
│       └── views/
│           ├── auth/                             # 4 Auth Views
│           ├── user/                             # 23 User Views
│           └── admin/                            # 11 Admin Views
│
├── mobile/                                       # REACT NATIVE + EXPO SDK 58 (100% PLAIN JS)
│   ├── App.js / app.json / metro.config.js / babel.config.js
│   ├── scripts/                                  # detect-lan.ps1, print-qr.js, watchdog.ps1, stop-all.ps1
│   └── src/
│       ├── assets/                               # Đồng bộ 1-1 branding/, learning-content/, hero.png
│       ├── components/                           # AppHeader, MobileMenuDrawer, AdminShell, AdminDrawer,
│       │                                         # FlashcardPlayer (3D opacity-safe), Studio*, QuickLookup,
│       │                                         # AiAssistantModal, NotificationBell, WritingCanvas...
│       ├── config/api.js                         # Auto-detect LAN host & AsyncStorage override
│       ├── context/                              # 10 Context Stores (Auth, Theme, Audio, DailyStudy,
│       │                                         # History, Learning, Notification, Quiz, Review, Toast)
│       ├── data/                                 # cefr/a1..c2.json, dictation_dataset.json, cefrLoader.js
│       ├── hooks/                                # useCardStatusQueue, useSpeech, useToast, useGoogleAuth
│       ├── navigation/AppNavigator.js            # Bottom Tabs + Drawer + 23 User + 11 Admin Screens
│       ├── screens/
│       │   ├── auth/                             # Login, Register, ForgotPassword
│       │   ├── user/                             # Đủ 23 User Screens 1-1 parity
│       │   └── admin/                            # Đủ 11 Admin Screens 1-1 parity
│       ├── services/                             # apiClient.js, storage.js
│       ├── theme/colors.js                       # Emerald Dark + Soft Mint Light theme tokens
│       └── utils/                                # normalizers.js, quickLookup.js, dictationDiff.js, mediaUrl.js
│
├── start.bat                                     # Launcher 1-Click Web Full-Stack (+ phím [M] mở Mobile)
├── start-mobile.bat                              # Launcher 1-Click Mobile Expo Go LAN + Auto Backend + QR
├── start-mobile-tunnel.bat                       # Launcher 1-Click Mobile Expo Tunnel
└── README.md                                     # Tài liệu dự án toàn diện
```

---

## 📡 10. DANH MỤC RESTFUL API ENDPOINTS THỰC TẾ

Toàn bộ API được định nghĩa tại [`backend/routes/api.php`](backend/routes/api.php) và hỗ trợ xác thực bằng `Authorization: Bearer <token>` hoặc Cookie/Session:

| Nhóm | Phương thức & Endpoint chính | Chức năng |
| :--- | :--- | :--- |
| **Hệ thống** | `GET /api/health` | Kiểm tra trạng thái sống của Backend (Web & Mobile Launcher) |
| **Xác thực & Profile** | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/register-with-otp`, `POST /api/auth/reset-password-with-otp`, `GET /api/auth/me`, `POST /api/auth/profile`, `POST /api/auth/logout`, `GET /api/auth/google/url`, `POST /api/auth/google/callback` | Đăng nhập truyền thống, OTP email, Google OAuth 2.0, cập nhật hồ sơ |
| **Âm thanh & TTS** | `GET/PUT /api/profile/audio-settings`, `GET /api/tts/speak` | Đồng bộ giọng đọc Anh–Việt theo Profile & TTS proxy fallback |
| **Lộ trình 25 Chủ đề** | `GET /api/curriculum`, `GET /api/curriculum/{idOrSlug}`, `GET /api/curriculum/{topicId}/stage/{stageNum}`, `POST /api/curriculum/term-status`, `POST /api/curriculum/stage-submit` | 25 chủ đề × 10 chặng IELTS, lưu trạng thái thẻ & nộp bài chặng |
| **Học theo ngày & Chủ đề** | `GET /api/daily-study`, `GET /api/daily-study/day/{day}`, `GET /api/daily-study/quiz/{day}`, `GET /api/topics`, `GET /api/topics/{idOrSlug}`, `POST /api/progress/word-status`, `GET /api/cefr/overrides` | Chunking 15/20 từ/ngày, 25 chủ đề Oxford, CEFR overrides |
| **Ngữ pháp & Cụm từ** | `GET /api/grammars`, `GET /api/grammars/{id}`, `GET /api/grammars/quiz/{id}`, `POST /api/grammars/{id}/quiz`, `POST /api/grammars/check-translation`, `GET /api/phrasal-verbs`, `GET /api/phrasal-verbs/exercises`, `POST /api/phrasal-verbs/status` | 12 thì ngữ pháp, quiz 3 độ khó, chấm câu dịch AI, 945 cụm động từ |
| **Nghe, Viết, IPA, Tips** | `GET /api/dictation/categories`, `GET /api/dictation/lessons`, `GET /api/dictation/lesson/{slug}`, `POST /api/dictation/submit-challenge`, `GET /api/writing/lessons`, `POST /api/writing/evaluate`, `GET /api/ipa-sounds`, `GET /api/learning-tips` | Nghe chép chính tả, Luyện viết chấm AI, 44 âm IPA, Mẹo học |
| **Từ điển & AI Tutor** | `GET /api/dictionary/search`, `GET /api/dictionary/lookup`, `POST /api/ai/translate`, `POST /api/ai/explain`, `POST /api/ai/chat`, `GET/POST/DELETE /api/ai/sessions` | Tra nhanh song ngữ Anh↔Việt + Chatbot đa lượt theo ngữ cảnh |
| **Đấu trường Real-time** | `GET /api/arena/leaderboard`, `GET/POST /api/arena/rooms`, `POST /api/arena/rooms/join`, `POST /api/arena/rooms/{id}/sync`, `toggle-ready`, `start`, `answer`, `chat`, `kick`, `leave` | Thi đấu trực tiếp Web + Mobile, đồng bộ 1.5s, bảng vàng phân trang |
| **Thống kê, Lịch sử, Thông báo** | `GET /api/user/study-stats`, `GET /api/user/contribution-heatmap`, `GET /api/user/daily-dashboard`, `GET /api/user/xp-logs`, `GET /api/user/tree-state`, `GET/POST /api/user/notebook`, `GET/POST/DELETE /api/learning-history`, `GET /api/notifications`, `GET /api/notifications/poll`, `PUT /api/notifications/read-all` | Heatmap 365 ngày, Cây tri thức, Sổ tay, Lịch sử chi tiết 6 module, Thông báo Real-time |
| **Quản trị Admin (11 Mô-đun)** | `GET /api/admin/stats`, `CRUD /api/admin/users`, `GET /api/admin/users/{id}/learning-history`, `POST /api/admin/notifications/broadcast`, `GET /api/admin/permissions`, `PUT /api/admin/roles/{roleKey}`, `CRUD /api/admin/vocabularies`, `POST /api/admin/cefr/overrides`, `CRUD /api/admin/grammars`, `CRUD /api/admin/curriculum/*`, `CRUD /api/admin/arena/*`, `POST/DELETE /api/admin/dictation|writing/lessons`, `GET/PUT /api/admin/system-settings` | Toàn quyền điều hành dữ liệu & cấu hình hệ thống |

---

## 👑 11. HỆ THỐNG QUẢN TRỊ ADMIN (11 MÔ-ĐUN & RBAC 5 VAI TRÒ)

Hệ thống phân quyền **RBAC 5 vai trò & 14 quyền chi tiết** đồng bộ trên cả **Web Admin (`AdminLayout.vue`)** và **Mobile Admin (`AdminShell.js` + `AdminDrawer.js`)**:

| Vai trò | Phạm vi quyền hạn mặc định |
| :--- | :--- |
| **`admin`** | Toàn quyền hệ thống (11 mô-đun, phân quyền, khóa/xóa tài khoản, broadcast, cấu hình AI/Audio) |
| **`moderator`** | Quản lý & kiểm duyệt nội dung học liệu, người dùng, phòng Đấu trường |
| **`editor`** | Biên tập từ vựng 3000/CEFR, chủ đề lộ trình, ngữ pháp, cụm từ, bài nghe & viết |
| **`tutor`** | Tổ chức & quản trị phòng thi Đấu trường, theo dõi tiến độ học viên |
| **`user`** | Học viên tiêu chuẩn (Cổng Học Viên Web & Mobile) |

### Đầy đủ 11 Mô-đun Quản trị (Web & Mobile 1-1)
1. **Tổng quan Dashboard** (`/admin` — `AdminDashboard`)
2. **Lộ trình 25 Chủ đề IELTS** (`/admin/curriculum` — `AdminCurriculum`)
3. **Quản lý Học viên, Lịch sử & Broadcast** (`/admin/users` — `AdminUsersRoles`)
4. **Phân quyền chức vụ RBAC** (`/admin/roles` — `AdminRolesPermissions`)
5. **Kho 3000 Từ vựng & AI tạo ví dụ** (`/admin/vocabularies` — `AdminVocabularies`)
6. **Từ vựng CEFR A1–C2 Overrides** (`/admin/cefr` — `AdminCefr`)
7. **12 Thì & Chuyên đề Ngữ pháp** (`/admin/grammars` — `AdminGrammars`)
8. **Cụm từ & Phrasal Verbs** (`/admin/phrasal-verbs` — `AdminPhrasalVerbs`)
9. **Quản lý Đấu trường & Ngân hàng đề** (`/admin/arena` — `AdminArena`)
10. **Bài Nghe chép & Luyện Viết** (`/admin/media-practice` — `AdminMediaPractice`)
11. **Cấu hình Hệ thống AI & Audio** (`/admin/settings` — `AdminSystemSettings`)

### Tài khoản kiểm thử mặc định (sau khi seed)
- **Admin:** `admin@oxvocab.com` / `123456` *(hoặc email quản trị `cuongphung1810@gmail.com`)*
- **Học viên mẫu:** `user1@gmail.com` / `123456`

---

## ✅ 12. KIỂM THỬ & XÁC MINH CHẤT LƯỢNG

Các lệnh kiểm tra nhanh toàn hệ thống:

```bash
# 1. Kiểm tra Web Frontend build production (0 lỗi)
npm --prefix frontend run build

# 2. Kiểm tra tương thích Mobile Expo SDK 58 (20/20 checks passed)
cd mobile && npx expo-doctor

# 3. Kiểm tra bundle Metro Android & iOS (dọn thư mục dist sau khi test)
cd mobile && npx expo export --platform android --platform ios --output-dir dist --clear

# 4. Kiểm tra tự động môi trường Launcher Mobile + QR + IP LAN
cmd /c "start-mobile.bat --prepare-only"

# 5. Kiểm tra PHPUnit Backend
cd backend && php artisan test
```

---

## ❓ 13. XỬ LÝ SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING)

1. **Lỗi kết nối MySQL (`Connection refused` / `Access denied`)**:
   - Đảm bảo dịch vụ MySQL trong Laragon/XAMPP đã bật ở cổng `3306` và thông tin `DB_*` trong `backend/.env` chính xác.
2. **Điện thoại quét QR Expo Go không tải được hoặc báo không kết nối được Backend**:
   - Đảm bảo máy tính và điện thoại dùng **chung mạng Wi-Fi LAN**.
   - Cho phép cổng `8000` (Laravel) và `8081` (Expo) qua Windows Defender Firewall.
   - Nếu mạng công ty/trường học chặn LAN, chạy **`start-mobile-tunnel.bat`** hoặc đổi nóng URL API ngay trong App tại **Hồ sơ → Cấu hình Server API**.
3. **Phiên bản Expo Go không khớp**:
   - Dự án Mobile sử dụng **Expo SDK 58 (`expo ~58.1.3`)** tương thích chuẩn với **Expo Go 58.0.5**.
4. **Popup Google OAuth bị chặn trên trình duyệt**:
   - Bấm biểu tượng chặn popup trên thanh địa chỉ và chọn *"Luôn cho phép"* đối với `localhost:5173`.
5. **Thay đổi route/config Laravel chưa có hiệu lực**:
   - Chạy `cd backend && php artisan optimize:clear`.

---

## 📜 14. THÔNG TIN TÁC GIẢ & GIẤY PHÉP

- **Tác giả / Kỹ sư phát triển**: Phùng Văn Cường
- **Email liên hệ**: [cuongphung1810@gmail.com](mailto:cuongphung1810@gmail.com)
- **Kho lưu trữ**: [GitLab (beoxvocab-learning)](https://gitlab.com/PhungVanCuong/beoxvocab-learning) • [GitHub (oxford3000-learning-platform)](https://github.com/PhungVanCuong/oxford3000-learning-platform)
- **Giấy phép**: [MIT License](LICENSE)

---
<p align="center">
  <strong>OXVOCAB™ — Học Tiếng Anh Đa Nền Tảng (Web + Mobile + AI), Đồng Bộ Thời Gian Thực! 🚀</strong>
</p>
