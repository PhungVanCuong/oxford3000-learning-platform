import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

const MAX_VISIBLE_TOASTS = 4;
const DEDUPE_WINDOW_MS = 1000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const recentKeysRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  const addToast = useCallback(
    ({
      type = 'info',
      message = '',
      title = '',
      duration = 4000,
      icon = null,
      xpAmount = 0,
      actionUrl = null,
      actionLabel = 'Xem chi tiết',
    } = {}) => {
      const cleanMsg = String(message || '').trim();
      if (!cleanMsg) return null;

      const now = Date.now();
      const dedupeKey = `${type}|${title}|${cleanMsg}`;
      const lastSeen = recentKeysRef.current.get(dedupeKey);
      if (lastSeen && now - lastSeen < DEDUPE_WINDOW_MS) {
        return null;
      }
      recentKeysRef.current.set(dedupeKey, now);

      if (recentKeysRef.current.size > 40) {
        for (const [k, ts] of recentKeysRef.current.entries()) {
          if (now - ts > DEDUPE_WINDOW_MS * 3) recentKeysRef.current.delete(k);
        }
      }

      const id = `toast_${now}_${Math.random().toString(36).substring(2, 7)}`;
      const entry = {
        id,
        type,
        message: cleanMsg,
        title,
        duration,
        icon,
        xpAmount: Number(xpAmount || 0),
        actionUrl: actionUrl || null,
        actionLabel: actionLabel || 'Xem chi tiết',
        createdAt: now,
      };

      setToasts((prev) => {
        const next = [...prev, entry];
        return next.length > MAX_VISIBLE_TOASTS ? next.slice(next.length - MAX_VISIBLE_TOASTS) : next;
      });

      return id;
    },
    []
  );

  const fromNotification = useCallback(
    (notif) => {
      if (!notif || !(notif.toast_message || notif.message)) return null;
      const category = notif.category || 'info';
      const xp =
        notif.toast_xp !== undefined ? Number(notif.toast_xp || 0) : Number(notif.xp_amount || 0);
      let type = 'info';
      if (xp > 0 || notif.level === 'xp' || category === 'xp') type = 'xp';
      else if (category === 'edit') type = 'edit';
      else if (category === 'achievement' || category === 'learning' || notif.level === 'success') type = 'success';
      else if (notif.level === 'warning') type = 'warning';
      else if (notif.level === 'error') type = 'error';

      return addToast({
        type,
        title: notif.toast_title || notif.title || 'Thông báo mới',
        message: notif.toast_message || notif.message || '',
        xpAmount: xp,
        actionUrl: notif.action_url || null,
        actionLabel: notif.action_url?.includes('/history') ? 'Xem lịch sử' : 'Xem chi tiết',
        duration: xp > 0 ? 4800 : 4000,
      });
    },
    [addToast]
  );

  const helpers = useMemo(
    () => ({
      toasts,
      addToast,
      removeToast,
      clearAll,
      fromNotification,
      success: (message, title = 'Thành công', opts = {}) =>
        addToast({ type: 'success', message, title, ...opts }),
      error: (message, title = 'Thông báo lỗi', opts = {}) =>
        addToast({ type: 'error', message, title, duration: 4800, ...opts }),
      xp: (message, xpAmount = 0, title = 'Nhận điểm thưởng XP!', opts = {}) =>
        addToast({ type: 'xp', message, title, xpAmount: Number(xpAmount || 0), duration: 4600, ...opts }),
      edit: (message, title = 'Đã cập nhật thay đổi', opts = {}) =>
        addToast({ type: 'edit', message, title, duration: 4200, ...opts }),
      saved: (message, title = 'Đã lưu thành công', opts = {}) =>
        addToast({ type: 'saved', message, title, ...opts }),
      review: (message, title = 'Cần ôn tập', opts = {}) =>
        addToast({ type: 'review', message, title, ...opts }),
      mastered: (message, title = 'Đã ghi nhớ', opts = {}) =>
        addToast({ type: 'mastered', message, title, ...opts }),
      remembered: (message, title = 'Đã ghi nhớ', opts = {}) =>
        addToast({ type: 'mastered', message, title, ...opts }),
      info: (message, title = 'Thông báo', opts = {}) =>
        addToast({ type: 'info', message, title, ...opts }),
      warning: (message, title = 'Cảnh báo', opts = {}) =>
        addToast({ type: 'warning', message, title, ...opts }),
      streak: (daysOrMessage, messageOrTitle = null, opts = {}) => {
        const isNum = typeof daysOrMessage === 'number';
        return addToast({
          type: 'streak',
          message: isNum
            ? messageOrTitle || `Bạn đã duy trì chuỗi học ${daysOrMessage} ngày liên tiếp!`
            : String(daysOrMessage || ''),
          title: isNum
            ? `Chuỗi Học Tập • ${daysOrMessage} Ngày`
            : String(messageOrTitle || 'Duy trì Streak!'),
          duration: 4800,
          ...opts,
        });
      },
    }),
    [toasts, addToast, removeToast, clearAll, fromNotification]
  );

  return <ToastContext.Provider value={helpers}>{children}</ToastContext.Provider>;
}

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToastContext phải được dùng bên trong ToastProvider');
  }
  return ctx;
}
