import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import { useReview } from '../../context/ReviewContext';
import { normalizeFlashcard } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';

export default function ReviewSpacedRepetitionScreen({ navigation }) {
  const { colors } = useTheme();
  const { dueItems, summary, isLoading, fetchDueReviews, submitReviewFeedback } = useReview();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    fetchDueReviews();
  }, [fetchDueReviews]);

  const rawCurrent = dueItems[0] || null;
  const currentItem = rawCurrent ? normalizeFlashcard(rawCurrent) : null;

  const handleGrade = async (grade) => {
    if (!currentItem) return;
    setRevealed(false);
    await submitReviewFeedback(currentItem.id, grade, currentItem.type || 'vocabulary');
    toast.xp('Đã ghi nhận kết quả ôn tập ngắt quãng!', 5);
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="SPACED REPETITION (SRS)"
        title="Ôn tập Ngắt quãng Thông minh"
        subtitle={`Đến hạn hôm nay: ${dueItems.length} từ • Đã ghi nhớ: ${summary.mastered_count || 0}`}
        onBack={() => navigation.goBack()}
      />

      {isLoading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : !currentItem ? (
        <View style={[styles.doneCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="checkmark-done-circle" size={48} color={colors.accentLight} />
          <Text style={[styles.doneTitle, { color: colors.textPrimary }]}>Bạn đã ôn hết thẻ đến hạn hôm nay!</Text>
          <Text style={[styles.doneSub, { color: colors.textSecondary }]}>
            Quay lại vào ngày mai hoặc học thêm từ mới ở mục Thẻ 3D / CEFR.
          </Text>
          <TouchableOpacity onPress={fetchDueReviews} style={[styles.refreshBtn, { backgroundColor: colors.accent }]}>
            <Text style={styles.refreshText}>Kiểm tra lại lịch ôn</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.srsCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.word, { color: colors.textPrimary }]}>{currentItem.word || currentItem.english}</Text>
          {currentItem.ipa ? <Text style={[styles.ipa, { color: colors.accentLight }]}>{currentItem.ipa}</Text> : null}

          <TouchableOpacity
            onPress={() => speakWord(currentItem.word || currentItem.english, 'en-US')}
            style={[styles.speakBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
          >
            <Ionicons name="volume-high" size={18} color={colors.info} />
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.info }}>Nghe phát âm</Text>
          </TouchableOpacity>

          {revealed ? (
            <View style={[styles.answerBox, { backgroundColor: colors.flashcardBackBg, borderColor: colors.flashcardBackBorder }]}>
              <Text style={[styles.meaning, { color: colors.accentLight }]}>
                {currentItem.meaningVi || 'Chưa có nghĩa tiếng Việt'}
              </Text>
              {currentItem.exampleVi ? (
                <Text style={[styles.example, { color: colors.textPrimary }]}>{currentItem.exampleVi}</Text>
              ) : null}
              {currentItem.exampleEn ? (
                <Text style={[styles.example, { color: colors.textSecondary }]}>"{currentItem.exampleEn}"</Text>
              ) : null}
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => setRevealed(true)}
              style={[styles.revealBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            >
              <Text style={[styles.revealText, { color: colors.textPrimary }]}>Chạm để xem đáp án</Text>
            </TouchableOpacity>
          )}

          {revealed ? (
            <View style={styles.gradeRow}>
              {[
                { key: 'again', label: 'Quên', color: colors.danger },
                { key: 'hard', label: 'Khó', color: colors.gold },
                { key: 'good', label: 'Nhớ', color: colors.accent },
                { key: 'easy', label: 'Rất dễ', color: '#0ea5e9' },
              ].map((g) => (
                <TouchableOpacity
                  key={g.key}
                  onPress={() => handleGrade(g.key)}
                  style={[styles.gradeBtn, { backgroundColor: `${g.color}22`, borderColor: g.color }]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '900', color: g.color }}>{g.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 14 },
  doneCard: { borderRadius: 20, borderWidth: 1, padding: 28, alignItems: 'center', gap: 10 },
  doneTitle: { fontSize: 17, fontWeight: '900', textAlign: 'center' },
  doneSub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  refreshBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12, marginTop: 6 },
  refreshText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  srsCard: { borderRadius: 22, borderWidth: 1, padding: 20, alignItems: 'center', gap: 12 },
  word: { fontSize: 30, fontWeight: '900', textAlign: 'center' },
  ipa: { fontSize: 16, fontWeight: '700' },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  revealBtn: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 8,
  },
  revealText: { fontSize: 14.5, fontWeight: '800' },
  answerBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  meaning: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  example: { fontSize: 13, fontStyle: 'italic', textAlign: 'center' },
  gradeRow: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 6 },
  gradeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
});
