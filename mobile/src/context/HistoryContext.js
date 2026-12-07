import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, { registerApiResponseHooks } from '../services/apiClient';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { useAuth } from './AuthContext';

const HistoryContext = createContext(null);

export const MODULE_META = {
  flashcard: { label: 'Thẻ 3D & Từ vựng', short: 'Từ vựng 3D', color: '#00b074' },
  quiz: { label: 'Trắc nghiệm & Arena', short: 'Quiz', color: '#f59e0b' },
  listening: { label: 'Luyện Nghe & Chép', short: 'Nghe & Chép', color: '#0ea5e9' },
  writing: { label: 'Luyện Viết Câu', short: 'Luyện Viết', color: '#8b5cf6' },
  grammar: { label: 'Ngữ pháp', short: 'Ngữ pháp', color: '#3b82f6' },
  curriculum: { label: 'Lộ trình 25 Chủ đề', short: 'Lộ trình', color: '#10b981' },
};

function inferActivityType(item = {}) {
  const raw = String(item.activity_type || item.module_type || '').toLowerCase();
  if (['flashcard', 'quiz', 'listening', 'writing', 'grammar', 'curriculum'].includes(raw)) return raw;
  const cat = String(item.category || '').toLowerCase();
  if (cat.includes('nghe') || cat.includes('dictation')) return 'listening';
  if (cat.includes('viết') || cat.includes('writing')) return 'writing';
  if (cat.includes('thẻ') || cat.includes('flashcard') || cat.includes('từ vựng')) return 'flashcard';
  if (cat.includes('ngữ pháp') || cat.includes('grammar')) return 'grammar';
  if (cat.includes('lộ trình') || cat.includes('curriculum')) return 'curriculum';
  return 'quiz';
}

export function normalizeHistoryRecord(raw = {}) {
  const activityType = inferActivityType(raw);
  const meta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
  const total = Number(raw.total_items ?? raw.total_questions ?? 1);
  const score = Number(raw.score ?? 0);
  const pct = Math.round(
    Number(
      raw.accuracy_percent ??
        raw.progress_percent ??
        raw.percentage ??
        (total > 0 ? (score / total) * 100 : 0)
    )
  );
  const status = raw.status || (pct >= 80 ? 'completed' : pct > 0 ? 'in_progress' : 'failed');
  return {
    id: raw.id,
    activity_type: activityType,
    reference_id: raw.reference_id || null,
    title: raw.title || raw.lesson_title || 'Hoạt động học tập OxVocab',
    category: raw.category || MODULE_META[activityType]?.label || 'Học tập',
    route_path: raw.route_path || '/daily',
    score,
    total_items: total,
    accuracy_percent: pct,
    progress_percent: Math.round(Number(raw.progress_percent ?? pct)),
    xp_earned: Number(raw.xp_earned || 0),
    status,
    status_note: raw.status_note || meta.status_note || `${score}/${total} • ${pct}%`,
    difficulty: raw.difficulty || 'Trung bình',
    meta,
    questions: Array.isArray(raw.questions) ? raw.questions : Array.isArray(meta.questions) ? meta.questions : [],
    date: raw.date || raw.created_at || new Date().toISOString(),
    created_at: raw.created_at || raw.updated_at || new Date().toISOString(),
  };
}

