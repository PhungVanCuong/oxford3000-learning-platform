import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BaseModal from './BaseModal';
import { useTheme } from '../context/ThemeContext';
import { MODULE_META } from '../context/HistoryContext';
import { formatRelativeTime } from '../utils/formatters';

export default function HistoryDetailModal({ visible, item, onClose, onRetryRoute }) {
  const { colors } = useTheme();
  if (!item) return null;

  const mod = MODULE_META[item.activity_type] || { label: item.category || 'Học tập', color: colors.accent };
  const questions = Array.isArray(item.questions) ? item.questions : [];
  const meta = item.meta || {};

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      title={item.title || 'Chi tiết lịch sử học tập'}
      subtitle={`${mod.label} • ${formatRelativeTime(item.created_at || item.date)}`}
    >
      <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.summaryGrid, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.accentLight }]}>{item.accuracy_percent ?? 0}%</Text>
            <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Chính xác</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.textPrimary }]}>
              {item.score ?? 0}/{item.total_items ?? 1}
            </Text>
            <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Điểm số</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.goldLight }]}>+{item.xp_earned ?? 0}</Text>
            <Text style={[styles.statLbl, { color: colors.textSecondary }]}>XP nhận</Text>
          </View>
        </View>

        {item.status_note ? (
          <View style={[styles.noteBox, { backgroundColor: colors.bgSurfaceAlt, borderColor: colors.border }]}>
            <Text style={[styles.noteText, { color: colors.textPrimary }]}>{item.status_note}</Text>
          </View>
        ) : null}

        {meta.sentence || meta.feedback ? (
          <View style={[styles.noteBox, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.info }]}>Bài viết & Đánh giá</Text>
            {meta.sentence ? <Text style={[styles.metaTxt, { color: colors.textPrimary }]}>"{meta.sentence}"</Text> : null}
            {meta.feedback ? <Text style={[styles.metaSub, { color: colors.textSecondary }]}>{meta.feedback}</Text> : null}
          </View>
        ) : null}

        {questions.length > 0 ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Chi tiết từng câu ({questions.length} câu)
            </Text>
            {questions.map((q, idx) => (
              <View
                key={idx}
                style={[
                  styles.qItem,
                  {
                    backgroundColor: q.is_correct ? colors.accentSoft : colors.dangerSoft,
                    borderColor: q.is_correct ? colors.accentBorder : colors.dangerBorder,
                  },
                ]}
              >
                <Text style={[styles.qTitle, { color: colors.textPrimary }]}>
                  {idx + 1}. {q.question || q.word || 'Câu hỏi'}
                </Text>
                <Text style={{ fontSize: 12.5, color: q.is_correct ? colors.accentLight : colors.danger, fontWeight: '700' }}>
                  Bạn chọn: {q.user_answer || '(Bỏ trống)'}
                </Text>
                {!q.is_correct && q.correct_answer ? (
                  <Text style={{ fontSize: 12.5, color: colors.accentLight, fontWeight: '700' }}>
                    Đáp án đúng: {q.correct_answer}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {onRetryRoute ? (
          <TouchableOpacity
            onPress={() => {
              onClose?.();
              onRetryRoute(item);
            }}
            style={[styles.retryBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.retryText}>Học / Luyện lại bài này →</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  summaryGrid: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '900',
  },
  statLbl: {
    fontSize: 11.5,
    marginTop: 2,
  },
  noteBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  noteText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  metaTxt: {
    fontSize: 13.5,
    fontStyle: 'italic',
  },
  metaSub: {
    fontSize: 12.5,
    marginTop: 4,
  },
  qItem: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 3,
  },
  qTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  retryBtn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
