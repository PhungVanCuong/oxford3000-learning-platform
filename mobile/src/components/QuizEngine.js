import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useSpeech } from '../hooks/useSpeech';

export default function QuizEngine({ questions = [], onFinish }) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();

  const [index, setIndex] = useState(0);
  const [pickedByIdx, setPickedByIdx] = useState({});
  const [streak, setStreak] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setIndex(0);
    setPickedByIdx({});
    setStreak(0);
    setElapsedSec(0);
  }, [questions]);

  useEffect(() => {
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const curQ = questions[index] || null;
  if (!curQ) return null;

  const picked = pickedByIdx[index] ?? null;
  const correctAns = curQ.correct_answer || curQ.answer || '';
  const options = Array.isArray(curQ.options) ? curQ.options : [];

  const handleSelect = (opt) => {
    if (picked !== null) return;
    setPickedByIdx((prev) => ({ ...prev, [index]: opt }));
    const ok = String(opt).trim().toLowerCase() === String(correctAns).trim().toLowerCase();
    setStreak((s) => (ok ? s + 1 : 0));
    Haptics.notificationAsync(
      ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
    ).catch(() => {});
  };

  const handleNextOrFinish = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
    } else {
      let correctCount = 0;
      const reviewItems = questions.map((q, idx) => {
        const userAns = pickedByIdx[idx] ?? '';
        const rightAns = q.correct_answer || q.answer || '';
        const isCorrect = String(userAns).trim().toLowerCase() === String(rightAns).trim().toLowerCase();
        if (isCorrect) correctCount += 1;
        return {
          ...q,
          user_answer: userAns,
          correct_answer: rightAns,
          is_correct: isCorrect,
        };
      });
      const pct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
      onFinish?.({
        score: correctCount,
        total: questions.length,
        accuracy_percent: pct,
        duration_seconds: elapsedSec,
        questions: reviewItems,
      });
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.counter, { color: colors.accentLight }]}>
          Câu {index + 1} / {questions.length}
        </Text>
        <View style={styles.metaRow}>
          {streak >= 2 ? (
            <View style={[styles.streakPill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.goldLight }}>Chuỗi {streak}</Text>
            </View>
          ) : null}
          <Text style={[styles.timer, { color: colors.textSecondary }]}>{elapsedSec}s</Text>
        </View>
      </View>

      <Text style={[styles.questionText, { color: colors.textPrimary }]}>
        {curQ.question || curQ.prompt || curQ.word}
      </Text>

      {curQ.word ? (
        <TouchableOpacity
          onPress={() => speakWord(curQ.word, 'en-US')}
          style={[styles.audioBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
        >
          <Ionicons name="volume-high" size={16} color={colors.info} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.info }}>Nghe "{curQ.word}"</Text>
        </TouchableOpacity>
      ) : null}

      <View style={styles.optsList}>
        {options.map((opt, i) => {
          const isPicked = picked === opt;
          const isRight = String(opt).trim().toLowerCase() === String(correctAns).trim().toLowerCase();
          let bg = colors.bgSurface;
          let bd = colors.border;
          if (picked !== null) {
            if (isRight) {
              bg = colors.accentSoft;
              bd = colors.accent;
            } else if (isPicked) {
              bg = colors.dangerSoft;
              bd = colors.danger;
            }
          }
          return (
            <TouchableOpacity
              key={i}
              disabled={picked !== null}
              onPress={() => handleSelect(opt)}
              style={[styles.optBtn, { backgroundColor: bg, borderColor: bd }]}
            >
              <Text style={[styles.optIndex, { color: colors.textSecondary }]}>{String.fromCharCode(65 + i)}.</Text>
              <Text style={[styles.optLabel, { color: colors.textPrimary }]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {picked !== null && curQ.explanation ? (
        <View style={[styles.explainBox, { backgroundColor: colors.bgSurfaceAlt, borderColor: colors.border }]}>
          <Text style={[styles.explainText, { color: colors.textSecondary }]}>{curQ.explanation}</Text>
        </View>
      ) : null}

      {picked !== null ? (
        <TouchableOpacity onPress={handleNextOrFinish} style={[styles.nextBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.nextText}>{index + 1 < questions.length ? 'Tiếp tục →' : 'Nộp bài & Xem điểm'}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  timer: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 26,
  },
  audioBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  optsList: {
    gap: 9,
  },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  optIndex: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  optLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
  },
  explainBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  explainText: {
    fontSize: 13,
    lineHeight: 19,
  },
  nextBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
