import React, { useMemo } from 'react';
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

export const ADMIN_MODULES = [
  {
    screen: 'AdminDashboard',
    route: '/admin',
    label: 'Tổng quan Dashboard',
    icon: 'speedometer',
    color: '#10b981',
    check: (a) => a.canViewReports || a.isAdmin,
  },
  {
    screen: 'AdminCurriculum',
    route: '/admin/curriculum',
    label: 'Lộ trình (25 Chủ đề)',
    icon: 'map',
    color: '#14b8a6',
    check: (a) => a.canManageCurriculum || a.isAdmin,
  },
  {
    screen: 'AdminUsersRoles',
    route: '/admin/users',
    label: 'Quản lý Học viên',
    icon: 'people',
    color: '#3b82f6',
    check: (a) => a.canViewStudents || a.canManageUsers || a.isAdmin,
  },
  {
    screen: 'AdminRolesPermissions',
    route: '/admin/roles',
    label: 'Phân quyền chức vụ',
    icon: 'shield-checkmark',
    color: '#8b5cf6',
    check: (a) => a.canManageRoles || a.isAdmin,
  },
  {
    screen: 'AdminVocabularies',
    route: '/admin/vocabularies',
    label: 'Kho 3000 từ vựng & AI',
    icon: 'book',
    color: '#06b6d4',
    check: (a) => a.canManageVocab || a.isAdmin,
  },
  {
    screen: 'AdminCefr',
    route: '/admin/cefr',
    label: 'Từ vựng CEFR',
    icon: 'ribbon',
    color: '#22c55e',
    check: (a) => a.canManageVocab || a.isAdmin,
  },
  {
    screen: 'AdminGrammars',
    route: '/admin/grammars',
    label: '12 Thì Ngữ pháp',
    icon: 'journal',
    color: '#ef4444',
    check: (a) => a.canManageCurriculum || a.isAdmin,
  },
  {
    screen: 'AdminPhrasalVerbs',
    route: '/admin/phrasal-verbs',
    label: 'Cụm từ & Phrasal Verbs',
    icon: 'git-branch',
    color: '#ec4899',
    check: (a) => a.canManagePhrases || a.isAdmin,
  },
  {
    screen: 'AdminArena',
    route: '/admin/arena',
    label: 'Quản lý Đấu trường',
    icon: 'trophy',
    color: '#f59e0b',
    check: (a) => a.canManageArena || a.isAdmin,
  },
  {
    screen: 'AdminMediaPractice',
    route: '/admin/media-practice',
    label: 'Bài Nghe & Luyện Viết',
    icon: 'headset',
    color: '#0ea5e9',
    check: (a) => a.canManageCurriculum || a.canManageVocab || a.isAdmin,
  },
  {
    screen: 'AdminSystemSettings',
    route: '/admin/settings',
    label: 'Cấu hình Hệ thống',
    icon: 'options',
    color: '#14b8a6',
    check: (a) => a.canManageRoles || a.canManageUsers || a.isAdmin,
  },
];

