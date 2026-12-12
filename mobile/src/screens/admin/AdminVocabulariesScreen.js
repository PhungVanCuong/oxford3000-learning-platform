import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function AdminVocabulariesScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [cefrFilter, setCefrFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    topic_id: 1,
    word: '',
    phonetic_us: '',
    part_of_speech: 'noun',
    meaning_vi: '',
    example_en: '',
    example_vi: '',
    cefr_level: 'B1',
  });

  const loadVocabs = async (targetPage = 1) => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/admin/vocabularies', {
        params: {
          page: targetPage,
          per_page: 25,
          search: search.trim() || undefined,
          cefr_level: cefrFilter !== 'all' ? cefrFilter : undefined,
        },
      });
      const list = res.data?.data?.items || [];
      const pg = res.data?.data?.pagination || {};
      setItems(Array.isArray(list) ? list : []);
      setPage(Number(pg.current_page || pg.page || targetPage));
      setLastPage(Number(pg.last_page || pg.total_pages || 1));
      setTotal(Number(pg.total || list.length));
    } catch {
      toast.error('Không tải được Kho 3000 từ vựng.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadVocabs(1);
  }, [cefrFilter]);

  const openModal = (v = null) => {
    if (v) {
      setForm({
        id: v.id,
        topic_id: v.topic_id || 1,
        word: v.word || '',
        phonetic_us: v.phonetic_us || '',
        part_of_speech: v.part_of_speech || 'noun',
        meaning_vi: v.meaning_vi || '',
        example_en: v.example_en || '',
        example_vi: v.example_vi || '',
        cefr_level: v.cefr_level || 'B1',
      });
    } else {
      setForm({
        id: null,
        topic_id: 1,
        word: '',
        phonetic_us: '',
        part_of_speech: 'noun',
        meaning_vi: '',
        example_en: '',
        example_vi: '',
        cefr_level: cefrFilter !== 'all' ? cefrFilter : 'B1',
      });
    }
    setModalOpen(true);
  };

  const generateWithAi = async () => {
    if (!form.word.trim()) {
      toast.warning('Nhập từ tiếng Anh trước khi gọi AI.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await apiClient.post('/api/ai/generate-examples', {
        word: form.word.trim(),
        meaning_vi: form.meaning_vi.trim(),
        part_of_speech: form.part_of_speech.trim(),
      });
      const d = res.data?.data || {};
      setForm((f) => ({
        ...f,
        phonetic_us: d.phonetic_us || d.ipa || f.phonetic_us,
        meaning_vi: d.meaning_vi || f.meaning_vi,
        example_en: d.example_en || d.example || f.example_en,
        example_vi: d.example_vi || f.example_vi,
      }));
      toast.success('AI đã tự điền IPA & câu ví dụ song ngữ!');
    } catch {
      toast.error('Không gọi được AI tạo ví dụ.');
    }
    setAiLoading(false);
  };

  const saveVocab = async () => {
    if (!form.word.trim() || !form.meaning_vi.trim()) {
      toast.warning('Nhập đầy đủ Từ và Nghĩa tiếng Việt.');
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await apiClient.put(`/api/admin/vocabularies/${form.id}`, form);
        toast.success('Đã cập nhật từ vựng!');
      } else {
        await apiClient.post('/api/admin/vocabularies', form);
        toast.success('Đã thêm từ vựng mới!');
      }
      setModalOpen(false);
      loadVocabs(page);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu từ vựng.');
    }
    setSaving(false);
  };

  const deleteVocab = (v) => {
    Alert.alert('Xóa từ vựng?', `Xóa vĩnh viễn "${v.word}" khỏi kho?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/vocabularies/${v.id}`);
            toast.info('Đã xóa từ vựng.');
            loadVocabs(page);
          } catch {
            toast.error('Không thể xóa từ vựng.');
          }
        },
      },
    ]);
  };

  return (
    <AdminShell
      title="Kho 3000 Từ & AI"
      subtitle={`${total.toLocaleString('vi-VN')} từ trong cơ sở dữ liệu`}
      activeScreen="AdminVocabularies"
      navigation={navigation}
      rightAction={
        <TouchableOpacity onPress={() => openModal(null)} style={[styles.topBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
            <TouchableOpacity
              key={lvl}
              onPress={() => setCefrFilter(lvl)}
              style={[
                styles.lvlChip,
                {
                  backgroundColor: cefrFilter === lvl ? colors.accent : colors.bgCard,
                  borderColor: cefrFilter === lvl ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: cefrFilter === lvl ? '#FFFFFF' : colors.textPrimary }}>
                {lvl === 'all' ? 'Tất cả' : lvl}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadVocabs(1)}
            placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13.5, color: colors.textPrimary }}
          />
          <TouchableOpacity onPress={() => loadVocabs(1)} style={[styles.searchBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>Tìm</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {items.map((v) => (
          <View key={v.id} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary }}>{v.word}</Text>
                {v.phonetic_us ? <Text style={{ fontSize: 12, color: colors.accentLight }}>{v.phonetic_us}</Text> : null}
                {v.cefr_level ? (
                  <View style={[styles.cefrPill, { backgroundColor: colors.infoSoft }]}>
                    <Text style={{ fontSize: 10, fontWeight: '900', color: colors.info }}>{v.cefr_level}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.accentLight }}>{v.meaning_vi}</Text>
              {v.example_en ? <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic' }}>"{v.example_en}"</Text> : null}
            </View>
            <View style={{ gap: 6 }}>
              <TouchableOpacity onPress={() => openModal(v)} style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                <Ionicons name="pencil" size={14} color={colors.info} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteVocab(v)} style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                <Ionicons name="trash" size={14} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {lastPage > 1 ? (
          <View style={styles.pager}>
            <TouchableOpacity disabled={page <= 1} onPress={() => loadVocabs(page - 1)} style={[styles.pageBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: page <= 1 ? 0.4 : 1 }]}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>← Trước</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>{page} / {lastPage}</Text>
            <TouchableOpacity disabled={page >= lastPage} onPress={() => loadVocabs(page + 1)} style={[styles.pageBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: page >= lastPage ? 0.4 : 1 }]}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>Sau →</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <BaseModal visible={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Sửa Từ vựng' : 'Thêm Từ vựng Mới'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Từ tiếng Anh *</Text>
        <TextInput value={form.word} onChangeText={(v) => setForm((f) => ({ ...f, word: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={generateWithAi} disabled={aiLoading} style={[styles.aiBtn, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
          <Ionicons name="sparkles" size={15} color={colors.goldLight} />
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.goldLight }}>
            {aiLoading ? 'AI đang tạo ví dụ...' : 'Gọi AI điền IPA & Ví dụ song ngữ'}
          </Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Phiên âm IPA</Text>
            <TextInput value={form.phonetic_us} onChangeText={(v) => setForm((f) => ({ ...f, phonetic_us: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
          <View style={{ flex: 0.7 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>CEFR</Text>
            <TextInput value={form.cefr_level} onChangeText={(v) => setForm((f) => ({ ...f, cefr_level: v.toUpperCase() }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
        </View>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nghĩa tiếng Việt *</Text>
        <TextInput value={form.meaning_vi} onChangeText={(v) => setForm((f) => ({ ...f, meaning_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Ví dụ tiếng Anh</Text>
        <TextInput value={form.example_en} onChangeText={(v) => setForm((f) => ({ ...f, example_en: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Dịch ví dụ tiếng Việt</Text>
        <TextInput value={form.example_vi} onChangeText={(v) => setForm((f) => ({ ...f, example_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={saveVocab} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Từ vựng'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  lvlChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 5,
    height: 42,
  },
  searchBtn: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 9 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  cefrPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  pageBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  aiBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 11, paddingVertical: 9, marginTop: 8 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
