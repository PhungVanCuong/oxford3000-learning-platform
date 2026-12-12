import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LearningNavHeader from '../../components/LearningNavHeader';
import LearningContentCards from '../../components/LearningContentCards';
import StudioDictationPanel from '../../components/StudioDictationPanel';
import apiClient from '../../services/apiClient';
import { getDictationCategories, getLocalDictationLessons } from '../../data/cefrLoader';
import { normalizeDictationLesson } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from '../../context/HistoryContext';
import { useToast } from '../../hooks/useToast';

export default function DictationScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { logActivity } = useHistory();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [lessons, setLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [sentences, setSentences] = useState([]);
  const [loading, setLoading] = useState(true);

  const localLessonsMap = useMemo(() => {
    const map = new Map();
    getLocalDictationLessons().forEach((l) => {
      map.set(String(l.slug), l);
      map.set(String(l.id), l);
    });
    return map;
  }, []);

  const selectLesson = async (lesson) => {
    setActiveLesson(lesson);
    const localMatch = localLessonsMap.get(String(lesson.slug)) || localLessonsMap.get(String(lesson.id));

    if (Array.isArray(lesson.challenges) && lesson.challenges.length > 0) {
      setSentences(lesson.challenges);
      return;
    }

    if (lesson.slug) {
      try {
        const res = await apiClient.get(`/api/dictation/lesson/${lesson.slug}`);
        const normalized = normalizeDictationLesson(res.data?.data || {});
        if (normalized?.challenges?.length > 0) {
          setSentences(normalized.challenges);
          return;
        }
      } catch {}
    }

    if (localMatch?.challenges?.length > 0) {
      setSentences(localMatch.challenges);
      return;
    }

    setSentences([
      {
        id: 'fallback_1',
        content: lesson.fullTranscript || lesson.title || 'Practice listening every morning.',
        sentence: lesson.fullTranscript || lesson.title || 'Practice listening every morning.',
        vietnamese: 'Luyện nghe tiếng Anh chép chính tả cùng OxVocab.',
      },
    ]);
  };

  useEffect(() => {
    (async () => {
      const localCats = getDictationCategories();
      const localLessons = getLocalDictationLessons();
      try {
        const [catRes, lesRes] = await Promise.all([
          apiClient.get('/api/dictation/categories').catch(() => null),
          apiClient.get('/api/dictation/lessons').catch(() => null),
        ]);
        const srvCats = catRes?.data?.data?.categories || localCats;
        setCategories(Array.isArray(srvCats) ? srvCats : localCats);

        const srvLessonsRaw = lesRes?.data?.data?.lessons || lesRes?.data?.data || [];
        const srvLessons = Array.isArray(srvLessonsRaw)
          ? srvLessonsRaw.map((l, idx) => normalizeDictationLesson(l, idx))
          : [];
        const finalLessons = srvLessons.length > 0 ? srvLessons : localLessons;
        setLessons(finalLessons);
        if (finalLessons.length > 0) {
          await selectLesson(finalLessons[0]);
        }
      } catch {
        setCategories(localCats);
        setLessons(localLessons);
        if (localLessons.length > 0) {
          await selectLesson(localLessons[0]);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const visibleLessons = useMemo(() => {
    if (selectedCat === 'all') return lessons;
    return lessons.filter((l) => String(l.categoryId) === String(selectedCat));
  }, [lessons, selectedCat]);

  const handleItemPassed = async (item, idx, diff) => {
    if (isAuthenticated && activeLesson?.id) {
      try {
        await apiClient.post('/api/dictation/submit-challenge', {
          lesson_id: activeLesson.id,
          lesson_slug: activeLesson.slug,
          challenge_id: item?.id,
          challenge_index: idx,
          expected_text: item?.content || item?.sentence || '',
          accuracy_percent: diff.accuracy,
        });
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
        badge={`CHÉP CHÍNH TẢ • ${activeLesson?.level || 'A1–C1'}`}
        title={activeLesson?.title || 'Studio Nghe chép OxVocab'}
        subtitle={`${sentences.length} câu luyện nghe có dịch tiếng Việt đối chiếu`}
        onBack={() => navigation.goBack()}
        rightSlot={<LearningContentCards variant="listening" size={56} />}
      />

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 26 }} />
      ) : (
        <>
          {/* Bộ lọc chủ đề Dictation */}
          {categories.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.lessonStrip}>
              <TouchableOpacity
                onPress={() => setSelectedCat('all')}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: selectedCat === 'all' ? colors.gold : colors.bgSurface,
                    borderColor: selectedCat === 'all' ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: selectedCat === 'all' ? '#151e1d' : colors.textSecondary }}>
                  Tất cả ({lessons.length})
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = String(selectedCat) === String(cat.id);
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCat(cat.id)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: active ? colors.gold : colors.bgSurface,
                        borderColor: active ? colors.gold : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#151e1d' : colors.textSecondary }}>
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Danh sách bài nghe */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.lessonStrip}>
            {visibleLessons.map((les, idx) => {
              const active = (activeLesson?.slug || activeLesson?.id) === (les.slug || les.id);
              return (
                <TouchableOpacity
                  key={les.slug || les.id || idx}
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
                    {les.title || `Bài ${idx + 1}`} ({les.totalChallenges || les.challenges?.length || 0})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <StudioDictationPanel
            key={activeLesson?.slug || activeLesson?.id || 'dict'}
            items={sentences}
            onItemPassed={handleItemPassed}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  lessonStrip: { gap: 8, paddingVertical: 2 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  lessonPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
