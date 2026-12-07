import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function LearningNavHeader({
  badge = 'HỌC TẬP',
  title = '',
  subtitle = '',
  progressPercent = null,
  onBack,
  rightSlot = null,
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={[styles.backBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}

        <View style={{ flex: 1 }}>
          <View style={styles.badgeRow}>
            <View style={[styles.badgePill, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
              <Text style={[styles.badgeText, { color: colors.accentLight }]}>{badge}</Text>
            </View>
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightSlot}
      </View>

      {typeof progressPercent === 'number' ? (
        <View style={styles.progressWrap}>
          <View style={[styles.track, { backgroundColor: colors.bgSurface }]}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: colors.accent,
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                },
              ]}
            />
          </View>
          <Text style={[styles.pctText, { color: colors.accentLight }]}>{Math.round(progressPercent)}%</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 18,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 34,
    textAlign: 'right',
  },
});
