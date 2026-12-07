import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import StudioSpeechPanel from '../../components/StudioSpeechPanel';
import StudioQuizPanel from '../../components/StudioQuizPanel';
import apiClient from '../../services/apiClient';
import { getCefrLevels, getCefrWordsByLevel } from '../../data/cefrLoader';
import { getJson, setJson, STORAGE_KEYS } from '../../services/storage';
import { useTheme } from '../../context/ThemeContext';
import { useHistory } from '../../context/HistoryContext';
import { useToast } from '../../hooks/useToast';
import { LEVEL_BADGE_COLORS } from '../../theme/colors';

const STUDIO_MODES = [
  { key: 'flashcard', label: 'Thẻ 3D' },
  { key: 'dictation', label: 'Nghe & Viết' },
  { key: 'speech', label: 'Nói AI' },
  { key: 'quiz', label: 'Trắc nghiệm' },
];

export default function CefrVocabularyScreen({ navigation }) {
  const { colors } = useTheme();
  const { logActivity } = useHistory();
  const toast = useToast();

  const levels = useMemo(() => getCefrLevels(), []);
  const [selectedLevelId, setSelectedLevelId] = useState('a1');
  const [selectedLesson, setSelectedLesson] = useState(1);
  const [mode, setMode] = useState('flashcard');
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
    () => levels.find((l) => l.id === selectedLevelId) || levels[0] || { id: 'a1', code: 'A1', title: 'Từ vựng A1', lesson_summaries: [] },
    [levels, selectedLevelId]
  );

  const allLevelWords = useMemo(() => {
    const base = getCefrWordsByLevel(selectedLevelId);
    const deleted = new Set((overrides.deleted_ids || []).map(String));
    const updatedMap = new Map((overrides.updated_words || []).map((w) => [String(w.id), w]));
    return base
      .filter((w) => !deleted.has(String(w.id)))
      .map((w) => ({ ...(updatedMap.get(String(w.id)) || w), cefr_level: levelMeta.code }));
  }, [levelMeta.code, overrides, selectedLevelId]);

  const lessonsCount = levelMeta.lesson_summaries?.length || Math.max(1, Math.ceil(allLevelWords.length / 15));

  const lessonWords = useMemo(() => {
    const byLesson = allLevelWords.filter((w) => Number(w.lesson || w.lesson_number || 0) === selectedLesson);
    if (byLesson.length > 0) return byLesson;
    const perLesson = 15;
    const start = (selectedLesson - 1) * perLesson;
    return allLevelWords.slice(start, start + perLesson);
  }, [allLevelWords, selectedLesson]);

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
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`CEFR ${levelMeta.code}`}
        title={levelMeta.title}
        subtitle={`Bài ${selectedLesson} / ${lessonsCount} • ${lessonWords.length} từ vựng chuẩn`}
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

      {/* Chọn bài học */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hStrip}>
        {Array.from({ length: lessonsCount }, (_, i) => i + 1).map((num) => {
          const active = num === selectedLesson;
          return (
            <TouchableOpacity
              key={num}
              onPress={() => setSelectedLesson(num)}
              style={[
                styles.lessonPill,
                {
                  backgroundColor: active ? colors.accent : colors.bgSurface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                Bài {num < 10 ? `0${num}` : num}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 4 Tab Studio */}
      <View style={[styles.modeBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {STUDIO_MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            onPress={() => setMode(m.key)}
            style={[styles.modePill, { backgroundColor: mode === m.key ? colors.accent : 'transparent' }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: mode === m.key ? '#FFFFFF' : colors.textSecondary }}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === 'flashcard' ? (
        <FlashcardLearning
          title={`${levelMeta.code} • Bài ${selectedLesson}`}
          words={lessonWords}
          getStatusFn={(item, idx) => localStatusMap[`${selectedLevelId}_${item?.id || item?.word || idx}`]}
          onStatusChange={handleCardStatus}
          onOpenSpeakAi={() => setMode('speech')}
          onStartQuiz={() => setMode('quiz')}
        />
      ) : mode === 'dictation' ? (
        <StudioDictationPanel items={lessonWords} />
      ) : mode === 'speech' ? (
        <StudioSpeechPanel items={lessonWords} />
      ) : (
        <StudioQuizPanel words={lessonWords} onCompleted={handleQuizFinished} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  hStrip: { gap: 8, paddingVertical: 2 },
  lvlChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1.5 },
  lessonPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  modeBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
