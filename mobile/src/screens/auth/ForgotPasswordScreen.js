import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function ForgotPasswordScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSendOtp = async () => {
    if (!email.trim()) {
      toast.warning('Vui lòng nhập email đã đăng ký.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiClient.post('/api/auth/send-forgot-password-otp', { email: email.trim() });
      toast.success(res.data?.message || 'Đã gửi mã OTP đặt lại mật khẩu về Email của bạn!');
      setStep(2);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không gửi được OTP. Hãy kiểm tra lại địa chỉ email.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp.trim() || newPassword.length < 6) {
      toast.warning('Vui lòng nhập mã OTP và mật khẩu mới từ 6 ký tự.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiClient.post('/api/auth/reset-password-with-otp', {
        email: email.trim(),
        otp: otp.trim(),
        password: newPassword,
        password_confirmation: newPassword,
      });
      toast.success(res.data?.message || 'Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.');
      navigation.goBack();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Mã OTP không đúng hoặc đã hết hạn.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bgMain, paddingTop: Math.max(insets.top, 12) }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Khôi phục mật khẩu</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Nhận mã xác thực OTP qua Email để đặt lại mật khẩu tài khoản OxVocab
        </Text>

        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email tài khoản</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            editable={step === 1}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@example.com"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          {step === 2 ? (
            <>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Mã xác thực OTP (6 số)</Text>
              <TextInput
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                placeholder="123456"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu mới</Text>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                placeholder="Tối thiểu 6 ký tự..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />
            </>
          ) : null}

          <TouchableOpacity
            onPress={step === 1 ? handleSendOtp : handleResetPassword}
            disabled={busy}
            style={[styles.btn, { backgroundColor: colors.accent }]}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnText}>{step === 1 ? 'Gửi mã OTP qua Email' : 'Xác nhận đổi mật khẩu'}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { paddingHorizontal: 16, paddingBottom: 6 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 18 },
  title: { fontSize: 23, fontWeight: '900', marginBottom: 4 },
  sub: { fontSize: 13.5, marginBottom: 16, lineHeight: 20 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18 },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  btn: {
    marginTop: 18,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
