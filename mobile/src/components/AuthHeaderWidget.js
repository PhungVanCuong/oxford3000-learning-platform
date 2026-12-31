import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function AuthHeaderWidget({ onPressProfile, onPressLogin }) {
  const { user, isAuthenticated } = useAuth();
  const { colors } = useTheme();

  if (!isAuthenticated) {
    return (
      <TouchableOpacity
        onPress={onPressLogin}
        activeOpacity={0.85}
        style={[styles.loginBtn, { backgroundColor: colors.accent }]}
      >
        <Ionicons name="log-in-outline" size={15} color="#FFFFFF" />
        <Text style={styles.loginText}>Đăng nhập</Text>
      </TouchableOpacity>
    );
  }

  const avatarUri = resolveMediaUrl(user?.avatar_url || user?.avatar);
  const xp = Number(user?.xp_points || 0);
  const initials = String(user?.name || 'O')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <View style={styles.row}>
      <TouchableOpacity
        onPress={onPressProfile}
        activeOpacity={0.85}
        style={[styles.xpBadge, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
      >
        <Ionicons name="flash" size={13} color={colors.goldLight} />
        <Text style={[styles.xpText, { color: colors.goldLight }]}>{xp.toLocaleString('vi-VN')} XP</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onPressProfile}
        activeOpacity={0.85}
        style={[styles.avatarWrap, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
      >
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
        ) : (
          <Text style={[styles.initials, { color: colors.accentLight }]}>{initials}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  xpText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  avatarWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: 32,
    height: 32,
  },
  initials: {
    fontSize: 13,
    fontWeight: '900',
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  loginText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
