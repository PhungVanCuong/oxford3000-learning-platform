import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function KnowledgeTreeScreen({ navigation }) {
  const { colors } = useTheme();
  const { user, isAuthenticated, fetchMe, requireLogin } = useAuth();
  const toast = useToast();

  const [treeState, setTreeState] = useState({
    watered_today: false,
    dug_today: false,
    fertilized_today: false,
    harvested_slots: [],
  });
  const [busyAction, setBusyAction] = useState(null);

  const loadState = async () => {
    try {
      const res = await apiClient.get('/api/user/tree-state');
      if (res.data?.data) setTreeState(res.data.data);
    } catch {}
  };

  useEffect(() => {
    if (isAuthenticated) loadState();
  }, [isAuthenticated]);

  const xp = Number(user?.xp_points || 0);
  const treeLevel = Math.min(30, Math.max(1, Math.floor(xp / 200) + 1));
  const canopyScale = 0.72 + (treeLevel / 30) * 0.45;
  const harvestedCount = Array.isArray(treeState.harvested_slots) ? treeState.harvested_slots.length : 0;

  const performCare = async (action, slotId = null) => {
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để chăm sóc Cây Tri Thức và nhận +XP thưởng mỗi ngày!');
      return;
    }
    setBusyAction(slotId ? `harvest_${slotId}` : action);
    try {
      const res = await apiClient.post('/api/user/study-action', { action, slot_id: slotId });
      const d = res.data?.data || {};
      await loadState();
      await fetchMe();
      if (d.already_done) {
        toast.info('Bạn đã thực hiện thao tác này hôm nay rồi!');
      } else {
        toast.xp(`Chăm sóc Cây Tri Thức thành công!`, Number(d.xp_awarded || 5));
      }
    } catch {
      toast.error('Không thực hiện được thao tác lúc này.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`CÂY TRI THỨC • CẤP ${treeLevel}/30`}
        title="Khu Vườn Tri Thức OxVocab"
        subtitle="Tích lũy XP học từ mỗi ngày để cây lớn mạnh & thu hoạch trái vàng"
        onBack={() => navigation.goBack()}
      />

      {/* Sân khấu Cây Tri Thức SVG tương tác */}
      <View style={[styles.stageCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Svg width={260} height={220} viewBox="0 0 260 220">
          {/* Nền đất cỏ */}
          <Rect x="20" y="182" width="220" height="22" rx="11" fill="#065f46" />
          {/* Thân cây */}
          <Path d="M122 184 L124 106 L136 106 L138 184 Z" fill="#92400e" />
          <Path d="M130 132 L102 108 M130 124 L156 102" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />

          {/* Tán lá phát triển theo treeLevel */}
          <Circle cx="130" cy="82" r={42 * canopyScale} fill="#00b074" />
          <Circle cx="94" cy="94" r={28 * canopyScale} fill="#10b981" />
          <Circle cx="166" cy="94" r={28 * canopyScale} fill="#10b981" />

          {/* 6 Quả tri thức vàng */}
          {[
            { id: 1, cx: 102, cy: 76 },
            { id: 2, cx: 132, cy: 56 },
            { id: 3, cx: 158, cy: 80 },
            { id: 4, cx: 112, cy: 102 },
            { id: 5, cx: 148, cy: 104 },
            { id: 6, cx: 130, cy: 82 },
          ].map((f) => {
            const done = treeState.harvested_slots?.includes(f.id);
            return (
              <Circle
                key={f.id}
                cx={f.cx}
                cy={f.cy}
                r={done ? 4 : 8}
                fill={done ? 'rgba(255,255,255,0.25)' : '#fbbf24'}
              />
            );
          })}
        </Svg>

        <Text style={[styles.treeCaption, { color: colors.accentLight }]}>
          Đã thu hoạch hôm nay: {harvestedCount}/6 trái tri thức (+150 XP / trái)
        </Text>
      </View>

      {/* Nút chăm sóc hằng ngày */}
      <View style={styles.actionsRow}>
        {[
          { key: 'tree_water', label: 'Tưới nước (+5 XP)', icon: 'water', done: treeState.watered_today, color: '#38bdf8' },
          { key: 'tree_dig', label: 'Xới đất (+10 XP)', icon: 'hammer', done: treeState.dug_today, color: '#f59e0b' },
          { key: 'tree_fertilize', label: 'Bón phân (+25 XP)', icon: 'leaf', done: treeState.fertilized_today, color: '#10b981' },
        ].map((act) => (
          <TouchableOpacity
            key={act.key}
            disabled={act.done || Boolean(busyAction)}
            onPress={() => performCare(act.key)}
            style={[
              styles.careCard,
              {
                backgroundColor: act.done ? colors.bgSurface : colors.bgCard,
                borderColor: act.done ? colors.border : act.color,
                opacity: act.done ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons name={act.done ? 'checkmark-circle' : act.icon} size={22} color={act.color} />
            <Text style={[styles.careLabel, { color: colors.textPrimary }]}>
              {act.done ? 'Đã xong hôm nay' : act.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 6 ô thu hoạch trái */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Thu hoạch Quả Vàng (+150 XP)</Text>
        <View style={styles.slotsGrid}>
          {[1, 2, 3, 4, 5, 6].map((slotId) => {
            const done = treeState.harvested_slots?.includes(slotId);
            return (
              <TouchableOpacity
                key={slotId}
                disabled={done || Boolean(busyAction)}
                onPress={() => performCare('tree_harvest', slotId)}
                style={[
                  styles.slotBtn,
                  {
                    backgroundColor: done ? colors.bgSurface : colors.goldSoft,
                    borderColor: done ? colors.border : colors.goldBorder,
                  },
                ]}
              >
                <Ionicons name={done ? 'checkmark' : 'star'} size={18} color={done ? colors.textMuted : colors.goldLight} />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: done ? colors.textMuted : colors.goldLight }}>
                  {done ? `Đã hái #${slotId}` : `Hái quả #${slotId}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  stageCard: { borderRadius: 22, borderWidth: 1, padding: 16, alignItems: 'center', gap: 8 },
  treeCaption: { fontSize: 13, fontWeight: '800' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  careCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  careLabel: { fontSize: 11.5, fontWeight: '800', textAlign: 'center' },
  card: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotBtn: {
    width: '31.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
});
