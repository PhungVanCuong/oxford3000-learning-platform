import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import AdminDrawer from './AdminDrawer';

export default function AdminShell({
  title = 'Tổng quan Dashboard',
  subtitle = 'Hệ thống Quản trị OxVocab',
  activeScreen = 'AdminDashboard',
  navigation,
  rightAction = null,
  children,
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { isAdmin, isStaff } = useAuth();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!isAdmin && !isStaff) {
    return (
      <View style={[styles.deniedWrap, { backgroundColor: colors.bgMain }]}>
        <Ionicons name="lock-closed" size={42} color={colors.danger} />
        <Text style={[styles.deniedTitle, { color: colors.textPrimary }]}>Không có quyền Quản trị</Text>
        <Text style={[styles.deniedSub, { color: colors.textSecondary }]}>
          Vui lòng đăng nhập tài khoản Admin hoặc Nhân sự được phân quyền.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('MainTabs')}
          style={[styles.backHomeBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.backHomeText}>Quay về Cổng Học Viên</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.bgMain }]}>
      {/* Sticky Admin Header chuẩn AdminLayout.vue */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 8),
            backgroundColor: colors.bgHeader,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          style={[styles.menuBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="menu" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Image
              source={require('../assets/branding/favicon-transparent.png')}
              style={styles.miniLogo}
            />
            <Text style={[styles.titleText, { color: colors.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
          {subtitle ? (
            <Text style={[styles.subText, { color: colors.textMuted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.rightRow}>
          {rightAction}
          <TouchableOpacity
            onPress={toggleTheme}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={17} color={colors.goldLight} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs')}
            style={[styles.studentBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
          >
            <Ionicons name="school-outline" size={14} color={colors.accentLight} />
            <Text style={[styles.studentBtnText, { color: colors.accentLight }]}>Học viên</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>{children}</View>

      <AdminDrawer
        visible={drawerOpen}
        activeScreen={activeScreen}
        onClose={() => setDrawerOpen(false)}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniLogo: { width: 20, height: 20, borderRadius: 5 },
  titleText: { fontSize: 15, fontWeight: '900', flex: 1 },
  subText: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
  },
  studentBtnText: { fontSize: 11.5, fontWeight: '800' },
  body: { flex: 1 },
  deniedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  deniedTitle: { fontSize: 18, fontWeight: '900' },
  deniedSub: { fontSize: 13.5, textAlign: 'center' },
  backHomeBtn: { marginTop: 8, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12 },
  backHomeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
});
