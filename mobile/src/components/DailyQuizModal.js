import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BaseModal from './BaseModal';
import QuizEngine from './QuizEngine';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { useDailyStudy } from '../context/DailyStudyContext';
import { useHistory } from '../context/HistoryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

function buildLocalQuiz(words = [], count = 10) {
  const pool = words.filter((w) => (w.word || w.english) && (w.meaning || w.meaning_vi));
  if (pool.length === 0) return [];
  const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
  return chosen.map((item, idx) => {
    const right = item.meaning || item.meaning_vi;
    const others = pool
      .filter((x) => (x.meaning || x.meaning_vi) !== right)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => x.meaning || x.meaning_vi);
    return {
      id: item.id || `dq_${idx}`,
      word: item.word || item.english,
      question: `Nghĩa tiếng Việt của "${item.word || item.english}" ${item.ipa || ''} là gì?`,
      options: Array.from(new Set([right, ...others])).sort(() => Math.random() - 0.5),
      correct_answer: right,
      explanation: item.example ? `Ví dụ: "${item.example}"` : '',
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
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setResult(null);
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
    setResult(summary);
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
      subtitle="Hoàn thành từ 60% trở lên để đạt chuẩn ngày học"
    >
      <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Đang tạo đề trắc nghiệm...</Text>
          </View>
        ) : result ? (
          <View style={styles.resultWrap}>
            <Ionicons
              name={result.accuracy_percent >= 60 ? 'trophy' : 'refresh-circle'}
              size={52}
              color={result.accuracy_percent >= 60 ? colors.goldLight : colors.info}
            />
            <Text style={[styles.resultTitle, { color: colors.textPrimary }]}>
              {result.accuracy_percent >= 60 ? 'Xuất sắc! Đạt chuẩn Ngày ' + dayNumber : 'Cố lên! Hãy ôn thêm nhé'}
            </Text>
            <Text style={[styles.resultScore, { color: colors.accentLight }]}>
              {result.score} / {result.total} câu đúng ({result.accuracy_percent}%)
            </Text>
            <TouchableOpacity onPress={onClose} style={[styles.doneBtn, { backgroundColor: colors.accent }]}>
              <Text style={styles.doneText}>Đóng và tiếp tục học</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <QuizEngine questions={questions} onFinish={handleFinish} />
        )}
      </ScrollView>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 13.5,
  },
  resultWrap: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 12,
  },
  resultTitle: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 16,
    fontWeight: '800',
  },
  doneBtn: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  doneText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
