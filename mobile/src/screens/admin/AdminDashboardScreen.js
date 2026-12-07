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
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function AdminDashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAdmin, isStaff } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [sending, setSending] = useState(false);

  const loadAll = async () => {
    try {
      const [stRes, uRes, rRes] = await Promise.all([
        apiClient.get('/api/admin/stats').catch(() => null),
        apiClient.get('/api/admin/users', { params: { per_page: 10 } }).catch(() => null),
        apiClient.get('/api/admin/arena/rooms').catch(() => null),
      ]);
      if (stRes?.data?.data) setStats(stRes.data.data);
      const uList = uRes?.data?.data?.users || uRes?.data?.data?.data || uRes?.data?.data || [];
      setUsers(Array.isArray(uList) ? uList.slice(0, 10) : []);
      const rList = rRes?.data?.data?.rooms || rRes?.data?.data || [];
      setRooms(Array.isArray(rList) ? rList : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isAdmin || isStaff) loadAll();
    else setLoading(false);
  }, [isAdmin, isStaff]);

  if (!isAdmin && !isStaff) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgMain }]}>
        <Text style={[styles.warnText, { color: colors.danger }]}>Tài khoản này không có quyền truy cập Admin.</Text>
      </View>
    );
  }

  const handleToggleLock = async (userId) => {
    try {
      const res = await apiClient.post(`/api/admin/users/${userId}/toggle-lock`);
      toast.info(res.data?.message || 'Đã cập nhật trạng thái người dùng.');
      loadAll();
    } catch {
      toast.error('Không cập nhật được trạng thái tài khoản.');
    }
  };

  const handleCloseRoom = async (roomId) => {
    try {
      await apiClient.post(`/api/admin/arena/rooms/${roomId}/close`);
      toast.info('Đã đóng phòng Đấu trường.');
      loadAll();
    } catch {
      toast.error('Không đóng được phòng.');
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) {
      toast.warning('Nhập đầy đủ Tiêu đề & Nội dung thông báo.');
      return;
    }
    setSending(true);
    try {
      await apiClient.post('/api/admin/notifications/broadcast', {
        title: broadcastTitle.trim(),
        message: broadcastMsg.trim(),
        level: 'info',
      });
      toast.success('Đã phát thông báo tới toàn bộ người dùng Web & Mobile!');
      setBroadcastTitle('');
      setBroadcastMsg('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không gửi được thông báo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadAll();
          }}
        />
      }
    >
      <LearningNavHeader
        badge="ADMIN QUICK SUITE"
        title="Bảng quản trị nhanh trên Mobile"
        subtitle="Đồng bộ trực tiếp với MySQL & hệ thống Web Admin"
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 20 }} />
      ) : null}

      {/* Thống kê tổng quan */}
      {stats ? (
        <View style={styles.kpiGrid}>
          {[
            { label: 'Tổng học viên', val: stats.total_users ?? stats.users_count ?? 0, color: colors.accentLight },
            { label: 'Từ vựng', val: stats.total_vocabularies ?? stats.vocabularies_count ?? 3000, color: colors.info },
            { label: 'Ngữ pháp', val: stats.total_grammars ?? stats.grammars_count ?? 0, color: colors.goldLight },
            { label: 'Lượt Quiz', val: stats.total_quizzes ?? stats.quiz_count ?? 0, color: '#ec4899' },
          ].map((k, idx) => (
            <View key={idx} style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiVal, { color: k.color }]}>{Number(k.val).toLocaleString('vi-VN')}</Text>
              <Text style={[styles.kpiLbl, { color: colors.textSecondary }]}>{k.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Phát thông báo hệ thống */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Phát thông báo toàn hệ thống</Text>
        <TextInput
          value={broadcastTitle}
          onChangeText={setBroadcastTitle}
          placeholder="Tiêu đề thông báo..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
        />
        <TextInput
          value={broadcastMsg}
          onChangeText={setBroadcastMsg}
          multiline
          placeholder="Nội dung gửi tới tất cả tài khoản Web & Mobile..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 72 }]}
        />
        <TouchableOpacity
          onPress={handleBroadcast}
          disabled={sending}
          style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="megaphone-outline" size={17} color="#FFFFFF" />
          <Text style={styles.primaryText}>{sending ? 'Đang gửi...' : 'Phát thông báo'}</Text>
        </TouchableOpacity>
      </View>

      {/* Phòng Đấu trường đang hoạt động */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Phòng Đấu trường ({rooms.length})</Text>
        {rooms.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>Không có phòng nào đang mở.</Text>
        ) : (
          rooms.slice(0, 6).map((room) => (
            <View key={room.id} style={[styles.rowItem, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                  {room.title || room.name} ({room.room_code || room.code})
                </Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                  Trạng thái: {room.status} • {room.participants_count || 0} người
                </Text>
              </View>
              {room.status !== 'finished' && room.status !== 'closed' ? (
                <TouchableOpacity
                  onPress={() => handleCloseRoom(room.id)}
                  style={[styles.smallBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.danger }}>Đóng</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))
        )}
      </View>

      {/* Quản lý tài khoản gần đây */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Người dùng gần đây</Text>
        {users.map((u) => (
          <View key={u.id} style={[styles.rowItem, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                {u.name} ({u.role || 'user'})
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {u.email} • {u.xp_points || 0} XP
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => handleToggleLock(u.id)}
              style={[
                styles.smallBtn,
                {
                  backgroundColor: u.is_locked ? colors.accentSoft : colors.dangerSoft,
                  borderColor: u.is_locked ? colors.accentBorder : colors.dangerBorder,
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: u.is_locked ? colors.accentLight : colors.danger }}>
                {u.is_locked ? 'Mở khóa' : 'Khóa'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 36, gap: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  warnText: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.3%', borderRadius: 16, borderWidth: 1, padding: 14 },
  kpiVal: { fontSize: 22, fontWeight: '900' },
  kpiLbl: { fontSize: 12.5, marginTop: 2 },
  card: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 10 },
  cardTitle: { fontSize: 15.5, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
  },
  primaryText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  rowTitle: { fontSize: 13.5, fontWeight: '800' },
  rowSub: { fontSize: 12, marginTop: 2 },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
});
