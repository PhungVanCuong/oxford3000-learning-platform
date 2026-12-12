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
import FlashcardLearning from '../../components/FlashcardLearning';
import apiClient from '../../services/apiClient';
import { getJson, setJson, STORAGE_KEYS } from '../../services/storage';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';

export default function VocabularyNotebookScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [words, setWords] = useState([]);
  const [wordInput, setWordInput] = useState('');
  const [meaningInput, setMeaningInput] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'flashcard'
  const [loading, setLoading] = useState(true);

  const loadNotebook = async () => {
    setLoading(true);
    const local = await getJson(STORAGE_KEYS.NOTEBOOK_WORDS, []);
    setWords(Array.isArray(local) ? local : []);

    if (isAuthenticated) {
      try {
        const res = await apiClient.get('/api/user/notebook');
        const srv = res.data?.data;
        if (Array.isArray(srv) && srv.length > 0) {
          setWords(srv);
          await setJson(STORAGE_KEYS.NOTEBOOK_WORDS, srv);
        }
      } catch {}
    }
    setLoading(false);
  };

  useEffect(() => {
    loadNotebook();
  }, [isAuthenticated]);

  const syncAll = async (nextList) => {
    setWords(nextList);
    await setJson(STORAGE_KEYS.NOTEBOOK_WORDS, nextList);
    if (isAuthenticated) {
      try {
        await apiClient.post('/api/user/notebook/sync', { words: nextList });
      } catch {}
    }
  };

  const handleAddWord = async () => {
    if (!wordInput.trim() || !meaningInput.trim()) {
      toast.warning('Nhập cả Từ tiếng Anh và Nghĩa tiếng Việt.');
      return;
    }
    const entry = {
      id: `nb_${Date.now()}`,
      word: wordInput.trim(),
      meaning: meaningInput.trim(),
      added_at: new Date().toISOString(),
    };
    await syncAll([entry, ...words]);
    setWordInput('');
    setMeaningInput('');
    toast.saved(`Đã thêm "${entry.word}" vào Sổ tay!`);
  };

  const handleRemove = async (id) => {
    await syncAll(words.filter((w) => String(w.id) !== String(id)));
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="SỔ TỪ CÁ NHÂN"
        title="Sổ tay Từ vựng Cá nhân"
        subtitle={`${words.length} từ được đồng bộ với tài khoản của bạn`}
        onBack={() => navigation.goBack()}
      />

      <View style={[styles.addBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.boxTitle, { color: colors.textPrimary }]}>Thêm từ mới vào sổ tay</Text>
        <TextInput
          value={wordInput}
          onChangeText={setWordInput}
          placeholder="Từ tiếng Anh (VD: resilient)"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <TextInput
          value={meaningInput}
          onChangeText={setMeaningInput}
          placeholder="Nghĩa tiếng Việt (VD: kiên cường, bền bỉ)"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <TouchableOpacity onPress={handleAddWord} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Thêm & Đồng bộ Sổ tay</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'list', label: `Danh sách (${words.length})` },
          { key: 'flashcard', label: 'Ôn với Thẻ 3D' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setViewMode(t.key)}
            style={[styles.tabBtn, { backgroundColor: viewMode === t.key ? colors.accent : 'transparent' }]}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: viewMode === t.key ? '#FFFFFF' : colors.textSecondary }}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
      ) : viewMode === 'flashcard' ? (
        <FlashcardLearning deckKey="notebook_all" title="Sổ tay cá nhân" words={words} />
      ) : words.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
            Sổ tay đang trống. Bạn có thể thêm từ ở trên hoặc bấm "Lưu vào Sổ tay" khi Tra nhanh từ điển.
          </Text>
        </View>
      ) : (
        words.map((item, idx) => (
          <View key={item.id || idx} style={[styles.wordRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.wordTxt, { color: colors.textPrimary }]}>{item.word}</Text>
              <Text style={[styles.meaningTxt, { color: colors.textSecondary }]}>{item.meaning}</Text>
            </View>
            <TouchableOpacity onPress={() => speakWord(item.word, 'en-US')} style={styles.iconAction}>
              <Ionicons name="volume-high" size={18} color={colors.info} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleRemove(item.id)} style={styles.iconAction}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  addBox: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 8 },
  boxTitle: { fontSize: 14.5, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 2,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  tabBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24 },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  wordTxt: { fontSize: 16, fontWeight: '900' },
  meaningTxt: { fontSize: 13.5, marginTop: 2 },
  iconAction: { padding: 6 },
});
