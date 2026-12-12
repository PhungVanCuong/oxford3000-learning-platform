import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { normalizeIpaSound } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useSpeech } from '../../hooks/useSpeech';

const IPA_TABS = [
  { key: 'all', label: 'Tất cả 44 âm' },
  { key: 'monophthongs', label: 'Nguyên âm đơn' },
  { key: 'diphthongs', label: 'Nguyên âm đôi' },
  { key: 'consonants_voiced', label: 'Phụ âm hữu thanh' },
  { key: 'consonants_unvoiced', label: 'Phụ âm vô thanh' },
];

export default function IpaScreen({ navigation }) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();

  const [groups, setGroups] = useState({
    all: [],
    monophthongs: [],
    diphthongs: [],
    consonants_voiced: [],
    consonants_unvoiced: [],
  });
  const [filter, setFilter] = useState('all');
  const [selectedSound, setSelectedSound] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/api/ipa-sounds');
        const d = res.data?.data || {};
        const mapList = (arr) => (Array.isArray(arr) ? arr.map(normalizeIpaSound).filter(Boolean) : []);
        const next = {
          all: mapList(d.all),
          monophthongs: mapList(d.monophthongs),
          diphthongs: mapList(d.diphthongs),
          consonants_voiced: mapList(d.consonants_voiced),
          consonants_unvoiced: mapList(d.consonants_unvoiced),
        };
        setGroups(next);
        if (next.all.length > 0) setSelectedSound(next.all[0]);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const displayed = groups[filter] || groups.all || [];

  const handleSelect = (item) => {
    setSelectedSound(item);
    const firstWord = item.examples?.[0]?.word || item.symbol;
    if (firstWord) speakWord(firstWord, 'en-US');
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="44 ÂM IPA QUỐC TẾ"
        title="Bảng Phiên Âm Chuẩn Anh-Mỹ"
        subtitle={`${groups.all.length || 44} âm chuẩn có hướng dẫn khẩu hình tiếng Việt & phát âm mẫu`}
        onBack={() => navigation.goBack()}
      />

      {/* Hướng dẫn khẩu hình chi tiết cho âm đang chọn */}
      {selectedSound ? (
        <View style={[styles.detailCard, { backgroundColor: colors.bgCard, borderColor: colors.accent }]}>
          <View style={styles.detailTop}>
            <View style={[styles.bigSymbolBox, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.bigSymbol, { color: colors.accentLight }]}>{selectedSound.symbol}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontSize: 12, fontWeight: '900', color: colors.goldLight }}>
                {selectedSound.category} {selectedSound.voicedType ? `• ${selectedSound.voicedType}` : ''}
              </Text>
              <Text style={{ fontSize: 13.5, lineHeight: 20, color: colors.textPrimary }}>
                {selectedSound.mouthGuideVi || 'Chạm từng từ ví dụ bên dưới để nghe phát âm chuẩn.'}
              </Text>
            </View>
          </View>
          {selectedSound.examples?.length > 0 ? (
            <View style={styles.exChips}>
              {selectedSound.examples.map((ex, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => speakWord(ex.word, 'en-US')}
                  style={[styles.exChip, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="volume-high" size={13} color={colors.info} />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>{ex.word}</Text>
                  {ex.ipa ? <Text style={{ fontSize: 11.5, color: colors.accentLight }}>{ex.ipa}</Text> : null}
                  {ex.meaning ? <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>({ex.meaning})</Text> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catBar}>
        {IPA_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setFilter(tab.key)}
            style={[
              styles.catPill,
              {
                backgroundColor: filter === tab.key ? colors.accent : colors.bgCard,
                borderColor: filter === tab.key ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: filter === tab.key ? '#FFFFFF' : colors.textPrimary }}>
              {tab.label} ({(groups[tab.key] || []).length})
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 24 }} />
      ) : (
        <View style={styles.grid}>
          {displayed.map((item, idx) => {
            const firstEx = item.examples?.[0] || {};
            const isSelected = selectedSound?.id === item.id;
            return (
              <TouchableOpacity
                key={item.id || idx}
                onPress={() => handleSelect(item)}
                activeOpacity={0.82}
                style={[
                  styles.ipaCard,
                  {
                    backgroundColor: isSelected ? colors.accentSoft : colors.bgCard,
                    borderColor: isSelected ? colors.accent : colors.border,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  <Text style={[styles.symbol, { color: colors.accentLight }]}>{item.symbol}</Text>
                  <Ionicons name="volume-high" size={15} color={colors.info} />
                </View>
                <Text style={[styles.exWord, { color: colors.textPrimary }]} numberOfLines={1}>
                  {firstEx.word || '—'}
                </Text>
                <Text style={[styles.exMeaning, { color: colors.textSecondary }]} numberOfLines={1}>
                  {firstEx.meaning || item.voicedType || ''}
                </Text>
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
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  detailCard: { borderRadius: 16, borderWidth: 1.5, padding: 13, gap: 10 },
  detailTop: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  bigSymbolBox: { width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigSymbol: { fontSize: 24, fontWeight: '900' },
  exChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  exChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  catBar: { gap: 8, paddingVertical: 2 },
  catPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ipaCard: {
    width: '31.4%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: { fontSize: 18, fontWeight: '900' },
  exWord: { fontSize: 13, fontWeight: '800' },
  exMeaning: { fontSize: 10.5 },
});
