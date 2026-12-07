import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import StudioSpeechPanel from '../../components/StudioSpeechPanel';
import StudioQuizPanel from '../../components/StudioQuizPanel';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useCardStatusQueue } from '../../hooks/useCardStatusQueue';
import { useToast } from '../../hooks/useToast';

const STUDIO_TABS = [
  { key: 'flashcard', label: 'Thẻ 3D' },
  { key: 'dictation', label: 'Nghe & Viết' },
  { key: 'speech', label: 'Nói AI' },
  { key: 'quiz', label: 'Trắc nghiệm' },
];

export default function CurriculumStageDetailScreen({ route, navigation }) {
  const { topicId, topicTitle = 'Chủ đề Lộ trình', stageNumber = 1 } = route.params || {};
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const { logActivity } = useHistory();
  const { enqueueCardTask } = useCardStatusQueue();
  const toast = useToast();

  const [stage, setStage] = useState(Number(stageNumber || 1));
  const [mode, setMode] = useState('flashcard');
  const [terms, setTerms] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadStage = async (targetStage = stage) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/curriculum/${topicId}/stage/${targetStage}`);
      const d = res.data?.data || {};
      const list = Array.isArray(d.terms)
        ? d.terms
        : Array.isArray(d.words)
        ? d.words
        : Array.isArray(d)
        ? d
        : [];
      setTerms(
        list.map((t) => ({
          id: t.id,
          word: t.term || t.word || t.english,
          ipa: t.ipa || t.phonetic || '',
          part_of_speech: t.part_of_speech || t.pos || '',
          meaning: t.meaning_vi || t.meaning || '',
          example: t.example_en || t.example || '',
          example_vi: t.example_vi || '',
          status: t.user_status || t.status || null,
        }))
      );
      const map = {};
      list.forEach((t) => {
        if (t.id && (t.user_status || t.status)) {
          map[t.id] = t.user_status || t.status;
        }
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
        ? 'remembered'
        : nextStatus === 'learning'
        ? 'needs_review'
        : 'unseen';

    setStatusMap((prev) => ({ ...prev, [wordItem.id]: mappedStatus }));

    enqueueCardTask(`term_${wordItem.id}`, async () => {
      try {
        await apiClient.post('/api/curriculum/term-status', {
          term_id: wordItem.id,
          topic_id: topicId,
          stage_number: stage,
          status: mappedStatus,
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
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`CHẶNG ${stage} / 10`}
        title={topicTitle}
        subtitle={`Đã thuộc ${rememberedCount}/${terms.length} thẻ trong chặng này`}
        progressPercent={terms.length > 0 ? Math.round((rememberedCount / terms.length) * 100) : 0}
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

      {/* 4 chế độ Studio */}
      <View style={[styles.modeBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {STUDIO_TABS.map((t) => {
          const active = mode === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setMode(t.key)}
              style={[styles.modePill, { backgroundColor: active ? colors.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 30 }} />
      ) : mode === 'flashcard' ? (
        <FlashcardLearning
          title={`${topicTitle} • Chặng ${stage}`}
          words={terms}
          getStatusFn={(item) => statusMap[item?.id] || item?.status}
          onStatusChange={handleCardStatus}
          onOpenSpeakAi={() => setMode('speech')}
          onStartQuiz={() => setMode('quiz')}
        />
      ) : mode === 'dictation' ? (
        <StudioDictationPanel items={terms} />
      ) : mode === 'speech' ? (
        <StudioSpeechPanel items={terms} />
      ) : (
        <StudioQuizPanel words={terms} onCompleted={handleQuizFinished} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  stageBar: { gap: 8, paddingVertical: 2 },
  stagePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modeBar: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
});
