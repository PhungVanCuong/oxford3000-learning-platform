import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const TYPE_CONFIG = {
  success: { icon: 'checkmark-circle', color: '#10b981' },
  xp: { icon: 'flash', color: '#f59e0b' },
  streak: { icon: 'flame', color: '#f97316' },
  edit: { icon: 'options', color: '#38bdf8' },
  saved: { icon: 'bookmark', color: '#10b981' },
  mastered: { icon: 'sparkles', color: '#00b074' },
  review: { icon: 'refresh-circle', color: '#f59e0b' },
  warning: { icon: 'warning', color: '#fbbf24' },
  error: { icon: 'alert-circle', color: '#f87171' },
  info: { icon: 'information-circle', color: '#38bdf8' },
};

export default function ToastItem({ toast, onDismiss, onPressAction }) {
  const { colors } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;
  const cfg = TYPE_CONFIG[toast.type] || TYPE_CONFIG.info;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 7,
      tension: 80,
    }).start();

    const timer = setTimeout(() => {
      onDismiss?.(toast.id);
    }, toast.duration || 4000);

    return () => clearTimeout(timer);
  }, [anim, onDismiss, toast.duration, toast.id]);

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: colors.bgElevated,
          borderColor: cfg.color,
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${cfg.color}22` }]}>
        <Ionicons name={cfg.icon} size={18} color={cfg.color} />
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          {toast.title ? (
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {toast.title}
            </Text>
          ) : null}
          {toast.xpAmount > 0 ? (
            <View style={[styles.xpPill, { backgroundColor: '#f59e0b' }]}>
              <Text style={styles.xpText}>+{toast.xpAmount} XP</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.message, { color: colors.textSecondary }]} numberOfLines={3}>
          {toast.message}
        </Text>
        {toast.actionUrl && onPressAction ? (
          <TouchableOpacity onPress={() => onPressAction(toast)} style={styles.actionBtn}>
            <Text style={[styles.actionText, { color: cfg.color }]}>
              {toast.actionLabel || 'Xem chi tiết'} →
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity onPress={() => onDismiss?.(toast.id)} hitSlop={10}>
        <Ionicons name="close" size={16} color={colors.textMuted} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  xpPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  xpText: {
    color: '#151e1d',
    fontSize: 10.5,
    fontWeight: '900',
  },
  message: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  actionBtn: {
    marginTop: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
