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
import QuizEngine from '../../components/QuizEngine';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function PhrasalVerbsScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const toast = useToast();

  const [phrases, setPhrases] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [tab, setTab] = useState('flashcard');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [listRes, exRes] = await Promise.all([
        apiClient.get('/api/phrasal-verbs', { params: { per_page: 40 } }),
        apiClient.get('/api/phrasal-verbs/exercises').catch(() => null),
      ]);
      const rawList = listRes.data?.data?.phrases || listRes.data?.data?.data || listRes.data?.data || [];
      setPhrases(
        (Array.isArray(rawList) ? rawList : []).map((p) => ({
          ...p,
          word: p.phrase || p.word,
          meaning: p.meaning_vi || p.meaning,
          example: p.example_en || p.example,
          example_vi: p.example_vi || '',
        }))
      );
      const rawEx = exRes?.data?.data?.exercises || exRes?.data?.data || [];
      setExercises(Array.isArray(rawEx) ? rawEx : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (item, _, nextStatus) => {
    if (!item?.id) return;
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để lưu tiến độ Cụm động từ.');
      return;
    }
    const mapped = nextStatus === 'reset' ? 'unseen' : nextStatus;
    setPhrases((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: mapped } : p)));
    try {
      await apiClient.post('/api/phrasal-verbs/status', { phrase_id: item.id, status: mapped });
    } catch {}
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="CỤM TỪ & THÀNH NGỮ"
        title="Phrasal Verbs & Collocations"
        subtitle={`${phrases.length} cụm động từ giao tiếp bản xứ`}
        onBack={() => navigation.goBack()}
      />

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'flashcard', label: 'Thẻ 3D Cụm từ' },
          { key: 'quiz', label: 'Bài tập thực hành' },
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
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : tab === 'flashcard' ? (
        <FlashcardLearning
          title="Cụm động từ (Phrasal Verbs)"
          words={phrases}
          onStatusChange={handleStatusChange}
          onStartQuiz={() => setTab('quiz')}
        />
      ) : exercises.length > 0 ? (
        <QuizEngine
          questions={exercises.map((e, i) => ({
            id: e.id || `pv_${i}`,
            question: e.question || e.sentence_blank || e.phrase,
            options: e.options || [],
            correct_answer: e.correct_answer || e.answer,
            explanation: e.explanation || e.meaning_vi,
          }))}
          onFinish={(s) => toast.xp(`Hoàn thành Phrasal Verbs: ${s.score}/${s.total}!`, s.score * 5)}
        />
      ) : (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="sparkles-outline" size={32} color={colors.accentLight} />
          <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
            Hãy chuyển qua tab Thẻ 3D để ôn cụm từ trước nhé.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  tabBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 26, alignItems: 'center' },
});
