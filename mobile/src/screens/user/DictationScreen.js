import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LearningNavHeader from '../../components/LearningNavHeader';
import LearningContentCards from '../../components/LearningContentCards';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import apiClient from '../../services/apiClient';
import { getLocalDictationDataset } from '../../data/cefrLoader';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useToast } from '../../hooks/useToast';

export default function DictationScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { logActivity } = useHistory();
  const toast = useToast();

  const [lessons, setLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [sentences, setSentences] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/dictation/lessons');
        const srvLessons = res.data?.data?.lessons || res.data?.data || [];
        if (Array.isArray(srvLessons) && srvLessons.length > 0) {
          setLessons(srvLessons);
          selectLesson(srvLessons[0]);
          setLoading(false);
          return;
        }
      } catch {}

      const local = getLocalDictationDataset();
      setLessons(local);
      if (local.length > 0) selectLesson(local[0]);
      setLoading(false);
    })();
  }, []);

  const selectLesson = async (lesson) => {
    setActiveLesson(lesson);
    if (Array.isArray(lesson.sentences) && lesson.sentences.length > 0) {
      setSentences(lesson.sentences);
      return;
    }
    if (lesson.slug) {
      try {
        const res = await apiClient.get(`/api/dictation/lesson/${lesson.slug}`);
        const d = res.data?.data;
        const list = d?.sentences || d?.items || (d?.transcript ? [{ sentence: d.transcript, meaning: d.translation }] : []);
        if (list.length > 0) {
          setSentences(list);
          return;
        }
      } catch {}
    }
    setSentences([
      {
        sentence: lesson.transcript || lesson.sentence || lesson.title || 'Practice listening every morning.',
        meaning: lesson.meaning || lesson.translation || 'Luyện nghe tiếng Anh mỗi sáng.',
      },
    ]);
  };

  const handleItemPassed = async (item, idx, diff) => {
    if (isAuthenticated && activeLesson?.id) {
      try {
        await apiClient.post('/api/dictation/progress', {
          lesson_id: activeLesson.id,
          completed_count: idx + 1,
          accuracy_percent: diff.accuracy,
        });
      } catch {}
    }

    await logActivity({
      activity_type: 'listening',
      reference_id: `dict_${activeLesson?.slug || activeLesson?.id || 'local'}`,
      title: activeLesson?.title || 'Nghe chép chính tả',
      category: 'Luyện Nghe & Chép',
      route_path: '/dictation',
      score: idx + 1,
      total_items: sentences.length,
      accuracy_percent: diff.accuracy,
      xp_earned: 10,
      status: idx + 1 >= sentences.length ? 'completed' : 'in_progress',
    });

    toast.xp(`Nghe chép chuẩn ${diff.accuracy}%!`, 10);
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="NGHE & CHÉP CHÍNH TẢ"
        title="Studio Nghe chép OxVocab"
        subtitle="Nghe phát âm tự nhiên, điều chỉnh tốc độ & đối chiếu từng từ chính xác"
        onBack={() => navigation.goBack()}
        rightSlot={<LearningContentCards variant="listening" size={56} />}
      />

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 26 }} />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.lessonStrip}>
            {lessons.slice(0, 30).map((les, idx) => {
              const active = (activeLesson?.id || activeLesson?.title) === (les.id || les.title);
              return (
                <TouchableOpacity
                  key={les.id || idx}
                  onPress={() => selectLesson(les)}
                  style={[
                    styles.lessonPill,
                    {
                      backgroundColor: active ? colors.accent : colors.bgCard,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                    {les.title || `Bài ${idx + 1}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <StudioDictationPanel items={sentences} onItemPassed={handleItemPassed} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  lessonStrip: { gap: 8, paddingVertical: 2 },
  lessonPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
