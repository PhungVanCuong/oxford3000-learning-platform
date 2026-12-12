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
import { getLocalDictationLessons } from '../../data/cefrLoader';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function AdminMediaPracticeScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [tab, setTab] = useState('dictation'); // 'dictation' | 'writing'
  const [dictations, setDictations] = useState([]);
  const [writings, setWritings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [dModalOpen, setDModalOpen] = useState(false);
  const [dForm, setDForm] = useState({ id: '', title: '', categoryId: 'short-stories', level: '1', firstSentence: '', firstMeaning: '' });

  const [wModalOpen, setWModalOpen] = useState(false);
  const [wForm, setWForm] = useState({ id: '', title: '', category: 'Từ vựng nền tảng', level: 'B1', mode: 'sentence', promptVi: '', sampleEn: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dRes, wRes] = await Promise.all([
        apiClient.get('/api/dictation/lessons').catch(() => null),
        apiClient.get('/api/writing/lessons').catch(() => null),
      ]);
      const dList = dRes?.data?.data?.lessons || dRes?.data?.data || getLocalDictationLessons();
      setDictations(Array.isArray(dList) ? dList : []);
      const wList = wRes?.data?.data?.lessons || wRes?.data?.data || [];
      setWritings(Array.isArray(wList) ? wList : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateModal = () => {
    if (tab === 'dictation') {
      setDForm({ id: '', title: '', categoryId: 'short-stories', level: '1', firstSentence: '', firstMeaning: '' });
      setDModalOpen(true);
    } else {
      setWForm({ id: '', title: '', category: 'Từ vựng nền tảng', level: 'B1', mode: 'sentence', promptVi: '', sampleEn: '' });
      setWModalOpen(true);
    }
  };

  const saveDictation = async () => {
    if (!dForm.title.trim() || !dForm.firstSentence.trim()) {
      toast.warning('Nhập Tiêu đề và Nội dung câu nghe.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/api/admin/dictation/lessons', {
        id: dForm.id || undefined,
        title: dForm.title.trim(),
        categoryId: dForm.categoryId,
        categoryName: 'Bài Nghe Admin',
        level: Number(dForm.level || 1),
        challenges: [{ id: 1, content: dForm.firstSentence.trim(), vietnamese: dForm.firstMeaning.trim(), audioSrc: '' }],
      });
      toast.success('Đã lưu bài Nghe chép chính tả!');
      setDModalOpen(false);
      loadAll();
    } catch {
      toast.error('Không lưu được bài nghe.');
    }
    setSaving(false);
  };

  const saveWriting = async () => {
    if (!wForm.title.trim() || !wForm.sampleEn.trim()) {
      toast.warning('Nhập Tiêu đề và Câu mẫu tiếng Anh.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/api/admin/writing/lessons', {
        id: wForm.id || undefined,
        title: wForm.title.trim(),
        mode: wForm.mode,
        category: wForm.category.trim(),
        level: wForm.level.trim(),
        description: wForm.promptVi.trim(),
        items: [{ id: 1, prompt_vi: wForm.promptVi.trim(), sample_en: wForm.sampleEn.trim(), word: wForm.title.trim() }],
      });
      toast.success('Đã lưu bài Luyện viết!');
      setWModalOpen(false);
      loadAll();
    } catch {
      toast.error('Không lưu được bài viết.');
    }
    setSaving(false);
  };

  const deleteLesson = (type, item) => {
    Alert.alert('Xóa bài học?', `Xóa "${item.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/${type}/lessons/${item.id}`);
            toast.info('Đã xóa bài học.');
            loadAll();
          } catch {
            toast.error('Không xóa được bài học này.');
          }
        },
      },
    ]);
  };

  return (
    <AdminShell
      title="Bài Nghe & Luyện Viết"
      subtitle={`${dictations.length} bài nghe • ${writings.length} bài viết`}
      activeScreen="AdminMediaPractice"
      navigation={navigation}
      rightAction={
        <TouchableOpacity onPress={openCreateModal} style={[styles.topBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {[
            { key: 'dictation', label: `Nghe chép (${dictations.length})` },
            { key: 'writing', label: `Luyện viết (${writings.length})` },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, { backgroundColor: tab === t.key ? colors.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: tab === t.key ? '#FFFFFF' : colors.textSecondary }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {(tab === 'dictation' ? dictations : writings).map((item, idx) => (
          <View key={item.id || idx} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary }}>{item.title}</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                {item.categoryName || item.category || 'Chung'} • Cấp độ {item.level} • {item.totalChallenges ?? item.total_items ?? item.challenges?.length ?? 0} mục
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => deleteLesson(tab, item)}
              style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
            >
              <Ionicons name="trash" size={15} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <BaseModal visible={dModalOpen} onClose={() => setDModalOpen(false)} title="Thêm Bài Nghe Chép Mới">
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tiêu đề bài nghe *</Text>
        <TextInput value={dForm.title} onChangeText={(v) => setDForm((f) => ({ ...f, title: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Câu nghe tiếng Anh mẫu *</Text>
        <TextInput value={dForm.firstSentence} multiline onChangeText={(v) => setDForm((f) => ({ ...f, firstSentence: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 70 }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nghĩa tiếng Việt</Text>
        <TextInput value={dForm.firstMeaning} onChangeText={(v) => setDForm((f) => ({ ...f, firstMeaning: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={saveDictation} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Bài Nghe'}</Text>
        </TouchableOpacity>
      </BaseModal>

      <BaseModal visible={wModalOpen} onClose={() => setWModalOpen(false)} title="Thêm Bài Luyện Viết Mới">
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tiêu đề bài viết *</Text>
        <TextInput value={wForm.title} onChangeText={(v) => setWForm((f) => ({ ...f, title: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Đề bài tiếng Việt</Text>
        <TextInput value={wForm.promptVi} onChangeText={(v) => setWForm((f) => ({ ...f, promptVi: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Câu mẫu tiếng Anh chuẩn *</Text>
        <TextInput value={wForm.sampleEn} multiline onChangeText={(v) => setWForm((f) => ({ ...f, sampleEn: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 70 }]} />
        <TouchableOpacity onPress={saveWriting} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Bài Viết'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', borderRadius: 13, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
