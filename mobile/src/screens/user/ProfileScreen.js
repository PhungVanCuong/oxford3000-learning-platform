import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ServerConfigModal from '../../components/ServerConfigModal';
import RankBadge from '../../components/RankBadge';
import StreakFlameBadge from '../../components/StreakFlameBadge';
import RankRoadmapModal from '../../components/RankRoadmapModal';
import apiClient from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useAudio } from '../../context/AudioContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';
import { getApiBaseUrl } from '../../config/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { calculateRank, getStreakFlameInfo, TTS_EMOTION_PRESETS, TTS_SPEED_OPTIONS } from '../../utils/rankTiers';

const PRESET_AVATARS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=CuongPhung',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Bella',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Max',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Oliver',
];

const PITCH_STEPS = [0.75, 0.9, 1.0, 1.1, 1.2, 1.35];
const VOLUME_STEPS = [0.5, 0.75, 1.0];

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, isAdmin, isStaff, updateProfile, logout, fetchMe } = useAuth();
  const { colors, isDark, setTheme } = useTheme();
  const { settings, enVoices, viVoices, updateAudioSettings } = useAudio();
  const { speakWord, speakVietnamese, speakBilingual } = useSpeech();
  const toast = useToast();

  const [activeSection, setActiveSection] = useState('progress'); // 'progress' | 'voice' | 'account'
  const [fullProgress, setFullProgress] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [rankRoadmapOpen, setRankRoadmapOpen] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [wordsPerDay, setWordsPerDay] = useState(String(user?.words_per_day || 20));
  const [saving, setSaving] = useState(false);
  const [savingAudio, setSavingAudio] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setAvatarUrl(user?.avatar_url || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
    setWordsPerDay(String(user?.words_per_day || 20));
  }, [user]);

  const loadFullProgress = useCallback(async () => {
    if (!isAuthenticated) {
      setFullProgress(null);
      return;
    }
    setLoadingProgress(true);
    try {
      const res = await apiClient.get('/api/profile/full-progress');
      if (res.data?.data) setFullProgress(res.data.data);
    } catch {}
    setLoadingProgress(false);
  }, [isAuthenticated]);

  useEffect(() => {
    loadFullProgress();
  }, [loadFullProgress]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMe();
    await loadFullProgress();
    setRefreshing(false);
  };

  const handleDailyCheckin = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    if (checkingIn) return;
    setCheckingIn(true);
    try {
      const res = await apiClient.post('/api/activity/checkin');
      const data = res.data?.data;
      if (data?.already_checked_in) {
        toast.info(res.data?.message || 'Bạn đã điểm danh hôm nay rồi!');
      } else {
        toast.success(res.data?.message || 'Điểm danh thành công! Ngọn lửa Streak đã bùng cháy!');
      }
      await fetchMe();
      await loadFullProgress();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không thể điểm danh lúc này.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    setSaving(true);
    const res = await updateProfile({
      name: name.trim(),
      avatar_url: avatarUrl.trim() || undefined,
      phone: phone.trim() || null,
      bio: bio.trim() || null,
      words_per_day: Math.max(5, Math.min(100, Number(wordsPerDay) || 20)),
      theme_preference: isDark ? 'dark' : 'light',
    });
    setSaving(false);
    if (res.success) {
      toast.success(res.message);
      loadFullProgress();
    } else {
      toast.error(res.message);
    }
  };

  const handleSaveVoice = async () => {
    setSavingAudio(true);
    await updateAudioSettings({ ...settings }, { saveRemote: true });
    setSavingAudio(false);
    toast.saved('Đã lưu & đồng bộ giọng đọc Anh–Việt lên tài khoản!');
  };

  const handleSelectEmotion = (emo) => {
    const nextPitch = Number(Math.min(1.4, Math.max(0.7, 1.0 + (emo.pitchOffset || 0))).toFixed(2));
    updateAudioSettings({ emotionStyle: emo.key, speechPitch: nextPitch }, { saveRemote: false });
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
      'Thao tác này sẽ đưa toàn bộ XP, chuỗi Streak và tiến độ học về ban đầu.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.post('/api/auth/reset-progress');
              await fetchMe();
              await loadFullProgress();
              toast.info('Đã đặt lại tiến độ học tập.');
            } catch {
              toast.error('Không thể đặt lại tiến độ lúc này.');
            }
          },
        },
      ]
    );
  };

  const xpPoints = Number(fullProgress?.user?.xp_points ?? user?.xp_points ?? 0);
  const streakDays = Number(fullProgress?.user?.streak_days ?? user?.streak_days ?? 0);
  const rankInfo = fullProgress?.rank_info || calculateRank(xpPoints);
  const streakFlame = fullProgress?.streak_flame || getStreakFlameInfo(streakDays);
  const checkedInToday = Boolean(fullProgress?.checkin?.checked_in_today);
  const avatarUri = resolveMediaUrl(user?.avatar_url || user?.avatar);

  const chart7 = fullProgress?.chart_7d || [];
  const maxChartXp = Math.max(10, ...chart7.map((d) => Number(d.xp || 0)));
  const heatmap = (fullProgress?.heatmap || []).slice(-84); // 12 recent weeks cleanly displayed

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* 1. HERO PROFILE + 10-TIER RANK CREST + EVOLVING STREAK FLAME */}
      <LinearGradient
        colors={isDark ? ['#063B31', '#092B24', '#0A1E1B'] : ['#065F46', '#047857', '#0D9488']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.avatarBox}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarLetter}>{String(user?.name || 'G').charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.heroName} numberOfLines={1}>
              {isAuthenticated ? user?.name : 'Khách vãng lai (Guest)'}
            </Text>
            <Text style={styles.heroEmail} numberOfLines={1}>
              {isAuthenticated
                ? `${user?.email} • Hạng #${fullProgress?.user?.global_rank || '—'}`
                : 'Đăng nhập để đồng bộ Rank & Tiến độ với Web'}
            </Text>
            <View style={styles.heroBadges}>
              <RankBadge rankInfo={rankInfo} size="sm" />
              <StreakFlameBadge flameInfo={streakFlame} size="sm" compact={false} />
            </View>
          </View>
        </View>

        {/* Rank Progress Track inside Hero */}
        <View style={styles.rankBarBox}>
          <View style={styles.rowBetween}>
            <Text style={styles.rankBarTitle}>{rankInfo.full_name_vi}</Text>
            <Text style={styles.rankBarXp}>{xpPoints.toLocaleString('vi-VN')} XP</Text>
          </View>
          <View style={styles.heroTrack}>
            <View
              style={[
                styles.heroFill,
                { width: `${rankInfo.progress_percent}%`, backgroundColor: rankInfo.secondary_color },
              ]}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.rankBarSub}>
              Kỷ lục Streak: {fullProgress?.user?.longest_streak ?? streakDays} ngày
            </Text>
            <Text style={styles.rankBarSub}>
              {rankInfo.points_to_next > 0
                ? `Còn ${rankInfo.points_to_next.toLocaleString('vi-VN')} XP lên mốc kế`
                : 'Đỉnh Cao Thách Đấu'}
            </Text>
          </View>
        </View>

        {/* Hero Action Buttons: Daily Check-in + 10-Tier Roadmap */}
        <View style={styles.heroActions}>
          {isAuthenticated ? (
            <TouchableOpacity
              onPress={handleDailyCheckin}
              disabled={checkingIn || checkedInToday}
              style={[
                styles.checkinBtn,
                { backgroundColor: checkedInToday ? 'rgba(255,255,255,0.16)' : '#F59E0B' },
              ]}
            >
              <Ionicons
                name={checkedInToday ? 'checkmark-circle' : 'flame'}
                size={16}
                color={checkedInToday ? '#34D399' : '#0F172A'}
              />
              <Text style={[styles.checkinText, { color: checkedInToday ? '#FFFFFF' : '#0F172A' }]}>
                {checkedInToday
                  ? 'Đã điểm danh hôm nay'
                  : checkingIn
                  ? 'Đang điểm danh...'
                  : 'Điểm danh +25 XP'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              style={[styles.checkinBtn, { backgroundColor: '#F59E0B' }]}
            >
              <Ionicons name="log-in-outline" size={16} color="#0F172A" />
              <Text style={[styles.checkinText, { color: '#0F172A' }]}>Đăng nhập / Đăng ký</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => setRankRoadmapOpen(true)}
            style={styles.roadmapBtn}
          >
            <Ionicons name="shield-checkmark" size={15} color="#FFFFFF" />
            <Text style={styles.roadmapBtnText}>10 Bậc Rank</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* SECTION SWITCHER TABS */}
      <View style={[styles.segBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'progress', label: 'Tiến độ & Lửa', icon: 'bar-chart-outline' },
          { key: 'voice', label: 'Giọng đọc AI', icon: 'volume-high-outline' },
          { key: 'account', label: 'Tài khoản', icon: 'person-outline' },
        ].map((tab) => {
          const active = activeSection === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveSection(tab.key)}
              style={[styles.segBtn, { backgroundColor: active ? colors.accent : 'transparent' }]}
            >
              <Ionicons name={tab.icon} size={14} color={active ? '#FFFFFF' : colors.textSecondary} />
              <Text style={[styles.segText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ================= TAB 1: FULL PROGRESS DASHBOARD ================= */}
      {activeSection === 'progress' ? (
        <View style={{ gap: 11 }}>
          {loadingProgress && !fullProgress ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
          ) : null}

          {/* 4 Quick KPIs */}
          <View style={styles.kpiGrid}>
            {[
              { label: 'Từ đã thuộc', val: fullProgress?.summary?.mastered_words_total ?? 0, color: colors.accentLight },
              { label: 'Bài ngữ pháp', val: fullProgress?.summary?.completed_grammars ?? 0, color: colors.info },
              { label: 'Đấu trường thắng', val: `${fullProgress?.summary?.arena_wins ?? 0}/${fullProgress?.summary?.arena_matches ?? 0}`, color: colors.goldLight },
              { label: 'Chính xác TB', val: `${fullProgress?.summary?.avg_accuracy ?? 0}%`, color: colors.success },
            ].map((k) => (
              <View key={k.label} style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <Text style={[styles.kpiVal, { color: k.color }]}>{k.val}</Text>
                <Text style={[styles.kpiLbl, { color: colors.textSecondary }]}>{k.label}</Text>
              </View>
            ))}
          </View>

          {/* All 7 Learning Progress Bars */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Toàn bộ Thanh Tiến Độ Học Tập
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('HistoryStudy')}>
                <Text style={{ color: colors.accentLight, fontSize: 12, fontWeight: '800' }}>Lịch sử →</Text>
              </TouchableOpacity>
            </View>
            {(fullProgress?.progress_bars || []).map((bar) => (
              <View key={bar.key} style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.barLabel, { color: colors.textPrimary }]}>{bar.label}</Text>
                  <Text style={[styles.barStat, { color: bar.color }]}>
                    {bar.completed}/{bar.total} {bar.unit} ({bar.percent}%)
                  </Text>
                </View>
                <View style={[styles.track, { backgroundColor: colors.bgSurface }]}>
                  <View style={[styles.fill, { width: `${bar.percent}%`, backgroundColor: bar.color }]} />
                </View>
                {bar.extra ? (
                  <Text style={{ color: colors.textMuted, fontSize: 10.5 }}>{bar.extra}</Text>
                ) : null}
              </View>
            ))}
          </View>

          {/* CEFR A1-C2 Individual Bars */}
          {fullProgress?.cefr_progress?.length ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Từ vựng theo bậc CEFR (A1 → C2)
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('CefrVocabulary')}>
                  <Text style={{ color: colors.accentLight, fontSize: 12, fontWeight: '800' }}>Học ngay →</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.cefrGrid}>
                {fullProgress.cefr_progress.map((c) => (
                  <View key={c.level} style={[styles.cefrCell, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
                    <Text style={[styles.cefrLvl, { color: colors.accentLight }]}>{c.level}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 10.5 }}>
                      {c.completed}/{c.total}
                    </Text>
                    <View style={[styles.trackSmall, { backgroundColor: colors.bgMain, width: '100%' }]}>
                      <View style={[styles.fill, { width: `${c.percent}%`, backgroundColor: colors.accent }]} />
                    </View>
                    <Text style={{ color: colors.textPrimary, fontSize: 10.5, fontWeight: '800' }}>{c.percent}%</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* 7-Day XP Bar Chart */}
          {chart7.length > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Biểu đồ XP 7 ngày gần nhất</Text>
                <Text style={{ color: colors.goldLight, fontSize: 12, fontWeight: '800' }}>
                  +{fullProgress?.summary?.xp_7d || 0} XP
                </Text>
              </View>
              <View style={styles.chartRow}>
                {chart7.map((d) => {
                  const pct = Math.max(8, Math.round((Number(d.xp || 0) / maxChartXp) * 100));
                  return (
                    <View key={d.date} style={styles.chartCol}>
                      <Text style={{ color: colors.textMuted, fontSize: 9.5, fontWeight: '700' }}>
                        {d.xp > 0 ? d.xp : ''}
                      </Text>
                      <View style={[styles.barWrap, { backgroundColor: colors.bgSurface }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${pct}%`,
                              backgroundColor: d.xp > 0 ? colors.accent : colors.border,
                            },
                          ]}
                        />
                      </View>
                      <Text style={{ color: colors.textSecondary, fontSize: 10.5, fontWeight: '700' }}>
                        {d.weekday}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Compact Activity Heatmap + Shortcuts */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Lịch nhiệt hoạt động</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11.5 }}>
                {fullProgress?.summary?.active_days_30d || 0} ngày học / 30 ngày
              </Text>
            </View>
            <View style={styles.heatGrid}>
              {heatmap.map((cell) => {
                const bg =
                  cell.level >= 4
                    ? '#10B981'
                    : cell.level === 3
                    ? '#059669'
                    : cell.level === 2
                    ? '#047857'
                    : cell.level === 1
                    ? '#065F46'
                    : colors.bgSurface;
                return <View key={cell.date} style={[styles.heatDot, { backgroundColor: bg }]} />;
              })}
            </View>
            <View style={styles.shortcutsRow}>
              <TouchableOpacity
                onPress={() => navigation.navigate('ActivityStats')}
                style={[styles.shortBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Ionicons name="analytics-outline" size={15} color={colors.accentLight} />
                <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '800' }}>Thống kê 365 ngày</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('KnowledgeTree')}
                style={[styles.shortBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Ionicons name="leaf-outline" size={15} color={colors.success} />
                <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '800' }}>Cây Tri Thức</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Achievements */}
          {fullProgress?.achievements?.length ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Huy hiệu thành tích</Text>
              <View style={styles.achWrap}>
                {fullProgress.achievements.map((a) => (
                  <View
                    key={a.key}
                    style={[styles.achPill, { backgroundColor: `${a.color}22`, borderColor: `${a.color}55` }]}
                  >
                    <Text style={{ color: a.color, fontSize: 11.5, fontWeight: '800' }}>★ {a.title}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* ================= TAB 2: EXPRESSIVE BILINGUAL VOICE STUDIO ================= */}
      {activeSection === 'voice' ? (
        <View style={{ gap: 11 }}>
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Studio Giọng Đọc Song Ngữ Anh–Việt
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              Chọn giọng Nam/Nữ, 6 cảm xúc biểu cảm và 9 tốc độ — đồng bộ tức thì sang Thẻ 3D, Từ điển, Nghe chép và AI Chat.
            </Text>

            {/* English Gender */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Giới tính giọng Tiếng Anh:</Text>
            <View style={styles.row2}>
              {[
                { key: 'female', label: '👩 Nữ (Dễ thương)' },
                { key: 'male', label: '👨 Nam (Trầm ấm)' },
              ].map((g) => (
                <TouchableOpacity
                  key={g.key}
                  onPress={() => updateAudioSettings({ enGender: g.key, enVoice: '' }, { saveRemote: false })}
                  style={[
                    styles.choiceBtn,
                    {
                      backgroundColor: settings.enGender === g.key ? colors.accent : colors.bgSurface,
                      borderColor: settings.enGender === g.key ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: settings.enGender === g.key ? '#FFFFFF' : colors.textPrimary, fontSize: 12.5, fontWeight: '800' }}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Vietnamese Gender */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Giới tính giọng Tiếng Việt:</Text>
            <View style={styles.row2}>
              {[
                { key: 'female', label: '👩 Nữ (Dịu dàng)' },
                { key: 'male', label: '👨 Nam (Rõ nét)' },
              ].map((g) => (
                <TouchableOpacity
                  key={g.key}
                  onPress={() => updateAudioSettings({ viGender: g.key, viVoice: '' }, { saveRemote: false })}
                  style={[
                    styles.choiceBtn,
                    {
                      backgroundColor: settings.viGender === g.key ? colors.accent : colors.bgSurface,
                      borderColor: settings.viGender === g.key ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: settings.viGender === g.key ? '#FFFFFF' : colors.textPrimary, fontSize: 12.5, fontWeight: '800' }}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Optional Device Voice Pickers */}
            {enVoices.length > 0 ? (
              <>
                <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>
                  Giọng Anh trên thiết bị ({enVoices.length}):
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => updateAudioSettings({ enVoice: '' }, { saveRemote: false })}
                    style={[
                      styles.miniChip,
                      {
                        backgroundColor: !settings.enVoice ? colors.accent : colors.bgSurface,
                        borderColor: !settings.enVoice ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: !settings.enVoice ? '#FFFFFF' : colors.textPrimary, fontSize: 11.5, fontWeight: '700' }}>
                      Tự động theo giới tính
                    </Text>
                  </TouchableOpacity>
                  {enVoices.slice(0, 12).map((v) => {
                    const active = settings.enVoice === v.identifier;
                    return (
                      <TouchableOpacity
                        key={v.identifier}
                        onPress={() => updateAudioSettings({ enVoice: v.identifier }, { saveRemote: false })}
                        style={[
                          styles.miniChip,
                          {
                            backgroundColor: active ? colors.accent : colors.bgSurface,
                            borderColor: active ? colors.accent : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 11.5, fontWeight: '700' }}>
                          {v.name} ({v.language})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}

            {/* 6 Emotion Cards */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>6 Cảm xúc & Phong cách giọng đọc:</Text>
            <View style={styles.emoGrid}>
              {TTS_EMOTION_PRESETS.map((emo) => {
                const active = (settings.emotionStyle || 'cute') === emo.key;
                return (
                  <TouchableOpacity
                    key={emo.key}
                    onPress={() => handleSelectEmotion(emo)}
                    style={[
                      styles.emoCard,
                      {
                        backgroundColor: active ? `${emo.color}22` : colors.bgSurface,
                        borderColor: active ? emo.color : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.emoTitle, { color: active ? emo.color : colors.textPrimary }]}>
                      {emo.badge} {emo.label}
                    </Text>
                    <Text style={[styles.emoDesc, { color: colors.textMuted }]} numberOfLines={2}>
                      {emo.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 9 Speed Presets (0.5x - 2.0x) */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>
              Tốc độ đọc ({Number(settings.speechRate || 1).toFixed(2)}x):
            </Text>
            <View style={styles.pillsWrap}>
              {TTS_SPEED_OPTIONS.map((spd) => {
                const active = Math.abs(Number(settings.speechRate || 1) - spd) < 0.03;
                return (
                  <TouchableOpacity
                    key={spd}
                    onPress={() => updateAudioSettings({ speechRate: spd }, { saveRemote: false })}
                    style={[
                      styles.rateBtn,
                      {
                        backgroundColor: active ? colors.accent : colors.bgSurface,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: '800' }}>
                      {spd}x
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Pitch & Volume Quick Selectors */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>
              Cao độ giọng (Pitch: {Number(settings.speechPitch || 1).toFixed(2)}):
            </Text>
            <View style={styles.pillsWrap}>
              {PITCH_STEPS.map((p) => {
                const active = Math.abs(Number(settings.speechPitch || 1) - p) < 0.05;
                return (
                  <TouchableOpacity
                    key={p}
                    onPress={() => updateAudioSettings({ speechPitch: p }, { saveRemote: false })}
                    style={[
                      styles.rateBtn,
                      {
                        backgroundColor: active ? colors.info : colors.bgSurface,
                        borderColor: active ? colors.info : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 11.5, fontWeight: '800' }}>
                      {p.toFixed(2)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                Tự động phát âm khi mở thẻ 3D
              </Text>
              <Switch
                value={Boolean(settings.autoPlay)}
                onValueChange={(v) => updateAudioSettings({ autoPlay: v }, { saveRemote: false })}
                trackColor={{ true: colors.accent, false: colors.bgSurface }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                Hiệu ứng âm thanh học tập
              </Text>
              <Switch
                value={Boolean(settings.soundEffects)}
                onValueChange={(v) => updateAudioSettings({ soundEffects: v }, { saveRemote: false })}
                trackColor={{ true: colors.accent, false: colors.bgSurface }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* 4 Test Buttons */}
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Nghe thử trực tiếp:</Text>
            <View style={styles.testGrid}>
              <TouchableOpacity
                onPress={() => speakWord('Hello! Welcome to OxVocab. Let us master English vocabulary together!', 'en-US')}
                style={[styles.testBtn, { backgroundColor: colors.infoSoft, borderColor: colors.info }]}
              >
                <Ionicons name="volume-high" size={14} color={colors.info} />
                <Text style={{ color: colors.info, fontSize: 12, fontWeight: '800' }}>Nghe thử Anh</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => speakVietnamese('Xin chào! Đây là giọng đọc tiếng Việt biểu cảm của hệ thống OxVocab.')}
                style={[styles.testBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
              >
                <Ionicons name="volume-high" size={14} color={colors.accentLight} />
                <Text style={{ color: colors.accentLight, fontSize: 12, fontWeight: '800' }}>Nghe thử Việt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  speakBilingual('Welcome to OxVocab! Hệ thống chuyển đổi mượt mà giữa tiếng Anh và tiếng Việt.')
                }
                style={[styles.testBtn, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
              >
                <Ionicons name="musical-notes" size={14} color={colors.goldLight} />
                <Text style={{ color: colors.goldLight, fontSize: 12, fontWeight: '800' }}>Song ngữ Anh–Việt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  speakBilingual(
                    'Hôm nay chúng ta học cụm từ "break the ice", nghĩa là phá vỡ sự ngại ngùng. Ví dụ: She told a funny story to break the ice!'
                  )
                }
                style={[styles.testBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Ionicons name="sparkles" size={14} color={colors.accentLight} />
                <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '800' }}>Hội thoại AI</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleSaveVoice}
              disabled={savingAudio}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              {savingAudio ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.primaryText}>Lưu & Đồng bộ Giọng đọc</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* ================= TAB 3: ACCOUNT & SYSTEM SETTINGS ================= */}
      {activeSection === 'account' ? (
        <View style={{ gap: 11 }}>
          {/* Theme & Server LAN */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Giao diện & Máy chủ</Text>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontSize: 13.5, fontWeight: '800' }}>
                  Giao diện Emerald Dark
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 11.5 }}>
                  Nền tối bảo vệ mắt, đồng bộ với bản Web
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={handleToggleTheme}
                trackColor={{ true: colors.accent, false: colors.bgSurface }}
                thumbColor="#FFFFFF"
              />
            </View>

            <TouchableOpacity
              onPress={() => setConfigOpen(true)}
              style={[styles.rowBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
            >
              <Ionicons name="server-outline" size={17} color={colors.info} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '800' }}>Cấu hình Server Backend</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11.5 }} numberOfLines={1}>
                  {getApiBaseUrl()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            {(isAdmin || isStaff) && (
              <TouchableOpacity
                onPress={() => navigation.navigate('AdminDashboard')}
                style={[styles.rowBtn, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]}
              >
                <Ionicons name="shield-checkmark" size={17} color={colors.danger} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '900' }}>
                    Chuyển sang Quản trị viên (Admin)
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11.5 }}>
                    Mở đủ 11 màn hình quản trị OxVocab
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.danger} />
              </TouchableOpacity>
            )}
          </View>

          {/* Edit Personal Info */}
          {isAuthenticated ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Thông tin cá nhân</Text>
              <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Chọn nhanh Avatar:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {PRESET_AVATARS.map((ava) => (
                  <TouchableOpacity
                    key={ava}
                    onPress={() => setAvatarUrl(ava)}
                    style={[
                      styles.presetAvaWrap,
                      { borderColor: avatarUrl === ava ? colors.accent : colors.border },
                    ]}
                  >
                    <Image source={{ uri: ava }} style={styles.presetAvaImg} />
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Họ và tên</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Nhập họ và tên"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />

              <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Mục tiêu từ mới mỗi ngày</Text>
              <TextInput
                value={wordsPerDay}
                onChangeText={setWordsPerDay}
                keyboardType="numeric"
                placeholder="20"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />

              <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Giới thiệu ngắn (Bio công khai)</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder="Mục tiêu IELTS / TOEIC..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, { minHeight: 62, backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />

              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={saving}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryText}>Lưu thông tin cá nhân</Text>
                )}
              </TouchableOpacity>

              <View style={styles.dangerRow}>
                <TouchableOpacity
                  onPress={handleResetProgress}
                  style={[styles.outlineBtn, { borderColor: colors.danger, flex: 1 }]}
                >
                  <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '800' }}>Reset tiến độ</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={async () => {
                    await logout();
                    toast.info('Đã đăng xuất tài khoản.');
                  }}
                  style={[styles.outlineBtn, { borderColor: colors.border, flex: 1 }]}
                >
                  <Text style={{ color: colors.textPrimary, fontSize: 12.5, fontWeight: '800' }}>Đăng xuất</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <ServerConfigModal visible={configOpen} onClose={() => setConfigOpen(false)} />
      <RankRoadmapModal
        visible={rankRoadmapOpen}
        onClose={() => setRankRoadmapOpen(false)}
        currentXp={xpPoints}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 12, paddingBottom: 28, gap: 11 },
  heroCard: { borderRadius: 20, padding: 14, gap: 12 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarLetter: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  heroName: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  heroEmail: { color: 'rgba(255,255,255,0.75)', fontSize: 11.5 },
  heroBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  rankBarBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 13,
    padding: 10,
    gap: 5,
  },
  rankBarTitle: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
  rankBarXp: { color: '#FDE047', fontSize: 13, fontWeight: '900' },
  heroTrack: { height: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  heroFill: { height: '100%', borderRadius: 999 },
  rankBarSub: { color: 'rgba(255,255,255,0.72)', fontSize: 10.5 },
  heroActions: { flexDirection: 'row', gap: 8 },
  checkinBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: 12,
    paddingHorizontal: 10,
  },
  checkinText: { fontSize: 12.5, fontWeight: '900' },
  roadmapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  roadmapBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  segBar: { flexDirection: 'row', borderWidth: 1, borderRadius: 14, padding: 4, gap: 4 },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
  },
  segText: { fontSize: 12, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: { width: '48.5%', borderWidth: 1, borderRadius: 14, padding: 11, alignItems: 'center' },
  kpiVal: { fontSize: 18, fontWeight: '900' },
  kpiLbl: { fontSize: 11.5, marginTop: 2, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 16, padding: 13, gap: 9 },
  sectionTitle: { fontSize: 14.5, fontWeight: '900' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  barLabel: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  barStat: { fontSize: 11.5, fontWeight: '800' },
  track: { height: 7.5, borderRadius: 999, overflow: 'hidden' },
  trackSmall: { height: 5.5, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  cefrGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  cefrCell: { width: '31.5%', borderWidth: 1, borderRadius: 11, padding: 8, alignItems: 'center', gap: 3 },
  cefrLvl: { fontSize: 13.5, fontWeight: '900' },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 110, paddingTop: 8 },
  chartCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrap: { width: 18, height: 72, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 8 },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  heatDot: { width: 13, height: 13, borderRadius: 3 },
  shortcutsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  shortBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 9,
  },
  achWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  achPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  fieldLbl: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  row2: { flexDirection: 'row', gap: 8 },
  choiceBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 9,
    alignItems: 'center',
  },
  miniChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  emoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  emoCard: { width: '48.5%', borderWidth: 1, borderRadius: 12, padding: 9, gap: 2 },
  emoTitle: { fontSize: 12.5, fontWeight: '900' },
  emoDesc: { fontSize: 10.5 },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rateBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  testGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  testBtn: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 9,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  primaryText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '900' },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  presetAvaWrap: { borderWidth: 2, borderRadius: 24, padding: 2 },
  presetAvaImg: { width: 40, height: 40, borderRadius: 20 },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  dangerRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  outlineBtn: { borderWidth: 1, borderRadius: 11, paddingVertical: 10, alignItems: 'center' },
});
