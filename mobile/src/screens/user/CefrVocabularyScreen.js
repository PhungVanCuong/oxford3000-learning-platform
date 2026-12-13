import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import StudioSpeechPanel from '../../components/StudioSpeechPanel';
import StudioQuizPanel from '../../components/StudioQuizPanel';
import apiClient from '../../services/apiClient';
import { getCefrLessonsByLevel, getCefrLevels } from '../../data/cefrLoader';
import { normalizeFlashcard } from '../../utils/normalizers';
import { getJson, setJson, STORAGE_KEYS } from '../../services/storage';
import { useTheme } from '../../context/ThemeContext';
import { useHistory } from '../../context/HistoryContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';
import { LEVEL_BADGE_COLORS } from '../../theme/colors';

const STUDIO_MODES = [
  { key: 'flashcard', label: 'Thẻ 3D' },
  { key: 'list', label: 'Danh sách' },
  { key: 'dictation', label: 'Nghe & Viết' },
  { key: 'speech', label: 'Nói AI' },
  { key: 'quiz', label: 'Trắc nghiệm' },
];

export default function CefrVocabularyScreen({ navigation }) {
  const { colors } = useTheme();
  const { logActivity } = useHistory();
  const { speakWord } = useSpeech();
  const toast = useToast();
  const scrollRef = useRef(null);

  const levels = useMemo(() => getCefrLevels(), []);
  const [selectedLevelId, setSelectedLevelId] = useState('a1');
  const [selectedLesson, setSelectedLesson] = useState(1);
  const [mode, setMode] = useState('flashcard');
  const [searchQuery, setSearchQuery] = useState('');
  const [overrides, setOverrides] = useState({ updated_words: [], custom_words: [], deleted_ids: [] });
  const [localStatusMap, setLocalStatusMap] = useState({});

  useEffect(() => {
    (async () => {
      const saved = await getJson(STORAGE_KEYS.CEFR_PROGRESS, {});
      if (saved) setLocalStatusMap(saved);
      try {
        const res = await apiClient.get('/api/cefr/overrides');
        if (res.data?.data) setOverrides(res.data.data);
      } catch {}
    })();
  }, []);

  const levelMeta = useMemo(
    () =>
      levels.find((l) => l.id === selectedLevelId) ||
      levels[0] || { id: 'a1', code: 'A1', title: 'Từ vựng cơ bản A1', total_words: 890, total_lessons: 45 },
    [levels, selectedLevelId]
  );

  const lessons = useMemo(() => {
    const rawLessons = getCefrLessonsByLevel(selectedLevelId);
    const deleted = new Set((overrides.deleted_ids || []).map(String));
    const updatedMap = new Map((overrides.updated_words || []).map((w) => [String(w.id), w]));
    const customForLevel = (overrides.custom_words || [])
      .filter((w) => String(w.level_code || w.cefr_level || '').toLowerCase() === selectedLevelId.toLowerCase())
      .map((w, idx) => normalizeFlashcard({ ...w, cefr_level: levelMeta.code }, { fallbackId: `custom_${idx}` }));

    const mapped = rawLessons.map((lesson) => ({
      ...lesson,
      words: lesson.words
        .filter((w) => !deleted.has(String(w.id)))
        .map((w) => {
          const ov = updatedMap.get(String(w.id));
          return ov ? normalizeFlashcard({ ...w, ...ov, cefr_level: levelMeta.code }) : w;
        }),
    }));

    if (customForLevel.length > 0 && mapped.length > 0) {
      mapped[0] = { ...mapped[0], words: [...customForLevel, ...mapped[0].words] };
    }
    return mapped;
  }, [selectedLevelId, overrides, levelMeta.code]);

  const lessonsCount = lessons.length || 1;

  const lessonWords = useMemo(() => {
    const found = lessons.find((l) => l.lesson_number === selectedLesson) || lessons[0];
    const base = found ? found.words : [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (w) =>
        w.word.toLowerCase().includes(q) ||
        w.meaningVi.toLowerCase().includes(q) ||
        w.exampleEn.toLowerCase().includes(q)
    );
  }, [lessons, selectedLesson, searchQuery]);

  const masteredInLesson = useMemo(
    () =>
      lessonWords.filter((w, idx) => {
        const key = `${selectedLevelId}_${w?.id || w?.word || idx}`;
        return localStatusMap[key] === 'mastered';
      }).length,
    [lessonWords, localStatusMap, selectedLevelId]
  );

  const handleCardStatus = async (wordItem, idx, nextStatus) => {
    const key = `${selectedLevelId}_${wordItem?.id || wordItem?.word || idx}`;
    const resolved = nextStatus === 'reset' ? 'unseen' : nextStatus;
    const nextMap = { ...localStatusMap, [key]: resolved };
    setLocalStatusMap(nextMap);
    await setJson(STORAGE_KEYS.CEFR_PROGRESS, nextMap);

    if (resolved === 'mastered') {
      try {
        await apiClient.post('/api/user/study-action', {
          action: 'vocab_study',
          xp_delta: 5,
          words_count: 1,
        });
      } catch {}
    }
  };

  const handleQuizFinished = async (summary) => {
    const passed = summary.accuracy_percent >= 60;
    if (passed) {
      try {
        await apiClient.post('/api/user/study-action', {
          action: 'cefr_quiz',
          xp_delta: 20,
          words_count: summary.score,
        });
      } catch {}
    }
    await logActivity({
      activity_type: 'quiz',
      reference_id: `cefr_${selectedLevelId}_lesson_${selectedLesson}`,
      title: `Từ vựng ${levelMeta.code} • Bài ${selectedLesson}`,
      category: 'Từ vựng CEFR',
      route_path: `/cefr?level=${selectedLevelId}&lesson=${selectedLesson}`,
      score: summary.score,
      total_items: summary.total,
      accuracy_percent: summary.accuracy_percent,
      xp_earned: passed ? 20 : 5,
    });
    toast.xp(`Hoàn thành Quiz ${levelMeta.code} Bài ${selectedLesson}: ${summary.accuracy_percent}%!`, passed ? 20 : 5);
  };

  return (
    <KeyboardSafeScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`CEFR ${levelMeta.code}`}
        title={levelMeta.title}
        subtitle={`Bài ${selectedLesson} / ${lessonsCount} • ${lessonWords.length} từ • Đã thuộc ${masteredInLesson}/${lessonWords.length}`}
        progressPercent={lessonWords.length > 0 ? Math.round((masteredInLesson / lessonWords.length) * 100) : 0}
        activeSwitchTab="cefr"
        navigation={navigation}
        hideOnKeyboard={mode === 'flashcard'}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
      />

      {/* Chọn cấp độ A1 -> C2 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hStrip}>
        {levels.map((lvl) => {
          const active = lvl.id === selectedLevelId;
          const badgeColor = LEVEL_BADGE_COLORS[lvl.code] || colors.accent;
          return (
            <TouchableOpacity
              key={lvl.id}
              onPress={() => {
                setSelectedLevelId(lvl.id);
                setSelectedLesson(1);
                setSearchQuery('');
              }}
              style={[
                styles.lvlChip,
                {
                  backgroundColor: active ? badgeColor : colors.bgCard,
                  borderColor: active ? badgeColor : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 13, fontWeight: '900', color: active ? '#FFFFFF' : colors.textPrimary }}>
                {lvl.code} ({lvl.total_words})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Chọn bài học 1..N */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hStrip}>
        {lessons.map((les) => {
          const active = les.lesson_number === selectedLesson;
          return (
            <TouchableOpacity
              key={les.lesson_number}
              onPress={() => setSelectedLesson(les.lesson_number)}
              style={[
                styles.lessonPill,
                {
                  backgroundColor: active ? colors.accent : colors.bgSurface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                Bài {les.lesson_number < 10 ? `0${les.lesson_number}` : les.lesson_number} ({les.words.length})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Thanh tìm nhanh trong bài */}
      <View style={[styles.searchRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Lọc từ tiếng Anh hoặc nghĩa tiếng Việt trong bài..."
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={17} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 5 Tab Studio chuẩn Web */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeScroll}>
        {STUDIO_MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            onPress={() => setMode(m.key)}
            style={[
              styles.modePill,
              {
                backgroundColor: mode === m.key ? colors.accent : colors.bgCard,
                borderColor: mode === m.key ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: mode === m.key ? '#FFFFFF' : colors.textSecondary }}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {mode === 'flashcard' ? (
        <FlashcardLearning
          deckKey={`cefr_${selectedLevelId}_lesson_${selectedLesson}`}
          title={`Từ vựng ${levelMeta.code} • Bài ${selectedLesson}`}
          words={lessonWords}
          getStatusFn={(item, idx) => localStatusMap[`${selectedLevelId}_${item?.id || item?.word || idx}`]}
          onStatusChange={handleCardStatus}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
          onOpenSpeakAi={() => setMode('speech')}
          onStartQuiz={() => setMode('quiz')}
        />
      ) : mode === 'list' ? (
        <View style={{ gap: 9 }}>
          {lessonWords.map((w, idx) => (
            <View key={w.id || idx} style={[styles.wordRowCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary }}>{w.word}</Text>
                  {w.partOfSpeech ? (
                    <Text style={{ fontSize: 11, fontWeight: '800', color: colors.accentLight }}>
                      ({w.partOfSpeech})
                    </Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accentLight }}>
                  {w.meaningVi}
                </Text>
                {w.exampleEn ? (
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, fontStyle: 'italic' }}>
                    "{w.exampleEn}"
                  </Text>
                ) : null}
                {w.exampleVi ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>→ {w.exampleVi}</Text>
                ) : null}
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
      ) : mode === 'dictation' ? (
        <StudioDictationPanel items={lessonWords} />
      ) : mode === 'speech' ? (
        <StudioSpeechPanel items={lessonWords} />
      ) : (
        <StudioQuizPanel words={lessonWords} onCompleted={handleQuizFinished} />
      )}
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 36, gap: 10 },
  hStrip: { gap: 8, paddingVertical: 2 },
  lvlChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1.5 },
  lessonPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13 },
  modeScroll: { gap: 7, paddingVertical: 2 },
  modePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, borderWidth: 1 },
  wordRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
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
