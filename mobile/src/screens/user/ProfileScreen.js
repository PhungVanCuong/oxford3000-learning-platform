import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ServerConfigModal from '../../components/ServerConfigModal';
import apiClient from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useAudio } from '../../context/AudioContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';
import { getApiBaseUrl } from '../../config/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export default function ProfileScreen({ navigation }) {
  const { user, stats, isAuthenticated, isAdmin, isStaff, updateProfile, logout, fetchMe } = useAuth();
  const { colors, isDark, toggleTheme, setTheme } = useTheme();
  const { settings, updateAudioSettings } = useAudio();
  const { speakWord, speakVietnamese } = useSpeech();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
  }, [user]);

  const handleSaveProfile = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    setSaving(true);
    const res = await updateProfile({
      name: name.trim(),
      phone: phone.trim() || null,
      bio: bio.trim() || null,
      theme_preference: isDark ? 'dark' : 'light',
    });
    setSaving(false);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleToggleTheme = async (val) => {
    const nextTheme = val ? 'dark' : 'light';
    await setTheme(nextTheme);
    if (isAuthenticated) {
      updateProfile({ theme_preference: nextTheme });
    }
  };

  const handleResetProgress = () => {
    Alert.alert(
      'Đặt lại tiến độ học tập?',
      'Thao tác này sẽ đưa các chỉ số học tập trên tài khoản về ban đầu.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.post('/api/auth/reset-progress');
              await fetchMe();
              toast.info('Đã đặt lại tiến độ học tập.');
            } catch {
              toast.error('Không thể đặt lại tiến độ lúc này.');
            }
          },
        },
      ]
    );
  };

  const avatarUri = resolveMediaUrl(user?.avatar_url || user?.avatar);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      {/* Thẻ thông tin tài khoản */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.userRow}>
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.avatarLetter, { color: colors.accentLight }]}>
                {String(user?.name || 'G').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {isAuthenticated ? user?.name : 'Khách vãng lai (Guest)'}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {isAuthenticated ? user?.email : 'Đăng nhập để đồng bộ tiến độ với bản Web'}
            </Text>
            <View style={styles.pillsRow}>
              <View style={[styles.pill, { backgroundColor: colors.goldSoft }]}>
                <Text style={[styles.pillText, { color: colors.goldLight }]}>
                  {Number(user?.xp_points || 0).toLocaleString('vi-VN')} XP
                </Text>
              </View>
              <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.pillText, { color: colors.accentLight }]}>
                  Streak {user?.streak_days || 1} ngày
                </Text>
              </View>
              {stats?.mastered_words !== undefined ? (
                <View style={[styles.pill, { backgroundColor: colors.infoSoft }]}>
                  <Text style={[styles.pillText, { color: colors.info }]}>
                    {stats.mastered_words} từ đã thuộc
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {!isAuthenticated ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            style={[styles.primaryBtn, { backgroundColor: colors.accent, marginTop: 10 }]}
          >
            <Text style={styles.primaryText}>Đăng nhập / Đăng ký tài khoản</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Cài đặt nhanh Giao diện & Server LAN */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Cài đặt hệ thống & Giao diện</Text>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>Giao diện Emerald Dark</Text>
            <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
              Bật để dùng nền tối bảo vệ mắt, tắt để dùng giao diện sáng
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={handleToggleTheme}
            trackColor={{ false: colors.bgSurface, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        <TouchableOpacity
          onPress={() => setConfigOpen(true)}
          style={[styles.serverRow, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="server-outline" size={20} color={colors.info} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>Cấu hình Server API LAN / Tunnel</Text>
            <Text style={[styles.settingSub, { color: colors.info }]} numberOfLines={1}>
              {getApiBaseUrl()}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {isAdmin || isStaff ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('AdminDashboard')}
            style={[styles.serverRow, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
          >
            <Ionicons name="shield-checkmark" size={20} color={colors.goldLight} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingTitle, { color: colors.goldLight }]}>Mở Bảng điều khiển Admin</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Quản lý người dùng, phòng Đấu trường & phát thông báo
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.goldLight} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Cài đặt Giọng đọc & Âm thanh */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Cài đặt Giọng đọc TTS & Âm thanh</Text>
        <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
          Tốc độ đọc hiện tại: {Number(settings.speechRate || 0.92).toFixed(2)}x
        </Text>

        <View style={styles.rateRow}>
          {[0.75, 0.92, 1.0, 1.15].map((r) => {
            const active = Math.abs(Number(settings.speechRate) - r) < 0.04;
            return (
              <TouchableOpacity
                key={r}
                onPress={() => updateAudioSettings({ speechRate: r })}
                style={[
                  styles.ratePill,
                  {
                    backgroundColor: active ? colors.accent : colors.bgSurface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                  {r}x
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.voiceTestRow}>
          <TouchableOpacity
            onPress={() => speakWord('Welcome to Oxford Vocabulary Platform!', 'en-US')}
            style={[styles.voiceBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
          >
            <Ionicons name="volume-high" size={15} color={colors.info} />
            <Text style={[styles.voiceText, { color: colors.info }]}>Thử giọng Mỹ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => speakWord('Good morning, keep practising every day.', 'en-GB')}
            style={[styles.voiceBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="volume-high" size={15} color={colors.textPrimary} />
            <Text style={[styles.voiceText, { color: colors.textPrimary }]}>Thử giọng Anh</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => speakVietnamese('Xin chào, hãy duy trì thói quen học mỗi ngày nhé!')}
            style={[styles.voiceBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
          >
            <Ionicons name="volume-high" size={15} color={colors.accentLight} />
            <Text style={[styles.voiceText, { color: colors.accentLight }]}>Thử tiếng Việt</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Chỉnh sửa thông tin cá nhân */}
      {isAuthenticated ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Chỉnh sửa hồ sơ</Text>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Họ và tên</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Số điện thoại</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Giới thiệu bản thân</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 70 }]}
          />

          <TouchableOpacity
            onPress={handleSaveProfile}
            disabled={saving}
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
          >
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Lưu hồ sơ</Text>}
          </TouchableOpacity>

          <View style={styles.dangerActions}>
            <TouchableOpacity
              onPress={handleResetProgress}
              style={[styles.secDangerBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
            >
              <Text style={[styles.secDangerText, { color: colors.goldLight }]}>Đặt lại tiến độ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={logout}
              style={[styles.secDangerBtn, { borderColor: colors.dangerBorder, backgroundColor: colors.dangerSoft }]}
            >
              <Text style={[styles.secDangerText, { color: colors.danger }]}>Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Liên kết nhanh */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.navigate('ActivityStats')}
          style={[styles.linkItem, { borderBottomColor: colors.border }]}
        >
          <Ionicons name="bar-chart-outline" size={19} color={colors.accentLight} />
          <Text style={[styles.linkLabel, { color: colors.textPrimary }]}>Thống kê học tập & Heatmap 365 ngày</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('HistoryStudy')}
          style={[styles.linkItem, { borderBottomColor: colors.border }]}
        >
          <Ionicons name="time-outline" size={19} color={colors.info} />
          <Text style={[styles.linkLabel, { color: colors.textPrimary }]}>Lịch sử tất cả bài học & Bài tập</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('KnowledgeTree')}
          style={[styles.linkItem, { borderBottomWidth: 0 }]}
        >
          <Ionicons name="leaf-outline" size={19} color={colors.accent} />
          <Text style={[styles.linkLabel, { color: colors.textPrimary }]}>Cây Tri Thức & Chăm sóc nhận XP</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ServerConfigModal visible={configOpen} onClose={() => setConfigOpen(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 14 },
  card: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 10 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 60, height: 60 },
  avatarLetter: { fontSize: 24, fontWeight: '900' },
  userName: { fontSize: 17, fontWeight: '900' },
  userEmail: { fontSize: 12.5, marginTop: 2 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  pill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11.5, fontWeight: '800' },
  sectionTitle: { fontSize: 15.5, fontWeight: '800' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingTitle: { fontSize: 14, fontWeight: '700' },
  settingSub: { fontSize: 12, marginTop: 2 },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  rateRow: { flexDirection: 'row', gap: 8 },
  ratePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  voiceTestRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  voiceBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  voiceText: { fontSize: 12, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  dangerActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  secDangerBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  secDangerText: { fontSize: 13, fontWeight: '800' },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  linkLabel: { flex: 1, fontSize: 13.5, fontWeight: '700' },
});
