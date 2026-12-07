import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import StudioSpeechPanel from '../../components/StudioSpeechPanel';
import DailyQuizModal from '../../components/DailyQuizModal';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useDailyStudy } from '../../context/DailyStudyContext';
import { useCardStatusQueue } from '../../hooks/useCardStatusQueue';

export default function DailyStudyScreen({ navigation }) {
  const { colors } = useTheme();
  const { days, fetchDays, recordWordActivity, getDayProgress } = useDailyStudy();
  const { enqueueCardTask } = useCardStatusQueue();

  const [selectedDay, setSelectedDay] = useState(1);
  const [words, setWords] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [tab, setTab] = useState('flashcard'); // 'flashcard' | 'dictation' | 'speech'
  const [quizOpen, setQuizOpen] = useState(false);
  const [loadingWords, setLoadingWords] = useState(true);

  useEffect(() => {
    fetchDays();
  }, [fetchDays]);

  const loadDayWords = async (dayNum) => {
    setLoadingWords(true);
    try {
      const res = await apiClient.get(`/api/daily-study/day/${dayNum}`);
      const raw = res.data?.data?.words || res.data?.data || [];
      const arr = Array.isArray(raw) ? raw : [];
      setWords(arr);
      const map = {};
      arr.forEach((w) => {
        if (w.id && w.status) map[w.id] = w.status;
      });
      setStatusMap(map);
    } catch {
      setWords([]);
    } finally {
      setLoadingWords(false);
    }
  };

  useEffect(() => {
    loadDayWords(selectedDay);
  }, [selectedDay]);

  const handleCardStatus = (wordItem, idx, nextStatus) => {
    if (!wordItem) return;
    const mapped = nextStatus === 'reset' ? 'unseen' : nextStatus;
    if (wordItem.id) {
      setStatusMap((prev) => ({ ...prev, [wordItem.id]: mapped }));
    }
    enqueueCardTask(`daily_${wordItem.id || idx}`, () =>
      recordWordActivity({
        dayNumber: selectedDay,
        wordId: wordItem.id,
        wordIndex: idx,
        status: mapped,
        action: mapped === 'mastered' ? 'mastered' : 'view',
      })
    );
  };

  const dayList = days.length > 0 ? days : Array.from({ length: 30 }, (_, i) => ({ day: i + 1, title: `Ngày ${i + 1}` }));
  const dayLocalProg = getDayProgress(selectedDay);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="HỌC THEO NGÀY"
        title={`Lộ trình Ngày ${selectedDay}`}
        subtitle={`Đã ghi nhớ ${dayLocalProg.masteredIds?.length || 0}/${words.length || 20} từ hôm nay`}
        progressPercent={
          words.length > 0
            ? Math.round(((dayLocalProg.masteredIds?.length || 0) / words.length) * 100)
            : 0
        }
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
        rightSlot={
          <TouchableOpacity
            onPress={() => setQuizOpen(true)}
            style={[styles.quizBtn, { backgroundColor: colors.gold }]}
          >
            <Ionicons name="trophy" size={14} color="#151e1d" />
            <Text style={styles.quizBtnText}>Quiz Ngày</Text>
          </TouchableOpacity>
        }
      />

      {/* Danh sách chọn Ngày */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
        {dayList.slice(0, 60).map((d) => {
          const dayNum = Number(d.day || d.day_number || 1);
          const active = dayNum === selectedDay;
          return (
            <TouchableOpacity
              key={dayNum}
              onPress={() => setSelectedDay(dayNum)}
              style={[
                styles.dayPill,
                {
                  backgroundColor: active ? colors.accent : colors.bgCard,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                Ngày {dayNum}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Tabs học */}
      <View style={[styles.modeBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'flashcard', label: 'Thẻ 3D' },
          { key: 'dictation', label: 'Nghe & Viết' },
          { key: 'speech', label: 'Luyện nói AI' },
        ].map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.modePill, { backgroundColor: active ? colors.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loadingWords ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : tab === 'flashcard' ? (
        <FlashcardLearning
          title={`Từ vựng Ngày ${selectedDay}`}
          words={words}
          getStatusFn={(item) => statusMap[item?.id] || item?.status}
          onStatusChange={handleCardStatus}
          onOpenSpeakAi={() => setTab('speech')}
          onStartQuiz={() => setQuizOpen(true)}
        />
      ) : tab === 'dictation' ? (
        <StudioDictationPanel items={words} />
      ) : (
        <StudioSpeechPanel items={words} />
      )}

      <DailyQuizModal
        visible={quizOpen}
        onClose={() => setQuizOpen(false)}
        dayNumber={selectedDay}
        words={words}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  quizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quizBtnText: { color: '#151e1d', fontSize: 12, fontWeight: '900' },
  dayStrip: { gap: 8, paddingVertical: 2 },
  dayPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modeBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
