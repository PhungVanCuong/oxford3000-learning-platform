import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import BasePagination from '../../components/BasePagination';
import HistoryDetailModal from '../../components/HistoryDetailModal';
import { MODULE_META, useHistory } from '../../context/HistoryContext';
import { useTheme } from '../../context/ThemeContext';
import { formatRelativeTime } from '../../utils/formatters';

const TYPE_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'flashcard', label: 'Thẻ 3D' },
  { key: 'quiz', label: 'Trắc nghiệm' },
  { key: 'listening', label: 'Nghe & Chép' },
  { key: 'writing', label: 'Luyện Viết' },
  { key: 'grammar', label: 'Ngữ pháp' },
];

export default function HistoryStudyScreen({ navigation }) {
  const { colors } = useTheme();
  const { records, summary, pagination, filters, isLoading, fetchHistory, deleteRecord, clearHistory } = useHistory();

  const [selectedItem, setSelectedItem] = useState(null);
  const [search, setSearch] = useState(filters.q || '');

  useEffect(() => {
    fetchHistory({ page: 1 });
  }, []);

  const handleFilterType = (type) => {
    fetchHistory({ type, q: search, page: 1 });
  };

  const handleClearAll = () => {
    Alert.alert('Xóa toàn bộ lịch sử?', 'Hành động này không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa sạch', style: 'destructive', onPress: () => clearHistory() },
    ]);
  };

  const navigateFromItem = (item) => {
    const type = item?.activity_type;
    if (type === 'listening') navigation.navigate('Dictation');
    else if (type === 'writing') navigation.navigate('WritingPractice');
    else if (type === 'grammar') navigation.navigate('Grammar');
    else if (type === 'curriculum') navigation.navigate('CurriculumRoadmap');
    else navigation.navigate('DailyStudy');
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => fetchHistory({ page: 1 })} />}
    >
      <LearningNavHeader
        badge="LỊCH SỬ HỌC TẬP"
        title="Nhật ký Luyện tập & Bài kiểm tra"
        subtitle="Theo dõi chi tiết mọi phiên học giữa Mobile và Web"
        onBack={() => navigation.goBack()}
        rightSlot={
          records.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearAll}
              style={[styles.clearBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
            </TouchableOpacity>
          ) : null
        }
      />

      {/* Thống kê tóm tắt */}
      <View style={styles.summaryRow}>
        {[
          { label: 'Tổng lượt', val: summary.total_attempts ?? records.length, color: colors.textPrimary },
          { label: 'Đạt chuẩn', val: summary.passed_attempts ?? 0, color: colors.accentLight },
          { label: 'Điểm TB', val: `${summary.average_score ?? 0}%`, color: colors.goldLight },
        ].map((s, idx) => (
          <View key={idx} style={[styles.sumCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.sumVal, { color: s.color }]}>{s.val}</Text>
            <Text style={[styles.sumLbl, { color: colors.textSecondary }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Tìm kiếm */}
      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={17} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => fetchHistory({ q: search, page: 1 })}
          placeholder="Tìm theo tên bài học hoặc chủ đề..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }]}
        />
        <TouchableOpacity
          onPress={() => fetchHistory({ q: search, page: 1 })}
          style={[styles.findBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>Lọc</Text>
        </TouchableOpacity>
      </View>

      {/* Bộ lọc loại bài */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterStrip}>
        {TYPE_FILTERS.map((f) => {
          const active = filters.type === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => handleFilterType(f.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? colors.accent : colors.bgCard,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {isLoading && records.length === 0 ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 24 }} />
      ) : records.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.emptyTxt, { color: colors.textSecondary }]}>
            Chưa có bản ghi lịch sử phù hợp. Hãy hoàn thành một bài Quiz, Thẻ 3D, Nghe viết hoặc Viết câu nhé!
          </Text>
        </View>
      ) : (
        records.map((item) => {
          const mod = MODULE_META[item.activity_type] || { short: item.category, color: colors.accent };
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setSelectedItem(item)}
              style={[styles.recordCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.recTop}>
                  <View style={[styles.modBadge, { backgroundColor: `${mod.color}20` }]}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: mod.color }}>{mod.short}</Text>
                  </View>
                  <Text style={[styles.timeTxt, { color: colors.textMuted }]}>
                    {formatRelativeTime(item.created_at || item.date)}
                  </Text>
                </View>
                <Text style={[styles.recTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.recNote, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.status_note}
                </Text>
              </View>

              <View style={styles.recRight}>
                <Text style={[styles.pctTxt, { color: item.accuracy_percent >= 80 ? colors.accentLight : colors.goldLight }]}>
                  {item.accuracy_percent}%
                </Text>
                <TouchableOpacity onPress={() => deleteRecord(item.id)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      <BasePagination
        currentPage={pagination.current_page}
        lastPage={pagination.last_page}
        onPageChange={(p) => fetchHistory({ page: p })}
      />

      <HistoryDetailModal
        visible={Boolean(selectedItem)}
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onRetryRoute={navigateFromItem}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  clearBtn: { padding: 9, borderRadius: 11, borderWidth: 1 },
  summaryRow: { flexDirection: 'row', gap: 9 },
  sumCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12, alignItems: 'center' },
  sumVal: { fontSize: 18, fontWeight: '900' },
  sumLbl: { fontSize: 11.5, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
  },
  input: { flex: 1, fontSize: 13.5, paddingVertical: 6 },
  findBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10 },
  filterStrip: { gap: 8, paddingVertical: 2 },
  filterPill: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  emptyBox: { borderRadius: 18, borderWidth: 1, padding: 24 },
  emptyTxt: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  recTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  modBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  timeTxt: { fontSize: 11 },
  recTitle: { fontSize: 14.5, fontWeight: '800' },
  recNote: { fontSize: 12, marginTop: 2 },
  recRight: { alignItems: 'flex-end', gap: 8 },
  pctTxt: { fontSize: 15, fontWeight: '900' },
});
