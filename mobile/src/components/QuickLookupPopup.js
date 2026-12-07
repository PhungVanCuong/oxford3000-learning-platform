import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import BaseModal from './BaseModal';
import apiClient from '../services/apiClient';
import { useLearning } from '../context/LearningContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../hooks/useToast';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { findLocalDictionaryMatch, isLikelyVietnamese, normalizeLookupQuery } from '../utils/quickLookup';

export default function QuickLookupPopup() {
  const { selectedWord, quickLookupVisible, closeQuickLookup } = useLearning();
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [aiNote, setAiNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!quickLookupVisible || !selectedWord) return;
    let active = true;
    const cleanWord = normalizeLookupQuery(selectedWord);
    setResult(null);
    setAiNote('');
    setLoading(true);

    (async () => {
      try {
        const localHit = findLocalDictionaryMatch(cleanWord);
        if (localHit && active) {
          setResult({
            word: localHit.word,
            ipa: localHit.ipa,
            part_of_speech: localHit.pos || localHit.part_of_speech || 'word',
            meaning: localHit.meaning || localHit.meaning_vi,
            example: localHit.example || localHit.example_sentence,
            example_meaning: localHit.example_vi || localHit.example_meaning,
            cefr_level: localHit.cefr_level || 'CEFR',
            source: 'local',
          });
        }

        const dir = isLikelyVietnamese(cleanWord) ? 'vi_en' : 'en_vi';
        const res = await apiClient.get('/api/dictionary/lookup', {
          params: { q: cleanWord, word: cleanWord, direction: dir },
        });
        const srv = res.data?.data;
        if (active && srv && (srv.word || srv.meaning || srv.translation)) {
          setResult({
            word: srv.word || cleanWord,
            ipa: srv.ipa || srv.phonetic || '',
            part_of_speech: srv.part_of_speech || srv.pos || '',
            meaning: srv.meaning || srv.meaning_vi || srv.translation || '',
            example: srv.example || srv.example_sentence || '',
            example_meaning: srv.example_meaning || srv.example_vi || '',
            cefr_level: srv.cefr_level || '',
            source: srv.source || 'server',
          });
        } else if (active && !localHit) {
          // Fallback AI Translate chi tiết Anh <-> Việt
          const aiRes = await apiClient.post('/api/ai/translate', {
            text: cleanWord,
            direction: dir,
          });
          const aiData = aiRes.data?.data;
          if (active && aiData) {
            setResult({
              word: aiData.source_text || cleanWord,
              ipa: aiData.ipa || '',
              part_of_speech: aiData.part_of_speech || (dir === 'vi_en' ? 'Việt -> Anh' : 'Anh -> Việt'),
              meaning: aiData.translated_text || aiData.meaning || aiData.reply || '',
              example: aiData.example || '',
              example_meaning: aiData.example_meaning || '',
              cefr_level: 'AI',
              source: 'ai',
            });
            setAiNote(aiData.grammar_note || aiData.usage_note || '');
          }
        }
      } catch {
        // Giữ kết quả local nếu đang ngoại tuyến
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [quickLookupVisible, selectedWord]);

  const handleCopy = async () => {
    const txt = result?.word || selectedWord;
    if (!txt) return;
    await Clipboard.setStringAsync(String(txt));
    toast.saved(`Đã sao chép "${txt}" vào bộ nhớ tạm.`);
  };

  const handleSaveToNotebook = async () => {
    if (!result?.word) return;
    setSaving(true);
    try {
      const entry = {
        id: `nb_${Date.now()}`,
        word: result.word,
        ipa: result.ipa || '',
        pos: result.part_of_speech || 'word',
        meaning: result.meaning || '',
        example: result.example || '',
        added_at: new Date().toISOString(),
      };
      const cur = await getJson(STORAGE_KEYS.NOTEBOOK_WORDS, []);
      const exists = (Array.isArray(cur) ? cur : []).some(
        (w) => String(w.word || '').toLowerCase() === String(entry.word).toLowerCase()
      );
      const next = exists ? cur : [entry, ...(Array.isArray(cur) ? cur : [])];
      await setJson(STORAGE_KEYS.NOTEBOOK_WORDS, next);
      if (isAuthenticated) {
        await apiClient.post('/api/user/notebook/sync', { words: next });
      }
      toast.saved(`Đã lưu "${result.word}" vào Sổ tay từ vựng!`);
    } catch {
      toast.error('Không thể đồng bộ lên Sổ tay lúc này.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal
      visible={quickLookupVisible}
      onClose={closeQuickLookup}
      title="Tra nhanh từ điển OxVocab & AI"
      subtitle="Hỗ trợ song ngữ Anh ↔ Việt đầy đủ dấu câu & phát âm"
    >
      <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
        <View style={styles.wordHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.wordText, { color: colors.textPrimary }]}>
              {result?.word || selectedWord || '...'}
            </Text>
            {result?.ipa ? (
              <Text style={[styles.ipaText, { color: colors.accentLight }]}>{result.ipa}</Text>
            ) : null}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => speakWord(result?.word || selectedWord, 'en-US')}
              style={[styles.iconBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
            >
              <Ionicons name="volume-high" size={18} color={colors.info} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleCopy}
              style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            >
              <Ionicons name="copy-outline" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.badgeRow}>
          {result?.part_of_speech ? (
            <View style={[styles.badge, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{result.part_of_speech}</Text>
            </View>
          ) : null}
          {result?.cefr_level ? (
            <View style={[styles.badge, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
              <Text style={[styles.badgeText, { color: colors.goldLight }]}>{result.cefr_level}</Text>
            </View>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Đang tra từ điển & AI...</Text>
          </View>
        ) : null}

        {result?.meaning ? (
          <View style={[styles.box, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <Text style={[styles.boxLabel, { color: colors.accentLight }]}>NGHĨA CHI TIẾT</Text>
            <Text style={[styles.meaningText, { color: colors.textPrimary }]}>{result.meaning}</Text>
          </View>
        ) : null}

        {result?.example ? (
          <View style={[styles.box, { backgroundColor: colors.bgSurfaceAlt, borderColor: colors.border }]}>
            <Text style={[styles.boxLabel, { color: colors.info }]}>CÂU VÍ DỤ</Text>
            <Text style={[styles.exampleEn, { color: colors.textPrimary }]}>"{result.example}"</Text>
            {result.example_meaning ? (
              <Text style={[styles.exampleVi, { color: colors.textSecondary }]}>{result.example_meaning}</Text>
            ) : null}
          </View>
        ) : null}

        {aiNote ? (
          <View style={[styles.box, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
            <Text style={[styles.boxLabel, { color: colors.goldLight }]}>GHI CHÚ GIA SƯ AI</Text>
            <Text style={[styles.exampleVi, { color: colors.textPrimary }]}>{aiNote}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          onPress={handleSaveToNotebook}
          disabled={saving || !result?.word}
          style={[styles.saveBtn, { backgroundColor: colors.accent, opacity: !result?.word ? 0.5 : 1 }]}
        >
          <Ionicons name="bookmark-outline" size={17} color="#FFFFFF" />
          <Text style={styles.saveText}>{saving ? 'Đang lưu...' : 'Lưu vào Sổ tay cá nhân'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  scrollArea: {
    maxHeight: 420,
  },
  wordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  wordText: {
    fontSize: 24,
    fontWeight: '800',
  },
  ipaText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  loadingText: {
    fontSize: 13,
  },
  box: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  boxLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  meaningText: {
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 22,
  },
  exampleEn: {
    fontSize: 13.5,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  exampleVi: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
