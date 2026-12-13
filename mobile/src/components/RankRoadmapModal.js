import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import BaseModal from './BaseModal';
import RankBadge from './RankBadge';
import { calculateRank, RANK_TIERS } from '../utils/rankTiers';
import { useTheme } from '../context/ThemeContext';

export default function RankRoadmapModal({ visible, onClose, currentXp = 0 }) {
  const { colors } = useTheme();
  const myRank = calculateRank(currentXp);

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      title="Lộ Trình 10 Bậc Rank"
      subtitle="Hệ thống xếp hạng chuẩn Liên Minh Huyền Thoại"
    >
      <View style={[styles.myCard, { backgroundColor: colors.bgSurface, borderColor: myRank.secondary_color }]}>
        <RankBadge rankInfo={myRank} size="lg" />
        <Text style={[styles.myXp, { color: colors.textPrimary }]}>
          {myRank.current_points.toLocaleString('vi-VN')} XP
          {myRank.points_to_next > 0
            ? ` • Cần thêm ${myRank.points_to_next.toLocaleString('vi-VN')} XP`
            : ' • Đỉnh Cao Thách Đấu'}
        </Text>
        <View style={[styles.track, { backgroundColor: colors.bgMain }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${myRank.progress_percent}%`,
                backgroundColor: myRank.secondary_color,
              },
            ]}
          />
        </View>
      </View>

      <View style={{ gap: 8, marginTop: 10 }}>
        {RANK_TIERS.map((t) => {
          const active = t.key === myRank.tier_key;
          return (
            <View
              key={t.key}
              style={[
                styles.row,
                {
                  backgroundColor: active ? `${t.primary}22` : colors.bgSurface,
                  borderColor: active ? t.secondary : colors.border,
                },
              ]}
            >
              <RankBadge tierKey={t.key} showLabel={false} size="md" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.tierName, { color: t.secondary }]}>
                  {t.index}. {t.name_vi} ({t.name})
                </Text>
                <Text style={[styles.tierRange, { color: colors.textSecondary }]}>
                  {t.max !== null
                    ? `${t.min.toLocaleString('vi-VN')} – ${t.max.toLocaleString('vi-VN')} XP`
                    : `≥ ${t.min.toLocaleString('vi-VN')} XP`}
                  {' • '}
                  {t.has_divisions ? 'IV → III → II → I' : 'Điểm LP'}
                </Text>
              </View>
              {active ? (
                <View style={[styles.curPill, { backgroundColor: colors.accent }]}>
                  <Text style={styles.curPillText}>Hiện tại</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  myCard: {
    borderWidth: 1.2,
    borderRadius: 15,
    padding: 12,
    gap: 8,
  },
  myXp: { fontSize: 12.5, fontWeight: '700' },
  track: { height: 7, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 13,
    padding: 10,
  },
  tierName: { fontSize: 13.5, fontWeight: '900' },
  tierRange: { fontSize: 11.5, marginTop: 1 },
  curPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  curPillText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' },
});
