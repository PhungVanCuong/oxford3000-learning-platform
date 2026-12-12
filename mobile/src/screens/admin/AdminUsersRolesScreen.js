import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminShell from '../../components/AdminShell';
import BaseModal from '../../components/BaseModal';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

const MODULE_LABELS = {
  flashcard_3d: 'Thẻ 3D',
  dictation: 'Nghe chép',
  writing: 'Luyện viết',
  grammar: 'Ngữ pháp',
  quiz: 'Quiz',
  arena: 'Đấu trường',
};

export default function AdminUsersRolesScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // User CRUD Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({ id: null, name: '', email: '', password: '', role: 'user', xp_points: '0', streak_days: '0' });

  // User Detail & 5-module History Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetail, setUserDetail] = useState(null);
  const [userHistory, setUserHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Role & Permissions Modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleForm, setRoleForm] = useState({ userId: null, name: '', role: 'user', permissions: [] });

  // Broadcast Modal
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '', level: 'info' });

  const loadUsersAndPerms = async (q = search) => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([
        apiClient.get('/api/admin/users', { params: { per_page: 50, search: q.trim() || undefined } }),
        apiClient.get('/api/admin/permissions').catch(() => null),
      ]);
      const uList = uRes.data?.data?.users || uRes.data?.data?.data || uRes.data?.data || [];
      setUsers(Array.isArray(uList) ? uList : []);
      if (pRes?.data?.data?.roles) setRoles(pRes.data.data.roles);
      if (pRes?.data?.data?.permissions) setPermissions(pRes.data.data.permissions);
    } catch {
      toast.error('Không tải được danh sách học viên.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsersAndPerms('');
  }, []);

  const openUserModal = (u = null) => {
    if (u) {
      setUserForm({
        id: u.id,
        name: u.name || '',
        email: u.email || '',
        password: '',
        role: u.role || 'user',
        xp_points: String(u.xp_points ?? 0),
        streak_days: String(u.streak_days ?? 0),
      });
    } else {
      setUserForm({ id: null, name: '', email: '', password: '', role: 'user', xp_points: '0', streak_days: '1' });
    }
    setUserModalOpen(true);
  };

  const saveUser = async () => {
    if (!userForm.name.trim() || !userForm.email.trim()) {
      toast.warning('Nhập đầy đủ Tên và Email.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        xp_points: Number(userForm.xp_points || 0),
        streak_days: Number(userForm.streak_days || 0),
      };
      if (userForm.password.trim()) payload.password = userForm.password.trim();
      if (userForm.id) {
        await apiClient.put(`/api/admin/users/${userForm.id}`, payload);
        toast.success(`Đã cập nhật "${payload.name}"!`);
      } else {
        await apiClient.post('/api/admin/users', { ...payload, password: payload.password || '123456' });
        toast.success(`Đã tạo tài khoản "${payload.name}"!`);
      }
      setUserModalOpen(false);
      loadUsersAndPerms();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu người dùng.');
    }
    setSaving(false);
  };

  const openUserDetail = async (u, moduleType = 'all') => {
    setSelectedUser(u);
    setHistoryFilter(moduleType);
    setDetailModalOpen(true);
    try {
      const [dRes, hRes] = await Promise.all([
        apiClient.get(`/api/admin/users/${u.id}`).catch(() => null),
        apiClient.get(`/api/admin/users/${u.id}/learning-history`, {
          params: { module_type: moduleType !== 'all' ? moduleType : undefined, per_page: 25 },
        }).catch(() => null),
      ]);
      setUserDetail(dRes?.data?.data || null);
      const items = hRes?.data?.data?.items || hRes?.data?.data?.histories || hRes?.data?.data || [];
      setUserHistory(Array.isArray(items) ? items : []);
    } catch {}
  };

  const toggleLock = async (u) => {
    try {
      const res = await apiClient.post(`/api/admin/users/${u.id}/toggle-lock`);
      toast.info(res.data?.message || 'Đã đổi trạng thái khóa.');
      loadUsersAndPerms();
    } catch {
      toast.error('Không thay đổi được trạng thái khóa.');
    }
  };

  const resetProgress = (u) => {
    Alert.alert('Reset tiến độ?', `Đặt lại XP & tiến độ học của ${u.name}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.post(`/api/admin/users/${u.id}/reset-progress`);
            toast.info(`Đã reset tiến độ của ${u.name}.`);
            loadUsersAndPerms();
          } catch {
            toast.error('Không thể reset tiến độ.');
          }
        },
      },
    ]);
  };

  const deleteUser = (u) => {
    Alert.alert('Xóa tài khoản?', `Xóa vĩnh viễn "${u.name}" (${u.email})?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/users/${u.id}`);
            toast.info('Đã xóa tài khoản.');
            loadUsersAndPerms();
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Không xóa được tài khoản.');
          }
        },
      },
    ]);
  };

  const openRoleModal = (u) => {
    setRoleForm({
      userId: u.id,
      name: u.name,
      role: u.role || 'user',
      permissions: Array.isArray(u.permissions) ? [...u.permissions] : [],
    });
    setRoleModalOpen(true);
  };

  const togglePermKey = (key) => {
    setRoleForm((f) => {
      const exists = f.permissions.includes(key);
      return {
        ...f,
        permissions: exists ? f.permissions.filter((p) => p !== key) : [...f.permissions, key],
      };
    });
  };

  const saveUserRolePerms = async () => {
    setSaving(true);
    try {
      await apiClient.put(`/api/admin/users/${roleForm.userId}/role-permissions`, {
        role: roleForm.role,
        permissions: roleForm.permissions,
      });
      toast.success('Đã cập nhật chức vụ & phân quyền!');
      setRoleModalOpen(false);
      loadUsersAndPerms();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu phân quyền.');
    }
    setSaving(false);
  };

  const sendBroadcast = async () => {
    if (!broadcastForm.title.trim() || !broadcastForm.message.trim()) {
      toast.warning('Nhập đủ Tiêu đề & Nội dung.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/api/admin/notifications/broadcast', broadcastForm);
      toast.success('Đã phát thông báo tới toàn bộ người dùng Web & Mobile!');
      setBroadcastOpen(false);
      setBroadcastForm({ title: '', message: '', level: 'info' });
    } catch {
      toast.error('Lỗi khi phát thông báo.');
    }
    setSaving(false);
  };

  const visibleUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return String(u.name || '').toLowerCase().includes(q) || String(u.email || '').toLowerCase().includes(q);
  });

  return (
    <AdminShell
      title="Quản lý Học viên"
      subtitle={`${visibleUsers.length} tài khoản • Lịch sử & Phân quyền`}
      activeScreen="AdminUsersRoles"
      navigation={navigation}
      rightAction={
        <View style={{ flexDirection: 'row', gap: 5 }}>
          <TouchableOpacity
            onPress={() => setBroadcastOpen(true)}
            style={[styles.topActionBtn, { backgroundColor: colors.gold }]}
          >
            <Ionicons name="megaphone" size={16} color="#151e1d" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => openUserModal(null)}
            style={[styles.topActionBtn, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="person-add" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadUsersAndPerms(search)}
            placeholder="Tìm theo tên hoặc email..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13.5, color: colors.textPrimary }}
          />
          <TouchableOpacity onPress={() => loadUsersAndPerms(search)} style={[styles.searchBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>Tìm</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 20 }} /> : null}

        {visibleUsers.map((u) => (
          <View key={u.id} style={[styles.userCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15.5, fontWeight: '900', color: colors.textPrimary }}>{u.name}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>{u.email}</Text>
              </View>
              <View style={[styles.roleBadge, { backgroundColor: u.role === 'admin' ? colors.dangerSoft : colors.accentSoft }]}>
                <Text style={{ fontSize: 11, fontWeight: '900', color: u.role === 'admin' ? colors.danger : colors.accentLight }}>
                  {String(u.role || 'user').toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.goldLight }}>
                ⚡ {Number(u.xp_points ?? 0).toLocaleString('vi-VN')} XP
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                • 🔥 {u.streak_days ?? 0} ngày • {u.total_mastered_words ?? u.mastered_words ?? 0} từ • {u.total_quizzes ?? 0} quiz
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                onPress={() => openUserDetail(u)}
                style={[styles.actPill, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Text style={[styles.actText, { color: colors.info }]}>Chi tiết</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openUserModal(u)}
                style={[styles.actPill, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Text style={[styles.actText, { color: colors.textPrimary }]}>Sửa</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openRoleModal(u)}
                style={[styles.actPill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
              >
                <Text style={[styles.actText, { color: colors.goldLight }]}>Quyền</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => toggleLock(u)}
                style={[styles.actPill, { backgroundColor: u.is_locked ? colors.accentSoft : colors.dangerSoft, borderColor: colors.border }]}
              >
                <Text style={[styles.actText, { color: u.is_locked ? colors.accentLight : colors.danger }]}>
                  {u.is_locked ? 'Mở' : 'Khóa'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => resetProgress(u)}
                style={[styles.actPill, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Text style={[styles.actText, { color: colors.textSecondary }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => deleteUser(u)}
                style={[styles.actPill, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
              >
                <Text style={[styles.actText, { color: colors.danger }]}>Xóa</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Modal Tạo / Sửa User */}
      <BaseModal visible={userModalOpen} onClose={() => setUserModalOpen(false)} title={userForm.id ? 'Cập nhật Học viên' : 'Thêm Tài khoản Mới'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Họ tên *</Text>
        <TextInput value={userForm.name} onChangeText={(v) => setUserForm((f) => ({ ...f, name: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Email *</Text>
        <TextInput value={userForm.email} autoCapitalize="none" onChangeText={(v) => setUserForm((f) => ({ ...f, email: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>{userForm.id ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu'}</Text>
        <TextInput value={userForm.password} secureTextEntry onChangeText={(v) => setUserForm((f) => ({ ...f, password: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>XP</Text>
            <TextInput value={userForm.xp_points} keyboardType="numeric" onChangeText={(v) => setUserForm((f) => ({ ...f, xp_points: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Streak ngày</Text>
            <TextInput value={userForm.streak_days} keyboardType="numeric" onChangeText={(v) => setUserForm((f) => ({ ...f, streak_days: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
          </View>
        </View>
        <TouchableOpacity onPress={saveUser} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu tài khoản'}</Text>
        </TouchableOpacity>
      </BaseModal>

      {/* Modal Chi tiết Học viên & Lịch sử 5 bài tập */}
      <BaseModal visible={detailModalOpen} onClose={() => setDetailModalOpen(false)} title={`Hồ sơ: ${selectedUser?.name || ''}`}>
        {selectedUser ? (
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              XP: {Number(selectedUser.xp_points ?? 0).toLocaleString('vi-VN')} • Streak: {selectedUser.streak_days ?? 0} ngày • Chính xác TB: {selectedUser.avg_accuracy ?? 0}%
            </Text>
            {userDetail?.daily_chart ? (
              <Text style={{ fontSize: 12, color: colors.accentLight, fontWeight: '700' }}>
                Hoạt động 14 ngày gần nhất: {userDetail.daily_chart.filter((d) => d.xp > 0).length} ngày có học
              </Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {['all', 'flashcard_3d', 'dictation', 'writing', 'grammar', 'quiz', 'arena'].map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => openUserDetail(selectedUser, m)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor: historyFilter === m ? colors.accent : colors.bgSurface,
                    borderColor: historyFilter === m ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: historyFilter === m ? '#FFFFFF' : colors.textPrimary }}>
                    {m === 'all' ? 'Tất cả' : MODULE_LABELS[m] || m}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {userHistory.length === 0 ? (
              <Text style={{ fontSize: 12.5, color: colors.textMuted, paddingVertical: 12 }}>
                Chưa có bản ghi lịch sử ở mục này.
              </Text>
            ) : (
              userHistory.slice(0, 12).map((h, i) => (
                <View key={h.id || i} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textPrimary }}>{h.title}</Text>
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                    {MODULE_LABELS[h.module_type] || h.module_type} • {h.accuracy_percent ?? 0}% • +{h.xp_earned ?? 0} XP
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}
      </BaseModal>

      {/* Modal Phân quyền chi tiết */}
      <BaseModal visible={roleModalOpen} onClose={() => setRoleModalOpen(false)} title={`Phân quyền: ${roleForm.name}`}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Chức vụ (Role)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {(roles.length > 0 ? roles.map((r) => r.key) : ['user', 'tutor', 'editor', 'moderator', 'admin']).map((rk) => (
            <TouchableOpacity
              key={rk}
              onPress={() => setRoleForm((f) => ({ ...f, role: rk }))}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                backgroundColor: roleForm.role === rk ? colors.accent : colors.bgSurface,
                borderColor: roleForm.role === rk ? colors.accent : colors.border,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: roleForm.role === rk ? '#FFFFFF' : colors.textPrimary }}>{rk}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Quyền hạn chi tiết ({roleForm.permissions.length})</Text>
        {permissions.map((p) => {
          const checked = roleForm.permissions.includes(p.key);
          return (
            <TouchableOpacity
              key={p.key}
              onPress={() => togglePermKey(p.key)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border }}
            >
              <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={19} color={checked ? colors.accentLight : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>{p.name}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>{p.key}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={saveUserRolePerms} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu phân quyền'}</Text>
        </TouchableOpacity>
      </BaseModal>

      {/* Modal Broadcast Thông báo Toàn Hệ thống */}
      <BaseModal visible={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Phát thông báo Toàn hệ thống">
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tiêu đề *</Text>
        <TextInput value={broadcastForm.title} onChangeText={(v) => setBroadcastForm((f) => ({ ...f, title: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nội dung *</Text>
        <TextInput value={broadcastForm.message} multiline onChangeText={(v) => setBroadcastForm((f) => ({ ...f, message: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 80 }]} />
        <TouchableOpacity onPress={sendBroadcast} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang gửi...' : 'Phát tới Web & Mobile'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topActionBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 5,
    height: 42,
  },
  searchBtn: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 9 },
  userCard: { borderRadius: 15, borderWidth: 1, padding: 12, gap: 8 },
  roleBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
  actText: { fontSize: 11.5, fontWeight: '800' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
