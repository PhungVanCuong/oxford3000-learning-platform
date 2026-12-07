import axios from 'axios';
import { getApiBaseUrl } from '../config/api';
import { getItem, STORAGE_KEYS } from './storage';

// Các callback toàn cục để đồng bộ real-time notification, XP, history & 401 giống frontend/src/main.js
const responseHooks = {
  onNotification: null,
  onTotalXp: null,
  onHistoryItem: null,
  onUnauthorized: null,
};

export function registerApiResponseHooks(hooks = {}) {
  Object.assign(responseHooks, hooks);
}

const apiClient = axios.create({
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const base = getApiBaseUrl();
    if (base) {
      config.baseURL = base;
    }

    // Tự động chuẩn hóa URL tương đối có hoặc không có '/api'
    const token = await getItem(STORAGE_KEYS.TOKEN, '');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    try {
      const payload = response?.data;
      if (payload && typeof payload === 'object') {
        if (payload.notification && responseHooks.onNotification) {
          const srvUnread =
            typeof payload.unread_count === 'number'
              ? payload.unread_count
              : typeof payload.data?.unread_count === 'number'
              ? payload.data.unread_count
              : null;
          responseHooks.onNotification(payload.notification, srvUnread, { showToast: true });
        }

        const totalXp = payload.data?.total_xp ?? payload.total_xp;
        if (typeof totalXp === 'number' && !Number.isNaN(totalXp) && responseHooks.onTotalXp) {
          responseHooks.onTotalXp(totalXp);
        }

        const histItem = payload.history_item ?? payload.data?.history_item;
        if (histItem && responseHooks.onHistoryItem) {
          responseHooks.onHistoryItem(histItem);
        }
      }
    } catch {
      // Không làm gián đoạn luồng API chính nếu hook phụ trợ gặp lỗi
    }
    return response;
  },
  (error) => {
    if (error?.response?.status === 401 && responseHooks.onUnauthorized) {
      responseHooks.onUnauthorized(error);
    }
    return Promise.reject(error);
  }
);

export async function checkBackendHealth(customBaseUrl = null) {
  const target = (customBaseUrl || getApiBaseUrl() || '').replace(/\/+$/, '');
  if (!target) return { ok: false, error: 'Thiếu địa chỉ API' };
  const startedAt = Date.now();
  try {
    const res = await axios.get(`${target}/api/health`, { timeout: 6000 });
    return {
      ok: Boolean(res?.data?.status === 'ok' || res?.status === 200),
      latencyMs: Date.now() - startedAt,
      data: res?.data,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: err?.message || 'Không kết nối được Backend LAN',
    };
  }
}

export default apiClient;
