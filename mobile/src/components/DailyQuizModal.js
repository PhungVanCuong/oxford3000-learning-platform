import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import BaseModal from './BaseModal';
import QuizEngine from './QuizEngine';
import apiClient from '../services/apiClient';
import { normalizeFlashcard } from '../utils/normalizers';
import { useTheme } from '../context/ThemeContext';
import { useDailyStudy } from '../context/DailyStudyContext';
import { useHistory } from '../context/HistoryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

function buildLocalQuiz(words = [], count = 10) {
  const pool = (Array.isArray(words) ? words : [])
    .map((w, i) => normalizeFlashcard(w, { fallbackId: `dq_${i}` }))
    .filter((w) => w && w.word && w.meaningVi);
  if (pool.length === 0) return [];
  const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
  return chosen.map((item, idx) => {
    const right = item.meaningVi;
    const others = pool
      .filter((x) => x.meaningVi !== right)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => x.meaningVi);
    return {
      id: item.id || `dq_${idx}`,
      word: item.word,
      audio_text: item.word,
      question: `Nghĩa tiếng Việt của "${item.word}" ${item.ipa ? `(${item.ipa})` : ''} là gì?`,
      options: Array.from(new Set([right, ...others])).sort(() => Math.random() - 0.5),
      correct_answer: right,
      explanation: item.exampleEn
        ? `Ví dụ: "${item.exampleEn}"${item.exampleVi ? ` — ${item.exampleVi}` : ''}`
        : `Đáp án đúng: ${right}`,
    };
  });
}

export default function DailyQuizModal({
  visible,
  onClose,
  dayNumber = 1,
  words = [],
  onCompleted,
}) {
  const { colors } = useTheme();
  const { isAuthenticated, fetchMe } = useAuth();
  const { syncCompleteDayToServer } = useDailyStudy();
  const { logActivity } = useHistory();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await apiClient.get(`/api/daily-study/quiz/${dayNumber}`);
        const srvQs = res.data?.data?.questions || res.data?.data;
        if (active && Array.isArray(srvQs) && srvQs.length > 0) {
          setQuestions(srvQs);
          setLoading(false);
          return;
        }
      } catch {}
      if (active) {
        setQuestions(buildLocalQuiz(words, 10));
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dayNumber, visible, words]);

  const handleFinish = async (summary) => {
    const passed = summary.accuracy_percent >= 60;
    const xpEarned = passed ? Math.max(15, summary.score * 5) : 5;

    if (isAuthenticated) {
      try {
        await apiClient.post('/api/progress/quiz-submit', {
          mode: 'daily',
          day: Number(dayNumber),
          score: summary.score,
          total_questions: summary.total,
          accuracy_percent: summary.accuracy_percent,
          time_spent_seconds: summary.duration_seconds,
          questions: summary.questions,
        });
        if (passed) {
          await syncCompleteDayToServer(dayNumber, words.length || 20, xpEarned, {
            accuracy: summary.accuracy_percent,
          });
        }
        fetchMe();
      } catch {}
    }

    await logActivity({
      activity_type: 'quiz',
      reference_id: `daily_day_${dayNumber}`,
      title: `Kiểm tra Ngày ${dayNumber}`,
      category: 'Học theo ngày',
      route_path: `/daily?day=${dayNumber}`,
      score: summary.score,
      total_items: summary.total,
      accuracy_percent: summary.accuracy_percent,
      xp_earned: xpEarned,
      status: passed ? 'completed' : 'in_progress',
      questions: summary.questions,
    });

    toast.xp(`Hoàn thành bài kiểm tra Ngày ${dayNumber} (${summary.accuracy_percent}%)!`, xpEarned);
    onCompleted?.(summary);
  };

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      title={`Bài kiểm tra • Ngày ${dayNumber}`}
      subtitle="Đạt từ 60% trở lên để hoàn thành chuẩn ngày học"
    >
      <ScrollView style={{ maxHeight: 540 }} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Đang tạo đề trắc nghiệm...</Text>
          </View>
        ) : (
          <QuizEngine questions={questions} onFinish={handleFinish} />
        )}
      </ScrollView>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 10 },
  loadingText: { fontSize: 13.5 },
});
