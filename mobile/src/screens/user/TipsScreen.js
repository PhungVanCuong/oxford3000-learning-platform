import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { normalizeLearningTip } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';

export default function TipsScreen({ navigation }) {
  const { colors } = useTheme();
  const [tips, setTips] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/learning-tips');
        const list = res.data?.data?.tips || res.data?.data || [];
        const normalized = (Array.isArray(list) ? list : []).map(normalizeLearningTip).filter(Boolean);
        setTips(normalized);
        if (normalized.length > 0) setExpandedId(normalized[0].id);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(tips.map((t) => t.category).filter(Boolean)))],
    [tips]
  );

  const visibleTips = useMemo(
    () => (selectedCat === 'all' ? tips : tips.filter((t) => t.category === selectedCat)),
    [tips, selectedCat]
  );

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="BÍ KÍP HỌC NHANH"
        title="Mẹo ghi nhớ 3000 từ siêu tốc"
        subtitle="Tổng hợp phương pháp học khoa học từ đội ngũ chuyên gia OxVocab"
        onBack={() => navigation.goBack()}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catStrip}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setSelectedCat(cat)}
            style={[
              styles.catPill,
              {
                backgroundColor: selectedCat === cat ? colors.accent : colors.bgCard,
                borderColor: selectedCat === cat ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: selectedCat === cat ? '#FFFFFF' : colors.textPrimary }}>
              {cat === 'all' ? 'Tất cả' : cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 24 }} />
      ) : (
        visibleTips.map((tip, idx) => {
          const open = expandedId === tip.id;
          return (
            <TouchableOpacity
              key={tip.id || idx}
              onPress={() => setExpandedId(open ? null : tip.id)}
              activeOpacity={0.85}
              style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={styles.topRow}>
                <View style={[styles.iconWrap, { backgroundColor: colors.goldSoft }]}>
                  <Ionicons name="bulb" size={18} color={colors.goldLight} />
                </View>
                <View style={{ flex: 1 }}>
                  {tip.category ? (
                    <Text style={[styles.cat, { color: colors.accentLight }]}>{tip.category}</Text>
                  ) : null}
                  <Text style={[styles.title, { color: colors.textPrimary }]}>{tip.title}</Text>
                </View>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
              </View>
              {open ? (
                <Text style={[styles.body, { color: colors.textSecondary }]}>
                  {tip.contentText || 'Nội dung đang được cập nhật.'}
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  catStrip: { gap: 8, paddingVertical: 2 },
  catPill: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cat: { fontSize: 11, fontWeight: '800', marginBottom: 2 },
  title: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13.5, lineHeight: 21 },
});
