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

export default function AdminPhrasalVerbsScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [phrases, setPhrases] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    id: null,
    phrase: '',
    type: 'phrasal_verb',
    meaning_vi: '',
    example_en: '',
    example_vi: '',
    cefr_level: 'B1',
  });

  const loadPhrases = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/phrasal-verbs');
      const list = res.data?.data?.items || [];
      setPhrases(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Không tải được danh sách Cụm từ.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPhrases();
  }, []);

  const openModal = (p = null) => {
    if (p) {
      setForm({
        id: p.id,
        phrase: p.phrase || '',
        type: p.type || 'phrasal_verb',
        meaning_vi: p.meaning_vi || '',
        example_en: p.example_en || '',
        example_vi: p.example_vi || '',
        cefr_level: p.cefr_level || 'B1',
      });
    } else {
      setForm({ id: null, phrase: '', type: 'phrasal_verb', meaning_vi: '', example_en: '', example_vi: '', cefr_level: 'B1' });
    }
    setModalOpen(true);
  };

  const savePhrase = async () => {
    if (!form.phrase.trim() || !form.meaning_vi.trim()) {
      toast.warning('Nhập đầy đủ Cụm từ và Nghĩa tiếng Việt.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        phrase: form.phrase.trim(),
        type: form.type,
        meaning_vi: form.meaning_vi.trim(),
        component_words_json: form.phrase.trim().toLowerCase().split(/\s+/),
        example_en: form.example_en.trim(),
        example_vi: form.example_vi.trim(),
        cefr_level: form.cefr_level || 'B1',
      };
      if (form.id) {
        await apiClient.put(`/api/phrasal-verbs/${form.id}`, payload);
        toast.success('Đã cập nhật cụm từ!');
      } else {
        await apiClient.post('/api/phrasal-verbs', payload);
        toast.success('Đã thêm cụm từ mới!');
      }
      setModalOpen(false);
      loadPhrases();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu cụm từ.');
    }
    setSaving(false);
  };

  const deletePhrase = (p) => {
    Alert.alert('Xóa cụm từ?', `Xóa "${p.phrase}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/phrasal-verbs/${p.id}`);
            toast.info('Đã xóa cụm từ.');
            loadPhrases();
          } catch {
            toast.error('Không xóa được cụm từ.');
          }
        },
      },
    ]);
  };

  const filtered = phrases
    .filter((p) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return String(p.phrase || '').toLowerCase().includes(q) || String(p.meaning_vi || '').toLowerCase().includes(q);
    })
    .slice(0, 60);

  return (
    <AdminShell
      title="Cụm từ & Phrasal Verbs"
      subtitle={`${phrases.length} cụm động từ`}
      activeScreen="AdminPhrasalVerbs"
      navigation={navigation}
      rightAction={
        <TouchableOpacity onPress={() => openModal(null)} style={[styles.topBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm cụm từ hoặc nghĩa tiếng Việt..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13.5, color: colors.textPrimary }}
          />
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {filtered.map((p) => (
          <View key={p.id} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '900', color: colors.textPrimary }}>
                {p.phrase} <Text style={{ fontSize: 11, color: colors.goldLight }}>({p.cefr_level || 'B1'})</Text>
              </Text>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.accentLight }}>{p.meaning_vi}</Text>
              {p.example_en ? <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic' }}>"{p.example_en}"</Text> : null}
            </View>
            <View style={{ gap: 6 }}>
              <TouchableOpacity onPress={() => openModal(p)} style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                <Ionicons name="pencil" size={14} color={colors.info} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deletePhrase(p)} style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                <Ionicons name="trash" size={14} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <BaseModal visible={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Sửa Cụm từ' : 'Thêm Cụm từ Mới'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Cụm từ tiếng Anh *</Text>
        <TextInput value={form.phrase} onChangeText={(v) => setForm((f) => ({ ...f, phrase: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nghĩa tiếng Việt *</Text>
        <TextInput value={form.meaning_vi} onChangeText={(v) => setForm((f) => ({ ...f, meaning_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Ví dụ tiếng Anh</Text>
        <TextInput value={form.example_en} onChangeText={(v) => setForm((f) => ({ ...f, example_en: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Dịch ví dụ tiếng Việt</Text>
        <TextInput value={form.example_vi} onChangeText={(v) => setForm((f) => ({ ...f, example_vi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={savePhrase} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Cụm từ'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, height: 42 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
