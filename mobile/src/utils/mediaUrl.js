import { getApiBaseUrl } from '../config/api';

/**
 * Chuyển đổi mọi URL asset/avatar/audio từ localhost/127.0.0.1 hoặc path tương đối
 * sang host API LAN/Tunnel hiện tại để điện thoại Android/iOS tải được ảnh/âm thanh.
 */
export function resolveMediaUrl(url) {
  if (!url) return null;
  const raw = String(url).trim();
  if (!raw) return null;
  if (raw.startsWith('data:') || raw.startsWith('file:') || raw.startsWith('content:')) {
    return raw;
  }

  const base = getApiBaseUrl();
  if (!base) return raw;

  // Đường dẫn tương đối từ Laravel storage (ví dụ: /storage/avatars/abc.jpg)
  if (raw.startsWith('/')) {
    return `${base}${raw}`;
  }

  // Viết lại localhost / 127.0.0.1 sang LAN IP của Backend hiện tại
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?/i.test(raw)) {
    const pathPart = raw.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?/i, '');
    return `${base}${pathPart.startsWith('/') ? pathPart : '/' + pathPart}`;
  }

  return raw;
}
