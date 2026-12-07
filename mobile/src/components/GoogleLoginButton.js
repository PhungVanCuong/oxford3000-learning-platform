import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useGoogleAuth } from '../hooks/useGoogleAuth';

export default function GoogleLoginButton({ onSuccess, label = 'Tiếp tục với Google' }) {
  const { colors } = useTheme();
  const { loginWithGoogle } = useGoogleAuth();
  const [busy, setBusy] = useState(false);

  const handlePress = async () => {
    if (busy) return;
    setBusy(true);
    const res = await loginWithGoogle();
    setBusy(false);
    if (res?.success && typeof onSuccess === 'function') {
      onSuccess(res);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={busy}
      activeOpacity={0.85}
      style={[
        styles.btn,
        {
          backgroundColor: colors.isDark ? '#1e2c2a' : '#FFFFFF',
          borderColor: colors.border,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : (
        <View style={styles.googleIconWrap}>
          <Ionicons name="logo-google" size={16} color="#EA4335" />
        </View>
      )}
      <Text style={[styles.text, { color: colors.textPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  googleIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 14,
    fontWeight: '700',
  },
});
