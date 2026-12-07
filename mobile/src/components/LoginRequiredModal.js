import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BaseModal from './BaseModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function LoginRequiredModal({ onNavigateLogin, onNavigateRegister }) {
  const { showLoginModal, setShowLoginModal, loginPromptMessage } = useAuth();
  const { colors } = useTheme();

  return (
    <BaseModal
      visible={showLoginModal}
      onClose={() => setShowLoginModal(false)}
      title="Đăng nhập để đồng bộ tiến độ"
      subtitle="Học trên Mobile, Web và Admin dùng chung một tài khoản"
    >
      <View style={[styles.infoCard, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
        <Ionicons name="cloud-done-outline" size={24} color={colors.accentLight} />
        <Text style={[styles.desc, { color: colors.textPrimary }]}>
          {loginPromptMessage || 'Hãy đăng nhập để lưu XP, Streak, Thẻ 3D, Lịch sử học tập và tham gia Đấu trường trực tuyến.'}
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => {
          setShowLoginModal(false);
          onNavigateLogin?.();
        }}
        style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
        activeOpacity={0.85}
      >
        <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
        <Text style={styles.primaryText}>Đăng nhập ngay</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => {
          setShowLoginModal(false);
          onNavigateRegister?.();
        }}
        style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
        activeOpacity={0.85}
      >
        <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Chưa có tài khoản? Đăng ký miễn phí</Text>
      </TouchableOpacity>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  desc: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
