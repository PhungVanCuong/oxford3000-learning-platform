import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { NAV_CATALOG } from '../constants/navCatalog';

export const ROUTE_TO_MOBILE_SCREEN = {
  '/': 'HomeTab',
  '/curriculum': 'CurriculumRoadmap',
  '/phrasal-verbs': 'PhrasalVerbs',
  '/dictation': 'Dictation',
  '/daily': 'DailyStudy',
  '/arena': 'Arena',
  '/grammar': 'Grammar',
  '/writing': 'WritingPractice',
  '/cefr': 'CefrVocabulary',
  '/cefr-vocabulary': 'CefrVocabulary',
  '/vocabulary-notebook': 'VocabularyNotebook',
  '/review': 'ReviewSpacedRepetition',
  '/history': 'HistoryStudy',
  '/dictionary': 'Dictionary',
  '/ipa': 'Ipa',
  '/tree': 'KnowledgeTree',
  '/knowledge-tree': 'KnowledgeTree',
  '/stats': 'ActivityStats',
  '/activity-stats': 'ActivityStats',
  '/tips': 'Tips',
  '/topics': 'TopicRoadmap',
  '/roadmap': 'TopicRoadmap',
  '/profile': 'Profile',
  '/admin': 'AdminDashboard',
};

const NAV_ICON_META = {
  curriculum: { icon: 'map', color: '#10b981' },
  phrasal_verbs: { icon: 'git-branch', color: '#06b6d4' },
  dictation: { icon: 'headset', color: '#14b8a6' },
  daily: { icon: 'calendar', color: '#3b82f6' },
  arena: { icon: 'trophy', color: '#f59e0b', badge: 'LIVE' },
  grammar: { icon: 'book', color: '#6366f1' },
  writing: { icon: 'pencil', color: '#8b5cf6' },
  cefr: { icon: 'ribbon', color: '#10b981', badge: 'A1–C2' },
  vocabulary_notebook: { icon: 'bookmarks', color: '#14b8a6' },
  review: { icon: 'time', color: '#f59e0b' },
  history: { icon: 'journal', color: '#0ea5e9' },
  dictionary: { icon: 'search', color: '#ef4444' },
  ipa: { icon: 'mic', color: '#a855f7' },
  tree: { icon: 'leaf', color: '#22c55e' },
  stats: { icon: 'bar-chart', color: '#3b82f6' },
  tips: { icon: 'bulb', color: '#eab308' },
};

