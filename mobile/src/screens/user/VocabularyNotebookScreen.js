import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import BaseModal from '../../components/BaseModal';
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
  const scrollRef = useRef(null);

  const [words, setWords] = useState([]);
  const [wordInput, setWordInput] = useState('');
  const [meaningInput, setMeaningInput] = useState('');
  const [exampleInput, setExampleInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'flashcard'
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit modal state
  const [editingItem, setEditingItem] = useState(null);
  const [editWord, setEditWord] = useState('');
  const [editMeaning, setEditMeaning] = useState('');
  const [editIpa, setEditIpa] = useState('');
  const [editExample, setEditExample] = useState('');

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const s1 = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const s2 = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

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
      meaning_vi: meaningInput.trim(),
      example: exampleInput.trim(),
      example_en: exampleInput.trim(),
      added_at: new Date().toISOString(),
    };
    await syncAll([entry, ...words]);
    setWordInput('');
    setMeaningInput('');
    setExampleInput('');
    setShowAddForm(false);
    Keyboard.dismiss();
    toast.saved(`Đã thêm "${entry.word}" vào Sổ tay!`);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditWord(item.word || '');
    setEditMeaning(item.meaning || item.meaning_vi || '');
    setEditIpa(item.ipa || item.phonetic || '');
    setEditExample(item.example || item.example_en || '');
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editWord.trim() || !editMeaning.trim()) {
      toast.warning('Từ tiếng Anh và nghĩa tiếng Việt không được để trống.');
      return;
    }
    const nextList = words.map((w) =>
      String(w.id) === String(editingItem.id)
        ? {
            ...w,
            word: editWord.trim(),
            meaning: editMeaning.trim(),
            meaning_vi: editMeaning.trim(),
            ipa: editIpa.trim(),
            example: editExample.trim(),
            example_en: editExample.trim(),
            updated_at: new Date().toISOString(),
          }
        : w
    );
    await syncAll(nextList);
    setEditingItem(null);
    Keyboard.dismiss();
    toast.saved(`Đã cập nhật từ "${editWord.trim()}"!`);
  };

  const handleRemove = (item) => {
    Alert.alert('Xóa khỏi Sổ tay?', `Bạn có chắc muốn xóa từ "${item.word}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await syncAll(words.filter((w) => String(w.id) !== String(item.id)));
          toast.info(`Đã xóa "${item.word}".`);
        },
      },
    ]);
  };

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return words;
    return words.filter(
      (w) =>
        String(w.word || '').toLowerCase().includes(q) ||
        String(w.meaning || w.meaning_vi || '').toLowerCase().includes(q)
    );
  }, [words, searchQuery]);

  const compactFlashcardTyping = viewMode === 'flashcard' && keyboardVisible;

  return (
    <KeyboardSafeScrollView
      ref={scrollRef}
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
    >
      <LearningNavHeader
        badge="SỔ TỪ CÁ NHÂN"
        title="Sổ tay Từ vựng Cá nhân"
        subtitle={`${words.length} từ được đồng bộ với tài khoản của bạn`}
        navigation={navigation}
        onBack={() => navigation.goBack()}
        hideOnKeyboard={viewMode === 'flashcard'}
      />

      {!compactFlashcardTyping && (
        <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {[
            { key: 'list', label: `Danh sách (${words.length})`, icon: 'list-outline' },
            { key: 'flashcard', label: 'Ôn với Thẻ 3D', icon: 'albums-outline' },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setViewMode(t.key)}
              style={[styles.tabBtn, { backgroundColor: viewMode === t.key ? colors.accent : 'transparent' }]}
            >
              <Ionicons
                name={t.icon}
                size={15}
                color={viewMode === t.key ? '#FFFFFF' : colors.textSecondary}
              />
              <Text style={{ fontSize: 13, fontWeight: '800', color: viewMode === t.key ? '#FFFFFF' : colors.textSecondary }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {viewMode === 'list' && (
        <>
          <View style={styles.toolbarRow}>
            <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={16} color={colors.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Tìm từ trong sổ tay..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.textPrimary }]}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={() => setShowAddForm((v) => !v)}
              style={[styles.toggleAddBtn, { backgroundColor: colors.accent }]}
            >
              <Ionicons name={showAddForm ? 'close' : 'add'} size={18} color="#FFFFFF" />
              <Text style={styles.toggleAddText}>{showAddForm ? 'Đóng' : 'Thêm từ'}</Text>
            </TouchableOpacity>
          </View>

          {showAddForm && (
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
              <TextInput
                value={exampleInput}
                onChangeText={setExampleInput}
                placeholder="Câu ví dụ (không bắt buộc)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />
              <TouchableOpacity onPress={handleAddWord} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.addBtnText}>Thêm & Đồng bộ Sổ tay</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
      ) : viewMode === 'flashcard' ? (
        <FlashcardLearning
          deckKey="notebook_all"
          title="Sổ tay cá nhân"
          words={words}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
        />
      ) : filteredWords.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={{ color: colors.textSecondary, textAlign: 'center', fontSize: 13.5, lineHeight: 20 }}>
            {words.length === 0
              ? 'Sổ tay đang trống. Bấm "Thêm từ" ở trên hoặc "Lưu vào Sổ tay" khi tra từ điển.'
              : 'Không tìm thấy từ nào phù hợp với từ khóa.'}
          </Text>
        </View>
      ) : (
        filteredWords.map((item, idx) => (
          <View key={item.id || idx} style={[styles.wordRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <View style={styles.wordHead}>
                <Text style={[styles.wordTxt, { color: colors.textPrimary }]}>{item.word}</Text>
                {item.ipa ? (
                  <Text style={[styles.ipaTxt, { color: colors.accent }]}>{item.ipa}</Text>
                ) : null}
              </View>
              <Text style={[styles.meaningTxt, { color: colors.textSecondary }]}>
                {item.meaning || item.meaning_vi}
              </Text>
              {item.example || item.example_en ? (
                <Text style={[styles.exampleTxt, { color: colors.textMuted }]} numberOfLines={2}>
                  “{item.example || item.example_en}”
                </Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={() => speakWord(item.word, 'en-US')} style={styles.iconAction}>
              <Ionicons name="volume-high" size={18} color={colors.info} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => openEditModal(item)} style={styles.iconAction}>
              <Ionicons name="create-outline" size={18} color={colors.accent} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleRemove(item)} style={styles.iconAction}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))
      )}

      <BaseModal
        visible={!!editingItem}
        onClose={() => setEditingItem(null)}
        title="Chỉnh sửa từ vựng"
        subtitle="Cập nhật và đồng bộ lên tài khoản"
      >
        <View style={{ gap: 10 }}>
          <View>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Từ tiếng Anh</Text>
            <TextInput
              value={editWord}
              onChangeText={setEditWord}
              placeholder="VD: resilient"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
          <View>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Phiên âm IPA (tùy chọn)</Text>
            <TextInput
              value={editIpa}
              onChangeText={setEditIpa}
              placeholder="/rɪˈzɪljənt/"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
          <View>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Nghĩa tiếng Việt</Text>
            <TextInput
              value={editMeaning}
              onChangeText={setEditMeaning}
              placeholder="VD: kiên cường, bền bỉ"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
          <View>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Câu ví dụ</Text>
            <TextInput
              value={editExample}
              onChangeText={setEditExample}
              placeholder="She is resilient in tough times."
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
          <TouchableOpacity onPress={handleSaveEdit} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Lưu thay đổi</Text>
          </TouchableOpacity>
        </View>
      </BaseModal>
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  toolbarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  searchInput: { flex: 1, fontSize: 13.5, paddingVertical: 0 },
  toggleAddBtn: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  toggleAddText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  addBox: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 8 },
  boxTitle: { fontSize: 14, fontWeight: '800' },
  fieldLabel: { fontSize: 11.5, fontWeight: '700', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13.5 },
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
  tabBar: { flexDirection: 'row', borderRadius: 13, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9,
  },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 22 },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  wordHead: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  wordTxt: { fontSize: 15.5, fontWeight: '900' },
  ipaTxt: { fontSize: 12, fontWeight: '600' },
  meaningTxt: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  exampleTxt: { fontSize: 11.5, fontStyle: 'italic', marginTop: 3 },
  iconAction: { padding: 5 },
});
