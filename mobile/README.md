# 📱 OxVocab Mobile App (React Native + Expo SDK 58 / Expo Go)

Ứng dụng di động chính thức của nền tảng **OXVOCAB™**, xây dựng **100% JavaScript thuần (`.js`/`.jsx`)** trên **Expo SDK 58 (`~58.1.3`) / React Native `0.88.2`**, chạy trực tiếp trên **Expo Go 58.0.5** mà không cần build native.

Ứng dụng đạt độ tương đồng **1-1 với bản Web Mobile (`frontend/`)** và đồng bộ dữ liệu thời gian thực 100% qua chung **Laravel API + MySQL (`backend/`)**.

---

## ✨ Tính Năng Nổi Bật (23 Màn Hình User + 11 Mô-đun Admin)

- **Đồng bộ 1-1 Kho Dữ Liệu & Thẻ 3D Song Ngữ An Toàn Bàn Phím**:
  - Đầy đủ **4.922 từ CEFR (A1–C2)**, **25 Chủ đề IELTS × 10 chặng**, **Oxford 3000 theo ngày (15/20 từ)**, **945 Phrasal Verbs**, **44 Âm IPA**, **12 Thì Ngữ pháp (Quiz 3 mức Dễ/Vừa/Khó)**, **293 câu Nghe chép chính tả** và **Luyện viết 4 dòng kẻ HiDPI + AI chấm câu**.
  - Thẻ 3D dùng nội suy `perspective: 1000` + `rotateY` + `opacity` + `zIndex` tương thích hoàn hảo Android/iOS, tự động chuyển sang **Chế độ Gõ Từ Linh Hoạt (`overflow: visible`, giữ nguyên focus `TextInput`)** phía trên bàn phím để không bao giờ cắt chữ khi nhập Active Recall.
  - Cập nhật lạc quan + hàng đợi tuần tự (`useCardStatusQueue`) chống nhảy ngược về thẻ 1 khi bấm nhanh.
- **Điều Hướng Cố Định 5 Tab & Safe Area Chuẩn Di Động**:
  - Thanh Bottom Navigation 5 mục cố định xuyên suốt mọi màn hình con (*Trang chủ \| Lộ trình \| **AI Chat (Tab giữa nổi bật)** \| Đấu trường \| Menu*), gỡ bỏ bong bóng tròn nổi, chuẩn `SafeAreaInsets` chống tràn thanh trạng thái & thanh đa nhiệm.
  - Drawer trượt (`MobileMenuDrawer`) hiển thị Huy hiệu Rank 10 bậc, Lửa Streak tiến hóa, đủ 17 học phần và nút chuyển nhanh sang Cổng Quản trị Admin.
- **Rank 10 Bậc Chuẩn LMHT, Điểm Danh Lửa Streak & Hồ Sơ Công Khai**:
  - Huy hiệu cánh giáp SVG 10 bậc (`Iron → Challenger`), điểm danh hằng ngày `+25 XP` nuôi ngọn lửa Streak 7 cấp độ (tới Lửa Xanh Plasma & Hỏa Thần Huyền Thoại), BXH đa bộ lọc (5 chế độ × 4 mốc thời gian × 10 bậc Rank) và chạm Avatar bất kỳ để mở Hồ sơ công khai.
- **Studio Giọng Đọc Song Ngữ Biểu Cảm Anh–Việt**:
  - Tùy chọn Nam/Nữ riêng cho Anh & Việt, 6 cảm xúc (*Dễ thương, Vui vẻ, Gia sư chuẩn, Ấm áp, Chậm luyện nghe, Nhanh phản xạ*), 9 mức tốc độ (`0.5x–2.0x`), 4 nút nghe thử đồng bộ MySQL.
- **Cổng Quản Trị Admin Đầy Đủ 11 Mô-đun (`AdminShell` + `AdminDrawer`)**:
  - Dashboard KPIs, Lộ trình 25 Chủ đề, Học viên + Lịch sử + Broadcast, Phân quyền RBAC, Kho 3000 từ & AI, Từ vựng CEFR, Ngữ pháp, Phrasal Verbs, Đấu trường & Ngân hàng đề, Bài Nghe & Viết, Cấu hình Hệ thống AI & Audio.
- **Đấu Trường Xuyên Nền Tảng (Web + Mobile)**: Chơi trực tiếp cùng người dùng Web theo mã phòng 6 ký tự, chỉnh sửa cấu hình phòng trực tiếp, chuyển quyền chủ phòng, heartbeat 1.5s, bảng vàng phân trang.
- **Gia Sư AI (`AiChatScreen`) & Tra Nhanh Song Ngữ Anh ↔ Việt**: Chạm bất kỳ từ nào để tra tức thì + AI Gemini dịch & Gia sư AI đa lượt theo ngữ cảnh có nút Nghe song ngữ & chỉnh tốc độ trực tiếp.

---

## 🚀 Khởi Chạy Nhanh 1-Click Trên Windows

Từ thư mục gốc dự án (`Web English 3000 từ vựng\`):

1. **Chế độ Wi-Fi LAN (Khuyên dùng):** Nhấp đúp **`start-mobile.bat`**
   - Tự dò IP Wi-Fi LAN thật của máy tính (`mobile/scripts/detect-lan.ps1`).
   - Tự khởi động Backend Laravel (`0.0.0.0:8000`) nếu chưa chạy và tự ghi `mobile/.env`.
   - In mã QR sắc nét (`mobile/scripts/print-qr.js`) kèm đường dẫn `exp://<IP_LAN>:8081`.
   - Quét QR bằng ứng dụng **Expo Go (v58.0.5)** trên Android hoặc **Camera** trên iPhone.
2. **Chế độ Tunnel (Khi khác Wi-Fi / mạng chặn LAN):** Nhấp đúp **`start-mobile-tunnel.bat`**.
3. **Chạy song song với Web:** Mở `start.bat`, sau đó nhấn phím **`[M]`**.

---

## 🛠️ Lệnh Phát Triển & Kiểm Chứng Thủ Công

```bash
cd mobile

# Cài đặt thư viện
npm install

# Khởi chạy Expo Go LAN / Tunnel
npm run start:lan
npm run start:tunnel

# Kiểm tra tương thích Expo SDK 58 (20/20 checks)
npx expo-doctor

# Kiểm tra đóng gói bundle Android & iOS
npx expo export --platform android --platform ios --output-dir dist --clear
```

---

## ⚙️ Biến Môi Trường (`mobile/.env`)

- `EXPO_PUBLIC_API_URL`: Địa chỉ Backend Laravel LAN (VD: `http://192.168.1.10:8000`) — tự động cập nhật bởi `start-mobile.bat` và có thể đổi nóng trong App tại **Hồ sơ → Cấu hình Server API LAN / Tunnel**.
- `EXPO_PUBLIC_APP_NAME`: Tên hiển thị ứng dụng (`OxVocab`).
- `EXPO_PUBLIC_GOOGLE_CLIENT_ID`: Google OAuth Client ID dùng chung với bản Web.
