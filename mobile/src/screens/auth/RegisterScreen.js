import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import GoogleLoginButton from '../../components/GoogleLoginButton';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const { register, isLoading } = useAuth();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.warning('Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.');
      return;
    }
    if (password !== confirmPass) {
      toast.warning('Mật khẩu xác nhận không khớp.');
      return;
    }
    const res = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      password_confirmation: confirmPass,
    });
    if (res.success) {
      toast.success('Đăng ký tài khoản OxVocab thành công!');
      navigation.popToTop();
    } else {
      toast.error(res.message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: colors.bgMain, paddingTop: Math.max(insets.top, 12) }]}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.textPrimary }]}>Tạo tài khoản mới</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Bắt đầu hành trình chinh phục 3000+ từ vựng Oxford
        </Text>

        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Họ và tên</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nguyễn Văn A"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@example.com"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu (ít nhất 6 ký tự)</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Nhập lại mật khẩu</Text>
          <TextInput
            value={confirmPass}
            onChangeText={setConfirmPass}
            secureTextEntry
            placeholder="••••••"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <TouchableOpacity
            onPress={handleRegister}
            disabled={isLoading}
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryText}>Đăng ký & Bắt đầu học</Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerLabel, { color: colors.textMuted }]}>HOẶC</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <GoogleLoginButton onSuccess={() => navigation.popToTop()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  scrollContent: { padding: 18, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 4 },
  subtitle: { fontSize: 13.5, marginBottom: 16 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18 },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  primaryBtn: {
    marginTop: 18,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  dividerLine: { flex: 1, height: 1 },
  dividerLabel: { fontSize: 11, fontWeight: '800' },
});
