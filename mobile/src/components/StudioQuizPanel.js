import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useSpeech } from '../hooks/useSpeech';
import { normalizeFlashcard } from '../utils/normalizers';

function buildQuestionsFromWords(words = [], count = 8) {
  const valid = (Array.isArray(words) ? words : [])
    .map((w, i) => normalizeFlashcard(w, { fallbackId: `sq_${i}` }))
    .filter((w) => w && w.word && w.meaningVi);
  if (valid.length === 0) return [];
  const shuffled = [...valid].sort(() => Math.random() - 0.5).slice(0, Math.min(count, valid.length));
  return shuffled.map((item, idx) => {
    const correct = item.meaningVi;
    const distractors = valid
      .filter((other) => other.meaningVi !== correct)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((d) => d.meaningVi);
    const options = Array.from(new Set([correct, ...distractors])).sort(() => Math.random() - 0.5);
    return {
      id: item.id || `sq_${idx}`,
      word: item.word,
      ipa: item.ipa || '',
      correct,
      options,
    };
  });
}

export default function StudioQuizPanel({ words = [], onCompleted }) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();

  const [seed, setSeed] = useState(0);
  const questions = useMemo(() => buildQuestionsFromWords(words, 8), [words, seed]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const curQ = questions[index] || null;

  const handleChoose = (opt) => {
    if (selected !== null || !curQ) return;
    setSelected(opt);
    const ok = opt === curQ.correct;
    if (ok) {
      setScore((s) => s + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  };

  const handleNext = () => {
    setSelected(null);
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
    } else {
      setFinished(true);
      const pct = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
      onCompleted?.({ score, total: questions.length, accuracy_percent: pct });
    }
  };

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (questions.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.muted, { color: colors.textSecondary }]}>Cần ít nhất 2 từ vựng để tạo Quiz Studio.</Text>
      </View>
    );
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, alignItems: 'center' }]}>
        <Ionicons name="trophy" size={44} color={colors.goldLight} />
        <Text style={[styles.finishTitle, { color: colors.textPrimary }]}>Hoàn thành Quiz Studio!</Text>
        <Text style={[styles.finishScore, { color: colors.accentLight }]}>
          {score} / {questions.length} câu đúng ({pct}%)
        </Text>
        <TouchableOpacity onPress={handleRestart} style={[styles.primaryBtn, { backgroundColor: colors.accent, paddingHorizontal: 24 }]}>
          <Text style={styles.primaryText}>Luyện lượt mới</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.counter, { color: colors.accentLight }]}>
          Câu {index + 1} / {questions.length}
        </Text>
        <Text style={[styles.scoreBadge, { color: colors.goldLight }]}>Đúng: {score}</Text>
      </View>

      <View style={styles.wordCenter}>
        <Text style={[styles.promptText, { color: colors.textPrimary }]}>{curQ.word}</Text>
        {curQ.ipa ? <Text style={[styles.ipaText, { color: colors.accentLight }]}>{curQ.ipa}</Text> : null}
        <TouchableOpacity
          onPress={() => speakWord(curQ.word, 'en-US')}
          style={[styles.speakPill, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
        >
          <Ionicons name="volume-high" size={16} color={colors.info} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.info }}>Nghe phát âm</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.optionsList}>
        {curQ.options.map((opt, idx) => {
          const isPicked = selected === opt;
          const isRight = opt === curQ.correct;
          let bg = colors.bgSurface;
          let bd = colors.border;
          if (selected !== null) {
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
              key={idx}
              disabled={selected !== null}
              onPress={() => handleChoose(opt)}
              style={[styles.optionBtn, { backgroundColor: bg, borderColor: bd }]}
            >
              <Text style={[styles.optionText, { color: colors.textPrimary }]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {selected !== null ? (
        <TouchableOpacity onPress={handleNext} style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.primaryText}>
            {index + 1 < questions.length ? 'Câu tiếp theo →' : 'Xem kết quả'}
          </Text>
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
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  scoreBadge: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  wordCenter: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  promptText: {
    fontSize: 28,
    fontWeight: '900',
  },
  ipaText: {
    fontSize: 14,
    fontWeight: '700',
  },
  speakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  optionsList: {
    gap: 8,
  },
  optionBtn: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  optionText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  finishTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  finishScore: {
    fontSize: 16,
    fontWeight: '800',
  },
  muted: {
    fontSize: 13.5,
    textAlign: 'center',
    padding: 20,
  },
});
