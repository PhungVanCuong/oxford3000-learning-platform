import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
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
  onOpenAdmin,
  onOpenMenu,
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { isAdmin, isStaff } = useAuth();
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
            <Image
              source={require('../assets/branding/logo-header-transparent.png')}
              style={styles.brandLogoWide}
              resizeMode="contain"
            />
          </View>
        )}
      </View>

      <View style={styles.right}>
        {(isAdmin || isStaff) && onOpenAdmin ? (
          <TouchableOpacity
            onPress={onOpenAdmin}
            hitSlop={6}
            style={[styles.adminPill, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
          >
            <Ionicons name="shield-checkmark" size={15} color={colors.danger} />
            <Text style={[styles.adminPillText, { color: colors.danger }]}>Admin</Text>
          </TouchableOpacity>
        ) : null}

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

        {onOpenMenu ? (
          <TouchableOpacity
            onPress={onOpenMenu}
            hitSlop={6}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="menu" size={19} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingBottom: 9,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogoWide: {
    width: 118,
    height: 34,
  },
  pageTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
  },
  adminPillText: {
    fontSize: 11,
    fontWeight: '900',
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
