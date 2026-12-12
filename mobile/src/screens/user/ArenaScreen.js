import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import BaseModal from '../../components/BaseModal';
import LearningNavHeader from '../../components/LearningNavHeader';
import LearningContentCards from '../../components/LearningContentCards';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function ArenaScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const toast = useToast();

  const [rooms, setRooms] = useState([]);
  const [bannerStats, setBannerStats] = useState({ total_learners: 0, total_system_xp: 0, open_rooms_count: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [creating, setCreating] = useState(false);

  const loadArena = async () => {
    try {
      const [rRes, lbRes] = await Promise.all([
        apiClient.get('/api/arena/rooms'),
        apiClient.get('/api/arena/leaderboard').catch(() => null),
      ]);
      if (rRes.data?.data) setRooms(rRes.data.data);
      if (rRes.data?.banner_stats) setBannerStats(rRes.data.banner_stats);
      const lb = lbRes?.data?.data?.leaderboard || lbRes?.data?.data || [];
      setLeaderboard(Array.isArray(lb) ? lb.slice(0, 20) : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadArena();
  }, [isAuthenticated]);

  const handleCreateRoom = async () => {
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để tạo phòng Đấu trường và thi đấu cùng bạn bè Web & Mobile.');
      return;
    }
    setCreating(true);
    try {
      const res = await apiClient.post('/api/arena/rooms', {
        room_name: roomName.trim() || undefined,
        question_count: questionCount,
        category: 'vocab_3000',
        time_per_question: 15,
        xp_per_question: 15,
      });
      const room = res.data?.data?.room || res.data?.data;
      if (room?.id || room?.room_code) {
        setCreateOpen(false);
        setRoomName('');
        navigation.navigate('ArenaRoom', { roomId: room.id || room.room_code, roomCode: room.room_code });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không tạo được phòng đấu lúc này.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (roomIdOrCode) => {
    const target = String(roomIdOrCode || joinCode).trim();
    if (!target) {
      toast.warning('Nhập mã phòng (VD: OX1234).');
      return;
    }
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để tham gia phòng Đấu trường.');
      return;
    }
    try {
      const res = await apiClient.post('/api/arena/rooms/join', { room_code: target });
      const room = res.data?.data?.room || res.data?.data;
      if (room?.id || room?.room_code) {
        setJoinCode('');
        navigation.navigate('ArenaRoom', { roomId: room.id || room.room_code, roomCode: room.room_code });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không tìm thấy phòng hoặc mật khẩu chưa đúng.');
    }
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadArena} />}
    >
      <LearningNavHeader
        badge="ĐẤU TRƯỜNG TRỰC TUYẾN"
        title="Classroom Quiz Arena (Web + Mobile)"
        subtitle="Thi đấu thời gian thực xuyên nền tảng cùng chung bảng xếp hạng MySQL"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
        rightSlot={<LearningContentCards variant="arena" size={56} />}
      />

      {/* Banner Gradient độ tương phản chuẩn WCAG AA (nền tối + chữ trắng + vàng kim nổi bật) */}
      <LinearGradient
        colors={['#0b3d2e', '#151e1d']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bannerCard}
      >
        <View style={styles.bannerStatsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statValGold}>{Number(bannerStats.total_learners || 0).toLocaleString('vi-VN')}</Text>
            <Text style={styles.statLbl}>Cao thủ thi đấu</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statCell}>
            <Text style={styles.statValGold}>{Number(bannerStats.total_system_xp || 0).toLocaleString('vi-VN')}</Text>
            <Text style={styles.statLbl}>Tổng XP tích lũy</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statCell}>
            <Text style={styles.statValWhite}>{bannerStats.open_rooms_count || rooms.length}</Text>
            <Text style={styles.statLbl}>Phòng đang mở</Text>
          </View>
        </View>

        <View style={styles.bannerActions}>
          <TouchableOpacity onPress={() => setCreateOpen(true)} style={styles.createBtn}>
            <Ionicons name="add-circle" size={17} color="#151e1d" />
            <Text style={styles.createBtnText}>Tạo phòng mới</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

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

      {/* Danh sách phòng đang hoạt động */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Phòng thi đấu đang mở</Text>
      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 20 }} />
      ) : rooms.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Hiện chưa có phòng nào đang mở. Hãy bấm "Tạo phòng mới" để mời bạn bè từ Web & Mobile!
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
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.accentLight }}>
                    {room.status === 'waiting' ? 'Đang chờ' : room.status === 'playing' ? 'Đang đấu' : 'Đếm ngược'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>{room.room_name || room.title}</Text>
              <Text style={[styles.roomSub, { color: colors.textSecondary }]}>
                Chủ phòng: {room.host_name} • {room.participants_count || 0}/{room.max_players || 20} người •{' '}
                {room.total_questions || 10} câu
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => handleJoinRoom(room.room_code)}
              style={[styles.enterBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.enterText}>Tham gia</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* Bảng vàng Top Cao Thủ */}
      {leaderboard.length > 0 ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Bảng xếp hạng Arena Top {leaderboard.length}</Text>
          {leaderboard.map((u, idx) => (
            <View key={u.user_id || u.id || idx} style={[styles.lbRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.lbRank, { color: idx < 3 ? colors.goldLight : colors.textSecondary }]}>
                #{u.rank || idx + 1}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {u.name}
                </Text>
                {u.tier_name ? (
                  <Text style={{ fontSize: 10.5, color: colors.textMuted }}>{u.tier_badge || ''} {u.tier_name}</Text>
                ) : null}
              </View>
              <Text style={[styles.lbXp, { color: colors.accentLight }]}>
                {Number(u.xp_points ?? u.xp ?? 0).toLocaleString('vi-VN')} XP
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Modal Tạo Phòng */}
      <BaseModal visible={createOpen} onClose={() => setCreateOpen(false)} title="Tạo phòng Đấu trường mới">
        <Text style={[styles.modalLbl, { color: colors.textSecondary }]}>Tên phòng thi đấu</Text>
        <TextInput
          value={roomName}
          onChangeText={setRoomName}
          placeholder="VD: Đấu trường 3000 từ vựng buổi tối"
          placeholderTextColor={colors.textMuted}
          style={[styles.modalInput, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />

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
              <Text style={{ fontSize: 13, fontWeight: '800', color: questionCount === cnt ? '#FFFFFF' : colors.textPrimary }}>
                {cnt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={handleCreateRoom}
          disabled={creating}
          style={[styles.modalSubmitBtn, { backgroundColor: colors.accent }]}
        >
          {creating ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.modalSubmitText}>Mở phòng & Vào sảnh</Text>}
        </TouchableOpacity>
      </BaseModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  bannerCard: { borderRadius: 20, padding: 16, gap: 12, borderWidth: 1, borderColor: '#2f5c4b' },
  bannerStatsRow: { flexDirection: 'row', alignItems: 'center' },
  statCell: { flex: 1, alignItems: 'center' },
  statValGold: { color: '#fbbf24', fontSize: 18, fontWeight: '900' },
  statValWhite: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  statLbl: { color: '#CBD5E1', fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  statSep: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },
  bannerActions: { flexDirection: 'row' },
  createBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#fbbf24',
    paddingVertical: 12,
    borderRadius: 12,
  },
  createBtnText: { color: '#151e1d', fontSize: 14, fontWeight: '900' },
  joinBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
  },
  joinInput: { flex: 1, fontSize: 14, fontWeight: '700', paddingVertical: 7 },
  joinBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  joinBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 22 },
  emptyText: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  roomBadges: { flexDirection: 'row', gap: 6 },
  codePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  roomTitle: { fontSize: 15, fontWeight: '800' },
  roomSub: { fontSize: 12 },
  enterBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  enterText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 8 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  lbRank: { width: 32, fontSize: 13.5, fontWeight: '900' },
  lbName: { flex: 1, fontSize: 14, fontWeight: '700' },
  lbXp: { fontSize: 13, fontWeight: '900' },
  modalLbl: { fontSize: 12.5, fontWeight: '700', marginTop: 8, marginBottom: 6 },
  modalInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  qCountRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  qPill: { flex: 1, paddingVertical: 10, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
  modalSubmitBtn: { paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  modalSubmitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
