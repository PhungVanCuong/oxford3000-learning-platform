import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import apiClient, { registerApiResponseHooks } from '../services/apiClient';
import { useAuth } from './AuthContext';
import { useToastContext } from './ToastContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToastContext();

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [countsByCategory, setCountsByCategory] = useState({
    all: 0,
    unread: 0,
    xp: 0,
    learning: 0,
    xp_learning: 0,
    edit: 0,
    achievement: 0,
    arena: 0,
    system: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    current_page: 1,
    per_page: 15,
    limit: 15,
    total: 0,
    last_page: 1,
    total_pages: 1,
    has_more: false,
    next_before_id: null,
  });
  const [hasMore, setHasMore] = useState(false);
  const [nextBeforeId, setNextBeforeId] = useState(null);
  const [latestId, setLatestId] = useState(0);
  const [activeCategory, setActiveCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [bellPulse, setBellPulse] = useState(false);

  const latestIdRef = useRef(0);
  latestIdRef.current = latestId;
  const pollTimerRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  const triggerBellPulse = useCallback(() => {
    setBellPulse(true);
    setTimeout(() => setBellPulse(false), 1100);
  }, []);

  const fetchNotifications = useCallback(
    async ({
      category = activeCategory,
      search = '',
      page = 1,
      perPage = 15,
      limit = null,
      beforeId = null,
      append = false,
    } = {}) => {
      if (!isAuthenticated) {
        setItems([]);
        setUnreadCount(0);
        setHasMore(false);
        setNextBeforeId(null);
        return;
      }

      const effectiveLimit = Number(limit || perPage || 15);
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const params = {
          category,
          search: String(search || '').trim() || undefined,
          limit: effectiveLimit,
          per_page: effectiveLimit,
        };
        if (beforeId) {
          params.before_id = beforeId;
        } else {
          params.page = page;
        }

        const res = await apiClient.get('/api/notifications', { params });
        if (res.data?.status === 'success' && res.data?.data) {
          const d = res.data.data;
          const incoming = Array.isArray(d.items) ? d.items : [];

          if (append) {
            setItems((prev) => {
              const existingIds = new Set(prev.map((i) => Number(i.id)));
              return [...prev, ...incoming.filter((i) => !existingIds.has(Number(i.id)))];
            });
          } else {
            setItems(incoming);
          }

          setUnreadCount(Number(d.unread_count || 0));
          if (d.counts_by_category) setCountsByCategory(d.counts_by_category);
          if (d.pagination) setPagination(d.pagination);
          setHasMore(Boolean(d.has_more ?? d.pagination?.has_more ?? false));
          setNextBeforeId(d.next_before_id ?? d.pagination?.next_before_id ?? null);
          if (d.latest_id && Number(d.latest_id) > latestIdRef.current) {
            setLatestId(Number(d.latest_id));
          }
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [activeCategory, isAuthenticated]
  );

  const loadMoreNotifications = useCallback(async () => {
    if (!hasMore || isLoadingMore || !nextBeforeId) return;
    await fetchNotifications({
      category: activeCategory,
      limit: 15,
      beforeId: nextBeforeId,
      append: true,
    });
  }, [activeCategory, fetchNotifications, hasMore, isLoadingMore, nextBeforeId]);

  const ingestNotification = useCallback(
    (notif, serverUnreadCount = null, { showToast = true } = {}) => {
      if (!notif || !notif.id) return;

      setItems((prev) => {
        const idx = prev.findIndex((n) => Number(n.id) === Number(notif.id));
        if (idx === -1) {
          const next = [notif, ...prev];
          return next.length > 120 ? next.slice(0, 120) : next;
        }
        if (notif.is_grouped_update) {
          const clone = [...prev];
          clone.splice(idx, 1);
          return [notif, ...clone];
        }
        return prev;
      });

      if (typeof serverUnreadCount === 'number' && !Number.isNaN(serverUnreadCount)) {
        setUnreadCount(serverUnreadCount);
        setCountsByCategory((prev) => ({ ...prev, unread: serverUnreadCount }));
      } else if (!notif.is_read) {
        setUnreadCount((c) => {
          const next = c + 1;
          setCountsByCategory((prev) => ({ ...prev, unread: next, all: (prev.all || 0) + 1 }));
          return next;
        });
      }

      if (Number(notif.id) > latestIdRef.current) {
        setLatestId(Number(notif.id));
      }

      triggerBellPulse();
      if (showToast) {
        toast.fromNotification(notif);
      }
    },
    [toast, triggerBellPulse]
  );

  const pollNotifications = useCallback(async () => {
    if (!isAuthenticated || appStateRef.current !== 'active') return;
    try {
      const res = await apiClient.get('/api/notifications/poll', {
        params: { after_id: latestIdRef.current },
      });
      if (res.data?.status === 'success' && res.data?.data) {
        const d = res.data.data;
        const srvUnread = Number(d.unread_count || 0);
        setUnreadCount(srvUnread);
        if (d.counts_by_category) setCountsByCategory(d.counts_by_category);

        const incoming = Array.isArray(d.new_items) ? d.new_items : [];
        if (incoming.length > 0 && latestIdRef.current > 0) {
          [...incoming].reverse().forEach((n) => {
            ingestNotification(n, srvUnread, { showToast: true });
          });
        }
        if (d.latest_id && Number(d.latest_id) > latestIdRef.current) {
          setLatestId(Number(d.latest_id));
        }
      }
    } catch {
      // Im lặng khi đang ngoại tuyến
    }
  }, [ingestNotification, isAuthenticated]);

  const markRead = useCallback(async (id) => {
    setItems((prev) =>
      prev.map((n) => (Number(n.id) === Number(id) ? { ...n, is_read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      const res = await apiClient.put(`/api/notifications/${id}/read`);
      if (res.data?.data?.unread_count !== undefined) {
        setUnreadCount(Number(res.data.data.unread_count));
      }
      if (res.data?.data?.counts_by_category) {
        setCountsByCategory(res.data.data.counts_by_category);
      }
    } catch {}
  }, []);

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    setCountsByCategory((prev) => ({ ...prev, unread: 0 }));
    try {
      const res = await apiClient.put('/api/notifications/read-all');
      if (res.data?.data?.counts_by_category) {
        setCountsByCategory(res.data.data.counts_by_category);
      }
    } catch {}
  }, []);

  const removeNotification = useCallback(async (id) => {
    setItems((prev) => prev.filter((n) => Number(n.id) !== Number(id)));
    try {
      const res = await apiClient.delete(`/api/notifications/${id}`);
      if (res.data?.data?.unread_count !== undefined) {
        setUnreadCount(Number(res.data.data.unread_count));
      }
      if (res.data?.data?.counts_by_category) {
        setCountsByCategory(res.data.data.counts_by_category);
      }
    } catch {}
  }, []);

  const clearRead = useCallback(async () => {
    setItems((prev) => prev.filter((n) => !n.is_read));
    try {
      const res = await apiClient.delete('/api/notifications/clear-read');
      if (res.data?.data?.unread_count !== undefined) {
        setUnreadCount(Number(res.data.data.unread_count));
      }
      if (res.data?.data?.counts_by_category) {
        setCountsByCategory(res.data.data.counts_by_category);
      }
    } catch {}
  }, []);

  useEffect(() => {
    registerApiResponseHooks({
      onNotification: ingestNotification,
    });
  }, [ingestNotification]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      appStateRef.current = nextState;
      if (nextState === 'active' && isAuthenticated) {
        pollNotifications();
      }
    });
    return () => sub.remove();
  }, [isAuthenticated, pollNotifications]);

  useEffect(() => {
    if (!isAuthenticated) {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      setItems([]);
      setUnreadCount(0);
      return;
    }
    fetchNotifications({ limit: 15 });
    pollTimerRef.current = setInterval(pollNotifications, 12000);
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [isAuthenticated, fetchNotifications, pollNotifications]);

  const value = useMemo(
    () => ({
      items,
      unreadCount,
      countsByCategory,
      pagination,
      hasMore,
      nextBeforeId,
      latestId,
      activeCategory,
      setActiveCategory,
      isLoading,
      isLoadingMore,
      bellPulse,
      fetchNotifications,
      loadMoreNotifications,
      ingestNotification,
      pollNotifications,
      markRead,
      markAllRead,
      removeNotification,
      clearRead,
    }),
    [
      items,
      unreadCount,
      countsByCategory,
      pagination,
      hasMore,
      nextBeforeId,
      latestId,
      activeCategory,
      isLoading,
      isLoadingMore,
      bellPulse,
      fetchNotifications,
      loadMoreNotifications,
      ingestNotification,
      pollNotifications,
      markRead,
      markAllRead,
      removeNotification,
      clearRead,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications phải được dùng bên trong NotificationProvider');
  }
  return ctx;
}
