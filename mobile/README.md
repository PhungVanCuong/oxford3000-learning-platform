# OxVocab Mobile App (React Native + Expo SDK 58)

Ứng dụng di động **100% JavaScript thuần** chạy trên **Expo Go 58.0.5 (Expo SDK 58)**, đồng bộ trực tiếp với Backend Laravel REST API & MySQL hiện có.

## Khởi chạy 1-Click trên Windows

Từ thư mục gốc của dự án:

1. Khởi chạy Backend Laravel (`php artisan serve --host=0.0.0.0 --port=8000`) bằng `start.bat`.
2. Nhấp đúp `start-mobile.bat` (dùng Wi-Fi LAN nội bộ) hoặc `start-mobile-tunnel.bat` (dùng Expo Tunnel khi khác mạng/mạng chặn LAN).
3. Mở ứng dụng **Expo Go (v58.0.5)** trên Android hoặc Camera trên iPhone để quét mã QR.

## Biến môi trường (`mobile/.env`)

- `EXPO_PUBLIC_API_URL`: Tự động điền bởi `start-mobile.bat` theo IPv4 LAN thực của máy tính (VD: `http://192.168.1.15:8000`). Có thể đổi nóng trong App tại **Hồ sơ -> Cấu hình Server API (bánh răng)**.
- `EXPO_PUBLIC_GOOGLE_CLIENT_ID`: Client ID Google OAuth dùng chung với Web.
