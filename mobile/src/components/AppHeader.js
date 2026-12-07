import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';
import AuthHeaderWidget from './AuthHeaderWidget';

export default function AppHeader({
  title = '',
  showBack = false,
  onBack,
  onOpenProfile,
  onOpenLogin,
  onOpenHistory,
  onOpenNotificationAction,
  onOpenServerConfig,
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 8),
          backgroundColor: colors.bgHeader,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity
            onPress={onBack}
            hitSlop={8}
            style={[styles.backBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}

        {title ? (
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
        ) : (
          <View style={styles.brandRow}>
            <Image source={require('../../assets/icon.png')} style={styles.brandLogo} />
            <View>
              <Text style={[styles.brandName, { color: colors.textPrimary }]}>OXVOCAB</Text>
              <Text style={[styles.brandTag, { color: colors.accentLight }]}>3000+ Oxford</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.right}>
        <TouchableOpacity
          onPress={toggleTheme}
          hitSlop={6}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={17} color={colors.goldLight} />
        </TouchableOpacity>

        {onOpenServerConfig ? (
          <TouchableOpacity
            onPress={onOpenServerConfig}
            hitSlop={6}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="settings-outline" size={17} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}

        <NotificationBell
          onNavigateHistory={onOpenHistory}
          onNavigateAction={onOpenNotificationAction}
        />

        <AuthHeaderWidget onPressProfile={onOpenProfile} onPressLogin={onOpenLogin} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogo: {
    width: 32,
    height: 32,
    borderRadius: 10,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  brandTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  pageTitle: {
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
