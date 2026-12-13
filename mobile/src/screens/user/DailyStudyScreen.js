import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import StudioSpeechPanel from '../../components/StudioSpeechPanel';
import DailyQuizModal from '../../components/DailyQuizModal';
import apiClient from '../../services/apiClient';
import { normalizeFlashcard } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useDailyStudy } from '../../context/DailyStudyContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useCardStatusQueue } from '../../hooks/useCardStatusQueue';

export default function DailyStudyScreen({ navigation }) {
  const { colors } = useTheme();
  const { days, fetchDays, recordWordActivity, getDayProgress } = useDailyStudy();
  const { speakWord } = useSpeech();
  const { enqueueCardTask } = useCardStatusQueue();
  const scrollRef = useRef(null);

  const [wordsPerDay, setWordsPerDay] = useState(15);
  const [selectedDay, setSelectedDay] = useState(1);
  const [words, setWords] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [tab, setTab] = useState('flashcard'); // 'flashcard' | 'list' | 'dictation' | 'speech'
  const [quizOpen, setQuizOpen] = useState(false);
  const [loadingWords, setLoadingWords] = useState(true);

  useEffect(() => {
    fetchDays(wordsPerDay);
  }, [fetchDays, wordsPerDay]);

  const loadDayWords = async (dayNum, chunkSize = wordsPerDay) => {
    setLoadingWords(true);
    try {
      const res = await apiClient.get(`/api/daily-study/day/${dayNum}`, {
        params: { words_per_day: chunkSize },
      });
      const raw = res.data?.data?.words || res.data?.data || [];
      const arr = (Array.isArray(raw) ? raw : []).map((w, idx) =>
        normalizeFlashcard(
          { ...w, category_label: `HỌC THEO NGÀY • NGÀY ${dayNum}` },
          { fallbackId: `daily_${dayNum}_${idx}` }
        )
      );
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
    loadDayWords(selectedDay, wordsPerDay);
  }, [selectedDay, wordsPerDay]);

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

  const dayList =
    days.length > 0
      ? days
      : Array.from({ length: wordsPerDay === 15 ? 200 : 150 }, (_, i) => ({
          day: i + 1,
          title: `Ngày ${i + 1}`,
        }));
  const dayLocalProg = getDayProgress(selectedDay);
  const masteredCount = Math.max(
    dayLocalProg.masteredIds?.length || 0,
    words.filter((w) => statusMap[w.id] === 'mastered').length
  );

  return (
    <KeyboardSafeScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`HỌC THEO NGÀY • ${wordsPerDay} TỪ/NGÀY`}
        title={`Lộ trình Ngày ${selectedDay} / ${dayList.length}`}
        subtitle={`Đã ghi nhớ ${masteredCount}/${words.length || wordsPerDay} từ hôm nay`}
        progressPercent={words.length > 0 ? Math.round((masteredCount / words.length) * 100) : 0}
        activeSwitchTab="daily"
        navigation={navigation}
        hideOnKeyboard={tab === 'flashcard'}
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

      {/* Chọn nhịp độ 15 hoặc 20 từ/ngày như Web */}
      <View style={styles.chunkRow}>
        {[15, 20].map((chunk) => (
          <TouchableOpacity
            key={chunk}
            onPress={() => {
              setWordsPerDay(chunk);
              setSelectedDay(1);
            }}
            style={[
              styles.chunkPill,
              {
                backgroundColor: wordsPerDay === chunk ? colors.accentSoft : colors.bgCard,
                borderColor: wordsPerDay === chunk ? colors.accent : colors.border,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: wordsPerDay === chunk ? colors.accentLight : colors.textSecondary,
              }}
            >
              {chunk} từ/ngày ({chunk === 15 ? '200 ngày' : '150 ngày'})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Danh sách chọn Ngày (đủ toàn bộ danh sách ngày) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
        {dayList.map((d) => {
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
          { key: 'list', label: 'Danh sách' },
          { key: 'dictation', label: 'Nghe & Viết' },
          { key: 'speech', label: 'Nói AI' },
        ].map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.modePill, { backgroundColor: active ? colors.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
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
          deckKey={`daily_${wordsPerDay}_day_${selectedDay}`}
          title={`Từ vựng Ngày ${selectedDay}`}
          words={words}
          getStatusFn={(item) => statusMap[item?.id] || item?.status}
          onStatusChange={handleCardStatus}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
          onOpenSpeakAi={() => setTab('speech')}
          onStartQuiz={() => setQuizOpen(true)}
        />
      ) : tab === 'list' ? (
        <View style={{ gap: 9 }}>
          {words.map((w, idx) => (
            <View key={w.id || idx} style={[styles.wordCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary }}>
                  {w.word} {w.ipa ? <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>{w.ipa}</Text> : null}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accentLight }}>{w.meaningVi}</Text>
                {w.exampleEn ? (
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, fontStyle: 'italic' }}>"{w.exampleEn}"</Text>
                ) : null}
                {w.exampleVi ? <Text style={{ fontSize: 12, color: colors.textMuted }}>→ {w.exampleVi}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={() => speakWord(w.word, 'en-US')}
                style={[styles.speakMini, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Ionicons name="volume-high" size={16} color={colors.info} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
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
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  quizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quizBtnText: { color: '#151e1d', fontSize: 12, fontWeight: '900' },
  chunkRow: { flexDirection: 'row', gap: 8 },
  chunkPill: { flex: 1, paddingVertical: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  dayStrip: { gap: 8, paddingVertical: 2 },
  dayPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modeBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  wordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  speakMini: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