export default function AdminDrawer({ visible, activeScreen, onClose, navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const auth = useAuth();
  const insets = useSafeAreaInsets();

  const visibleModules = useMemo(
    () => ADMIN_MODULES.filter((m) => m.check(auth)),
    [auth]
  );

  const navigateAdmin = (screen) => {
    onClose?.();
    if (screen !== activeScreen) {
      navigation.navigate(screen);
    }
  };

  const handleExitToStudent = () => {
    onClose?.();
    navigation.navigate('MainTabs');
  };

  const handleLogout = async () => {
    onClose?.();
    await auth.logout();
    navigation.navigate('MainTabs');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: colors.bgHeader,
              borderRightColor: colors.border,
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          {/* Drawer Brand Header giống AdminLayout.vue */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.brandRow}>
              <Image
                source={require('../assets/branding/favicon-transparent.png')}
                style={styles.brandLogo}
              />
              <View>
                <Text style={[styles.brandName, { color: colors.accentLight }]}>OXVOCAB™</Text>
                <Text style={[styles.brandSub, { color: colors.textMuted }]}>HỆ THỐNG QUẢN TRỊ VIÊN</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
            >
              <Ionicons name="close" size={14} color={colors.danger} />
              <Text style={[styles.closeBtnText, { color: colors.danger }]}>Thụt lại</Text>
            </TouchableOpacity>
          </View>

          {/* Status Indicator */}
          <View style={[styles.statusBar, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
            <View style={styles.statusLeft}>
              <View style={[styles.statusDot, { backgroundColor: '#10b981' }]} />
              <Text style={[styles.statusText, { color: colors.accentLight }]}>Máy chủ Sẵn sàng</Text>
            </View>
            <View style={[styles.livePill, { backgroundColor: colors.accent }]}>
              <Text style={styles.livePillText}>Hoạt động</Text>
            </View>
          </View>

          {/* Scrollable 11 Admin Modules */}
          <ScrollView style={styles.menuScroll} contentContainerStyle={styles.menuContent} showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              ĐIỀU HÀNH DỮ LIỆU ({visibleModules.length})
            </Text>

            {visibleModules.map((mod) => {
              const active = activeScreen === mod.screen;
              return (
                <TouchableOpacity
                  key={mod.screen}
                  onPress={() => navigateAdmin(mod.screen)}
                  style={[
                    styles.menuItem,
                    {
                      backgroundColor: active ? colors.accentSoft : 'transparent',
                      borderColor: active ? colors.accent : 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${mod.color}22` }]}>
                    <Ionicons name={mod.icon} size={17} color={mod.color} />
                  </View>
                  <Text
                    style={[
                      styles.menuLabel,
                      { color: active ? colors.accentLight : colors.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {mod.label}
                  </Text>
                  {active ? <Ionicons name="chevron-forward" size={15} color={colors.accentLight} /> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Bottom Footer Section */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              onPress={handleExitToStudent}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 9,
                paddingVertical: 9,
                paddingHorizontal: 10,
                borderRadius: 12,
                borderWidth: 1,
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
                marginBottom: 4,
              }}
            >
              <Ionicons name="school" size={18} color={colors.accentLight} />
              <Text style={[styles.footerText, { color: colors.accentLight, fontWeight: '900', flex: 1 }]}>
                Về Cổng Học Viên (User)
              </Text>
              <Ionicons name="chevron-forward" size={15} color={colors.accentLight} />
            </TouchableOpacity>

            <TouchableOpacity onPress={toggleTheme} style={styles.footerBtn}>
              <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color={colors.goldLight} />
              <Text style={[styles.footerText, { color: colors.textSecondary }]}>
                Giao diện: {isDark ? 'Chuyển sang Sáng' : 'Chuyển sang Tối'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleLogout} style={styles.footerBtn}>
              <Ionicons name="power" size={18} color={colors.danger} />
              <Text style={[styles.footerText, { color: colors.danger, fontWeight: '800' }]}>
                Đăng xuất Quản trị
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <Pressable style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.58)' },
  backdrop: { flex: 1 },
  drawer: {
    width: '82%',
    maxWidth: 320,
    height: '100%',
    borderRightWidth: 1,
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
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandLogo: { width: 34, height: 34, borderRadius: 10 },
  brandName: { fontSize: 15, fontWeight: '900' },
  brandSub: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.4 },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  closeBtnText: { fontSize: 11, fontWeight: '800' },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '800' },
  livePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  livePillText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  menuScroll: { flex: 1 },
  menuContent: { gap: 5, paddingBottom: 12 },
  sectionTitle: { fontSize: 10.5, fontWeight: '900', letterSpacing: 0.6, marginBottom: 4 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconBox: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 13.5, fontWeight: '800' },
  footer: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 6,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  footerText: { fontSize: 13, fontWeight: '700' },
});
