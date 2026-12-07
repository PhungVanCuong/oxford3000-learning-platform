import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient from '../services/apiClient';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { getAllCefrWords } from '../data/cefrLoader';
import { useAuth } from './AuthContext';

const ReviewContext = createContext(null);

const GRADE_INTERVALS = {
  again: 1,
  hard: 2,
  good: 4,
  easy: 7,
};

function buildSeedCards() {
  const sample = getAllCefrWords().slice(0, 12);
  const today = new Date().toISOString().split('T')[0];
  return sample.map((w, idx) => ({
    id: `srs_${w.id || idx}`,
    word: w.word || 'resilient',
    ipa: w.ipa || '',
    meaning: w.meaning || '',
    example: w.example || '',
    cefr_level: w.cefr_level || 'B1',
    status: 'due',
    due_date: today,
    interval_days: 1,
    review_count: 0,
  }));
}

export function ReviewProvider({ children }) {
  const { isAuthenticated, fetchMe } = useAuth();
  const [cards, setCards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const persistCards = useCallback(async (nextCards) => {
    await setJson(STORAGE_KEYS.REVIEW_CARD_STATES, nextCards);
  }, []);

  const fetchDueReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const saved = await getJson(STORAGE_KEYS.REVIEW_CARD_STATES, null);
      if (Array.isArray(saved) && saved.length > 0) {
        setCards(saved);
      } else {
        const seeded = buildSeedCards();
        setCards(seeded);
        await persistCards(seeded);
      }
    } finally {
      setIsLoading(false);
    }
  }, [persistCards]);

  useEffect(() => {
    fetchDueReviews();
  }, [fetchDueReviews]);

  const dueItems = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return cards.filter((c) => c.status === 'due' || (c.due_date && c.due_date <= today));
  }, [cards]);

  const summary = useMemo(
    () => ({
      total_due: dueItems.length,
      new_count: cards.filter((c) => (c.review_count || 0) === 0).length,
      learning_count: cards.filter((c) => c.status === 'learning').length,
      mastered_count: cards.filter((c) => c.status === 'mastered').length,
    }),
    [cards, dueItems.length]
  );

  const addWordToReview = useCallback(
    async (wordItem) => {
      if (!wordItem?.word) return;
      const today = new Date().toISOString().split('T')[0];
      setCards((prev) => {
        const idx = prev.findIndex(
          (c) => String(c.word).toLowerCase() === String(wordItem.word).toLowerCase()
        );
        let next;
        if (idx !== -1) {
          next = [...prev];
          next[idx] = { ...next[idx], status: 'due', due_date: today };
        } else {
          const entry = {
            id: `srs_${wordItem.id || Date.now()}`,
            word: wordItem.word,
            ipa: wordItem.ipa || '',
            meaning: wordItem.meaning || wordItem.meaning_vi || '',
            example: wordItem.example || '',
            cefr_level: wordItem.cefr_level || 'OXFORD',
            status: 'due',
            due_date: today,
            interval_days: 1,
            review_count: 0,
          };
          next = [entry, ...prev];
        }
        persistCards(next);
        return next;
      });
    },
    [persistCards]
  );

  const submitReviewFeedback = useCallback(
    async (itemId, grade = 'good') => {
      const days = GRADE_INTERVALS[grade] || 4;
      const nextDue = new Date(Date.now() + days * 86400000).toISOString().split('T')[0];
      const nextStatus = grade === 'again' ? 'due' : grade === 'easy' ? 'mastered' : 'learning';

      setCards((prev) => {
        const next = prev.map((c) =>
          String(c.id) === String(itemId)
            ? {
                ...c,
                status: nextStatus,
                due_date: nextDue,
                interval_days: days,
                review_count: Number(c.review_count || 0) + 1,
              }
            : c
        );
        persistCards(next);
        return next;
      });

      if (isAuthenticated) {
        try {
          await apiClient.post('/api/user/study-action', {
            action: 'vocab_study',
            xp_delta: grade === 'again' ? 2 : 5,
            words_count: 1,
          });
          fetchMe();
        } catch {}
      }
      return { success: true };
    },
    [fetchMe, isAuthenticated, persistCards]
  );

  const resetProgress = useCallback(async () => {
    const seeded = buildSeedCards();
    setCards(seeded);
    await persistCards(seeded);
  }, [persistCards]);

  const value = useMemo(
    () => ({
      cards,
      dueItems,
      summary,
      isLoading,
      fetchDueReviews,
      addWordToReview,
      submitReviewFeedback,
      resetProgress,
    }),
    [cards, dueItems, summary, isLoading, fetchDueReviews, addWordToReview, submitReviewFeedback, resetProgress]
  );

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReview() {
  const ctx = useContext(ReviewContext);
  if (!ctx) {
    throw new Error('useReview phải được dùng bên trong ReviewProvider');
  }
  return ctx;
}
