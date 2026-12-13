import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import LearningContentCards from '../../components/LearningContentCards';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function CurriculumRoadmapScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();

  const [topics, setTopics] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTopics = async () => {
    try {
      const res = await apiClient.get('/api/curriculum');
      const raw = res.data?.data?.topics || res.data?.data || [];
      setTopics(Array.isArray(raw) ? raw : []);
    } catch {
      setTopics([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTopics();
  }, [isAuthenticated]);

  const filtered = topics.filter((t) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(t.title || t.name || '').toLowerCase().includes(q) ||
      String(t.title_vi || t.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadTopics();
          }}
        />
      }
    >
      <LearningNavHeader
        badge="LỘ TRÌNH 25 CHỦ ĐỀ"
        title="25 Chủ đề Từ vựng & Mẫu câu Chuyên sâu"
        subtitle="Mỗi chủ đề gồm 10 chặng (200 từ/câu) kèm Thẻ 3D, Nghe viết, Luyện nói AI & Trắc nghiệm"
        activeSwitchTab="curriculum"
        navigation={navigation}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
        rightSlot={<LearningContentCards variant="vocabulary" size={56} />}
      />

      <View style={[styles.searchRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo chủ đề tiếng Anh hoặc tiếng Việt..."
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : filtered.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Chưa tải được lộ trình từ máy chủ</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Hãy kiểm tra Backend LAN đang chạy ở Hồ sơ → Cấu hình Server API rồi kéo để tải lại.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((topic, idx) => {
            const remembered = Number(topic.remembered_count ?? topic.completed_terms ?? 0);
            const totalTerms = Number(topic.total_terms ?? topic.terms_count ?? 200);
            const pct = totalTerms > 0 ? Math.min(100, Math.round((remembered / totalTerms) * 100)) : 0;

            return (
              <TouchableOpacity
                key={topic.id || idx}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('CurriculumStageDetail', {
                    topicId: topic.id,
                    topicSlug: topic.slug,
                    topicTitle: topic.title_vi || topic.title || topic.name,
                    stageNumber: 1,
                  })
                }
                style={[styles.topicCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
              >
                <View style={styles.topicTop}>
                  <View style={[styles.numBadge, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                    <Text style={[styles.numText, { color: colors.accentLight }]}>#{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.topicTitle, { color: colors.textPrimary }]}>
                      {topic.title || topic.name}
                    </Text>
                    {topic.title_vi || topic.description ? (
                      <Text style={[styles.topicSub, { color: colors.textSecondary }]} numberOfLines={2}>
                        {topic.title_vi || topic.description}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>

                <View style={styles.metaBar}>
                  <Text style={[styles.metaTxt, { color: colors.textSecondary }]}>
                    {remembered}/{totalTerms} từ • 10 chặng
                  </Text>
                  <Text style={[styles.pctTxt, { color: colors.accentLight }]}>{pct}%</Text>
                </View>
                <View style={[styles.track, { backgroundColor: colors.bgSurface }]}>
                  <View style={[styles.fill, { backgroundColor: colors.accent, width: `${pct}%` }]} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 6 },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 15.5, fontWeight: '800', textAlign: 'center' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  list: { gap: 10 },
  topicCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 8 },
  topicTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  numBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  numText: { fontSize: 12.5, fontWeight: '900' },
  topicTitle: { fontSize: 15.5, fontWeight: '800' },
  topicSub: { fontSize: 12.5, marginTop: 2 },
  metaBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  metaTxt: { fontSize: 12, fontWeight: '600' },
  pctTxt: { fontSize: 12.5, fontWeight: '800' },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});
