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

export default function AdminGrammarsScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [grammars, setGrammars] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    id: null,
    title: '',
    slug: '',
    level: 'Cơ bản',
    order_index: 1,
    badge_color: '#00b074',
    summary: '',
    structure: '',
    signal_words: '',
  });

  const loadGrammars = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/grammars');
      const list = res.data?.data?.grammars || res.data?.data || [];
      setGrammars(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Không tải được chuyên đề Ngữ pháp.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadGrammars();
  }, []);

  const openModal = (g = null) => {
    if (g) {
      setForm({
        id: g.id,
        title: g.title || '',
        slug: g.slug || '',
        level: g.level || 'Cơ bản',
        order_index: Number(g.order_index || 1),
        badge_color: g.badge_color || '#00b074',
        summary: g.summary || '',
        structure: g.structure || g.theory_html || '',
        signal_words: g.signal_words || g.pronunciation_notes || '',
      });
    } else {
      setForm({
        id: null,
        title: '',
        slug: '',
        level: 'Cơ bản',
        order_index: grammars.length + 1,
        badge_color: '#00b074',
        summary: '',
        structure: '',
        signal_words: '',
      });
    }
    setModalOpen(true);
  };

  const saveGrammar = async () => {
    if (!form.title.trim() || !form.slug.trim()) {
      toast.warning('Nhập đầy đủ Tiêu đề và Slug.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        theory_html: form.structure,
        pronunciation_notes: form.signal_words,
      };
      if (form.id) {
        await apiClient.put(`/api/admin/grammars/${form.id}`, payload);
        toast.success('Đã cập nhật chuyên đề Ngữ pháp!');
      } else {
        await apiClient.post('/api/admin/grammars', payload);
        toast.success('Đã tạo chuyên đề Ngữ pháp mới!');
      }
      setModalOpen(false);
      loadGrammars();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu chuyên đề.');
    }
    setSaving(false);
  };

  const deleteGrammar = (g) => {
    Alert.alert('Xóa chuyên đề?', `Xóa vĩnh viễn "${g.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/grammars/${g.id}`);
            toast.info('Đã xóa chuyên đề.');
            loadGrammars();
          } catch {
            toast.error('Không xóa được chuyên đề.');
          }
        },
      },
    ]);
  };

  const filtered = grammars.filter((g) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return String(g.title || '').toLowerCase().includes(q) || String(g.summary || '').toLowerCase().includes(q);
  });

  return (
    <AdminShell
      title="12 Thì & Ngữ pháp"
      subtitle={`${grammars.length} chuyên đề ngữ pháp`}
      activeScreen="AdminGrammars"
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
            placeholder="Tìm chuyên đề ngữ pháp..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13.5, color: colors.textPrimary }}
          />
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {filtered.map((g) => (
          <View key={g.id} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: colors.goldLight }}>
                #{g.order_index || g.id} • {g.level || 'Ngữ pháp'} • {g.questions_count ?? 0} câu quiz
              </Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary }}>{g.title}</Text>
              {g.summary ? <Text style={{ fontSize: 12.5, color: colors.textSecondary }} numberOfLines={2}>{g.summary}</Text> : null}
            </View>
            <View style={{ gap: 6 }}>
              <TouchableOpacity onPress={() => openModal(g)} style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                <Ionicons name="pencil" size={14} color={colors.info} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteGrammar(g)} style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                <Ionicons name="trash" size={14} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <BaseModal visible={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Sửa Chuyên đề Ngữ pháp' : 'Thêm Chuyên đề Ngữ pháp'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tiêu đề *</Text>
        <TextInput value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v, slug: f.id ? f.slug : v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Slug URL *</Text>
        <TextInput value={form.slug} autoCapitalize="none" onChangeText={(v) => setForm((f) => ({ ...f, slug: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tóm tắt</Text>
        <TextInput value={form.summary} onChangeText={(v) => setForm((f) => ({ ...f, summary: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Công thức / Lý thuyết</Text>
        <TextInput value={form.structure} multiline onChangeText={(v) => setForm((f) => ({ ...f, structure: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 75 }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Dấu hiệu nhận biết</Text>
        <TextInput value={form.signal_words} onChangeText={(v) => setForm((f) => ({ ...f, signal_words: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={saveGrammar} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Chuyên đề'}</Text>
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
