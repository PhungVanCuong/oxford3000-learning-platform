import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { getAllCefrWords } from '../../data/cefrLoader';
import { useTheme } from '../../context/ThemeContext';
import { useLearning } from '../../context/LearningContext';
import { useSpeech } from '../../hooks/useSpeech';
import { isLikelyVietnamese } from '../../utils/quickLookup';

export default function DictionaryScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { openQuickLookup } = useLearning();
  const { speakWord } = useSpeech();

  const initialQuery = route?.params?.initialQuery || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [aiTrans, setAiTrans] = useState(null);
  const [loading, setLoading] = useState(false);

  const performSearch = async (keyword) => {
    const q = String(keyword || query).trim();
    if (!q) {
      setResults(getAllCefrWords().slice(0, 20));
      setAiTrans(null);
      return;
    }

    setLoading(true);
    setAiTrans(null);

    const lower = q.toLowerCase();
    const localHits = getAllCefrWords()
      .filter(
        (w) =>
          String(w.word || '').toLowerCase().includes(lower) ||
          String(w.meaningVi || w.meaning || '').toLowerCase().includes(lower)
      )
      .slice(0, 30);

    try {
      const res = await apiClient.get('/api/dictionary/search', { params: { q } });
      const srv = res.data?.data?.items || res.data?.data?.words || res.data?.data || [];
      if (Array.isArray(srv) && srv.length > 0) {
        setResults(srv);
      } else {
        setResults(localHits);
        if (localHits.length === 0) {
          const dir = isLikelyVietnamese(q) ? 'vi_en' : 'en_vi';
          const aiRes = await apiClient.post('/api/ai/translate', { text: q, direction: dir }).catch(() => null);
          if (aiRes?.data?.data) setAiTrans(aiRes.data.data);
        }
      }
    } catch {
      setResults(localHits);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    performSearch(initialQuery);
  }, [initialQuery]);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="TỪ ĐIỂN SONG NGỮ"
        title="Từ điển 3000+ Oxford & Dịch AI"
        subtitle="Tra từ Anh ↔ Việt có dấu đầy đủ, nghe phát âm & lưu vào Sổ tay"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
      />

      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.accentLight} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => performSearch(query)}
          placeholder="Nhập từ tiếng Anh hoặc tiếng Việt..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }]}
        />
        <TouchableOpacity onPress={() => performSearch(query)} style={[styles.btn, { backgroundColor: colors.accent }]}>
          <Text style={styles.btnText}>Tìm</Text>
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 20 }} /> : null}

      {aiTrans ? (
        <View style={[styles.aiBox, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
          <Text style={[styles.aiTag, { color: colors.goldLight }]}>DỊCH CHI TIẾT BẰNG AI OXVOCAB</Text>
          <Text style={[styles.aiMain, { color: colors.textPrimary }]}>
            {aiTrans.translated_text || aiTrans.meaning || aiTrans.reply}
          </Text>
          {aiTrans.grammar_note ? (
            <Text style={[styles.aiNote, { color: colors.textSecondary }]}>{aiTrans.grammar_note}</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.list}>
        {results.map((item, idx) => {
          const wText = item.word || item.english;
          return (
            <TouchableOpacity
              key={item.id || `${wText}_${idx}`}
              onPress={() => openQuickLookup(wText)}
              style={[styles.wordCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.wTop}>
                  <Text style={[styles.word, { color: colors.textPrimary }]}>{wText}</Text>
                  {item.phonetic_us || item.ipa ? (
                    <Text style={[styles.ipa, { color: colors.accentLight }]}>{item.phonetic_us || item.ipa}</Text>
                  ) : null}
                  {item.cefr_level ? (
                    <View style={[styles.cefrPill, { backgroundColor: colors.infoSoft }]}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.info }}>{item.cefr_level}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.meaning, { color: colors.textSecondary }]}>
                  {item.meaningVi || item.meaning_vi || item.meaning}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => speakWord(wText, 'en-US')}
                style={[styles.speakBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Ionicons name="volume-high" size={18} color={colors.info} />
              </TouchableOpacity>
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: { flex: 1, fontSize: 14, paddingVertical: 6 },
  btn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  aiBox: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  aiTag: { fontSize: 11, fontWeight: '900' },
  aiMain: { fontSize: 16, fontWeight: '800' },
  aiNote: { fontSize: 13, lineHeight: 19 },
  list: { gap: 9 },
  wordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
  },
  wTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  word: { fontSize: 16.5, fontWeight: '900' },
  ipa: { fontSize: 13, fontWeight: '600' },
  cefrPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  meaning: { fontSize: 13.5, lineHeight: 19 },
  speakBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
