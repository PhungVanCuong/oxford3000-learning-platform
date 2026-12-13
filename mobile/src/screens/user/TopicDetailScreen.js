import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import QuizEngine from '../../components/QuizEngine';
import apiClient from '../../services/apiClient';
import { normalizeFlashcard } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function TopicDetailScreen({ route, navigation }) {
  const { topicId, topicTitle = 'Chủ đề Từ vựng' } = route.params || {};
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const scrollRef = useRef(null);

  const [words, setWords] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [tab, setTab] = useState('flashcard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get(`/api/topics/${topicId}`);
        const d = res.data?.data || {};
        const rawList = d.vocabularies || d.words || [];
        setWords(
          (Array.isArray(rawList) ? rawList : []).map((w, idx) =>
            normalizeFlashcard({ ...w, topic_title: d.topic?.name || topicTitle }, { fallbackId: `topic_${topicId}_${idx}` })
          )
        );
        const qRes = await apiClient.get(`/api/topics/quiz/${topicId}`).catch(() => null);
        setQuestions(qRes?.data?.data?.questions || qRes?.data?.data || []);
      } catch {}
      setLoading(false);
    })();
  }, [topicId]);

  const handleStatus = async (wordItem, _, nextStatus) => {
    if (!wordItem?.id) return;
    const mapped = nextStatus === 'reset' ? 'unseen' : nextStatus;
    setWords((prev) => prev.map((w) => (w.id === wordItem.id ? { ...w, status: mapped } : w)));
    if (isAuthenticated) {
      try {
        await apiClient.post('/api/progress/word-status', { vocabulary_id: wordItem.id, status: mapped });
      } catch {}
    }
  };

  return (
    <KeyboardSafeScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="CHỦ ĐỀ TỪ VỰNG"
        title={topicTitle}
        subtitle={`${words.length} từ vựng chuẩn Oxford`}
        hideOnKeyboard={tab === 'flashcard'}
        onBack={() => navigation.goBack()}
      />

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'flashcard', label: 'Thẻ 3D' },
          { key: 'quiz', label: 'Trắc nghiệm' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[styles.tabBtn, { backgroundColor: tab === t.key ? colors.accent : 'transparent' }]}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: tab === t.key ? '#FFFFFF' : colors.textSecondary }}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 30 }} />
      ) : tab === 'flashcard' ? (
        <FlashcardLearning
          deckKey={`topic_${topicId}`}
          title={topicTitle}
          words={words}
          onStatusChange={handleStatus}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
          onStartQuiz={() => setTab('quiz')}
        />
      ) : (
        <QuizEngine
          questions={questions}
          onFinish={(s) => toast.xp(`Hoàn thành Quiz ${topicTitle}: ${s.score}/${s.total}!`, s.score * 5)}
        />
      )}
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  tabBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
