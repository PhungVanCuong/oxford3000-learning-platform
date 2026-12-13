import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import BaseModal from '../../components/BaseModal';
import LearningNavHeader from '../../components/LearningNavHeader';
import RankBadge from '../../components/RankBadge';
import StreakFlameBadge from '../../components/StreakFlameBadge';
import RankRoadmapModal from '../../components/RankRoadmapModal';
import PublicProfileModal from '../../components/PublicProfileModal';
import { RANK_TIERS } from '../../utils/rankTiers';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

const CATEGORIES = [
  { key: 'vocab_3000', label: 'Oxford 3000' },
  { key: 'curriculum', label: '25 Chủ đề IELTS' },
  { key: 'grammar', label: 'Ngữ pháp CEFR' },
];

const CEFR_OPTIONS = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const BOARD_TYPES = [
  { key: 'xp', label: '🌟 Tổng XP' },
  { key: 'arena', label: '⚔️ Đấu trường' },
  { key: 'vocab', label: '📚 Từ vựng' },
  { key: 'streak', label: '🔥 Streak' },
  { key: 'grammar', label: '📘 Ngữ pháp' },
];

const PERIOD_TABS = [
  { key: 'today', label: 'Hôm nay' },
  { key: 'week', label: 'Tuần' },
  { key: 'month', label: 'Tháng' },
  { key: 'all', label: 'Tất cả' },
];

