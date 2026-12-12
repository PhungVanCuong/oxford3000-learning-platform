import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminShell from '../../components/AdminShell';
import { ADMIN_MODULES } from '../../components/AdminDrawer';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const auth = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);

  const loadStats = async () => {
    try {
      const res = await apiClient.get('/api/admin/stats');
      if (res.data?.data) setStats(res.data.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const kpis = [
    { label: 'Tổng Học viên', val: stats?.total_users ?? 0, icon: 'people', color: '#10b981' },
    { label: 'Kho 3000 Từ vựng', val: stats?.total_words ?? 0, icon: 'book', color: '#0ea5e9' },
    { label: '25 Chủ đề Lộ trình', val: stats?.total_curriculum_terms ?? 0, sub: `${stats?.total_curriculum_topics ?? 25} chủ đề`, icon: 'map', color: '#14b8a6' },
    { label: 'Ngữ pháp & Cụm từ', val: (stats?.total_grammars ?? 0) + (stats?.total_phrasal_verbs ?? 0), sub: `${stats?.total_grammars ?? 0} GP • ${stats?.total_phrasal_verbs ?? 0} PV`, icon: 'journal', color: '#f59e0b' },
    { label: 'Lượt Quiz / Thi đấu', val: stats?.total_quizzes ?? 0, icon: 'trophy', color: '#ec4899' },
    { label: 'Học hôm nay', val: stats?.today_active_users ?? 0, sub: `${stats?.today_reviews ?? 0} lượt ôn`, icon: 'flame', color: '#ef4444' },
  ];

  const subModules = ADMIN_MODULES.filter((m) => m.screen !== 'AdminDashboard' && m.check(auth));

  return (
    <AdminShell
      title="Tổng quan Dashboard"
      subtitle="Trung tâm Quản trị Toàn diện OxVocab"
      activeScreen="AdminDashboard"
      navigation={navigation}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadStats();
            }}
          />
        }
      >
        {loading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 20 }} /> : null}

        {/* KPI Cards Grid */}
        <View style={styles.kpiGrid}>
          {kpis.map((k, idx) => (
            <View key={idx} style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={styles.kpiTop}>
                <View style={[styles.kpiIcon, { backgroundColor: `${k.color}20` }]}>
                  <Ionicons name={k.icon} size={18} color={k.color} />
                </View>
                <Text style={[styles.kpiVal, { color: k.color }]}>
                  {Number(k.val || 0).toLocaleString('vi-VN')}
                </Text>
              </View>
              <Text style={[styles.kpiLabel, { color: colors.textPrimary }]}>{k.label}</Text>
              {k.sub ? <Text style={[styles.kpiSub, { color: colors.textMuted }]}>{k.sub}</Text> : null}
            </View>
          ))}
        </View>

        {/* System XP Banner */}
        <View style={[styles.xpBanner, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>
              TỔNG XP TOÀN HỆ THỐNG • MỚI 7 NGÀY: +{stats?.new_users_7d ?? 0} HỌC VIÊN
            </Text>
            <Text style={{ fontSize: 22, fontWeight: '900', color: colors.textPrimary, marginTop: 2 }}>
              {Number(stats?.total_system_xp ?? 0).toLocaleString('vi-VN')} XP • {stats?.open_arena_rooms ?? 0} phòng đang mở
            </Text>
          </View>
          <Ionicons name="pulse" size={28} color={colors.accentLight} />
        </View>

        {/* 10 Module Điều Hành Quản Trị (1-1 Parity với Web AdminLayout) */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          10 Mô-đun Điều Hành Quản Trị
        </Text>
        <View style={styles.modGrid}>
          {subModules.map((mod) => (
            <TouchableOpacity
              key={mod.screen}
              onPress={() => navigation.navigate(mod.screen)}
              style={[styles.modCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={[styles.modIcon, { backgroundColor: `${mod.color}20` }]}>
                <Ionicons name={mod.icon} size={20} color={mod.color} />
              </View>
              <Text style={[styles.modLabel, { color: colors.textPrimary }]} numberOfLines={2}>
                {mod.label}
              </Text>
              <Text style={[styles.modRoute, { color: colors.textMuted }]} numberOfLines={1}>
                {mod.route}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Hoạt động 7 ngày gần nhất */}
        {Array.isArray(stats?.daily_growth) && stats.daily_growth.length > 0 ? (
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Tăng trưởng 7 ngày qua
            </Text>
            {stats.daily_growth.map((d, idx) => (
              <View key={idx} style={[styles.rowLine, { borderBottomColor: colors.border }]}>
                <Text style={{ width: 62, fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>
                  {d.label || d.date}
                </Text>
                <Text style={{ flex: 1, fontSize: 12, color: colors.textSecondary }}>
                  {d.active_users} học viên hoạt động • +{d.new_users} mới
                </Text>
                <Text style={{ fontSize: 12.5, fontWeight: '900', color: colors.accentLight }}>
                  +{d.xp_earned} XP
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Top học viên chăm chỉ nhất */}
        {Array.isArray(stats?.top_learners) && stats.top_learners.length > 0 ? (
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Top Học viên Tiêu biểu
            </Text>
            {stats.top_learners.map((u, idx) => (
              <View key={u.id || idx} style={[styles.rowLine, { borderBottomColor: colors.border }]}>
                <Text style={{ width: 28, fontSize: 13, fontWeight: '900', color: colors.goldLight }}>
                  #{idx + 1}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                    {u.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>
                    {u.mastered_count} từ • 🔥 {u.streak_days} ngày
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.accentLight }}>
                  {Number(u.xp_points ?? 0).toLocaleString('vi-VN')} XP
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 36, gap: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  kpiCard: { width: '48.6%', borderRadius: 15, borderWidth: 1, padding: 12, gap: 4 },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kpiIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kpiVal: { fontSize: 19, fontWeight: '900' },
  kpiLabel: { fontSize: 12.5, fontWeight: '800', marginTop: 4 },
  kpiSub: { fontSize: 11 },
  xpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 15,
    padding: 13,
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', marginTop: 4 },
  modGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  modCard: { width: '48.6%', borderRadius: 15, borderWidth: 1, padding: 12, gap: 5 },
  modIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  modLabel: { fontSize: 13.5, fontWeight: '800' },
  modRoute: { fontSize: 10.5 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 6 },
  cardTitle: { fontSize: 14.5, fontWeight: '900', marginBottom: 4 },
  rowLine: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1 },
});
