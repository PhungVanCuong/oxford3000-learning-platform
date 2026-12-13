import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const LEARNING_SWITCH_TABS = [
  { key: 'curriculum', label: 'Lộ trình', screen: 'CurriculumRoadmap' },
  { key: 'cefr', label: 'Từ vựng CEFR', screen: 'CefrVocabulary' },
  { key: 'daily', label: 'Theo ngày', screen: 'DailyStudy' },
  { key: 'grammar', label: 'Ngữ pháp', screen: 'Grammar' },
];

export default function LearningNavHeader({
  badge = 'HỌC TẬP',
  title = '',
  subtitle = '',
  progressPercent = null,
  activeSwitchTab = null, // 'curriculum' | 'cefr' | 'daily' | 'grammar'
  navigation = null,
  hideOnKeyboard = false,
  onBack,
  rightSlot = null,
}) {
  const { colors, isDark } = useTheme();
  const [kbVisible, setKbVisible] = useState(false);

  useEffect(() => {
    if (!hideOnKeyboard) return;
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvt, () => setKbVisible(true));
    const s2 = Keyboard.addListener(hideEvt, () => setKbVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, [hideOnKeyboard]);

  if (hideOnKeyboard && kbVisible) {
    return null;
  }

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

      {/* Thanh chuyển nhanh 1 chạm Lộ trình ↔ Từ vựng CEFR ↔ Theo ngày ↔ Ngữ pháp */}
      {activeSwitchTab && navigation ? (
        <View
          style={[
            styles.switchBar,
            {
              backgroundColor: isDark ? '#0b1412' : colors.bgSurface,
              borderColor: colors.border,
            },
          ]}
        >
          {LEARNING_SWITCH_TABS.map((t) => {
            const active = activeSwitchTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                activeOpacity={0.85}
                onPress={() => {
                  if (!active) navigation.navigate(t.screen);
                }}
                style={[
                  styles.switchBtn,
                  active
                    ? {
                        backgroundColor: isDark ? '#04382f' : colors.accent,
                        borderColor: colors.accent,
                      }
                    : null,
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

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
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 4,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  badgeRow: { flexDirection: 'row', marginBottom: 3 },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  title: { fontSize: 16, fontWeight: '900' },
  subtitle: { fontSize: 12, marginTop: 2, lineHeight: 17 },
  switchBar: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: {
    fontSize: 11,
    fontWeight: '800',
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  track: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 4 },
  pctText: { fontSize: 11.5, fontWeight: '800', minWidth: 32, textAlign: 'right' },
});
