import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient from '../services/apiClient';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { useAuth } from './AuthContext';

const DailyStudyContext = createContext(null);

export function DailyStudyProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [days, setDays] = useState([]);
  const [progress, setProgress] = useState({ days: {} });
  const [hydrated, setHydrated] = useState(false);

  const saveLocalProgress = useCallback(async (nextData) => {
    await setJson(STORAGE_KEYS.DAILY_PROGRESS, nextData);
  }, []);

  const loadFromStorage = useCallback(async () => {
    const saved = await getJson(STORAGE_KEYS.DAILY_PROGRESS, { days: {} });
    if (saved && typeof saved === 'object') {
      setProgress({ days: saved.days || {} });
    }
    setHydrated(true);
  }, []);

  const fetchDays = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/daily-study');
      if (res.data?.status === 'success' && Array.isArray(res.data?.data)) {
        setDays(res.data.data);
        return res.data.data;
      }
      return [];
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDays();
    }
  }, [isAuthenticated, fetchDays]);

  const recordWordActivity = useCallback(
    async ({ dayNumber, wordId, wordIndex, status = 'mastered', action = 'view', score = 100 } = {}) => {
      if (dayNumber) {
        const dayKey = String(dayNumber);
        setProgress((prev) => {
          const curDay = prev.days?.[dayKey] || {
            learnedIds: [],
            masteredIds: [],
            passedIds: [],
            bestAccuracy: 0,
          };
          const learnedIds = new Set(curDay.learnedIds || []);
          const masteredIds = new Set(curDay.masteredIds || []);
          const passedIds = new Set(curDay.passedIds || []);

          const refId = wordIndex ?? wordId;
          if (refId !== undefined && refId !== null) {
            learnedIds.add(refId);
            if (action === 'mastered' || action === 'remembered' || status === 'mastered') {
              masteredIds.add(refId);
            }
            if (action === 'passed' || action === 'quiz_pass') {
              passedIds.add(refId);
            }
          }

          const next = {
            ...prev,
            days: {
              ...prev.days,
              [dayKey]: {
                ...curDay,
                learnedIds: Array.from(learnedIds),
                masteredIds: Array.from(masteredIds),
                passedIds: Array.from(passedIds),
                bestAccuracy: Math.max(Number(curDay.bestAccuracy || 0), Number(score || 0)),
                updatedAt: new Date().toISOString(),
              },
            },
          };
          saveLocalProgress(next);
          return next;
        });
      }

      if (isAuthenticated && wordId) {
        try {
          await apiClient.post('/api/progress/word-status', {
            vocabulary_id: wordId,
            status: status || 'mastered',
          });
        } catch {}
      }
    },
    [isAuthenticated, saveLocalProgress]
  );

  const syncCompleteDayToServer = useCallback(
    async (dayNumber, wordsLearned = 20, xpEarned = 25, meta = {}) => {
      await recordWordActivity({
        dayNumber,
        action: 'passed',
        score: meta.accuracy ?? 100,
      });

      if (!isAuthenticated) return null;
      try {
        const res = await apiClient.post('/api/user/study-action', {
          action: 'vocab_study',
          xp_delta: Number(xpEarned || 25),
          words_count: Number(wordsLearned || 20),
          minutes: Math.max(1, Number(meta.minutes || 3)),
        });
        return res.data;
      } catch {
        return null;
      }
    },
    [isAuthenticated, recordWordActivity]
  );

  const getDayProgress = useCallback(
    (dayNumber) => {
      return progress.days?.[String(dayNumber)] || {
        learnedIds: [],
        masteredIds: [],
        passedIds: [],
        bestAccuracy: 0,
      };
    },
    [progress.days]
  );

  const value = useMemo(
    () => ({
      days,
      progress,
      hydrated,
      loadFromStorage,
      fetchDays,
      recordWordActivity,
      syncCompleteDayToServer,
      getDayProgress,
    }),
    [days, progress, hydrated, loadFromStorage, fetchDays, recordWordActivity, syncCompleteDayToServer, getDayProgress]
  );

  return <DailyStudyContext.Provider value={value}>{children}</DailyStudyContext.Provider>;
}

export function useDailyStudy() {
  const ctx = useContext(DailyStudyContext);
  if (!ctx) {
    throw new Error('useDailyStudy phải được dùng bên trong DailyStudyProvider');
  }
  return ctx;
}
