import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import QuizEngine from '../../components/QuizEngine';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';
import { stripHtmlTags } from '../../utils/formatters';

export default function GrammarDetailScreen({ route, navigation }) {
  const { grammarId, grammarTitle = 'Chi tiết Ngữ pháp' } = route.params || {};
  const { colors } = useTheme();
  const { isAuthenticated, fetchMe } = useAuth();
  const { logActivity } = useHistory();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [detail, setDetail] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [tab, setTab] = useState('theory'); // 'theory' | 'translate' | 'quiz'
  const [userSentence, setUserSentence] = useState('');
  const [translateResult, setTranslateResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [gRes, qRes] = await Promise.all([
          apiClient.get(`/api/grammars/${grammarId}`),
          apiClient.get(`/api/grammars/quiz/${grammarId}`).catch(() => null),
        ]);
        if (gRes.data?.data) setDetail(gRes.data.data);
        const qs = qRes?.data?.data?.questions || qRes?.data?.data || [];
        setQuestions(Array.isArray(qs) ? qs : []);
      } catch {}
      setLoading(false);
    })();
  }, [grammarId]);

  const handleCheckTranslation = async () => {
    if (!userSentence.trim()) return;
    try {
      const res = await apiClient.post('/api/grammars/check-translation', {
        grammar_id: grammarId,
        sentence: userSentence.trim(),
      });
      setTranslateResult(res.data?.data || res.data);
    } catch {
      toast.error('Không kiểm tra được lúc này.');
    }
  };

  const handleFinishQuiz = async (summary) => {
    const passed = summary.accuracy_percent >= 60;
    if (isAuthenticated) {
      try {
        await apiClient.post(`/api/grammars/${grammarId}/quiz`, {
          score: summary.score,
          total: summary.total,
          accuracy_percent: summary.accuracy_percent,
          answers: summary.questions,
        });
        fetchMe();
      } catch {}
    }

    await logActivity({
      activity_type: 'grammar',
      reference_id: `grammar_${grammarId}`,
      title: detail?.title || grammarTitle,
      category: 'Ngữ pháp',
      route_path: `/grammar/${grammarId}`,
      score: summary.score,
      total_items: summary.total,
      accuracy_percent: summary.accuracy_percent,
      xp_earned: passed ? 25 : 5,
      status: passed ? 'completed' : 'in_progress',
      questions: summary.questions,
    });

    toast.xp(`Hoàn thành Quiz Ngữ pháp (${summary.accuracy_percent}%)!`, passed ? 25 : 5);
  };

  const examples = Array.isArray(detail?.examples) ? detail.examples : [];

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={detail?.level || 'NGỮ PHÁP'}
        title={detail?.title || grammarTitle}
        subtitle={detail?.summary || 'Lý thuyết, công thức & bài tập'}
        onBack={() => navigation.goBack()}
      />

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'theory', label: 'Lý thuyết' },
          { key: 'translate', label: 'Đặt câu' },
          { key: 'quiz', label: `Quiz (${questions.length})` },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[styles.tabBtn, { backgroundColor: tab === t.key ? colors.accent : 'transparent' }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: tab === t.key ? '#FFFFFF' : colors.textSecondary }}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : tab === 'theory' ? (
        <View style={{ gap: 12 }}>
          {detail?.structure || detail?.formula ? (
            <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
              <Text style={[styles.cardTag, { color: colors.accentLight }]}>CÔNG THỨC CHUẨN</Text>
              <Text style={[styles.formula, { color: colors.textPrimary }]}>
                {stripHtmlTags(detail.structure || detail.formula)}
              </Text>
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.cardTag, { color: colors.info }]}>NỘI DUNG & CÁCH DÙNG</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
              {stripHtmlTags(detail?.content || detail?.explanation || 'Đang cập nhật chi tiết bài học.')}
            </Text>
          </View>

          {examples.length > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.cardTag, { color: colors.goldLight }]}>CÂU VÍ DỤ SONG NGỮ</Text>
              {examples.map((ex, i) => {
                const en = typeof ex === 'string' ? ex : ex.en || ex.english || ex.sentence;
                const vi = typeof ex === 'string' ? '' : ex.vi || ex.vietnamese || ex.meaning;
                return (
                  <View key={i} style={[styles.exRow, { borderBottomColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.exEn, { color: colors.textPrimary }]}>{en}</Text>
                      {vi ? <Text style={[styles.exVi, { color: colors.textSecondary }]}>{vi}</Text> : null}
                    </View>
                    <TouchableOpacity onPress={() => speakWord(en, 'en-US')}>
                      <Ionicons name="volume-high" size={18} color={colors.info} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : tab === 'translate' ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTag, { color: colors.accentLight }]}>THỰC HÀNH VIẾT CÂU THEO CẤU TRÚC</Text>
          <TextInput
            value={userSentence}
            onChangeText={setUserSentence}
            multiline
            placeholder="Nhập câu tiếng Anh sử dụng cấu trúc ngữ pháp vừa học..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary },
            ]}
          />
          <TouchableOpacity onPress={handleCheckTranslation} style={[styles.btn, { backgroundColor: colors.accent }]}>
            <Text style={styles.btnText}>Kiểm tra câu với AI</Text>
          </TouchableOpacity>
          {translateResult ? (
            <View style={[styles.feedbackBox, { backgroundColor: colors.bgSurfaceAlt, borderColor: colors.border }]}>
              <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
                {translateResult.feedback || translateResult.explanation || JSON.stringify(translateResult)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <QuizEngine questions={questions} onFinish={handleFinishQuiz} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  tabBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  card: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 8 },
  cardTag: { fontSize: 11, fontWeight: '900', letterSpacing: 0.6 },
  formula: { fontSize: 15.5, fontWeight: '800', lineHeight: 22 },
  bodyText: { fontSize: 14, lineHeight: 22 },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  exEn: { fontSize: 14, fontWeight: '700' },
  exVi: { fontSize: 12.5, marginTop: 2 },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  btn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  feedbackBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
