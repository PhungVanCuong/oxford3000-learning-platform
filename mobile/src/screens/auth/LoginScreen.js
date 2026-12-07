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
import ServerConfigModal from '../../components/ServerConfigModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';
import { getApiBaseUrl } from '../../config/api';

export default function LoginScreen({ navigation }) {
  const { colors } = useTheme();
  const { login, isLoading } = useAuth();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      toast.warning('Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return;
    }
    const res = await login({ email: email.trim(), password });
    if (res.success) {
      toast.success(`Chào mừng ${res.user?.name || 'bạn'} quay trở lại!`);
      navigation.goBack();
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
          style={[styles.topBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setConfigOpen(true)}
          style={[styles.topBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="settings-outline" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={[styles.badge, { color: colors.goldLight }]}>OXVOCAB ACCOUNT</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Đăng nhập tài khoản</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Đồng bộ XP, Thẻ 3D, Lịch sử học & Đấu trường trực tiếp cùng phiên bản Web
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email đăng nhập</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@example.com"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu</Text>
          <View style={styles.passWrap}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholder="Nhập mật khẩu..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.passInput,
                { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary },
              ]}
            />
            <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={styles.eyeBtn}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgotLink}>
            <Text style={[styles.linkText, { color: colors.accentLight }]}>Quên mật khẩu?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogin}
            disabled={isLoading}
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryText}>Đăng nhập ngay</Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerLabel, { color: colors.textMuted }]}>HOẶC</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <GoogleLoginButton onSuccess={() => navigation.goBack()} />

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.registerLink}>
            <Text style={[styles.footerNote, { color: colors.textSecondary }]}>
              Chưa có tài khoản? <Text style={{ color: colors.accentLight, fontWeight: '800' }}>Đăng ký ngay</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.serverHint, { color: colors.textMuted }]}>
          Server kết nối hiện tại: {getApiBaseUrl()}
        </Text>
      </ScrollView>

      <ServerConfigModal visible={configOpen} onClose={() => setConfigOpen(false)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  topBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  hero: {
    marginBottom: 18,
    gap: 4,
  },
  badge: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
  },
  passWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  passInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingRight: 44,
    paddingVertical: 12,
    fontSize: 14.5,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 10,
    marginBottom: 14,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerLabel: { fontSize: 11, fontWeight: '800' },
  registerLink: {
    marginTop: 16,
    alignItems: 'center',
  },
  footerNote: {
    fontSize: 13.5,
  },
  serverHint: {
    textAlign: 'center',
    fontSize: 11.5,
    marginTop: 16,
  },
});
