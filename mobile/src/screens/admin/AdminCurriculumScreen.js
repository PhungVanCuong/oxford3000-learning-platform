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

export default function AdminCurriculumScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [terms, setTerms] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalTerms, setTotalTerms] = useState(0);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState(0);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [loadingTerms, setLoadingTerms] = useState(false);

  // Modals
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicForm, setTopicForm] = useState({ id: null, title: '', title_vi: '', description: '', color: '#00b074' });
  const [termModalOpen, setTermModalOpen] = useState(false);
  const [termForm, setTermForm] = useState({
    id: null,
    term: '',
    definition: '',
    stage_num: 1,
    part_of_speech: '',
    pattern: '',
    examples: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchTopics = async () => {
    setLoadingTopics(true);
    try {
      const res = await apiClient.get('/api/admin/curriculum/topics');
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setTopics(list);
      if (!selectedTopic && list.length > 0) {
        setSelectedTopic(list[0]);
      }
    } catch {
      toast.error('Không tải được danh sách 25 chủ đề.');
    }
    setLoadingTopics(false);
  };

  const fetchTerms = async (topicObj = selectedTopic, targetPage = 1) => {
    if (!topicObj?.id) return;
    setLoadingTerms(true);
    try {
      const params = {
        page: targetPage,
        per_page: 25,
        search: search.trim() || undefined,
        stage_num: stageFilter > 0 ? stageFilter : undefined,
      };
      const res = await apiClient.get(`/api/admin/curriculum/topics/${topicObj.id}/terms`, { params });
      const paged = res.data?.data || {};
      const list = Array.isArray(paged.data) ? paged.data : [];
      setTerms(list);
      setPage(Number(paged.current_page || targetPage));
      setLastPage(Number(paged.last_page || 1));
      setTotalTerms(Number(paged.total || list.length));
    } catch {
      setTerms([]);
    }
    setLoadingTerms(false);
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  useEffect(() => {
    if (selectedTopic?.id) {
      fetchTerms(selectedTopic, 1);
    }
  }, [selectedTopic?.id, stageFilter]);

  const openEditTopic = (t) => {
    setTopicForm({
      id: t.id,
      title: t.title || '',
      title_vi: t.title_vi || '',
      description: t.description || '',
      color: t.color || '#00b074',
    });
    setTopicModalOpen(true);
  };

  const saveTopic = async () => {
    if (!topicForm.title.trim()) return;
    setSaving(true);
    try {
      await apiClient.put(`/api/admin/curriculum/topics/${topicForm.id}`, topicForm);
      toast.success('Đã cập nhật chủ đề lộ trình.');
      setTopicModalOpen(false);
      fetchTopics();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu chủ đề.');
    }
    setSaving(false);
  };

  const openTermModal = (term = null) => {
    if (term) {
      setTermForm({
        id: term.id,
        term: term.term || '',
        definition: term.definition || '',
        stage_num: Number(term.stage_num || 1),
        part_of_speech: term.part_of_speech || '',
        pattern: term.pattern || '',
        examples: term.examples || '',
      });
    } else {
      setTermForm({
        id: null,
        term: '',
        definition: '',
        stage_num: stageFilter > 0 ? stageFilter : 1,
        part_of_speech: 'Cụm từ',
        pattern: '',
        examples: '',
      });
    }
    setTermModalOpen(true);
  };

  const saveTerm = async () => {
    if (!termForm.term.trim() || !termForm.definition.trim()) {
      toast.warning('Nhập đầy đủ Thuật ngữ và Nghĩa tiếng Việt.');
      return;
    }
    setSaving(true);
    try {
      if (termForm.id) {
        await apiClient.put(`/api/admin/curriculum/terms/${termForm.id}`, termForm);
        toast.success('Đã cập nhật từ vựng lộ trình!');
      } else {
        await apiClient.post('/api/admin/curriculum/terms', {
          ...termForm,
          topic_id: selectedTopic.id,
        });
        toast.success('Đã thêm từ vựng mới vào lộ trình!');
      }
      setTermModalOpen(false);
      fetchTerms(selectedTopic, page);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không lưu được từ vựng.');
    }
    setSaving(false);
  };

  const confirmDeleteTerm = (term) => {
    Alert.alert('Xóa từ vựng lộ trình?', `Xóa "${term.term}" khỏi chủ đề hiện tại?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/curriculum/terms/${term.id}`);
            toast.info('Đã xóa từ vựng.');
            fetchTerms(selectedTopic, page);
          } catch {
            toast.error('Không xóa được từ này.');
          }
        },
      },
    ]);
  };

  return (
    <AdminShell
      title="Lộ trình (25 Chủ đề)"
      subtitle={`${topics.length} chủ đề • ${totalTerms} thuật ngữ`}
      activeScreen="AdminCurriculum"
      navigation={navigation}
      rightAction={
        selectedTopic ? (
          <TouchableOpacity
            onPress={() => openTermModal(null)}
            style={[styles.addTopBtn, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        ) : null
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {loadingTopics ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {/* Chọn 1 trong 25 Chủ đề */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hStrip}>
          {topics.map((t) => {
            const active = selectedTopic?.id === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setSelectedTopic(t)}
                onLongPress={() => openEditTopic(t)}
                style={[
                  styles.topicChip,
                  {
                    backgroundColor: active ? colors.accent : colors.bgCard,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                  #{t.order_num} {t.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedTopic ? (
          <View style={[styles.topicSummary, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary }}>
                {selectedTopic.title} {selectedTopic.title_vi ? `• ${selectedTopic.title_vi}` : ''}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {selectedTopic.terms_count || totalTerms} thuật ngữ • {selectedTopic.total_stages || 10} giai đoạn
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => openEditTopic(selectedTopic)}
              style={[styles.editChip, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            >
              <Ionicons name="create-outline" size={15} color={colors.info} />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.info }}>Sửa chủ đề</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Lọc Giai đoạn 1..10 & Tìm kiếm */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hStrip}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setStageFilter(st)}
              style={[
                styles.stageChip,
                {
                  backgroundColor: stageFilter === st ? colors.gold : colors.bgSurface,
                  borderColor: stageFilter === st ? colors.gold : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: stageFilter === st ? '#151e1d' : colors.textSecondary }}>
                {st === 0 ? 'Tất cả chặng' : `Chặng ${st}`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => fetchTerms(selectedTopic, 1)}
            placeholder="Tìm thuật ngữ hoặc nghĩa tiếng Việt..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13, color: colors.textPrimary }}
          />
          <TouchableOpacity onPress={() => fetchTerms(selectedTopic, 1)} style={[styles.searchBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>Lọc</Text>
          </TouchableOpacity>
        </View>

        {loadingTerms ? (
          <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
        ) : (
          terms.map((t) => (
            <View key={t.id} style={[styles.termCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <View style={[styles.stBadge, { backgroundColor: colors.accentSoft }]}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.accentLight }}>
                      #{t.order_in_topic} • Chặng {t.stage_num}
                    </Text>
                  </View>
                  {t.part_of_speech ? (
                    <Text style={{ fontSize: 11, color: colors.textMuted }}>({t.part_of_speech})</Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 15.5, fontWeight: '900', color: colors.textPrimary }}>{t.term}</Text>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.accentLight }}>{t.definition}</Text>
                {t.pattern ? (
                  <Text style={{ fontSize: 11.5, color: colors.goldLight }}>Cấu trúc: {t.pattern}</Text>
                ) : null}
              </View>
              <View style={{ gap: 6 }}>
                <TouchableOpacity
                  onPress={() => openTermModal(t)}
                  style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
                >
                  <Ionicons name="pencil" size={14} color={colors.info} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => confirmDeleteTerm(t)}
                  style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
                >
                  <Ionicons name="trash" size={14} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Phân trang */}
        {lastPage > 1 ? (
          <View style={styles.pager}>
            <TouchableOpacity
              disabled={page <= 1}
              onPress={() => fetchTerms(selectedTopic, page - 1)}
              style={[styles.pageBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: page <= 1 ? 0.4 : 1 }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>← Trang trước</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>
              {page} / {lastPage}
            </Text>
            <TouchableOpacity
              disabled={page >= lastPage}
              onPress={() => fetchTerms(selectedTopic, page + 1)}
              style={[styles.pageBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: page >= lastPage ? 0.4 : 1 }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>Trang sau →</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      {/* Modal Sửa Chủ đề */}
      <BaseModal visible={topicModalOpen} onClose={() => setTopicModalOpen(false)} title="Cập nhật Chủ đề Lộ trình">
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tiêu đề tiếng Anh</Text>
        <TextInput
          value={topicForm.title}
          onChangeText={(v) => setTopicForm((f) => ({ ...f, title: v }))}
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tên tiếng Việt</Text>
        <TextInput
          value={topicForm.title_vi}
          onChangeText={(v) => setTopicForm((f) => ({ ...f, title_vi: v }))}
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Mô tả</Text>
        <TextInput
          value={topicForm.description}
          onChangeText={(v) => setTopicForm((f) => ({ ...f, description: v }))}
          multiline
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 70 }]}
        />
        <TouchableOpacity onPress={saveTopic} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu thay đổi Chủ đề'}</Text>
        </TouchableOpacity>
      </BaseModal>

      {/* Modal Thêm / Sửa Thuật ngữ */}
      <BaseModal
        visible={termModalOpen}
        onClose={() => setTermModalOpen(false)}
        title={termForm.id ? 'Sửa Thuật ngữ Lộ trình' : 'Thêm Thuật ngữ Mới'}
      >
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Thuật ngữ tiếng Anh *</Text>
        <TextInput
          value={termForm.term}
          onChangeText={(v) => setTermForm((f) => ({ ...f, term: v }))}
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nghĩa tiếng Việt *</Text>
        <TextInput
          value={termForm.definition}
          onChangeText={(v) => setTermForm((f) => ({ ...f, definition: v }))}
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Chặng (1-10)</Text>
            <TextInput
              value={String(termForm.stage_num)}
              keyboardType="numeric"
              onChangeText={(v) => setTermForm((f) => ({ ...f, stage_num: Math.min(10, Math.max(1, Number(v) || 1)) }))}
              style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
          <View style={{ flex: 1.4 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Loại từ</Text>
            <TextInput
              value={termForm.part_of_speech}
              onChangeText={(v) => setTermForm((f) => ({ ...f, part_of_speech: v }))}
              style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
        </View>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Mẫu câu / Cấu trúc</Text>
        <TextInput
          value={termForm.pattern}
          onChangeText={(v) => setTermForm((f) => ({ ...f, pattern: v }))}
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Câu ví dụ (ngăn cách bằng |)</Text>
        <TextInput
          value={termForm.examples}
          onChangeText={(v) => setTermForm((f) => ({ ...f, examples: v }))}
          multiline
          style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 65 }]}
        />
        <TouchableOpacity onPress={saveTerm} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu thuật ngữ'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  addTopBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  hStrip: { gap: 7, paddingVertical: 2 },
  topicChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  stageChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  topicSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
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
  termCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  stBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  pageBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
