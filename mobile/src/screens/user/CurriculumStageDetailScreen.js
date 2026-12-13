import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import StudioQuizPanel from '../../components/StudioQuizPanel';
import apiClient from '../../services/apiClient';
import { normalizeFlashcard } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useCardStatusQueue } from '../../hooks/useCardStatusQueue';
import { useToast } from '../../hooks/useToast';

const STUDIO_TABS = [
  { key: 'flashcard', label: 'Thẻ 3D' },
  { key: 'list', label: 'Danh sách' },
  { key: 'dictation', label: 'Nghe & Viết' },
  { key: 'speech', label: 'Nói AI' },
  { key: 'quiz', label: 'Trắc nghiệm' },
];

export default function CurriculumStageDetailScreen({ route, navigation }) {
  const { topicId, topicTitle = 'Chủ đề Lộ trình', stageNumber = 1 } = route.params || {};
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const { logActivity } = useHistory();
  const { speakWord } = useSpeech();
  const { enqueueCardTask } = useCardStatusQueue();
  const toast = useToast();
  const scrollRef = useRef(null);

  const [stage, setStage] = useState(Number(stageNumber || 1));
  const [stageTitle, setStageTitle] = useState('');
  const [mode, setMode] = useState('flashcard');
  const [terms, setTerms] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadStage = async (targetStage = stage) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/curriculum/${topicId}/stage/${targetStage}`);
      const d = res.data?.data || {};
      if (d.stage?.title) setStageTitle(d.stage.title);
      const list = Array.isArray(d.terms)
        ? d.terms
        : Array.isArray(d.words)
        ? d.words
        : Array.isArray(d)
        ? d
        : [];
      const normalized = list.map((t, idx) =>
        normalizeFlashcard(
          {
            ...t,
            topic_title: d.topic?.title || topicTitle,
            category_label: `${d.topic?.title || topicTitle} • CHẶNG ${targetStage}`,
          },
          { fallbackId: `term_${topicId}_${targetStage}_${idx}` }
        )
      );
      setTerms(normalized);
      const map = {};
      normalized.forEach((t) => {
        if (t.id && t.status) map[t.id] = t.status;
      });
      setStatusMap(map);
    } catch {
      setTerms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (topicId) loadStage(stage);
  }, [topicId, stage]);

  const rememberedCount = useMemo(
    () => terms.filter((t) => statusMap[t.id] === 'remembered' || statusMap[t.id] === 'mastered').length,
    [terms, statusMap]
  );

  const handleCardStatus = (wordItem, _, nextStatus) => {
    if (!wordItem?.id) return;
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để lưu tiến độ Chặng học lên tài khoản OxVocab.');
      return;
    }

    const mappedStatus =
      nextStatus === 'mastered'
        ? 'mastered'
        : nextStatus === 'learning'
        ? 'learning'
        : 'unseen';

    // Cập nhật lạc quan tại chỗ — tuyệt đối không gọi lại loadStage() để tránh reset về thẻ 1!
    setStatusMap((prev) => ({ ...prev, [wordItem.id]: mappedStatus }));

    enqueueCardTask(`term_${wordItem.id}`, async () => {
      try {
        await apiClient.post('/api/curriculum/term-status', {
          term_id: wordItem.id,
          topic_id: topicId,
          stage_number: stage,
          status: mappedStatus === 'mastered' ? 'remembered' : mappedStatus === 'learning' ? 'needs_review' : 'unseen',
          is_remembered: mappedStatus === 'mastered',
          is_learning: mappedStatus === 'learning',
        });
      } catch {}
    });
  };

  const handleQuizFinished = async (summary) => {
    const passed = summary.accuracy_percent >= 60;
    if (isAuthenticated) {
      try {
        await apiClient.post('/api/curriculum/stage-submit', {
          topic_id: topicId,
          stage_num: stage,
          stage_number: stage,
          score: summary.score,
          total_items: summary.total,
          accuracy_percent: summary.accuracy_percent,
        });
      } catch {}
    }

    await logActivity({
      activity_type: 'curriculum',
      reference_id: `curriculum_${topicId}_stage_${stage}`,
      title: `${topicTitle} • Chặng ${stage}`,
      category: 'Lộ trình 25 Chủ đề',
      route_path: `/curriculum/${topicId}/stage/${stage}`,
      score: summary.score,
      total_items: summary.total,
      accuracy_percent: summary.accuracy_percent,
      xp_earned: passed ? 25 : 5,
      status: passed ? 'completed' : 'in_progress',
    });

    toast.xp(`Hoàn thành Quiz Chặng ${stage} (${summary.accuracy_percent}%)!`, passed ? 25 : 5);
  };

  return (
    <KeyboardSafeScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`CHẶNG ${stage} / 10`}
        title={topicTitle}
        subtitle={`${stageTitle ? `${stageTitle} • ` : ''}Đã thuộc ${rememberedCount}/${terms.length} thẻ`}
        progressPercent={terms.length > 0 ? Math.round((rememberedCount / terms.length) * 100) : 0}
        activeSwitchTab="curriculum"
        navigation={navigation}
        hideOnKeyboard={mode === 'flashcard'}
        onBack={() => navigation.goBack()}
      />

      {/* Bộ chọn chặng 1..10 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageBar}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const active = stage === num;
          return (
            <TouchableOpacity
              key={num}
              onPress={() => setStage(num)}
              style={[
                styles.stagePill,
                {
                  backgroundColor: active ? colors.accent : colors.bgCard,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                Chặng {num}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 5 chế độ Studio */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageBar}>
        {STUDIO_TABS.map((t) => {
          const active = mode === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setMode(t.key)}
              style={[
                styles.modePill,
                {
                  backgroundColor: active ? colors.accent : colors.bgCard,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 30 }} />
      ) : mode === 'flashcard' ? (
        <FlashcardLearning
          deckKey={`curriculum_${topicId}_stage_${stage}`}
          title={`${topicTitle} • Chặng ${stage}`}
          words={terms}
          getStatusFn={(item) => statusMap[item?.id] || item?.status}
          onStatusChange={handleCardStatus}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
          onOpenSpeakAi={() => setMode('speech')}
          onStartQuiz={() => setMode('quiz')}
        />
      ) : mode === 'list' ? (
        <View style={{ gap: 9 }}>
          {terms.map((t, idx) => (
            <View key={t.id || idx} style={[styles.wordRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary }}>
                  {t.word}{' '}
                  {t.partOfSpeech ? (
                    <Text style={{ fontSize: 12, color: colors.accentLight }}>({t.partOfSpeech})</Text>
                  ) : null}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accentLight }}>
                  {t.meaningVi}
                </Text>
                {t.pattern ? (
                  <Text style={{ fontSize: 12, color: colors.goldLight }}>Cấu trúc: {t.pattern}</Text>
                ) : null}
                {t.exampleEn ? (
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, fontStyle: 'italic' }}>
                    "{t.exampleEn}"
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => speakWord(t.word, 'en-US')}
                style={[styles.speakMini, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Ionicons name="volume-high" size={16} color={colors.info} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : mode === 'dictation' ? (
        <StudioDictationPanel items={terms} />
      ) : mode === 'speech' ? (
        <StudioSpeechPanel items={terms} />
      ) : (
        <StudioQuizPanel words={terms} onCompleted={handleQuizFinished} />
      )}
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  stageBar: { gap: 8, paddingVertical: 2 },
  stagePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, borderWidth: 1 },
  wordRow: {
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
