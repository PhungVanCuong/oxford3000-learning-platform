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
import { normalizeGrammarLesson } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';

const DIFFICULTIES = [
  { key: 'easy', label: 'Dễ' },
  { key: 'medium', label: 'Vừa' },
  { key: 'hard', label: 'Khó' },
];

export default function GrammarDetailScreen({ route, navigation }) {
  const { grammarId, grammarTitle = 'Chi tiết Ngữ pháp' } = route.params || {};
  const { colors } = useTheme();
  const { isAuthenticated, fetchMe } = useAuth();
  const { logActivity } = useHistory();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [detail, setDetail] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [difficulty, setDifficulty] = useState('easy');
  const [tab, setTab] = useState('theory'); // 'theory' | 'translate' | 'quiz'
  const [userSentence, setUserSentence] = useState('');
  const [translateResult, setTranslateResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const loadQuiz = async (levelKey = difficulty) => {
    setLoadingQuiz(true);
    try {
      const qRes = await apiClient.get(`/api/grammars/quiz/${grammarId}`, {
        params: { difficulty: levelKey },
      });
      const qs = qRes?.data?.data?.questions || qRes?.data?.data || [];
      setQuestions(Array.isArray(qs) ? qs : []);
    } catch {
      setQuestions([]);
    } finally {
      setLoadingQuiz(false);
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const gRes = await apiClient.get(`/api/grammars/${grammarId}`);
        if (gRes.data?.data) setDetail(normalizeGrammarLesson(gRes.data.data));
      } catch {}
      setLoading(false);
    })();
    loadQuiz('easy');
  }, [grammarId]);

  const handleDifficultyChange = (levelKey) => {
    setDifficulty(levelKey);
    loadQuiz(levelKey);
  };

  const handleCheckTranslation = async () => {
    if (!userSentence.trim()) return;
    try {
      const res = await apiClient.post('/api/grammars/check-translation', {
        grammar_id: grammarId,
        sentence: userSentence.trim(),
        user_answer: userSentence.trim(),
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
          difficulty,
          accuracy_percent: summary.accuracy_percent,
          answers: summary.questions,
        });
        fetchMe();
      } catch {}
    }

    await logActivity({
      activity_type: 'grammar',
      reference_id: `grammar_${grammarId}_${difficulty}`,
      title: `${detail?.title || grammarTitle} (${difficulty.toUpperCase()})`,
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

  const examples = detail?.examples || [];
  const hasFormula = Boolean(
    detail?.formulaPositive || detail?.formulaNegative || detail?.formulaQuestion
  );

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={detail?.level || 'NGỮ PHÁP'}
        title={detail?.title || grammarTitle}
        subtitle={detail?.summary || 'Lý thuyết, công thức & bài tập 3 cấp độ'}
        activeSwitchTab="grammar"
        navigation={navigation}
        onBack={() => navigation.goBack()}
      />

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'theory', label: 'Lý thuyết' },
          { key: 'translate', label: 'Đặt câu AI' },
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
          {hasFormula ? (
            <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
              <Text style={[styles.cardTag, { color: colors.accentLight }]}>CÔNG THỨC CHUẨN</Text>
              {detail.formulaPositive ? (
                <Text style={[styles.formula, { color: colors.textPrimary }]}>
                  (+) Khẳng định: {detail.formulaPositive}
                </Text>
              ) : null}
              {detail.formulaNegative ? (
                <Text style={[styles.formula, { color: colors.textPrimary }]}>
                  (-) Phủ định: {detail.formulaNegative}
                </Text>
              ) : null}
              {detail.formulaQuestion ? (
                <Text style={[styles.formula, { color: colors.textPrimary }]}>
                  (?) Nghi vấn: {detail.formulaQuestion}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.cardTag, { color: colors.info }]}>LÝ THUYẾT & CÁCH DÙNG CHI TIẾT</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
              {detail?.theoryText || detail?.summary || 'Đang cập nhật chi tiết bài học.'}
            </Text>
          </View>

          {detail?.activePassiveText ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.cardTag, { color: colors.goldLight }]}>CHỦ ĐỘNG / BỊ ĐỘNG & LƯU Ý</Text>
              <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
                {detail.activePassiveText}
              </Text>
            </View>
          ) : null}

          {detail?.pronunciationNotes ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.cardTag, { color: colors.accentLight }]}>GHI CHÚ PHÁT ÂM / ĐUÔI</Text>
              <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                {detail.pronunciationNotes}
              </Text>
            </View>
          ) : null}

          {examples.length > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.cardTag, { color: colors.goldLight }]}>
                CÂU VÍ DỤ SONG NGỮ ({examples.length})
              </Text>
              {examples.map((ex, i) => (
                <View key={i} style={[styles.exRow, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exEn, { color: colors.textPrimary }]}>{ex.en}</Text>
                    {ex.vi ? <Text style={[styles.exVi, { color: colors.textSecondary }]}>{ex.vi}</Text> : null}
                  </View>
                  <TouchableOpacity onPress={() => speakWord(ex.en, 'en-US')}>
                    <Ionicons name="volume-high" size={18} color={colors.info} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : tab === 'translate' ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTag, { color: colors.accentLight }]}>THỰC HÀNH VIẾT CÂU THEO CẤU TRÚC</Text>
          {detail?.exercises?.translations?.length > 0 ? (
            <View style={[styles.promptBox, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.goldLight }}>Gợi ý câu dịch mẫu:</Text>
              {detail.exercises.translations.slice(0, 3).map((tr, i) => (
                <Text key={i} style={{ fontSize: 13, color: colors.textSecondary, marginTop: 3 }}>
                  • {typeof tr === 'string' ? tr : tr.vi || tr.vietnamese || tr.prompt || ''}
                </Text>
              ))}
            </View>
          ) : null}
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
                {translateResult.feedback || translateResult.explanation || translateResult.message || JSON.stringify(translateResult)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {/* Bộ chọn 3 cấp độ Dễ / Vừa / Khó giống Web */}
          <View style={styles.diffRow}>
            {DIFFICULTIES.map((d) => {
              const active = difficulty === d.key;
              return (
                <TouchableOpacity
                  key={d.key}
                  onPress={() => handleDifficultyChange(d.key)}
                  style={[
                    styles.diffPill,
                    {
                      backgroundColor: active ? colors.gold : colors.bgCard,
                      borderColor: active ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#151e1d' : colors.textPrimary }}>
                    Mức {d.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {loadingQuiz ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
          ) : (
            <QuizEngine
              key={`gq_${grammarId}_${difficulty}`}
              questions={questions}
              onFinish={handleFinishQuiz}
            />
          )}
        </View>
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
  formula: { fontSize: 14.5, fontWeight: '800', lineHeight: 21 },
  bodyText: { fontSize: 13.5, lineHeight: 21 },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  exEn: { fontSize: 14, fontWeight: '700' },
  exVi: { fontSize: 12.5, marginTop: 2 },
  promptBox: { borderWidth: 1, borderRadius: 12, padding: 10 },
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
  diffRow: { flexDirection: 'row', gap: 8 },
  diffPill: { flex: 1, paddingVertical: 8, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
});
