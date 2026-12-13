import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useSpeech } from '../hooks/useSpeech';

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function QuizEngine({ questions = [], onFinish, hideSummary = false }) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();

  const [activeQuestions, setActiveQuestions] = useState(questions);
  const [index, setIndex] = useState(0);
  const [pickedByIdx, setPickedByIdx] = useState({});
  const [streak, setStreak] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [summary, setSummary] = useState(null);
  const [showReviewList, setShowReviewList] = useState(true);

  useEffect(() => {
    setActiveQuestions(Array.isArray(questions) ? questions : []);
    setIndex(0);
    setPickedByIdx({});
    setStreak(0);
    setElapsedSec(0);
    setSummary(null);
  }, [questions]);

  useEffect(() => {
    if (summary || !activeQuestions.length) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [summary, activeQuestions.length]);

  const restartWith = (list) => {
    setActiveQuestions(list);
    setIndex(0);
    setPickedByIdx({});
    setStreak(0);
    setElapsedSec(0);
    setSummary(null);
  };

  if (!activeQuestions || activeQuestions.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, alignItems: 'center' }]}>
        <Ionicons name="help-circle-outline" size={32} color={colors.textMuted} />
        <Text style={{ fontSize: 13.5, color: colors.textSecondary, textAlign: 'center' }}>
          Chưa có câu hỏi trắc nghiệm cho phần này.
        </Text>
      </View>
    );
  }

  // Màn hình Tổng kết chi tiết (1-1 với QuizEngine.vue)
  if (summary && !hideSummary) {
    const wrongQuestions = (summary.questions || []).filter((q) => !q.is_correct);
    const passed = summary.accuracy_percent >= 60;

    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.summaryHero}>
          <Ionicons
            name={passed ? 'trophy' : 'refresh-circle'}
            size={44}
            color={passed ? colors.goldLight : colors.info}
          />
          <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
            {passed ? 'Xuất sắc! Hoàn thành bài kiểm tra' : 'Cố lên! Hãy ôn lại các câu sai nhé'}
          </Text>
          <View style={styles.summaryStats}>
            <View style={[styles.statPill, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
              <Text style={[styles.statVal, { color: colors.accentLight }]}>
                {summary.score}/{summary.total}
              </Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Câu đúng</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
              <Text style={[styles.statVal, { color: colors.goldLight }]}>{summary.accuracy_percent}%</Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Chính xác</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
              <Text style={[styles.statVal, { color: colors.info }]}>{formatClock(summary.duration_seconds)}</Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Thời gian</Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryActions}>
          {wrongQuestions.length > 0 ? (
            <TouchableOpacity
              onPress={() => restartWith(wrongQuestions)}
              style={[styles.retryWrongBtn, { backgroundColor: colors.gold }]}
            >
              <Ionicons name="refresh" size={15} color="#151e1d" />
              <Text style={styles.retryWrongText}>Làm lại {wrongQuestions.length} câu sai</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => restartWith(questions)}
            style={[styles.retryAllBtn, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="play" size={15} color="#FFFFFF" />
            <Text style={styles.retryAllText}>Làm lại toàn bộ</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => setShowReviewList((v) => !v)}
          style={[styles.reviewToggle, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>
            Chi tiết từng câu ({summary.questions.length})
          </Text>
          <Ionicons name={showReviewList ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />
        </TouchableOpacity>

        {showReviewList ? (
          <View style={{ gap: 8 }}>
            {summary.questions.map((item, idx) => (
              <View
                key={idx}
                style={[
                  styles.reviewRow,
                  {
                    backgroundColor: item.is_correct ? colors.accentSoft : colors.dangerSoft,
                    borderColor: item.is_correct ? colors.accentBorder : colors.dangerBorder,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>
                  {idx + 1}. {item.question || item.prompt || item.word}
                </Text>
                <Text style={{ fontSize: 12, color: item.is_correct ? colors.accentLight : colors.danger, fontWeight: '700' }}>
                  Bạn chọn: {item.user_answer || '(Bỏ trống)'} {item.is_correct ? '✔' : '✖'}
                </Text>
                {!item.is_correct ? (
                  <Text style={{ fontSize: 12, color: colors.accentLight, fontWeight: '800' }}>
                    Đáp án đúng: {item.correct_answer}
                  </Text>
                ) : null}
                {item.explanation ? (
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                    💡 {item.explanation}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  }

  const curQ = activeQuestions[index] || null;
  if (!curQ) return null;

  const picked = pickedByIdx[index] ?? null;
  const correctAns = curQ.correct_answer || curQ.answer || '';
  const options = Array.isArray(curQ.options) ? curQ.options : [];
  const audioPrompt = curQ.audio_text || curQ.word || '';
  const pctProgress = Math.round(((index + 1) / activeQuestions.length) * 100);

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
    if (index + 1 < activeQuestions.length) {
      setIndex((i) => i + 1);
    } else {
      let correctCount = 0;
      const reviewItems = activeQuestions.map((q, idx) => {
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
      const pct = activeQuestions.length > 0 ? Math.round((correctCount / activeQuestions.length) * 100) : 0;
      const resultObj = {
        score: correctCount,
        total: activeQuestions.length,
        accuracy_percent: pct,
        duration_seconds: elapsedSec,
        questions: reviewItems,
      };
      setSummary(resultObj);
      onFinish?.(resultObj);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.counter, { color: colors.accentLight }]}>
          Câu {index + 1} / {activeQuestions.length}
        </Text>
        <View style={styles.metaRow}>
          {streak >= 2 ? (
            <View style={[styles.streakPill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: colors.goldLight }}>🔥 Chuỗi {streak}</Text>
            </View>
          ) : null}
          <Text style={[styles.timer, { color: colors.textSecondary }]}>⏱ {formatClock(elapsedSec)}</Text>
        </View>
      </View>

      {/* Thanh tiến trình câu hỏi */}
      <View style={[styles.progressTrack, { backgroundColor: colors.bgSurface }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.accent, width: `${pctProgress}%` }]} />
      </View>

      <Text style={[styles.questionText, { color: colors.textPrimary }]}>
        {curQ.question || curQ.prompt || curQ.word}
      </Text>

      {audioPrompt ? (
        <TouchableOpacity
          onPress={() => speakWord(audioPrompt, 'en-US')}
          style={[styles.audioBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
        >
          <Ionicons name="volume-high" size={16} color={colors.info} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.info }}>Nghe phát âm</Text>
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
              {picked !== null && isRight ? <Ionicons name="checkmark-circle" size={18} color={colors.accent} /> : null}
              {picked !== null && isPicked && !isRight ? <Ionicons name="close-circle" size={18} color={colors.danger} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>

      {picked !== null && curQ.explanation ? (
        <View style={[styles.explainBox, { backgroundColor: colors.bgSurfaceAlt, borderColor: colors.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '900', color: colors.accentLight, marginBottom: 3 }}>
            GIẢI THÍCH CHI TIẾT
          </Text>
          <Text style={[styles.explainText, { color: colors.textPrimary }]}>{curQ.explanation}</Text>
        </View>
      ) : null}

      {picked !== null ? (
        <TouchableOpacity onPress={handleNextOrFinish} style={[styles.nextBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.nextText}>{index + 1 < activeQuestions.length ? 'Câu tiếp theo →' : 'Nộp bài & Xem tổng kết'}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { fontSize: 13, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streakPill: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999, borderWidth: 1 },
  timer: { fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  questionText: { fontSize: 16.5, fontWeight: '800', lineHeight: 24 },
  audioBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  optsList: { gap: 8 },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 13,
    borderWidth: 1.5,
  },
  optIndex: { fontSize: 13, fontWeight: '900' },
  optLabel: { flex: 1, fontSize: 14, fontWeight: '700' },
  explainBox: { padding: 11, borderRadius: 12, borderWidth: 1 },
  explainText: { fontSize: 12.5, lineHeight: 18.5 },
  nextBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  nextText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },

  summaryHero: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  summaryTitle: { fontSize: 17, fontWeight: '900', textAlign: 'center' },
  summaryStats: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  statPill: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 9, alignItems: 'center' },
  statVal: { fontSize: 16, fontWeight: '900' },
  statLbl: { fontSize: 11, marginTop: 2 },
  summaryActions: { flexDirection: 'row', gap: 8 },
  retryWrongBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 11,
  },
  retryWrongText: { color: '#151e1d', fontSize: 12.5, fontWeight: '900' },
  retryAllBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 11,
  },
  retryAllText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
  reviewToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
  },
  reviewRow: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 3 },
});
