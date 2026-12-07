import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function BasePagination({ currentPage = 1, lastPage = 1, onPageChange }) {
  const { colors } = useTheme();
  if (Number(lastPage) <= 1) return null;

  const page = Number(currentPage || 1);
  const total = Number(lastPage || 1);

  const pages = [];
  const start = Math.max(1, page - 1);
  const end = Math.min(total, page + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <View style={styles.row}>
      <TouchableOpacity
        disabled={page <= 1}
        onPress={() => onPageChange?.(page - 1)}
        style={[
          styles.btn,
          {
            backgroundColor: colors.bgSurface,
            borderColor: colors.border,
            opacity: page <= 1 ? 0.45 : 1,
          },
        ]}
      >
        <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
      </TouchableOpacity>

      {start > 1 ? (
        <TouchableOpacity
          onPress={() => onPageChange?.(1)}
          style={[styles.btn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Text style={[styles.pageText, { color: colors.textSecondary }]}>1</Text>
        </TouchableOpacity>
      ) : null}

      {pages.map((p) => {
        const active = p === page;
        return (
          <TouchableOpacity
            key={p}
            onPress={() => onPageChange?.(p)}
            style={[
              styles.btn,
              {
                backgroundColor: active ? colors.accent : colors.bgSurface,
                borderColor: active ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={[styles.pageText, { color: active ? '#FFFFFF' : colors.textPrimary }]}>{p}</Text>
          </TouchableOpacity>
        );
      })}

      {end < total ? (
        <TouchableOpacity
          onPress={() => onPageChange?.(total)}
          style={[styles.btn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Text style={[styles.pageText, { color: colors.textSecondary }]}>{total}</Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        disabled={page >= total}
        onPress={() => onPageChange?.(page + 1)}
        style={[
          styles.btn,
          {
            backgroundColor: colors.bgSurface,
            borderColor: colors.border,
            opacity: page >= total ? 0.45 : 1,
          },
        ]}
      >
        <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  btn: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