export default function ArenaScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const toast = useToast();

  const [mainTab, setMainTab] = useState('rooms'); // 'rooms' | 'leaderboard'

  // Rooms state
  const [rooms, setRooms] = useState([]);
  const [roomsPage, setRoomsPage] = useState(1);
  const [roomsLastPage, setRoomsLastPage] = useState(1);
  const [roomSearch, setRoomSearch] = useState('');
  const [roomCategoryFilter, setRoomCategoryFilter] = useState('all');
  const [bannerStats, setBannerStats] = useState({ total_learners: 0, total_system_xp: 0, open_rooms_count: 0 });
  const [loadingRooms, setLoadingRooms] = useState(true);

  // Leaderboard state
  const [lbBoardType, setLbBoardType] = useState('xp');
  const [lbPeriod, setLbPeriod] = useState('all');
  const [lbTier, setLbTier] = useState('all');
  const [lbSearch, setLbSearch] = useState('');
  const [lbPage, setLbPage] = useState(1);
  const [lbLastPage, setLbLastPage] = useState(1);
  const [topThree, setTopThree] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loadingLb, setLoadingLb] = useState(false);
  const [rankRoadmapOpen, setRankRoadmapOpen] = useState(false);
  const [publicUserId, setPublicUserId] = useState(null);

  // Join & Password modal
  const [joinCode, setJoinCode] = useState('');
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pendingJoinCode, setPendingJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');

  // Full Create Room Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [category, setCategory] = useState('vocab_3000');
  const [cefrLevel, setCefrLevel] = useState('ALL');
  const [questionCount, setQuestionCount] = useState(10);
  const [timePerQ, setTimePerQ] = useState(15);
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [isPrivate, setIsPrivate] = useState(false);
  const [roomPassword, setRoomPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const loadRooms = async (targetPage = roomsPage) => {
    setLoadingRooms(true);
    try {
      const res = await apiClient.get('/api/arena/rooms', {
        params: {
          page: targetPage,
          per_page: 10,
          search: roomSearch.trim() || undefined,
          category: roomCategoryFilter !== 'all' ? roomCategoryFilter : undefined,
        },
      });
      setRooms(Array.isArray(res.data?.data) ? res.data.data : []);
      if (res.data?.banner_stats) setBannerStats(res.data.banner_stats);
      const pg = res.data?.pagination || {};
      setRoomsPage(Number(pg.current_page || pg.page || targetPage));
      setRoomsLastPage(Number(pg.last_page || pg.total_pages || 1));
    } catch {}
    setLoadingRooms(false);
  };

  const loadLeaderboard = async (
    targetPage = lbPage,
    period = lbPeriod,
    q = lbSearch,
    boardType = lbBoardType,
    tier = lbTier
  ) => {
    setLoadingLb(true);
    try {
      const res = await apiClient.get('/api/leaderboard', {
        params: {
          board_type: boardType,
          type: boardType,
          period,
          tier: tier !== 'all' ? tier : undefined,
          page: targetPage,
          per_page: 15,
          search: q.trim() || undefined,
        },
      });
      const d = res.data?.data || {};
      setLeaderboard(Array.isArray(d.leaderboard) ? d.leaderboard : []);
      setTopThree(Array.isArray(d.top_three) ? d.top_three : []);
      setMyRank(d.my_rank || null);
      if (d.total_learners !== undefined) {
        setBannerStats((prev) => ({
          total_learners: d.total_learners ?? prev.total_learners,
          total_system_xp: d.total_system_xp ?? prev.total_system_xp,
          open_rooms_count: d.open_rooms_count ?? prev.open_rooms_count,
        }));
      }
      const pg = d.pagination || {};
      setLbPage(Number(pg.current_page || pg.page || targetPage));
      setLbLastPage(Number(pg.last_page || pg.total_pages || 1));
    } catch {}
    setLoadingLb(false);
  };

  useEffect(() => {
    loadRooms(1);
    loadLeaderboard(1, lbPeriod, '');
  }, [isAuthenticated]);

  useEffect(() => {
    loadRooms(1);
  }, [roomCategoryFilter]);

  useEffect(() => {
    loadLeaderboard(1, lbPeriod, lbSearch, lbBoardType, lbTier);
  }, [lbPeriod, lbBoardType, lbTier]);

  const handleCreateRoom = async () => {
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để tạo phòng Đấu trường và thi đấu cùng bạn bè Web & Mobile.');
      return;
    }
    if (isPrivate && !roomPassword.trim()) {
      toast.warning('Nhập mật khẩu cho phòng riêng tư.');
      return;
    }
    setCreating(true);
    try {
      const res = await apiClient.post('/api/arena/rooms', {
        room_name: roomName.trim() || undefined,
        category,
        cefr_level: cefrLevel,
        question_count: questionCount,
        time_per_question: timePerQ,
        xp_per_question: 15,
        max_players: maxPlayers,
        is_private: isPrivate,
        password: isPrivate ? roomPassword.trim() : undefined,
      });
      const room = res.data?.data?.room || res.data?.data;
      if (room?.id || room?.room_code) {
        setCreateOpen(false);
        setRoomName('');
        setRoomPassword('');
        setIsPrivate(false);
        navigation.navigate('ArenaRoom', { roomId: room.id || room.room_code, roomCode: room.room_code });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không tạo được phòng đấu lúc này.');
    } finally {
      setCreating(false);
    }
  };

  const executeJoin = async (code, password = '') => {
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để tham gia phòng Đấu trường.');
      return;
    }
    try {
      const res = await apiClient.post('/api/arena/rooms/join', {
        room_code: code,
        password: password || undefined,
      });
      const room = res.data?.data?.room || res.data?.data;
      if (room?.id || room?.room_code) {
        setJoinCode('');
        setPwdModalOpen(false);
        setJoinPassword('');
        navigation.navigate('ArenaRoom', { roomId: room.id || room.room_code, roomCode: room.room_code });
      }
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tìm thấy phòng hoặc mật khẩu chưa đúng.';
      if (err?.response?.status === 403 && !pwdModalOpen) {
        setPendingJoinCode(code);
        setPwdModalOpen(true);
      } else {
        toast.error(msg);
      }
    }
  };

  const handleJoinRoom = (roomOrCode) => {
    if (roomOrCode && typeof roomOrCode === 'object') {
      if (roomOrCode.has_password || roomOrCode.is_private) {
        setPendingJoinCode(roomOrCode.room_code);
        setJoinPassword('');
        setPwdModalOpen(true);
      } else {
        executeJoin(roomOrCode.room_code);
      }
      return;
    }
    const target = String(roomOrCode || joinCode).trim();
    if (!target) {
      toast.warning('Nhập mã phòng (VD: OX1234).');
      return;
    }
    executeJoin(target);
  };

  const p1 = topThree[0] || null;
  const p2 = topThree[1] || null;
  const p3 = topThree[2] || null;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loadingRooms || loadingLb}
          onRefresh={() => {
            loadRooms(roomsPage);
            loadLeaderboard(lbPage, lbPeriod, lbSearch);
          }}
        />
      }
    >
      <LearningNavHeader
        badge="ĐẤU TRƯỜNG & BẢNG VÀNG"
        title="Classroom Quiz Arena (Web + Mobile)"
        subtitle="Thi đấu trực tiếp xuyên nền tảng & xếp hạng Cao thủ thời gian thực"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
      />

      {/* Banner 3 chỉ số WCAG AA */}
      <LinearGradient
        colors={['#0a3629', '#131d1c']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bannerCard}
      >
        <View style={styles.bannerStatsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statValGold}>{Number(bannerStats.total_learners || 0).toLocaleString('vi-VN')}</Text>
            <Text style={styles.statLbl}>Học viên</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statCell}>
            <Text style={styles.statValGold}>{Number(bannerStats.total_system_xp || 0).toLocaleString('vi-VN')}</Text>
            <Text style={styles.statLbl}>Tổng XP</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statCell}>
            <Text style={styles.statValWhite}>{bannerStats.open_rooms_count ?? rooms.length}</Text>
            <Text style={styles.statLbl}>Phòng mở</Text>
          </View>
        </View>

        <TouchableOpacity onPress={() => setCreateOpen(true)} style={styles.createBtn}>
          <Ionicons name="add-circle" size={17} color="#151e1d" />
          <Text style={styles.createBtnText}>Tạo phòng thi đấu mới</Text>
        </TouchableOpacity>
      </LinearGradient>

      {/* 2 Tab chính: Phòng Đấu Trường | Bảng Vàng Cao Thủ */}
      <View style={[styles.mainTabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setMainTab('rooms')}
          style={[styles.mainTabBtn, { backgroundColor: mainTab === 'rooms' ? colors.accent : 'transparent' }]}
        >
          <Ionicons name="game-controller-outline" size={15} color={mainTab === 'rooms' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.mainTabText, { color: mainTab === 'rooms' ? '#FFFFFF' : colors.textSecondary }]}>
            Phòng mở ({rooms.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMainTab('leaderboard')}
          style={[styles.mainTabBtn, { backgroundColor: mainTab === 'leaderboard' ? colors.accent : 'transparent' }]}
        >
          <Ionicons name="trophy-outline" size={15} color={mainTab === 'leaderboard' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.mainTabText, { color: mainTab === 'leaderboard' ? '#FFFFFF' : colors.textSecondary }]}>
            Bảng Vàng Cao Thủ
          </Text>
        </TouchableOpacity>
      </View>

      {mainTab === 'rooms' ? (
        <>
          {/* Tham gia nhanh bằng mã phòng */}
          <View style={[styles.joinBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <TextInput
              value={joinCode}
              onChangeText={setJoinCode}
              autoCapitalize="characters"
              placeholder="Nhập mã phòng (VD: OX8A2B)..."
              placeholderTextColor={colors.textMuted}
              style={[styles.joinInput, { color: colors.textPrimary }]}
            />
            <TouchableOpacity onPress={() => handleJoinRoom()} style={[styles.joinBtn, { backgroundColor: colors.accent }]}>
              <Text style={styles.joinBtnText}>Vào phòng</Text>
            </TouchableOpacity>
          </View>

          {/* Bộ lọc phòng theo thể loại & tên */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {[{ key: 'all', label: 'Tất cả' }, ...CATEGORIES].map((cat) => (
              <TouchableOpacity
                key={cat.key}
                onPress={() => setRoomCategoryFilter(cat.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: roomCategoryFilter === cat.key ? colors.gold : colors.bgCard,
                    borderColor: roomCategoryFilter === cat.key ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: roomCategoryFilter === cat.key ? '#151e1d' : colors.textPrimary }}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={[styles.searchRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Ionicons name="search" size={15} color={colors.textMuted} />
            <TextInput
              value={roomSearch}
              onChangeText={setRoomSearch}
              onSubmitEditing={() => loadRooms(1)}
              placeholder="Tìm tên phòng hoặc mã phòng..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 13, color: colors.textPrimary }}
            />
            <TouchableOpacity onPress={() => loadRooms(1)}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>Lọc</Text>
            </TouchableOpacity>
          </View>

          {loadingRooms ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 18 }} />
          ) : rooms.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Hiện chưa có phòng nào đang mở. Bấm "Tạo phòng thi đấu mới" để mời bạn bè Web & Mobile!
              </Text>
            </View>
          ) : (
            rooms.map((room) => (
              <View key={room.id} style={[styles.roomCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.roomBadges}>
                    <View style={[styles.codePill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: colors.goldLight }}>{room.room_code}</Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: colors.accentSoft }]}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.accentLight }}>
                        {room.status === 'waiting' ? 'Đang chờ' : room.status === 'playing' ? 'Đang đấu' : 'Đếm ngược'}
                      </Text>
                    </View>
                    {room.has_password || room.is_private ? (
                      <View style={[styles.statusPill, { backgroundColor: colors.dangerSoft }]}>
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.danger }}>🔒 Khóa</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>{room.room_name || room.title}</Text>
                  <Text style={[styles.roomSub, { color: colors.textSecondary }]}>
                    {room.host_name} • {room.participants_count || 0}/{room.max_players || 20} người • {room.total_questions || 10} câu ({room.time_per_question || 15}s) • {room.cefr_level || 'ALL'}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleJoinRoom(room)}
                  style={[styles.enterBtn, { backgroundColor: colors.accent }]}
                >
                  <Text style={styles.enterText}>Vào</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {roomsLastPage > 1 ? (
            <View style={styles.pagerRow}>
              <TouchableOpacity
                disabled={roomsPage <= 1}
                onPress={() => loadRooms(roomsPage - 1)}
                style={[styles.pagerBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: roomsPage <= 1 ? 0.45 : 1 }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>← Trước</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textSecondary }}>
                Trang {roomsPage} / {roomsLastPage}
              </Text>
              <TouchableOpacity
                disabled={roomsPage >= roomsLastPage}
                onPress={() => loadRooms(roomsPage + 1)}
                style={[styles.pagerBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: roomsPage >= roomsLastPage ? 0.45 : 1 }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>Sau →</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </>
      ) : (
        /* ================= TAB BẢNG VÀNG CAO THỦ 10 BẬC RANK ================= */
        <View style={{ gap: 10 }}>
          {/* 5 Loại BXH */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {BOARD_TYPES.map((bt) => {
              const active = lbBoardType === bt.key;
              return (
                <TouchableOpacity
                  key={bt.key}
                  onPress={() => setLbBoardType(bt.key)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? colors.accent : colors.bgCard,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : colors.textPrimary }}>
                    {bt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* 4 Mốc thời gian: Hôm nay / Tuần / Tháng / Tất cả */}
          <View style={[styles.periodRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            {PERIOD_TABS.map((p) => (
              <TouchableOpacity
                key={p.key}
                onPress={() => setLbPeriod(p.key)}
                style={[styles.periodBtn, { backgroundColor: lbPeriod === p.key ? colors.gold : 'transparent' }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '900', color: lbPeriod === p.key ? '#151e1d' : colors.textSecondary }}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Lọc 10 Bậc Rank + Nút Lộ trình 10 bậc */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => setRankRoadmapOpen(true)}
              style={[styles.catChip, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '900', color: colors.goldLight }}>🛡️ 10 Bậc Rank</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLbTier('all')}
              style={[
                styles.catChip,
                {
                  backgroundColor: lbTier === 'all' ? colors.accent : colors.bgCard,
                  borderColor: lbTier === 'all' ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: lbTier === 'all' ? '#FFFFFF' : colors.textPrimary }}>
                Tất cả bậc
              </Text>
            </TouchableOpacity>
            {[...RANK_TIERS].reverse().map((t) => {
              const active = lbTier === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setLbTier(t.key)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? t.primary : colors.bgCard,
                      borderColor: active ? t.secondary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? '#FFFFFF' : t.secondary }}>
                    {t.name_vi}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Tìm kiếm học viên trên Bảng Vàng */}
          <View style={[styles.searchRow, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Ionicons name="search" size={15} color={colors.textMuted} />
            <TextInput
              value={lbSearch}
              onChangeText={setLbSearch}
              onSubmitEditing={() => loadLeaderboard(1, lbPeriod, lbSearch, lbBoardType, lbTier)}
              placeholder="Tìm tên cao thủ (Ấn avatar để xem hồ sơ)..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 13, color: colors.textPrimary }}
            />
            <TouchableOpacity onPress={() => loadLeaderboard(1, lbPeriod, lbSearch, lbBoardType, lbTier)}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>Tìm</Text>
            </TouchableOpacity>
          </View>

          {/* Podium Top 3 Cao Thủ (Ấn vào mở Hồ sơ công khai) */}
          {topThree.length > 0 && lbPage === 1 && !lbSearch.trim() ? (
            <View style={[styles.podiumBox, { backgroundColor: colors.bgCard, borderColor: colors.goldBorder }]}>
              {[
                { item: p2, medal: '🥈', rank: 2, height: 74 },
                { item: p1, medal: '👑', rank: 1, height: 96 },
                { item: p3, medal: '🥉', rank: 3, height: 64 },
              ].map((slot) =>
                slot.item ? (
                  <TouchableOpacity
                    key={slot.rank}
                    onPress={() => setPublicUserId(slot.item.user_id || slot.item.id)}
                    activeOpacity={0.82}
                    style={styles.podiumCol}
                  >
                    <Text style={{ fontSize: slot.rank === 1 ? 20 : 16 }}>{slot.medal}</Text>
                    <RankBadge rankInfo={slot.item.rank_info} xp={slot.item.xp_points} showLabel={false} size="sm" />
                    <Text style={[styles.podiumName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {slot.item.name}
                    </Text>
                    <Text style={{ fontSize: 10.5, fontWeight: '900', color: colors.goldLight }}>
                      {lbBoardType === 'vocab'
                        ? `${slot.item.mastered_words || 0} từ`
                        : lbBoardType === 'streak'
                        ? `${slot.item.streak_days || 0} ngày`
                        : lbBoardType === 'arena'
                        ? `${slot.item.arena_score || 0} đ`
                        : lbBoardType === 'grammar'
                        ? `${slot.item.completed_grammars || 0} bài`
                        : `${Number(slot.item.period_xp ?? slot.item.xp_points ?? 0).toLocaleString('vi-VN')} XP`}
                    </Text>
                    <View
                      style={[
                        styles.podiumBar,
                        {
                          height: slot.height,
                          backgroundColor: slot.rank === 1 ? colors.goldSoft : colors.accentSoft,
                          borderColor: slot.rank === 1 ? colors.gold : colors.accentBorder,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 15, fontWeight: '900', color: slot.rank === 1 ? colors.goldLight : colors.accentLight }}>
                        #{slot.rank}
                      </Text>
                      <StreakFlameBadge days={slot.item.streak_days || 0} flameInfo={slot.item.streak_flame} size="sm" showLabel={false} />
                    </View>
                  </TouchableOpacity>
                ) : null
              )}
            </View>
          ) : null}

          {/* Thẻ Thứ Hạng Của Tôi (My Rank Bar) */}
          {myRank ? (
            <TouchableOpacity
              onPress={() => setPublicUserId(myRank.user_id || myRank.id)}
              style={[styles.myRankBar, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
            >
              <View style={[styles.myRankBadge, { backgroundColor: colors.accent }]}>
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>#{myRank.rank}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textPrimary }}>
                  Hạng của bạn: {myRank.name}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                  <RankBadge rankInfo={myRank.rank_info} xp={myRank.xp_points} size="sm" />
                  <StreakFlameBadge days={myRank.streak_days || 0} flameInfo={myRank.streak_flame} size="sm" />
                </View>
              </View>
              <Text style={{ fontSize: 13.5, fontWeight: '900', color: colors.goldLight }}>
                {Number(myRank.period_xp ?? myRank.xp_points ?? 0).toLocaleString('vi-VN')} XP
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Danh sách xếp hạng phân trang (Ấn vào bất kỳ ai mở Hồ sơ công khai) */}
          {loadingLb ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 18 }} />
          ) : (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              {leaderboard.map((u, idx) => (
                <TouchableOpacity
                  key={u.user_id || idx}
                  onPress={() => setPublicUserId(u.user_id || u.id)}
                  activeOpacity={0.78}
                  style={[
                    styles.lbRow,
                    {
                      borderBottomColor: colors.border,
                      backgroundColor: u.is_current_user ? colors.accentSoft : 'transparent',
                      borderRadius: u.is_current_user ? 10 : 0,
                      paddingHorizontal: u.is_current_user ? 8 : 2,
                    },
                  ]}
                >
                  <Text style={[styles.lbRank, { color: Number(u.rank) <= 3 ? colors.goldLight : colors.textSecondary }]}>
                    #{u.rank || idx + 1}
                  </Text>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.lbName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {u.name} {u.is_current_user ? '(Bạn)' : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                      <RankBadge rankInfo={u.rank_info} xp={u.xp_points} size="sm" />
                      <StreakFlameBadge days={u.streak_days || 0} flameInfo={u.streak_flame} size="sm" />
                    </View>
                  </View>
                  <Text style={[styles.lbXp, { color: colors.accentLight }]}>
                    {lbBoardType === 'vocab'
                      ? `${u.mastered_words || 0} từ`
                      : lbBoardType === 'streak'
                      ? `${u.streak_days || 0} ngày`
                      : lbBoardType === 'arena'
                      ? `${u.arena_score || 0} đ`
                      : lbBoardType === 'grammar'
                      ? `${u.completed_grammars || 0} bài`
                      : `${Number(u.period_xp ?? u.xp_points ?? 0).toLocaleString('vi-VN')} XP`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {lbLastPage > 1 ? (
            <View style={styles.pagerRow}>
              <TouchableOpacity
                disabled={lbPage <= 1}
                onPress={() => loadLeaderboard(lbPage - 1, lbPeriod, lbSearch, lbBoardType, lbTier)}
                style={[styles.pagerBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: lbPage <= 1 ? 0.45 : 1 }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>← Trước</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textSecondary }}>
                Trang {lbPage} / {lbLastPage}
              </Text>
              <TouchableOpacity
                disabled={lbPage >= lbLastPage}
                onPress={() => loadLeaderboard(lbPage + 1, lbPeriod, lbSearch, lbBoardType, lbTier)}
                style={[styles.pagerBtn, { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: lbPage >= lbLastPage ? 0.45 : 1 }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>Sau →</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      )}

      {/* Modal Tạo Phòng Đầy Đủ Tùy Chọn */}
      <BaseModal visible={createOpen} onClose={() => setCreateOpen(false)} title="Tạo phòng Đấu trường mới">
        <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Tên phòng thi đấu</Text>
          <TextInput
            value={roomName}
            onChangeText={setRoomName}
            placeholder="VD: Đấu trường Oxford buổi tối"
            placeholderTextColor={colors.textMuted}
            style={[styles.modalInput, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Chủ đề / Bộ đề thi đấu</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[
                  styles.optPill,
                  {
                    backgroundColor: category === c.key ? colors.accent : colors.bgSurface,
                    borderColor: category === c.key ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: category === c.key ? '#FFFFFF' : colors.textPrimary }}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Cấp độ CEFR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {CEFR_OPTIONS.map((lvl) => (
              <TouchableOpacity
                key={lvl}
                onPress={() => setCefrLevel(lvl)}
                style={[
                  styles.optPill,
                  {
                    backgroundColor: cefrLevel === lvl ? colors.gold : colors.bgSurface,
                    borderColor: cefrLevel === lvl ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: cefrLevel === lvl ? '#151e1d' : colors.textPrimary }}>
                  {lvl === 'ALL' ? 'Tổng hợp' : lvl}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Số câu hỏi: {questionCount} câu</Text>
          <View style={styles.qCountRow}>
            {[5, 10, 15, 20].map((cnt) => (
              <TouchableOpacity
                key={cnt}
                onPress={() => setQuestionCount(cnt)}
                style={[
                  styles.qPill,
                  {
                    backgroundColor: questionCount === cnt ? colors.accent : colors.bgSurface,
                    borderColor: questionCount === cnt ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: questionCount === cnt ? '#FFFFFF' : colors.textPrimary }}>
                  {cnt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Thời gian mỗi câu: {timePerQ} giây</Text>
          <View style={styles.qCountRow}>
            {[10, 15, 20, 30].map((sec) => (
              <TouchableOpacity
                key={sec}
                onPress={() => setTimePerQ(sec)}
                style={[
                  styles.qPill,
                  {
                    backgroundColor: timePerQ === sec ? colors.info : colors.bgSurface,
                    borderColor: timePerQ === sec ? colors.info : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: timePerQ === sec ? '#FFFFFF' : colors.textPrimary }}>
                  {sec}s
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Giới hạn người chơi: {maxPlayers} người</Text>
          <View style={styles.qCountRow}>
            {[2, 4, 10, 20].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMaxPlayers(m)}
                style={[
                  styles.qPill,
                  {
                    backgroundColor: maxPlayers === m ? colors.accent : colors.bgSurface,
                    borderColor: maxPlayers === m ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: maxPlayers === m ? '#FFFFFF' : colors.textPrimary }}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.privateRow}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary, flex: 1 }}>
              Phòng riêng tư (yêu cầu mật khẩu)
            </Text>
            <Switch
              value={isPrivate}
              onValueChange={setIsPrivate}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          {isPrivate ? (
            <TextInput
              value={roomPassword}
              onChangeText={setRoomPassword}
              secureTextEntry
              placeholder="Nhập mật khẩu phòng..."
              placeholderTextColor={colors.textMuted}
              style={[styles.modalInput, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, marginBottom: 10 }]}
            />
          ) : null}

          <TouchableOpacity
            onPress={handleCreateRoom}
            disabled={creating}
            style={[styles.modalSubmitBtn, { backgroundColor: colors.accent, marginTop: 10 }]}
          >
            {creating ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.modalSubmitText}>Mở phòng & Vào sảnh chờ</Text>}
          </TouchableOpacity>
        </ScrollView>
      </BaseModal>

      {/* Modal Nhập Mật Khẩu Phòng Riêng Tư */}
      <BaseModal visible={pwdModalOpen} onClose={() => setPwdModalOpen(false)} title={`Phòng riêng tư (${pendingJoinCode})`}>
        <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Nhập mật khẩu phòng để tham gia</Text>
        <TextInput
          value={joinPassword}
          onChangeText={setJoinPassword}
          secureTextEntry
          placeholder="Mật khẩu phòng..."
          placeholderTextColor={colors.textMuted}
          style={[styles.modalInput, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, marginBottom: 12 }]}
        />
        <TouchableOpacity
          onPress={() => executeJoin(pendingJoinCode, joinPassword)}
          style={[styles.modalSubmitBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.modalSubmitText}>Xác nhận vào phòng</Text>
        </TouchableOpacity>
      </BaseModal>

      <PublicProfileModal
        visible={!!publicUserId}
        userId={publicUserId}
        onClose={() => setPublicUserId(null)}
      />

      <RankRoadmapModal
        visible={rankRoadmapOpen}
        onClose={() => setRankRoadmapOpen(false)}
        currentXp={myRank?.xp_points || 0}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 12, paddingBottom: 36, gap: 11 },
  bannerCard: { borderRadius: 18, padding: 14, gap: 11, borderWidth: 1, borderColor: '#2f5c4b' },
  bannerStatsRow: { flexDirection: 'row', alignItems: 'center' },
  statCell: { flex: 1, alignItems: 'center' },
  statValGold: { color: '#fbbf24', fontSize: 17, fontWeight: '900' },
  statValWhite: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  statLbl: { color: '#CBD5E1', fontSize: 11, fontWeight: '600', marginTop: 2 },
  statSep: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.2)' },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fbbf24',
    paddingVertical: 10,
    borderRadius: 11,
  },
  createBtnText: { color: '#151e1d', fontSize: 13.5, fontWeight: '900' },

  mainTabBar: { flexDirection: 'row', borderRadius: 13, borderWidth: 1, padding: 4, gap: 4 },
  mainTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  mainTabText: { fontSize: 12.5, fontWeight: '800' },

  joinBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 11,
    paddingRight: 5,
    height: 44,
  },
  joinInput: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  joinBtn: { paddingHorizontal: 13, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  joinBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 40,
  },
  emptyCard: { borderRadius: 15, borderWidth: 1, padding: 20 },
  emptyText: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 15,
    borderWidth: 1,
    padding: 12,
  },
  roomBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  codePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  roomTitle: { fontSize: 14.5, fontWeight: '800' },
  roomSub: { fontSize: 11.5 },
  enterBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  enterText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },

  periodRow: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  periodBtn: { flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: 'center' },
  podiumBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  podiumCol: { flex: 1, alignItems: 'center', gap: 3 },
  podiumName: { fontSize: 12, fontWeight: '800', textAlign: 'center' },
  podiumBar: {
    width: '100%',
    borderRadius: 11,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    gap: 2,
  },
  myRankBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 11,
  },
  myRankBadge: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 4 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8, borderBottomWidth: 1 },
  lbRank: { width: 32, fontSize: 13, fontWeight: '900' },
  lbName: { fontSize: 13.5, fontWeight: '800' },
  lbXp: { fontSize: 12.5, fontWeight: '900' },
  pagerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  pagerBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1 },

  modalLbl: { fontSize: 12, fontWeight: '700', marginTop: 9, marginBottom: 5 },
  modalInput: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  optPill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  qCountRow: { flexDirection: 'row', gap: 7 },
  qPill: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  privateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 6 },
  modalSubmitBtn: { paddingVertical: 12, borderRadius: 11, alignItems: 'center' },
  modalSubmitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