export function HistoryProvider({ children }) {
  const { isAuthenticated, fetchMe } = useAuth();

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    total_attempts: 0,
    passed_attempts: 0,
    in_progress_count: 0,
    average_score: 0,
  });
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });
  const [filters, setFilters] = useState({ type: 'all', period: 'all', q: '' });
  const [isLoading, setIsLoading] = useState(false);

  const loadGuestRecords = useCallback(async (customFilters = null) => {
    const list = await getJson(STORAGE_KEYS.STUDY_HISTORY_GUEST, []);
    const active = customFilters || filters;
    const filtered = (Array.isArray(list) ? list : [])
      .map(normalizeHistoryRecord)
      .filter((r) => {
        if (active.type && active.type !== 'all' && r.activity_type !== active.type) return false;
        if (active.q) {
          const needle = active.q.toLowerCase();
          return String(r.title || '').toLowerCase().includes(needle);
        }
        return true;
      });
    setRecords(filtered);
    const total = filtered.length;
    const passed = filtered.filter((r) => r.status === 'completed' || r.accuracy_percent >= 80).length;
    const avg =
      total > 0
        ? Math.round(filtered.reduce((acc, r) => acc + Number(r.accuracy_percent || 0), 0) / total)
        : 0;
    setSummary({
      total_attempts: total,
      passed_attempts: passed,
      in_progress_count: total - passed,
      average_score: avg,
    });
    setPagination({ current_page: 1, last_page: 1, per_page: 15, total });
  }, [filters]);

  const fetchHistory = useCallback(
    async ({ page = 1, perPage = 15, ...customFilters } = {}) => {
      const merged = { ...filters, ...customFilters };
      setFilters(merged);
      if (!isAuthenticated) {
        await loadGuestRecords(merged);
        return;
      }

      setIsLoading(true);
      try {
        const res = await apiClient.get('/api/user/history', {
          params: {
            page,
            per_page: perPage,
            type: merged.type,
            period: merged.period,
            q: merged.q || undefined,
          },
        });
        if (res.data?.status === 'success' && res.data?.data) {
          setRecords((res.data.data.records || []).map(normalizeHistoryRecord));
          if (res.data.data.summary) setSummary(res.data.data.summary);
          if (res.data.data.pagination) setPagination(res.data.data.pagination);
        }
      } catch {
        // Giữ cache hiện tại nếu ngoại tuyến
      } finally {
        setIsLoading(false);
      }
    },
    [filters, isAuthenticated, loadGuestRecords]
  );

  const ingestHistoryItem = useCallback((item) => {
    if (!item) return;
    const normalized = normalizeHistoryRecord(item);
    setRecords((prev) => [normalized, ...prev.filter((r) => String(r.id) !== String(normalized.id))]);
  }, []);

  useEffect(() => {
    registerApiResponseHooks({
      onHistoryItem: ingestHistoryItem,
    });
  }, [ingestHistoryItem]);

  const logActivity = useCallback(
    async (payload) => {
      if (!payload) return null;
      const entry = normalizeHistoryRecord({
        id: payload.id || `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
        created_at: new Date().toISOString(),
      });

      const prevGuest = await getJson(STORAGE_KEYS.STUDY_HISTORY_GUEST, []);
      const nextGuest = [entry, ...(Array.isArray(prevGuest) ? prevGuest : [])].slice(0, 120);
      await setJson(STORAGE_KEYS.STUDY_HISTORY_GUEST, nextGuest);
      ingestHistoryItem(entry);

      if (!isAuthenticated) {
        return entry;
      }

      try {
        const res = await apiClient.post('/api/user/history', {
          activity_type: entry.activity_type,
          reference_id: entry.reference_id,
          upsert_by_ref: Boolean(payload.upsert_by_ref),
          title: entry.title,
          category: entry.category,
          route_path: entry.route_path,
          score: entry.score,
          total_items: entry.total_items,
          accuracy_percent: entry.accuracy_percent,
          progress_percent: entry.progress_percent,
          xp_earned: entry.xp_earned,
          status: entry.status,
          difficulty: entry.difficulty,
          meta: {
            ...entry.meta,
            status_note: entry.status_note,
            ...(entry.questions.length ? { questions: entry.questions } : {}),
          },
        });
        if (res.data?.data) {
          const saved = normalizeHistoryRecord(res.data.data);
          ingestHistoryItem(saved);
          if (Number(entry.xp_earned || 0) > 0) fetchMe();
          return saved;
        }
      } catch {}
      return entry;
    },
    [fetchMe, ingestHistoryItem, isAuthenticated]
  );

  const deleteRecord = useCallback(
    async (id) => {
      const prevGuest = await getJson(STORAGE_KEYS.STUDY_HISTORY_GUEST, []);
      await setJson(
        STORAGE_KEYS.STUDY_HISTORY_GUEST,
        (Array.isArray(prevGuest) ? prevGuest : []).filter((r) => String(r.id) !== String(id))
      );
      setRecords((prev) => prev.filter((r) => String(r.id) !== String(id)));

      if (isAuthenticated && typeof id === 'number') {
        try {
          await apiClient.delete(`/api/user/history/${id}`);
        } catch {}
      }
    },
    [isAuthenticated]
  );

  const clearHistory = useCallback(async () => {
    await setJson(STORAGE_KEYS.STUDY_HISTORY_GUEST, []);
    setRecords([]);
    if (isAuthenticated) {
      try {
        await apiClient.delete('/api/user/history');
      } catch {}
    }
  }, [isAuthenticated]);

  const value = useMemo(
    () => ({
      records,
      summary,
      pagination,
      filters,
      isLoading,
      fetchHistory,
      logActivity,
      recordStudyAttempt: logActivity,
      deleteRecord,
      clearHistory,
      ingestHistoryItem,
    }),
    [
      records,
      summary,
      pagination,
      filters,
      isLoading,
      fetchHistory,
      logActivity,
      deleteRecord,
      clearHistory,
      ingestHistoryItem,
    ]
  );

  return <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>;
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) {
    throw new Error('useHistory phải được dùng bên trong HistoryProvider');
  }
  return ctx;
}
