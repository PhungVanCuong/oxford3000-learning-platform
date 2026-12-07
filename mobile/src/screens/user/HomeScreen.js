import React, { useEffect, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { NAV_CATALOG } from '../../constants/navCatalog';

const ROUTE_TO_SCREEN = {
  '/curriculum': 'CurriculumRoadmap',
  '/cefr': 'CefrVocabulary',
  '/daily': 'DailyStudy',
  '/roadmap': 'TopicRoadmap',
  '/grammar': 'Grammar',
  '/phrasal-verbs': 'PhrasalVerbs',
  '/dictation': 'Dictation',
  '/writing': 'WritingPractice',
  '/ipa': 'Ipa',
  '/tips': 'Tips',
  '/vocabulary-notebook': 'VocabularyNotebook',
  '/review': 'ReviewSpacedRepetition',
  '/dictionary': 'Dictionary',
  '/arena': 'Arena',
  '/knowledge-tree': 'KnowledgeTree',
  '/activity-stats': 'ActivityStats',
  '/history': 'HistoryStudy',
};

const ICON_BY_ID = {
  curriculum: { name: 'map', color: '#10b981' },
  cefr: { name: 'layers', color: '#0ea5e9' },
  daily: { name: 'calendar', color: '#f59e0b' },
  roadmap: { name: 'compass', color: '#10b981' },
  grammar: { name: 'book', color: '#38bdf8' },
  phrasal: { name: 'git-branch', color: '#ec4899' },
  dictation: { name: 'headset', color: '#06b6d4' },
  writing: { name: 'pencil', color: '#8b5cf6' },
  ipa: { name: 'mic', color: '#f43f5e' },
  tips: { name: 'bulb', color: '#fbbf24' },
  notebook: { name: 'bookmarks', color: '#10b981' },
  review: { name: 'repeat', color: '#f59e0b' },
  dictionary: { name: 'search', color: '#38bdf8' },
  arena: { name: 'trophy', color: '#ef4444' },
  tree: { name: 'leaf', color: '#22c55e' },
  stats: { name: 'bar-chart', color: '#6366f1' },
  history: { name: 'time', color: '#14b8a6' },
};

export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const { user, isAuthenticated, isAdmin, isStaff } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      const [statsRes, dashRes] = await Promise.all([
        apiClient.get('/api/user/study-stats').catch(() => null),
        apiClient.get('/api/user/daily-dashboard').catch(() => null),
      ]);
      const st = statsRes?.data?.data || {};
      const dl = dashRes?.data?.data?.summary || {};
      setDashboard({
        xp_points: dl.total_xp ?? st.user?.total_xp ?? 0,
        streak_days: dl.streak_days ?? st.user?.streak_days ?? 1,
        mastered_count: dl.mastered_words ?? st.course_progress?.completed_lessons ?? 0,
      });
    } catch {}
  };

  useEffect(() => {
    loadDashboard();
  }, [isAuthenticated]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const handleQuickSearch = () => {
    const q = searchText.trim();
    navigation.navigate('Dictionary', q ? { initialQuery: q } : undefined);
  };

  const openCatalogItem = (item) => {
    const screen = ROUTE_TO_SCREEN[item.to] || 'Home';
    navigation.navigate(screen);
  };

  const streakDays = Number(user?.streak_days ?? dashboard?.streak_days ?? 1);
  const xpPoints = Number(user?.xp_points ?? dashboard?.xp_points ?? 0);
  const masteredCount = Number(dashboard?.mastered_count ?? dashboard?.stats?.mastered_words ?? 0);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* Hero Banner Emerald Dark + Gold */}
      <LinearGradient
        colors={colors.isDark ? ['#0e382b', '#151e1d'] : ['#008055', '#065f46']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTop}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={13} color="#fbbf24" />
              <Text style={styles.heroBadgeText}>OXFORD 3000+ PLATFORM</Text>
            </View>
            <Text style={styles.heroTitle}>
              {isAuthenticated ? `Chào ${user?.name || 'Học viên'}!` : 'Chinh phục 3000+ Từ vựng Oxford'}
            </Text>
            <Text style={styles.heroSubtitle}>
              Học đa giác quan với Thẻ 3D, Luyện nghe viết, Luyện nói AI & Đấu trường trực tuyến cùng Web.
            </Text>
          </View>
          <Image source={require('../../assets/hero.png')} style={styles.heroImg} resizeMode="contain" />
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{xpPoints.toLocaleString('vi-VN')}</Text>
            <Text style={styles.heroStatLbl}>Tổng XP</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{streakDays} ngày</Text>
            <Text style={styles.heroStatLbl}>Streak học</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{masteredCount}</Text>
            <Text style={styles.heroStatLbl}>Từ đã nhớ</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CefrVocabulary')}
            style={styles.heroPrimaryBtn}
          >
            <Ionicons name="play" size={16} color="#151e1d" />
            <Text style={styles.heroPrimaryText}>Học Thẻ 3D ngay</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Arena')}
            style={styles.heroSecBtn}
          >
            <Ionicons name="trophy-outline" size={16} color="#FFFFFF" />
            <Text style={styles.heroSecText}>Đấu trường</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Thanh tra từ nhanh Anh <-> Việt */}
      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.accentLight} />
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleQuickSearch}
          placeholder="Tra từ Anh ↔ Việt, phiên âm, ví dụ..."
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
        <TouchableOpacity onPress={handleQuickSearch} style={[styles.searchGoBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.searchGoText}>Tra từ</Text>
        </TouchableOpacity>
      </View>

      {/* Lối tắt Admin nhanh nếu tài khoản là Admin/Staff */}
      {isAdmin || isStaff ? (
        <TouchableOpacity
          onPress={() => navigation.navigate('AdminDashboard')}
          style={[styles.adminBanner, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.adminTitle, { color: colors.goldLight }]}>Admin Quick Suite (Mobile)</Text>
            <Text style={[styles.adminSub, { color: colors.textSecondary }]}>
              Quản lý User, phòng Đấu trường & gửi thông báo toàn hệ thống
            </Text>
          </View>
          <Ionicons name="shield-checkmark" size={24} color={colors.goldLight} />
        </TouchableOpacity>
      ) : null}

      {/* Lưới đầy đủ 16+ mô-đun học tập */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Hệ sinh thái học tập OxVocab</Text>
        <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>Đầy đủ 100% tính năng như bản Web</Text>
      </View>

      <View style={styles.grid}>
        {NAV_CATALOG.map((item) => {
          const ic = ICON_BY_ID[item.id] || { name: 'apps', color: colors.accentLight };
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => openCatalogItem(item)}
              activeOpacity={0.82}
              style={[styles.gridCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <View style={[styles.gridIcon, { backgroundColor: `${ic.color}20` }]}>
                <Ionicons name={ic.name} size={20} color={ic.color} />
              </View>
              <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {item.label}
              </Text>
              <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
                {item.group}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Bổ sung thẻ Lịch sử học tập chuẩn trực tiếp */}
        <TouchableOpacity
          onPress={() => navigation.navigate('HistoryStudy')}
          activeOpacity={0.82}
          style={[styles.gridCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
        >
          <View style={[styles.gridIcon, { backgroundColor: 'rgba(20,184,166,0.18)' }]}>
            <Ionicons name="time" size={20} color="#14b8a6" />
          </View>
          <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={2}>
            Lịch sử học tập
          </Text>
          <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
            Tiến độ
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 14 },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: {
    color: '#fbbf24',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    lineHeight: 28,
  },
  heroSubtitle: {
    color: '#E2E8F0',
    fontSize: 12.5,
    lineHeight: 18,
  },
  heroImg: {
    width: 82,
    height: 82,
  },
  heroStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 14,
    paddingVertical: 10,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatVal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  heroStatLbl: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  heroStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  heroPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fbbf24',
    paddingVertical: 12,
    borderRadius: 12,
  },
  heroPrimaryText: {
    color: '#151e1d',
    fontSize: 13.5,
    fontWeight: '900',
  },
  heroSecBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  heroSecText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 6,
  },
  searchGoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  searchGoText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  adminTitle: { fontSize: 14, fontWeight: '900' },
  adminSub: { fontSize: 12, marginTop: 2 },
  sectionHeader: { gap: 2, marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '900' },
  sectionSub: { fontSize: 12.5 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  gridIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  gridGroup: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
