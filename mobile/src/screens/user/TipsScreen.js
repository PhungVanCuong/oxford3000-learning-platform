import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';

const FALLBACK_TIPS = [
  {
    id: 'tip_1',
    title: 'Phương pháp Spaced Repetition (Lặp lại ngắt quãng)',
    category: 'Ghi nhớ lâu dài',
    content: 'Ôn lại từ mới sau 1 ngày, 3 ngày, 7 ngày và 21 ngày giúp chuyển trí nhớ ngắn hạn sang dài hạn với tốc độ gấp 3 lần.',
  },
  {
    id: 'tip_2',
    title: 'Học theo cụm từ (Collocations) thay vì từ đơn lẻ',
    category: 'Tự nhiên như người bản xứ',
    content: 'Thay vì học từ "decision" rời rạc, hãy học trọn cụm "make a decision" để giao tiếp tự nhiên và tránh lỗi dịch word-by-word.',
  },
  {
    id: 'tip_3',
    title: 'Kỹ thuật Shadowing 10 phút mỗi ngày',
    category: 'Phát âm & Phản xạ',
    content: 'Nghe mẫu audio US ở tốc độ 0.9x, lặp lại đồng thời đúng ngữ điệu và nhấn trọng âm để cải thiện phát âm nhanh chóng.',
  },
];

export default function TipsScreen({ navigation }) {
  const { colors } = useTheme();
  const [tips, setTips] = useState(FALLBACK_TIPS);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/learning-tips');
        const list = res.data?.data?.tips || res.data?.data || [];
        if (Array.isArray(list) && list.length > 0) setTips(list);
      } catch {}
    })();
  }, []);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="BÍ KÍP HỌC NHANH"
        title="Mẹo ghi nhớ 3000 từ siêu tốc"
        subtitle="Tổng hợp phương pháp học khoa học từ đội ngũ chuyên gia OxVocab"
        onBack={() => navigation.goBack()}
      />

      {tips.map((tip, idx) => {
        const open = (expandedId ?? tips[0]?.id) === tip.id;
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
                {tip.content || tip.description || tip.body}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cat: { fontSize: 11, fontWeight: '800', marginBottom: 2 },
  title: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13.5, lineHeight: 21 },
});
