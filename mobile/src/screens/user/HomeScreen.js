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
import { useToast } from '../../hooks/useToast';
import { NAV_CATALOG } from '../../constants/navCatalog';
import { ROUTE_TO_MOBILE_SCREEN } from '../../components/MobileMenuDrawer';
import HomeLearningVisual from '../../components/HomeLearningVisuals';
import RankBadge from '../../components/RankBadge';
import StreakFlameBadge from '../../components/StreakFlameBadge';

const QUICK_SHORTCUTS = [
  { label: 'Lộ trình 25 CĐ', icon: 'map', color: '#10b981', screen: 'CurriculumRoadmap' },
  { label: 'Học theo Ngày', icon: 'calendar', color: '#3b82f6', screen: 'DailyStudy' },
  { label: 'Từ vựng CEFR', icon: 'ribbon', color: '#0ea5e9', screen: 'CefrVocabulary' },
  { label: 'Ngữ pháp', icon: 'book', color: '#6366f1', screen: 'Grammar' },
  { label: 'Đấu trường', icon: 'trophy', color: '#f59e0b', screen: 'Arena' },
  { label: 'Tra cứu AI', icon: 'search', color: '#ef4444', screen: 'Dictionary' },
];

const LEARNING_CARDS = [
  {
    id: 'grammar',
    variant: 'grammar',
    screen: 'Grammar',
    pill: 'A1 → C2 Grammar',
    badge: 'Có bài tập 3 mức',
    title: 'Ngữ pháp theo bậc CEFR',
    desc: 'Nắm chắc cấu trúc câu, 12 thì trọng tâm, mệnh đề và bài tập trắc nghiệm Dễ / Vừa / Khó.',
    cta: 'Vào học Ngữ pháp',
  },
  {
    id: 'topic',
    variant: 'topic',
    screen: 'CurriculumRoadmap',
    pill: '25 Chủ đề • 250 Chặng',
    badge: 'Mở khóa từng chặng',
    title: 'Từ vựng theo chủ đề',
    desc: 'Chinh phục 5.000+ từ vựng & Collocations IELTS thực chiến kèm Thẻ 3D và Quiz.',
    cta: 'Chọn Chủ đề học ngay',
  },
  {
    id: 'cefr',
    variant: 'cefr',
    screen: 'CefrVocabulary',
    pill: '4.922 từ • A1–C2',
    badge: 'Đầy đủ IPA & US',
    title: 'Từ vựng theo bậc CEFR',
    desc: 'Phân tầng bài bản từ A1 đến C2 với Thẻ 3D song ngữ, Nghe viết, Luyện nói AI & Quiz.',
    cta: 'Học theo bậc A1–C2',
  },
];

const ICON_BY_ID = {
  curriculum: { name: 'map', color: '#10b981' },
  cefr: { name: 'ribbon', color: '#0ea5e9' },
  daily: { name: 'calendar', color: '#f59e0b' },
  grammar: { name: 'book', color: '#6366f1' },
  phrasal_verbs: { name: 'git-branch', color: '#ec4899' },
  dictation: { name: 'headset', color: '#06b6d4' },
  writing: { name: 'pencil', color: '#8b5cf6' },
  ipa: { name: 'mic', color: '#f43f5e' },
  tips: { name: 'bulb', color: '#fbbf24' },
  vocabulary_notebook: { name: 'bookmarks', color: '#10b981' },
  review: { name: 'repeat', color: '#f59e0b' },
  dictionary: { name: 'search', color: '#38bdf8' },
  arena: { name: 'trophy', color: '#ef4444' },
  tree: { name: 'leaf', color: '#22c55e' },
  stats: { name: 'bar-chart', color: '#6366f1' },
  history: { name: 'time', color: '#14b8a6' },
};

