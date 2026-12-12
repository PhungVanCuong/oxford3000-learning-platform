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
import { ROUTE_TO_MOBILE_SCREEN } from '../../components/MobileMenuDrawer';

const LEARNING_CARDS = [
  {
    id: 'grammar',
    screen: 'Grammar',
    pill: 'A1 → C2 Grammar',
    badge: 'Có bài tập thực hành',
    title: 'Ngữ pháp theo bậc CEFR',
    desc: 'Nắm chắc cấu trúc câu, 12 thì trọng tâm, mệnh đề và bài tập trắc nghiệm 3 cấp độ.',
    cta: 'Vào học Ngữ pháp',
    image: require('../../assets/learning-content/grammar-card.png'),
  },
  {
    id: 'topic',
    screen: 'CurriculumRoadmap',
    pill: '25 Chủ đề • 250 Chặng',
    badge: 'Mở khóa từng chặng',
    title: 'Từ vựng theo chủ đề',
    desc: 'Chinh phục 5.000+ từ vựng & Collocations IELTS thực chiến kèm Thẻ 3D và Quiz.',
    cta: 'Chọn Chủ đề học ngay',
    image: require('../../assets/learning-content/topic-card.png'),
  },
  {
    id: 'cefr',
    screen: 'CefrVocabulary',
    pill: '4.922 từ • A1–C2',
    badge: 'Chuẩn Khung Châu Âu',
    title: 'Từ vựng theo bậc CEFR',
    desc: 'Phân tầng bài bản từ A1 đến C2 với Thẻ 3D song ngữ, Nghe chép, Nói AI & Quiz.',
    cta: 'Học Từ vựng CEFR',
    image: require('../../assets/learning-content/cefr-card.png'),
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
    const screen = ROUTE_TO_MOBILE_SCREEN[item.to] || 'HomeTab';
    navigation.navigate(screen);
  };

  const streakDays = Number(user?.streak_days ?? dashboard?.streak_days ?? 1);
  const xpPoints = Number(user?.xp_points ?? dashboard?.xp_points ?? 0);
  const masteredCount = Number(dashboard?.mastered_count ?? 0);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* Hero Banner Emerald Dark + Gold đồng bộ Web */}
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
              <Text style={styles.heroBadgeText}>OXVOCAB™ • 3000+ OXFORD</Text>
            </View>
            <Text style={styles.heroTitle}>
              {isAuthenticated ? `Chào ${user?.name || 'Học viên'}!` : 'Chinh phục 3000+ Từ vựng Oxford'}
            </Text>
            <Text style={styles.heroSubtitle}>
              Đồng bộ thời gian thực cùng Web: Thẻ 3D song ngữ, Nghe chép, Luyện nói AI & Đấu trường.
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

      {/* Cổng Quản trị Toàn diện 11 Mô-đun (chỉ hiện với Admin / Staff) */}
      {isAdmin || isStaff ? (
        <TouchableOpacity
          onPress={() => navigation.navigate('AdminDashboard')}
          style={[styles.adminBanner, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.adminTitle, { color: colors.goldLight }]}>
              🛡️ Hệ thống Quản trị Admin (11 Mô-đun)
            </Text>
            <Text style={[styles.adminSub, { color: colors.textSecondary }]}>
              Dashboard, 25 Chủ đề, Học viên, Phân quyền, Từ vựng AI, CEFR, Ngữ pháp, Đấu trường, Cấu hình
            </Text>
          </View>
          <Ionicons name="chevron-forward-circle" size={26} color={colors.goldLight} />
        </TouchableOpacity>
      ) : null}

      {/* Chọn nội dung học — 3 Card Minh họa Chuẩn Web Mobile */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionKicker, { color: colors.accentLight }]}>★ LỘ TRÌNH CHUẨN QUỐC TẾ OXVOCAB</Text>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Chọn nội dung học</Text>
        <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
          Hệ thống hóa Ngữ pháp, 25 Chủ đề thực chiến và 4.922 từ phân tầng CEFR A1–C2.
        </Text>
      </View>

      <View style={styles.learningCardsCol}>
        {LEARNING_CARDS.map((card) => (
          <TouchableOpacity
            key={card.id}
            activeOpacity={0.88}
            onPress={() => navigation.navigate(card.screen)}
            style={[styles.visualCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <Image source={card.image} style={styles.visualCardImg} resizeMode="cover" />
            <View style={styles.visualCardBody}>
              <View style={styles.visualCardTopRow}>
                <View style={[styles.visualPill, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                  <Text style={[styles.visualPillText, { color: colors.accentLight }]}>{card.pill}</Text>
                </View>
                <Text style={[styles.visualBadgeText, { color: colors.goldLight }]}>{card.badge}</Text>
              </View>
              <Text style={[styles.visualTitle, { color: colors.textPrimary }]}>{card.title}</Text>
              <Text style={[styles.visualDesc, { color: colors.textSecondary }]}>{card.desc}</Text>
              <View style={[styles.visualFooter, { borderTopColor: colors.border }]}>
                <Text style={[styles.visualCta, { color: colors.accentLight }]}>{card.cta}</Text>
                <View style={[styles.visualArrow, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name="arrow-forward" size={14} color={colors.accentLight} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lưới đầy đủ 16+ mô-đun học tập */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Hệ sinh thái học tập OxVocab</Text>
        <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
          Đầy đủ 100% tính năng & dữ liệu đồng bộ như bản Web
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
              <View style={[styles.gridIcon, { backgroundColor: `${ic.color}20` }]}>
                <Ionicons name={ic.name} size={20} color={ic.color} />
              </View>
              <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {item.label}
              </Text>
              <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
                {item.desc}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Bổ sung lối vào 25 Chủ đề Oxford */}
        <TouchableOpacity
          onPress={() => navigation.navigate('TopicRoadmap')}
          activeOpacity={0.82}
          style={[styles.gridCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
        >
          <View style={[styles.gridIcon, { backgroundColor: 'rgba(16,185,129,0.2)' }]}>
            <Ionicons name="compass" size={20} color="#10b981" />
          </View>
          <Text style={[styles.gridTitle, { color: colors.textPrimary }]} numberOfLines={2}>
            Chủ đề Oxford
          </Text>
          <Text style={[styles.gridGroup, { color: colors.textMuted }]} numberOfLines={1}>
            25 chủ đề từ vựng
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 40, gap: 14 },
  heroCard: { borderRadius: 22, padding: 16, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: { color: '#fbbf24', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.5 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', lineHeight: 26 },
  heroSubtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, lineHeight: 18 },
  heroImg: { width: 84, height: 84 },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.24)',
    borderRadius: 14,
    paddingVertical: 10,
  },
  heroStatItem: { flex: 1, alignItems: 'center' },
  heroStatVal: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  heroStatLbl: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600', marginTop: 2 },
  heroStatDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.2)' },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fbbf24',
    paddingVertical: 11,
    borderRadius: 13,
  },
  heroPrimaryText: { color: '#151e1d', fontSize: 13.5, fontWeight: '900' },
  heroSecBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  heroSecText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5, paddingVertical: 6 },
  searchGoBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  searchGoText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },

  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 13,
  },
  adminTitle: { fontSize: 14, fontWeight: '900' },
  adminSub: { fontSize: 12, marginTop: 3, lineHeight: 17 },

  sectionHeader: { gap: 2, marginTop: 2 },
  sectionKicker: { fontSize: 10.5, fontWeight: '900', letterSpacing: 0.5 },
  sectionTitle: { fontSize: 18, fontWeight: '900' },
  sectionSub: { fontSize: 12.5, lineHeight: 18 },

  learningCardsCol: { gap: 12 },
  visualCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  visualCardImg: {
    width: '100%',
    height: 148,
    backgroundColor: '#04382f',
  },
  visualCardBody: { padding: 13, gap: 6 },
  visualCardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  visualPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  visualPillText: { fontSize: 11, fontWeight: '800' },
  visualBadgeText: { fontSize: 11, fontWeight: '800' },
  visualTitle: { fontSize: 16, fontWeight: '900' },
  visualDesc: { fontSize: 12.5, lineHeight: 18 },
  visualFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    marginTop: 4,
    borderTopWidth: 1,
  },
  visualCta: { fontSize: 13, fontWeight: '800' },
  visualArrow: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCard: {
    width: '48.4%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  gridIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: { fontSize: 14, fontWeight: '800' },
  gridGroup: { fontSize: 11 },
});
