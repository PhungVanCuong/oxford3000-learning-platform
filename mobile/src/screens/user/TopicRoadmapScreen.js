import React, { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';

export default function TopicRoadmapScreen({ navigation }) {
  const { colors } = useTheme();
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiClient.get('/api/topics');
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
    load();
  }, []);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
    >
      <LearningNavHeader
        badge="CHỦ ĐỀ OXFORD"
        title="Lộ trình Từ vựng theo Chủ đề"
        subtitle="Mỗi chủ đề gồm Thẻ 3D + Bài kiểm tra trực tiếp"
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 24 }} />
      ) : (
        topics.map((t, i) => (
          <TouchableOpacity
            key={t.id || i}
            onPress={() =>
              navigation.navigate('TopicDetail', {
                topicId: t.slug || t.id,
                topicTitle: t.title || t.name,
              })
            }
            style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{t.title || t.name}</Text>
              <Text style={[styles.sub, { color: colors.textSecondary }]}>
                {t.description || `${t.vocabularies_count || t.words_count || 0} từ vựng trọng tâm`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  title: { fontSize: 15.5, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 2 },
});