export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const { user, isAuthenticated, fetchMe } = useAuth();
  const toast = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const loadDashboard = async () => {
    try {
      const [statsRes, dashRes, fullRes] = await Promise.all([
        apiClient.get('/api/user/study-stats').catch(() => null),
        apiClient.get('/api/user/daily-dashboard').catch(() => null),
        isAuthenticated ? apiClient.get('/api/profile/full-progress').catch(() => null) : Promise.resolve(null),
      ]);
      const st = statsRes?.data?.data || {};
      const dl = dashRes?.data?.data?.summary || {};
      const fp = fullRes?.data?.data || null;
      setDashboard({
        xp_points: fp?.user?.xp_points ?? dl.total_xp ?? st.user?.total_xp ?? 0,
        streak_days: fp?.user?.streak_days ?? dl.streak_days ?? st.user?.streak_days ?? 0,
        mastered_count: fp?.summary?.mastered_words_total ?? dl.mastered_words ?? st.course_progress?.completed_lessons ?? 0,
        checked_in_today: Boolean(fp?.checkin?.checked_in_today),
        rank_info: fp?.rank_info || null,
        streak_flame: fp?.streak_flame || null,
        daily_goal_percent: fp?.checkin?.daily_goal_percent ?? 0,
        today_xp: fp?.checkin?.today_xp ?? 0,
        daily_xp_goal: fp?.checkin?.daily_xp_goal ?? 100,
      });
    } catch {}
  };

  const handleQuickCheckin = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    if (checkingIn || dashboard?.checked_in_today) return;
    setCheckingIn(true);
    try {
      const res = await apiClient.post('/api/activity/checkin');
      toast.success(res.data?.message || 'Điểm danh thành công! +25 XP');
      await fetchMe();
      await loadDashboard();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không thể điểm danh lúc này.');
    } finally {
      setCheckingIn(false);
    }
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
    const screen = ROUTE_TO_MOBILE_SCREEN[item.to] || 'Home';
    navigation.navigate(screen);
  };

  const streakDays = Number(dashboard?.streak_days ?? user?.streak_days ?? 0);
  const xpPoints = Number(dashboard?.xp_points ?? user?.xp_points ?? 0);
  const masteredCount = Number(dashboard?.mastered_count ?? 0);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* Hero Banner gọn đẹp chuẩn màn hình điện thoại */}
      <LinearGradient
        colors={colors.isDark ? ['#0c3528', '#14201e'] : ['#007a52', '#065f46']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTop}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={11} color="#fbbf24" />
              <Text style={styles.heroBadgeText}>OXVOCAB™ • OXFORD 3000+</Text>
            </View>
            <Text style={styles.heroTitle} numberOfLines={2}>
              {isAuthenticated ? `Chào ${user?.name || 'Học viên'}!` : 'Chinh phục 3000+ Từ vựng'}
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              Thẻ 3D song ngữ, Nghe chép, Luyện nói AI & Đấu trường trực tuyến.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 3 }}>
              <RankBadge xp={xpPoints} rankInfo={dashboard?.rank_info} size="sm" />
              <StreakFlameBadge days={streakDays} flameInfo={dashboard?.streak_flame} size="sm" />
            </View>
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
            <Text style={styles.heroStatVal}>{dashboard?.today_xp ?? 0}/{dashboard?.daily_xp_goal ?? 100}</Text>
            <Text style={styles.heroStatLbl}>XP Hôm nay</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{masteredCount}</Text>
            <Text style={styles.heroStatLbl}>Từ đã nhớ</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            onPress={handleQuickCheckin}
            disabled={checkingIn || dashboard?.checked_in_today}
            activeOpacity={0.85}
            style={[
              styles.heroPrimaryBtn,
              dashboard?.checked_in_today ? { backgroundColor: 'rgba(52,211,153,0.22)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.5)' } : null,
            ]}
          >
            <Ionicons
              name={dashboard?.checked_in_today ? 'checkmark-circle' : 'flame'}
              size={15}
              color={dashboard?.checked_in_today ? '#34D399' : '#151e1d'}
            />
            <Text
              style={[styles.heroPrimaryText, dashboard?.checked_in_today ? { color: '#FFFFFF' } : null]}
              numberOfLines={1}
            >
              {dashboard?.checked_in_today ? 'Đã điểm danh' : 'Điểm danh +25'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('CefrVocabulary')}
            activeOpacity={0.85}
            style={styles.heroSecBtn}
          >
            <Ionicons name="play" size={14} color="#FFFFFF" />
            <Text style={styles.heroSecText} numberOfLines={1}>Học Thẻ 3D</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.85}
            style={[styles.heroSecBtn, { flex: 0.7 }]}
          >
            <Ionicons name="bar-chart-outline" size={14} color="#FFFFFF" />
            <Text style={styles.heroSecText} numberOfLines={1}>Tiến độ</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Thanh tra từ nhanh gọn gàng (42px) */}
      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.accentLight} />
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

      {/* Lối tắt 2 cột tinh gọn (height 42px, không thô, không xuống dòng) */}
      <View style={styles.shortcutsGrid}>
        {QUICK_SHORTCUTS.map((sc) => (
          <TouchableOpacity
            key={sc.screen}
            onPress={() => navigation.navigate(sc.screen)}
            activeOpacity={0.82}
            style={[styles.shortcutBtn, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: `${sc.color}20` }]}>
              <Ionicons name={sc.icon} size={15} color={sc.color} />
            </View>
            <Text style={[styles.shortcutLabel, { color: colors.textPrimary }]} numberOfLines={1}>
              {sc.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chọn nội dung học — ĐÚNG 3 SVG Vector sắc nét mới nhất từ LearningContentCards.vue */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionKicker, { color: colors.accentLight }]}>★ LỘ TRÌNH CHUẨN QUỐC TẾ OXVOCAB</Text>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Chọn nội dung học</Text>
      </View>

      <View style={styles.learningCardsCol}>
        {LEARNING_CARDS.map((card) => (
          <TouchableOpacity
            key={card.id}
            activeOpacity={0.88}
            onPress={() => navigation.navigate(card.screen)}
            style={[styles.visualCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <HomeLearningVisual variant={card.variant} />
            <View style={styles.visualCardBody}>
              <View style={styles.visualCardTopRow}>
                <View style={[styles.visualPill, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                  <Text style={[styles.visualPillText, { color: colors.accentLight }]}>{card.pill}</Text>
                </View>
                <Text style={[styles.visualBadgeText, { color: colors.goldLight }]}>{card.badge}</Text>
              </View>
              <Text style={[styles.visualTitle, { color: colors.textPrimary }]}>{card.title}</Text>
              <Text style={[styles.visualDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                {card.desc}
              </Text>
              <View style={[styles.visualFooter, { borderTopColor: colors.border }]}>
                <Text style={[styles.visualCta, { color: colors.accentLight }]}>{card.cta}</Text>
                <View style={[styles.visualArrow, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name="arrow-forward" size={13} color={colors.accentLight} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lưới đầy đủ hệ sinh thái học tập (nhỏ gọn 2 cột) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Hệ sinh thái học tập</Text>
        <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
          Đầy đủ 17 học phần đồng bộ trực tiếp với Web
        </Text>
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
              <View style={[styles.gridIcon, { backgroundColor: `${ic.color}1F` }]}>
                <Ionicons name={ic.name} size={17} color={ic.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
                  {item.desc}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => navigation.navigate('TopicRoadmap')}
          activeOpacity={0.82}
          style={[styles.gridCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
        >
          <View style={[styles.gridIcon, { backgroundColor: 'rgba(16,185,129,0.18)' }]}>
            <Ionicons name="compass" size={17} color="#10b981" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              Chủ đề Oxford
            </Text>
            <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
              25 chủ đề từ vựng
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 12, paddingBottom: 38, gap: 11 },
  heroCard: { borderRadius: 18, padding: 14, gap: 11 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroBadgeText: { color: '#fbbf24', fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  heroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', lineHeight: 23 },
  heroSubtitle: { color: 'rgba(255,255,255,0.84)', fontSize: 12, lineHeight: 16.5 },
  heroImg: { width: 68, height: 68 },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 12,
    paddingVertical: 8,
  },
  heroStatItem: { flex: 1, alignItems: 'center' },
  heroStatVal: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900' },
  heroStatLbl: { color: 'rgba(255,255,255,0.74)', fontSize: 10.5, fontWeight: '600', marginTop: 1 },
  heroStatDivider: { width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.18)' },
  heroActions: { flexDirection: 'row', gap: 8 },
  heroPrimaryBtn: {
    flex: 1.15,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fbbf24',
    borderRadius: 11,
  },
  heroPrimaryText: { color: '#151e1d', fontSize: 13, fontWeight: '900' },
  heroSecBtn: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
  },
  heroSecText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 5,
    height: 42,
    gap: 7,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 4 },
  searchGoBtn: { paddingHorizontal: 12, height: 31, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  searchGoText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  shortcutBtn: {
    width: '48.7%',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shortcutIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: { flex: 1, fontSize: 12.5, fontWeight: '800' },

  sectionHeader: { gap: 2, marginTop: 4 },
  sectionKicker: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  sectionTitle: { fontSize: 16.5, fontWeight: '900' },
  sectionSub: { fontSize: 12 },

  learningCardsCol: { gap: 11 },
  visualCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  visualCardBody: { padding: 12, gap: 5 },
  visualCardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  visualPill: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999, borderWidth: 1 },
  visualPillText: { fontSize: 10.5, fontWeight: '800' },
  visualBadgeText: { fontSize: 10.5, fontWeight: '800' },
  visualTitle: { fontSize: 15.5, fontWeight: '900' },
  visualDesc: { fontSize: 12, lineHeight: 17 },
  visualFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 3,
    borderTopWidth: 1,
  },
  visualCta: { fontSize: 12.5, fontWeight: '800' },
  visualArrow: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridCard: {
    width: '48.7%',
    borderRadius: 13,
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gridIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: { fontSize: 13, fontWeight: '800' },
  gridGroup: { fontSize: 10.5, marginTop: 1 },
});