export default function MobileMenuDrawer({
  visible,
  onClose,
  onNavigate,
  onOpenServerConfig,
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, userRole, isAuthenticated, isAdmin, isStaff, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const go = (screenName, params) => {
    onClose?.();
    onNavigate?.(screenName, params);
  };

  const handleLogout = async () => {
    onClose?.();
    await logout();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: colors.bgHeader,
              borderLeftColor: colors.border,
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          {/* Header giống hệt UserLayout.vue Drawer */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.brandGroup}>
              <Image
                source={require('../assets/branding/favicon-transparent.png')}
                style={styles.brandIcon}
              />
              <View>
                <Text style={[styles.brandTitle, { color: colors.accentLight }]}>OXVOCAB™</Text>
                <Text style={[styles.brandSub, { color: colors.textMuted }]}>Menu Học Tập Di Động</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closePill, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
            >
              <Ionicons name="close" size={14} color={colors.danger} />
              <Text style={[styles.closePillText, { color: colors.danger }]}>Thụt lại</Text>
            </TouchableOpacity>
          </View>

          {/* Profile card hoặc Guest CTA */}
          {isAuthenticated ? (
            <View style={[styles.profileCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={styles.profileTop}>
                <View style={[styles.avatarCircle, { backgroundColor: colors.accent }]}>
                  <Text style={styles.avatarLetter}>
                    {String(user?.name || 'U').trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {user?.name || 'Học viên'}
                  </Text>
                  <Text style={[styles.userEmail, { color: colors.textMuted }]} numberOfLines={1}>
                    {user?.email || ''}
                  </Text>
                </View>
              </View>
              <View style={[styles.profileBadges, { borderTopColor: colors.border }]}>
                <View style={[styles.miniPill, { backgroundColor: colors.goldSoft }]}>
                  <Text style={[styles.miniPillText, { color: colors.goldLight }]}>
                    ⚡ {Number(user?.xp_points ?? 0).toLocaleString('vi-VN')} XP
                  </Text>
                </View>
                <View style={[styles.miniPill, { backgroundColor: colors.dangerSoft }]}>
                  <Text style={[styles.miniPillText, { color: colors.danger }]}>
                    🔥 {Number(user?.streak_days ?? 0)} ngày
                  </Text>
                </View>
                <View style={[styles.miniPill, { backgroundColor: colors.accentSoft }]}>
                  <Text style={[styles.miniPillText, { color: colors.accentLight }]}>
                    {isAdmin ? 'Admin' : isStaff ? 'Staff' : 'Học viên'}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.guestRow}>
              <TouchableOpacity
                onPress={() => go('Login')}
                style={[styles.guestBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Text style={[styles.guestBtnText, { color: colors.textPrimary }]}>Đăng nhập</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => go('Register')}
                style={[styles.guestBtn, { backgroundColor: colors.accent, borderColor: colors.accent }]}
              >
                <Text style={[styles.guestBtnText, { color: '#FFFFFF' }]}>Bắt đầu ngay</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Thẻ chuyển nhanh sang Cổng Quản trị viên (Admin) nổi bật ngay đầu Drawer */}
          {isAdmin || isStaff ? (
            <TouchableOpacity
              onPress={() => go('AdminDashboard')}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 10,
                borderRadius: 13,
                borderWidth: 1.2,
                backgroundColor: colors.dangerSoft,
                borderColor: colors.dangerBorder,
                marginBottom: 10,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: colors.danger,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.danger }}>
                  Chuyển sang Quản trị viên (Admin)
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 1 }}>
                  11 mô-đun điều hành • Vai trò: {String(userRole || 'admin').toUpperCase()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.danger} />
            </TouchableOpacity>
          ) : null}

          {/* Danh sách toàn bộ học phần (cuộn độc lập) */}
          <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>
              TẤT CẢ MỤC HỌC TẬP ({NAV_CATALOG.length + 1})
            </Text>

            {NAV_CATALOG.map((item) => {
              const meta = NAV_ICON_META[item.id] || { icon: 'apps', color: colors.accentLight };
              const targetScreen = ROUTE_TO_MOBILE_SCREEN[item.to] || 'HomeTab';
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => go(targetScreen)}
                  style={[styles.navRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                >
                  <View style={[styles.navIconBox, { backgroundColor: `${meta.color}22` }]}>
                    <Ionicons name={meta.icon} size={18} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.navLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <Text style={[styles.navDesc, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.desc}
                    </Text>
                  </View>
                  {meta.badge ? (
                    <View style={[styles.badgeChip, { backgroundColor: colors.goldSoft }]}>
                      <Text style={[styles.badgeChipText, { color: colors.goldLight }]}>{meta.badge}</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  )}
                </TouchableOpacity>
              );
            })}

            {/* Mục 25 Chủ đề Từ vựng Oxford */}
            <TouchableOpacity
              onPress={() => go('TopicRoadmap')}
              style={[styles.navRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={[styles.navIconBox, { backgroundColor: 'rgba(16,185,129,0.18)' }]}>
                <Ionicons name="compass" size={18} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.navLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                  Chủ đề Oxford (25 Topics)
                </Text>
                <Text style={[styles.navDesc, { color: colors.textMuted }]} numberOfLines={1}>
                  3000 từ vựng chia theo 25 chủ đề cốt lõi
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <Text style={[styles.sectionHeading, { color: colors.textMuted, marginTop: 10 }]}>
              CÀI ĐẶT & TÀI KHOẢN
            </Text>

            <TouchableOpacity
              onPress={() => go('Profile')}
              style={[styles.simpleRow, { borderColor: colors.border }]}
            >
              <Ionicons name="person-circle-outline" size={20} color={colors.info} />
              <Text style={[styles.simpleRowText, { color: colors.textPrimary }]}>
                Hồ sơ & Cài đặt Giọng đọc
              </Text>
            </TouchableOpacity>

            {isAdmin || isStaff ? (
              <TouchableOpacity
                onPress={() => go('AdminDashboard')}
                style={[styles.simpleRow, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
              >
                <Ionicons name="shield-checkmark" size={20} color={colors.danger} />
                <Text style={[styles.simpleRowText, { color: colors.danger, fontWeight: '900' }]}>
                  Trang Quản trị Admin (11 Mô-đun)
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={toggleTheme}
              style={[styles.simpleRow, { borderColor: colors.border }]}
            >
              <Ionicons name={isDark ? 'sunny' : 'moon'} size={19} color={colors.goldLight} />
              <Text style={[styles.simpleRowText, { color: colors.textPrimary, flex: 1 }]}>
                Giao diện: {isDark ? 'Đang dùng Tối' : 'Đang dùng Sáng'}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.accentLight }}>Đổi</Text>
            </TouchableOpacity>

            {onOpenServerConfig ? (
              <TouchableOpacity
                onPress={() => {
                  onClose?.();
                  onOpenServerConfig();
                }}
                style={[styles.simpleRow, { borderColor: colors.border }]}
              >
                <Ionicons name="server-outline" size={19} color={colors.textSecondary} />
                <Text style={[styles.simpleRowText, { color: colors.textPrimary }]}>
                  Cấu hình IP Backend LAN
                </Text>
              </TouchableOpacity>
            ) : null}

            {isAuthenticated ? (
              <TouchableOpacity
                onPress={handleLogout}
                style={[styles.simpleRow, { borderColor: colors.dangerBorder }]}
              >
                <Ionicons name="log-out-outline" size={20} color={colors.danger} />
                <Text style={[styles.simpleRowText, { color: colors.danger, fontWeight: '800' }]}>
                  Đăng xuất tài khoản
                </Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.58)' },
  backdrop: { flex: 1 },
  drawer: {
    width: '84%',
    maxWidth: 340,
    height: '100%',
    borderLeftWidth: 1,
    paddingHorizontal: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    marginBottom: 10,
  },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandIcon: { width: 34, height: 34, borderRadius: 10 },
  brandTitle: { fontSize: 15, fontWeight: '900', letterSpacing: 0.4 },
  brandSub: { fontSize: 10.5, fontWeight: '600' },
  closePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  closePillText: { fontSize: 11.5, fontWeight: '800' },
  profileCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    gap: 8,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  userName: { fontSize: 14, fontWeight: '800' },
  userEmail: { fontSize: 11.5 },
  profileBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  miniPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  miniPillText: { fontSize: 11, fontWeight: '800' },
  guestRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  guestBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  guestBtnText: { fontSize: 12.5, fontWeight: '800' },
  scrollArea: { flex: 1 },
  scrollContent: { gap: 7, paddingBottom: 20 },
  sectionHeading: { fontSize: 10.5, fontWeight: '900', letterSpacing: 0.6, marginBottom: 2 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  navIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: { fontSize: 13.5, fontWeight: '800' },
  navDesc: { fontSize: 11, marginTop: 1 },
  badgeChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  badgeChipText: { fontSize: 10, fontWeight: '900' },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  simpleRowText: { fontSize: 13, fontWeight: '700' },
});
