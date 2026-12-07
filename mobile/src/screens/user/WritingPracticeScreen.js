import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LearningNavHeader from '../../components/LearningNavHeader';
import LearningContentCards from '../../components/LearningContentCards';
import WritingCanvas from '../../components/WritingCanvas';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useToast } from '../../hooks/useToast';

const FALLBACK_WRITING_LESSONS = [
  {
    id: 'w_1',
    title: 'Giao tiếp công sở hàng ngày',
    trace_word: 'Collaborate',
    prompt: 'Viết 1-2 câu tiếng Anh mô tả việc phối hợp cùng đồng nghiệp hoàn thành dự án.',
    keywords: ['collaborate', 'project', 'deadline', 'team'],
    sample_answer: 'Our team collaborated closely to finish the project before the deadline.',
  },
  {
    id: 'w_2',
    title: 'Thói quen học tập hiệu quả',
    trace_word: 'Consistent',
    prompt: 'Viết câu chia sẻ tầm quan trọng của việc duy trì học từ vựng đều đặn.',
    keywords: ['consistent', 'practice', 'vocabulary', 'improve'],
    sample_answer: 'Consistent daily practice helps me improve my vocabulary noticeably.',
  },
];

export default function WritingPracticeScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { logActivity } = useHistory();
  const toast = useToast();

  const [lessons, setLessons] = useState(FALLBACK_WRITING_LESSONS);
  const [activeLesson, setActiveLesson] = useState(FALLBACK_WRITING_LESSONS[0]);
  const [mode, setMode] = useState('canvas'); // 'canvas' | 'sentence'
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/writing/lessons');
        const list = res.data?.data?.lessons || res.data?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setLessons(list);
          setActiveLesson(list[0]);
        }
      } catch {}
      setLoading(false);
    })();
  }, []);

  const handleEvaluated = async (evalData) => {
    const score = Number(evalData?.score ?? evalData?.accuracy_percent ?? 85);
    if (isAuthenticated && activeLesson?.id) {
      try {
        await apiClient.post('/api/writing/progress', {
          lesson_id: activeLesson.id,
          score,
          completed_count: 1,
          status: score >= 70 ? 'completed' : 'in_progress',
        });
      } catch {}
    }

    await logActivity({
      activity_type: 'writing',
      reference_id: `writing_${activeLesson?.id || 'local'}`,
      title: activeLesson?.title || 'Luyện viết OxVocab',
      category: 'Luyện Viết Câu',
      route_path: '/writing',
      score,
      total_items: 100,
      accuracy_percent: score,
      xp_earned: 15,
      meta: {
        sentence: evalData?.sentence || evalData?.traceText,
        feedback: evalData?.feedback,
      },
    });

    toast.xp(`Chấm điểm bài viết đạt ${score}/100!`, 15);
  };

  return (
    <ScrollView
      scrollEnabled={scrollEnabled}
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
    >
      <LearningNavHeader
        badge="WRITING STUDIO"
        title="Luyện Viết Chữ & Đặt Câu AI"
        subtitle="Bảng luyện nét 4 dòng kẻ HiDPI & chấm câu tiếng Anh thông minh"
        onBack={() => navigation.goBack()}
        rightSlot={<LearningContentCards variant="writing" size={56} />}
      />

      {loading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 10 }} /> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {lessons.map((les, i) => {
          const active = (activeLesson?.id || activeLesson?.title) === (les.id || les.title);
          return (
            <TouchableOpacity
              key={les.id || i}
              onPress={() => setActiveLesson(les)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? colors.accent : colors.bgCard,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                {les.title || `Bài ${i + 1}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={[styles.modeBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'canvas', label: 'Bảng luyện chữ 4 dòng kẻ' },
          { key: 'sentence', label: 'Viết câu & Chấm AI' },
        ].map((m) => (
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

      <WritingCanvas
        mode={mode}
        lessonId={activeLesson?.id}
        traceText={activeLesson?.trace_word || activeLesson?.word || activeLesson?.keywords?.[0] || 'Oxford'}
        promptTitle={activeLesson?.title}
        promptInstruction={activeLesson?.prompt || activeLesson?.description}
        keywords={activeLesson?.keywords || []}
        sampleAnswer={activeLesson?.sample_answer || activeLesson?.sample}
        onDrawingChange={(drawing) => setScrollEnabled(!drawing)}
        onEvaluated={handleEvaluated}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  strip: { gap: 8, paddingVertical: 2 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modeBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
