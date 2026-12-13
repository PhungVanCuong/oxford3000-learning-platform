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
  onOpenMenu,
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
          <Image
            source={require('../assets/branding/logo-header-transparent.png')}
            style={styles.brandLogoWide}
            resizeMode="contain"
          />
        )}
      </View>

      <View style={styles.right}>
        <TouchableOpacity
          onPress={toggleTheme}
          hitSlop={6}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={16} color={colors.goldLight} />
        </TouchableOpacity>

        <NotificationBell
          onNavigateHistory={onOpenHistory}
          onNavigateAction={onOpenNotificationAction}
        />

        <AuthHeaderWidget onPressProfile={onOpenProfile} onPressLogin={onOpenLogin} />

        {onOpenMenu ? (
          <TouchableOpacity
            onPress={onOpenMenu}
            hitSlop={6}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="menu" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingBottom: 8,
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
    gap: 8,
    minWidth: 0,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoWide: {
    width: 108,
    height: 30,
  },
  pageTitle: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
