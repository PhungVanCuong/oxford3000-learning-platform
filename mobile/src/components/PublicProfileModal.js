import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import BaseModal from './BaseModal';
import RankBadge from './RankBadge';
import StreakFlameBadge from './StreakFlameBadge';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function PublicProfileModal({ visible, userId, onClose }) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible || !userId) return;
    let mounted = true;
    setLoading(true);
    setError('');
    setProfile(null);
    apiClient
      .get(`/api/users/${userId}/public-profile`)
      .then((res) => {
        if (!mounted) return;
        setProfile(res.data?.data || null);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Không tải được hồ sơ học viên này.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [visible, userId]);

  const avatarUri = resolveMediaUrl(profile?.user?.avatar_url);

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      title="Hồ Sơ Học Viên Công Khai"
      subtitle="Xếp hạng, Streak lửa & toàn bộ tiến độ học tập"
    >
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={[styles.hint, { color: colors.textMuted }]}>Đang tải hồ sơ...</Text>
        </View>
      ) : error ? (
        <Text style={{ color: colors.danger, textAlign: 'center', paddingVertical: 16 }}>{error}</Text>
      ) : profile ? (
        <View style={{ gap: 12 }}>
          {/* Hero */}
          <View style={[styles.hero, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={[styles.avatar, { borderColor: colors.accent }]} />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: colors.accentSoft }]}>
                <Text style={{ color: colors.accentLight, fontWeight: '900', fontSize: 20 }}>
                  {String(profile.user?.name || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                {profile.user?.name}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {profile.user?.role_badge} • Hạng #{profile.user?.global_rank} • Tham gia {profile.user?.joined_at || 'OxVocab'}
              </Text>
              <View style={styles.badgesRow}>
                <RankBadge rankInfo={profile.rank_info} size="sm" />
                <StreakFlameBadge flameInfo={profile.streak_flame} size="sm" compact={false} />
              </View>
            </View>
          </View>

          {/* Rank Progress */}
          <View style={[styles.box, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.boxTitle, { color: colors.textPrimary }]}>
                {profile.rank_info?.full_name_vi}
              </Text>
              <Text style={{ color: colors.goldLight, fontWeight: '900', fontSize: 13 }}>
                {Number(profile.user?.xp_points || 0).toLocaleString('vi-VN')} XP
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.bgMain }]}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${profile.rank_info?.progress_percent || 0}%`,
                    backgroundColor: profile.rank_info?.secondary_color || colors.accent,
                  },
                ]}
              />
            </View>
            <Text style={[styles.subSmall, { color: colors.textMuted }]}>
              Kỷ lục Streak: {profile.user?.longest_streak || 0} ngày
              {profile.rank_info?.points_to_next > 0
                ? ` • Còn ${profile.rank_info.points_to_next.toLocaleString('vi-VN')} XP tới mốc tiếp theo`
                : ' • Đỉnh Cao Thách Đấu'}
            </Text>
          </View>

          {/* 4 Mini KPIs */}
          <View style={styles.kpiGrid}>
            {[
              { label: 'Từ đã thuộc', val: profile.summary?.mastered_words_total || 0, color: colors.accentLight },
              { label: 'Ngữ pháp', val: profile.summary?.completed_grammars || 0, color: colors.info },
              { label: 'Thắng Arena', val: `${profile.summary?.arena_wins || 0}/${profile.summary?.arena_matches || 0}`, color: colors.goldLight },
              { label: 'Chính xác', val: `${profile.summary?.avg_accuracy || 0}%`, color: colors.success },
            ].map((k) => (
              <View key={k.label} style={[styles.kpiCard, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
                <Text style={[styles.kpiVal, { color: k.color }]}>{k.val}</Text>
                <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>{k.label}</Text>
              </View>
            ))}
          </View>

          {/* Progress Bars */}
          <View style={[styles.box, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <Text style={[styles.boxTitle, { color: colors.textPrimary }]}>Tiến độ học tập chi tiết</Text>
            {(profile.progress_bars || []).map((bar) => (
              <View key={bar.key} style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.barLabel, { color: colors.textPrimary }]}>{bar.label}</Text>
                  <Text style={[styles.barStat, { color: bar.color }]}>
                    {bar.completed}/{bar.total} ({bar.percent}%)
                  </Text>
                </View>
                <View style={[styles.trackSmall, { backgroundColor: colors.bgMain }]}>
                  <View style={[styles.fill, { width: `${bar.percent}%`, backgroundColor: bar.color }]} />
                </View>
              </View>
            ))}
          </View>

          {/* CEFR A1-C2 */}
          {profile.cefr_progress?.length ? (
            <View style={[styles.box, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <Text style={[styles.boxTitle, { color: colors.textPrimary }]}>Từ vựng CEFR (A1 → C2)</Text>
              <View style={styles.cefrGrid}>
                {profile.cefr_progress.map((c) => (
                  <View key={c.level} style={[styles.cefrCell, { backgroundColor: colors.bgMain, borderColor: colors.border }]}>
                    <Text style={[styles.cefrLvl, { color: colors.accentLight }]}>{c.level}</Text>
                    <Text style={[styles.cefrCnt, { color: colors.textSecondary }]}>
                      {c.completed}/{c.total}
                    </Text>
                    <View style={[styles.trackSmall, { backgroundColor: colors.bgCard, width: '100%' }]}>
                      <View style={[styles.fill, { width: `${c.percent}%`, backgroundColor: colors.accent }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Achievements */}
          {profile.achievements?.length ? (
            <View style={[styles.box, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <Text style={[styles.boxTitle, { color: colors.textPrimary }]}>Huy hiệu thành tích</Text>
              <View style={styles.achWrap}>
                {profile.achievements.map((a) => (
                  <View
                    key={a.key}
                    style={[styles.achPill, { backgroundColor: `${a.color}22`, borderColor: `${a.color}55` }]}
                  >
                    <Text style={{ color: a.color, fontSize: 11, fontWeight: '800' }}>★ {a.title}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 30, alignItems: 'center', gap: 8 },
  hint: { fontSize: 12.5 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 15,
    padding: 12,
  },
  avatar: { width: 58, height: 58, borderRadius: 16, borderWidth: 2 },
  avatarFallback: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '900' },
  meta: { fontSize: 11.5 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  box: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  boxTitle: { fontSize: 13.5, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  trackSmall: { height: 5.5, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  subSmall: { fontSize: 11 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: { width: '48%', borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'center' },
  kpiVal: { fontSize: 16, fontWeight: '900' },
  kpiLbl: { fontSize: 11, marginTop: 2 },
  barLabel: { fontSize: 12, fontWeight: '700', flex: 1 },
  barStat: { fontSize: 11.5, fontWeight: '800' },
  cefrGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cefrCell: { width: '31%', borderWidth: 1, borderRadius: 10, padding: 7, alignItems: 'center', gap: 3 },
  cefrLvl: { fontSize: 12.5, fontWeight: '900' },
  cefrCnt: { fontSize: 10.5 },
  achWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  achPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
});
