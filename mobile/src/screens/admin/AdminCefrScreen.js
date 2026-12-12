import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminShell from '../../components/AdminShell';
import BaseModal from '../../components/BaseModal';
import apiClient from '../../services/apiClient';
import { getAllCefrWords } from '../../data/cefrLoader';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function AdminCefrScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const baseWords = useMemo(() => getAllCefrWords(), []);
  const [overrides, setOverrides] = useState({ custom_words: [], updated_words: [], deleted_ids: [] });
  const [levelFilter, setLevelFilter] = useState('A1');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    id: null,
    word: '',
    phonetic_us: '',
    level_code: 'A1',
    lesson_number: 1,
    part_of_speech: 'Danh từ',
    meaning_vi: '',
    example_en: '',
    example_vi: '',
  });

  const loadOverrides = async () => {
    try {
      const res = await apiClient.get('/api/cefr/overrides');
      if (res.data?.data) setOverrides(res.data.data);
    } catch {}
  };

  useEffect(() => {
    loadOverrides();
  }, []);

  const mergedWords = useMemo(() => {
    const deleted = new Set((overrides.deleted_ids || []).map(String));
    const updatedMap = new Map((overrides.updated_words || []).map((w) => [String(w.id), w]));
    const base = baseWords
      .filter((w) => !deleted.has(String(w.id)))
      .map((w) => (updatedMap.has(String(w.id)) ? { ...w, ...updatedMap.get(String(w.id)) } : w));
    const customs = (overrides.custom_words || []).filter((w) => !deleted.has(String(w.id)));
    return [...customs, ...base];
  }, [baseWords, overrides]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedWords
      .filter((w) => {
        if (levelFilter !== 'ALL' && String(w.cefrLevel || w.level_code || '').toUpperCase() !== levelFilter) {
          return false;
        }
        if (!q) return true;
        return (
          String(w.word || '').toLowerCase().includes(q) ||
          String(w.meaningVi || w.meaning_vi || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [mergedWords, levelFilter, search]);

  const syncOverrides = async (nextOv) => {
    setSaving(true);
    try {
      await apiClient.post('/api/admin/cefr/overrides', nextOv);
      setOverrides(nextOv);
      toast.success('Đã đồng bộ từ vựng CEFR tới Web & Mobile!');
    } catch {
      toast.error('Không lưu được thay đổi CEFR.');
    }
    setSaving(false);
  };

  const openModal = (w = null) => {
    if (w) {
      setForm({
        id: w.id,
        word: w.word || '',
        phonetic_us: w.phonetic_us || w.ipa || '',
        level_code: w.level_code || w.cefrLevel || levelFilter,
        lesson_number: Number(w.lesson_number || 1),
        part_of_speech: w.partOfSpeech || w.part_of_speech || 'Từ vựng',
        meaning_vi: w.meaningVi || w.meaning_vi || '',
        example_en: w.exampleEn || w.example_en || '',
        example_vi: w.exampleVi || w.example_vi || '',
      });
    } else {
      setForm({
        id: null,
        word: '',
        phonetic_us: '',
        level_code: levelFilter === 'ALL' ? 'A1' : levelFilter,
        lesson_number: 1,
        part_of_speech: 'Danh từ',
        meaning_vi: '',
        example_en: '',
        example_vi: '',
      });
    }
    setModalOpen(true);
  };

  const saveWord = async () => {
    if (!form.word.trim() || !form.meaning_vi.trim()) {
      toast.warning('Nhập Từ và Nghĩa tiếng Việt.');
      return;
    }
    const nextOv = {
      custom_words: [...(overrides.custom_words || [])],
      updated_words: [...(overrides.updated_words || [])],
      deleted_ids: [...(overrides.deleted_ids || [])],
    };
    if (form.id) {
      const customIdx = nextOv.custom_words.findIndex((w) => String(w.id) === String(form.id));
      if (customIdx >= 0) {
        nextOv.custom_words[customIdx] = { ...form };
      } else {
        const updIdx = nextOv.updated_words.findIndex((w) => String(w.id) === String(form.id));
        if (updIdx >= 0) nextOv.updated_words[updIdx] = { ...form };
        else nextOv.updated_words.push({ ...form });
      }
    } else {
      nextOv.custom_words.unshift({ ...form, id: `cefr_custom_${Date.now()}` });
    }
    await syncOverrides(nextOv);
    setModalOpen(false);
  };

  const deleteWord = (w) => {
    Alert.alert('Xóa từ CEFR?', `Ẩn/xóa từ "${w.word}" khỏi lộ trình CEFR?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          const nextOv = {
            ...overrides,
            deleted_ids: Array.from(new Set([...(overrides.deleted_ids || []), String(w.id)])),
          };
          await syncOverrides(nextOv);
        },
      },
    ]);
  };

  return (
    <AdminShell
      title="Từ vựng CEFR (A1–C2)"
      subtitle={`${mergedWords.length.toLocaleString('vi-VN')} từ • Bổ sung: ${(overrides.custom_words || []).length}`}
      activeScreen="AdminCefr"
      navigation={navigation}
      rightAction={
        <TouchableOpacity onPress={() => openModal(null)} style={[styles.topBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
            <TouchableOpacity
              key={lvl}
              onPress={() => setLevelFilter(lvl)}
              style={[
                styles.chip,
                {
                  backgroundColor: levelFilter === lvl ? colors.accent : colors.bgCard,
                  borderColor: levelFilter === lvl ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: levelFilter === lvl ? '#FFFFFF' : colors.textPrimary }}>
                {lvl === 'ALL' ? 'Tất cả' : lvl}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13.5, color: colors.textPrimary }}
          />
        </View>

        {filtered.map((w, idx) => (
          <View key={w.id || idx} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '900', color: colors.textPrimary }}>
                {w.word} <Text style={{ fontSize: 11.5, color: colors.goldLight }}>[{w.level_code || w.cefrLevel}]</Text>
              </Text>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.accentLight }}>{w.meaningVi || w.meaning_vi}</Text>
              {w.exampleEn || w.example_en ? (
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic' }}>
                  "{w.exampleEn || w.example_en}"
                </Text>
              ) : null}
            </View>
            <View style={{ gap: 6 }}>
              <TouchableOpacity onPress={() => openModal(w)} style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                <Ionicons name="pencil" size={14} color={colors.info} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteWord(w)} style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                <Ionicons name="trash" size={14} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <BaseModal visible={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Sửa Từ CEFR' : 'Thêm Từ CEFR Mới'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Từ tiếng Anh *</Text>
        <TextInput value={form.word} onChangeText={(v) => setForm((f) => ({ ...f, word: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Cấp độ (A1-C2)</Text>
            <TextInput value={form.level_code} onChangeText={(v) => setForm((f) => ({ ...f, level_code: v.toUpperCase() }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Bài số</Text>
            <TextInput value={String(form.lesson_number)} keyboardType="numeric" onChangeText={(v) => setForm((f) => ({ ...f, lesson_number: Number(v) || 1 }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
        </View>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nghĩa tiếng Việt *</Text>
        <TextInput value={form.meaning_vi} onChangeText={(v) => setForm((f) => ({ ...f, meaning_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Ví dụ tiếng Anh</Text>
        <TextInput value={form.example_en} onChangeText={(v) => setForm((f) => ({ ...f, example_en: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Dịch ví dụ tiếng Việt</Text>
        <TextInput value={form.example_vi} onChangeText={(v) => setForm((f) => ({ ...f, example_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={saveWord} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu & Đồng bộ CEFR'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, height: 42 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
