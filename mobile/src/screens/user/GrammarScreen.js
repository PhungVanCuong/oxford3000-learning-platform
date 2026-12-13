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

export default function GrammarScreen({ navigation }) {
  const { colors } = useTheme();
  const [grammars, setGrammars] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiClient.get('/api/grammars');
      const raw = res.data?.data?.grammars || res.data?.data || [];
      setGrammars(Array.isArray(raw) ? raw : []);
    } catch {
      setGrammars([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = grammars.filter((g) => {
    if (selectedLevel !== 'ALL' && String(g.level || '').toUpperCase() !== selectedLevel) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(g.title || '').toLowerCase().includes(q) ||
      String(g.summary || g.description || '').toLowerCase().includes(q)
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
            load();
          }}
        />
      }
    >
      <LearningNavHeader
        badge="NGỮ PHÁP OXVOCAB"
        title="Chuyên đề Ngữ pháp Tiếng Anh"
        subtitle="Công thức trọng tâm, câu ví dụ & thực hành dịch câu kèm bài tập trắc nghiệm 3 mức độ"
        activeSwitchTab="grammar"
        navigation={navigation}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
        rightSlot={<LearningContentCards variant="grammar" size={56} />}
      />

      <View style={[styles.searchRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm chủ điểm ngữ pháp (VD: Hiện tại hoàn thành, Câu điều kiện...)"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingVertical: 2 }}>
        {['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
          <TouchableOpacity
            key={lvl}
            onPress={() => setSelectedLevel(lvl)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor: selectedLevel === lvl ? colors.accent : colors.bgCard,
              borderColor: selectedLevel === lvl ? colors.accent : colors.border,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: selectedLevel === lvl ? '#FFFFFF' : colors.textPrimary }}>
              {lvl === 'ALL' ? `Tất cả (${grammars.length})` : lvl}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 26 }} />
      ) : (
        filtered.map((item, idx) => (
          <TouchableOpacity
            key={item.id || idx}
            onPress={() =>
              navigation.navigate('GrammarDetail', {
                grammarId: item.id,
                grammarTitle: item.title,
              })
            }
            style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.topTags}>
                <View style={[styles.levelPill, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.info }}>
                    {item.level || item.cefr_level || 'Grammar'}
                  </Text>
                </View>
                {item.is_completed ? (
                  <View style={[styles.levelPill, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.accentLight }}>✓ Đã xong</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
              {item.summary || item.description ? (
                <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.summary || item.description}
                </Text>
              ) : null}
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
  content: { padding: 14, paddingBottom: 32, gap: 11 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  input: { flex: 1, fontSize: 14, paddingVertical: 6 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  topTags: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  levelPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  title: { fontSize: 15.5, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 3 },
});
