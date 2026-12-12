import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminShell from '../../components/AdminShell';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function AdminRolesPermissionsScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [selectedRoleKey, setSelectedRoleKey] = useState('');
  const [rolePerms, setRolePerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/admin/permissions');
      const rList = res.data?.data?.roles || [];
      const pList = res.data?.data?.permissions || [];
      setRoles(rList);
      setPermissions(pList);
      if (rList.length > 0) {
        const target = rList.find((r) => r.key === selectedRoleKey) || rList[0];
        setSelectedRoleKey(target.key);
        setRolePerms(Array.isArray(target.default_permissions) ? [...target.default_permissions] : []);
      }
    } catch {
      toast.error('Không tải được danh sách Phân quyền.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectRole = (role) => {
    setSelectedRoleKey(role.key);
    setRolePerms(Array.isArray(role.default_permissions) ? [...role.default_permissions] : []);
  };

  const togglePerm = (permKey) => {
    setRolePerms((prev) => (prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey]));
  };

  const saveRole = async () => {
    if (!selectedRoleKey) return;
    setSaving(true);
    try {
      await apiClient.put(`/api/admin/roles/${selectedRoleKey}`, { permissions: rolePerms });
      toast.success(`Đã cập nhật gói quyền cho chức vụ "${selectedRoleKey}"!`);
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi lưu phân quyền.');
    }
    setSaving(false);
  };

  const currentRole = roles.find((r) => r.key === selectedRoleKey);

  return (
    <AdminShell
      title="Phân quyền chức vụ"
      subtitle={`${roles.length} chức vụ • ${permissions.length} quyền hạn`}
      activeScreen="AdminRolesPermissions"
      navigation={navigation}
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {roles.map((r) => {
            const active = r.key === selectedRoleKey;
            return (
              <TouchableOpacity
                key={r.key}
                onPress={() => selectRole(r)}
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: active ? colors.accent : colors.bgCard,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '900', color: active ? '#FFFFFF' : colors.textPrimary }}>
                  {r.name} ({r.user_count ?? 0})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {currentRole ? (
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={{ fontSize: 15.5, fontWeight: '900', color: colors.textPrimary }}>
              {currentRole.name} ({currentRole.key})
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 2 }}>
              {currentRole.description}
            </Text>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary, marginBottom: 6 }}>
            Danh sách Quyền hạn ({rolePerms.length} đã bật)
          </Text>
          {permissions.map((p) => {
            const checked = rolePerms.includes('*') || rolePerms.includes(p.key);
            return (
              <TouchableOpacity
                key={p.key}
                onPress={() => togglePerm(p.key)}
                style={[styles.permRow, { borderBottomColor: colors.border }]}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={checked ? colors.accentLight : colors.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textPrimary }}>{p.name}</Text>
                  <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                    {p.category} • {p.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity onPress={saveRole} disabled={saving} style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
              {saving ? 'Đang lưu...' : 'Lưu gói quyền chức vụ'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  roleChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 6 },
  permRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1 },
  saveBtn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
});
