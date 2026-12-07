import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from './AuthContext';

const QuizContext = createContext(null);

export function QuizProvider({ children }) {
  const { isAuthenticated, fetchMe } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [totalTime, setTotalTime] = useState(0);
  const [streakCount, setStreakCount] = useState(0);
  const [lastAnswerFeedback, setLastAnswerFeedback] = useState(null);

  const resetQuiz = useCallback(() => {
    setQuestions([]);
    setCurrentIndex(0);
    setAnswers({});
    setResults(null);
    setTimeLeft(30);
    setTotalTime(0);
    setStreakCount(0);
    setLastAnswerFeedback(null);
  }, []);

  const generateQuiz = useCallback(
    async ({ topicId = null, mode = 'mixed', count = 10 } = {}) => {
      setIsLoading(true);
      resetQuiz();
      try {
        const res = await apiClient.post('/api/quiz/generate', {
          topic_id: topicId,
          mode,
          count,
        });
        if (res.data?.status === 'success' && Array.isArray(res.data?.data)) {
          setQuestions(res.data.data);
          return res.data.data;
        }
        return [];
      } catch {
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    [resetQuiz]
  );

  const selectAnswer = useCallback(
    (questionId, answer) => {
      const q = questions[currentIndex];
      const isCorrect =
        q && String(answer || '').trim().toLowerCase() === String(q.correct_answer || '').trim().toLowerCase();

      setAnswers((prev) => ({
        ...prev,
        [questionId]: answer,
      }));
      setStreakCount((s) => (isCorrect ? s + 1 : 0));
      setLastAnswerFeedback({
        questionId,
        isCorrect: Boolean(isCorrect),
        correctAnswer: q?.correct_answer || '',
      });
      return isCorrect;
    },
    [currentIndex, questions]
  );

  const nextQuestion = useCallback(() => {
    setLastAnswerFeedback(null);
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(30);
      return true;
    }
    return false;
  }, [currentIndex, questions.length]);

  const submitQuiz = useCallback(
    async (topicId = null, mode = 'mixed') => {
      setIsSubmitting(true);
      try {
        const formatted = Object.entries(answers).map(([questionId, userAnswer]) => ({
          question_id: questionId,
          answer: userAnswer,
        }));
        const res = await apiClient.post('/api/quiz/submit', {
          topic_id: topicId,
          mode,
          answers: formatted,
          time_spent_seconds: totalTime,
        });
        if (res.data?.status === 'success') {
          setResults(res.data.data);
          if (isAuthenticated) fetchMe();
          return res.data.data;
        }
        return null;
      } catch {
        const total = questions.length;
        let correct = 0;
        questions.forEach((q) => {
          const picked = answers[q.id];
          if (picked && String(picked).trim().toLowerCase() === String(q.correct_answer || '').trim().toLowerCase()) {
            correct += 1;
          }
        });
        const localSummary = {
          total_questions: total,
          correct_count: correct,
          accuracy_percent: total > 0 ? Math.round((correct / total) * 100) : 0,
          xp_earned: correct * 10,
        };
        setResults(localSummary);
        return localSummary;
      } finally {
        setIsSubmitting(false);
      }
    },
    [answers, fetchMe, isAuthenticated, questions, totalTime]
  );

  const value = useMemo(
    () => ({
      questions,
      currentIndex,
      answers,
      isLoading,
      isSubmitting,
      results,
      timeLeft,
      setTimeLeft,
      totalTime,
      setTotalTime,
      streakCount,
      lastAnswerFeedback,
      resetQuiz,
      generateQuiz,
      selectAnswer,
      nextQuestion,
      submitQuiz,
    }),
    [
      questions,
      currentIndex,
      answers,
      isLoading,
      isSubmitting,
      results,
      timeLeft,
      totalTime,
      streakCount,
      lastAnswerFeedback,
      resetQuiz,
      generateQuiz,
      selectAnswer,
      nextQuestion,
      submitQuiz,
    ]
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

export function useQuiz() {
  const ctx = useContext(QuizContext);
  if (!ctx) {
    throw new Error('useQuiz phải được dùng bên trong QuizProvider');
  }
  return ctx;
}
