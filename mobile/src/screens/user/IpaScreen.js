import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useSpeech } from '../../hooks/useSpeech';

const FALLBACK_IPA = [
  { symbol: '/iː/', category: 'Nguyên âm đơn', example: 'see', meaning: 'nhìn thấy' },
  { symbol: '/ɪ/', category: 'Nguyên âm đơn', example: 'sit', meaning: 'ngồi' },
  { symbol: '/e/', category: 'Nguyên âm đơn', example: 'bed', meaning: 'giường' },
  { symbol: '/æ/', category: 'Nguyên âm đơn', example: 'cat', meaning: 'con mèo' },
  { symbol: '/ɑː/', category: 'Nguyên âm đơn', example: 'car', meaning: 'xe hơi' },
  { symbol: '/ɔː/', category: 'Nguyên âm đơn', example: 'call', meaning: 'gọi' },
  { symbol: '/ʊ/', category: 'Nguyên âm đơn', example: 'book', meaning: 'quyển sách' },
  { symbol: '/uː/', category: 'Nguyên âm đơn', example: 'food', meaning: 'thức ăn' },
  { symbol: '/ʌ/', category: 'Nguyên âm đơn', example: 'cup', meaning: 'cái cốc' },
  { symbol: '/ɜː/', category: 'Nguyên âm đơn', example: 'bird', meaning: 'con chim' },
  { symbol: '/ə/', category: 'Nguyên âm đơn', example: 'about', meaning: 'về' },
  { symbol: '/eɪ/', category: 'Nguyên âm đôi', example: 'day', meaning: 'ngày' },
  { symbol: '/aɪ/', category: 'Nguyên âm đôi', example: 'time', meaning: 'thời gian' },
  { symbol: '/ɔɪ/', category: 'Nguyên âm đôi', example: 'boy', meaning: 'cậu bé' },
  { symbol: '/aʊ/', category: 'Nguyên âm đôi', example: 'now', meaning: 'bây giờ' },
  { symbol: '/əʊ/', category: 'Nguyên âm đôi', example: 'go', meaning: 'đi' },
  { symbol: '/θ/', category: 'Phụ âm', example: 'think', meaning: 'nghĩ' },
  { symbol: '/ð/', category: 'Phụ âm', example: 'this', meaning: 'cái này' },
  { symbol: '/ʃ/', category: 'Phụ âm', example: 'she', meaning: 'cô ấy' },
  { symbol: '/tʃ/', category: 'Phụ âm', example: 'chair', meaning: 'cái ghế' },
  { symbol: '/dʒ/', category: 'Phụ âm', example: 'job', meaning: 'công việc' },
  { symbol: '/ŋ/', category: 'Phụ âm', example: 'sing', meaning: 'hát' },
];

export default function IpaScreen({ navigation }) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();
  const [sounds, setSounds] = useState(FALLBACK_IPA);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/ipa-sounds');
        const list = res.data?.data?.sounds || res.data?.data || [];
        if (Array.isArray(list) && list.length > 0) setSounds(list);
      } catch {}
    })();
  }, []);

  const categories = ['all', 'Nguyên âm đơn', 'Nguyên âm đôi', 'Phụ âm'];
  const filtered = sounds.filter((s) => {
    if (filter === 'all') return true;
    return String(s.category || s.type || '').toLowerCase().includes(filter.toLowerCase());
  });

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="44 ÂM IPA QUỐC TẾ"
        title="Bảng Phiên Âm Chuẩn Anh-Mỹ"
        subtitle="Chạm vào từng thẻ âm để nghe phát âm chuẩn từ mẫu ví dụ"
        onBack={() => navigation.goBack()}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catBar}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setFilter(cat)}
            style={[
              styles.catPill,
              {
                backgroundColor: filter === cat ? colors.accent : colors.bgCard,
                borderColor: filter === cat ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: filter === cat ? '#FFFFFF' : colors.textPrimary }}>
              {cat === 'all' ? 'Tất cả 44 âm' : cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {filtered.map((item, idx) => {
          const ex = item.example_word || item.example || 'see';
          return (
            <TouchableOpacity
              key={item.id || idx}
              onPress={() => speakWord(ex, 'en-US')}
              activeOpacity={0.82}
              style={[styles.ipaCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.symbol, { color: colors.accentLight }]}>{item.symbol || item.ipa}</Text>
                <Ionicons name="volume-high" size={16} color={colors.info} />
              </View>
              <Text style={[styles.exWord, { color: colors.textPrimary }]}>{ex}</Text>
              <Text style={[styles.exMeaning, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.example_meaning || item.meaning || item.description || ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  catBar: { gap: 8, paddingVertical: 2 },
  catPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  ipaCard: {
    width: '31.3%',
    borderRadius: 15,
    borderWidth: 1,
    padding: 11,
    gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: { fontSize: 19, fontWeight: '900' },
  exWord: { fontSize: 13.5, fontWeight: '800' },
  exMeaning: { fontSize: 11 },
});
