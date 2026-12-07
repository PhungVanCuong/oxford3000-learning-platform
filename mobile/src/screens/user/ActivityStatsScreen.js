import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';
import LearningNavHeader from '../../components/LearningNavHeader';
import BasePagination from '../../components/BasePagination';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function ActivityStatsScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();

  const [period, setPeriod] = useState('7d'); // '7d' | '30d' | 'monthly'
  const [dashboard, setDashboard] = useState(null);
  const [studyStats, setStudyStats] = useState(null);
  const [xpLogs, setXpLogs] = useState([]);
  const [xpPage, setXpPage] = useState(1);
  const [xpLastPage, setXpLastPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadStats = async (targetPeriod = period, targetXpPage = xpPage) => {
    setLoading(true);
    try {
      const [dashRes, statsRes, logsRes] = await Promise.all([
        apiClient.get('/api/user/daily-dashboard', { params: { period: targetPeriod } }).catch(() => null),
        apiClient.get('/api/user/study-stats', { params: { range: 'week' } }).catch(() => null),
        apiClient.get('/api/user/xp-logs', { params: { page: targetXpPage, per_page: 8 } }).catch(() => null),
      ]);
      if (dashRes?.data?.data) setDashboard(dashRes.data.data);
      if (statsRes?.data?.data) setStudyStats(statsRes.data.data);
      const lData = logsRes?.data?.data;
      if (lData) {
        setXpLogs(lData.records || lData.items || []);
        setXpLastPage(lData.pagination?.last_page || 1);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats(period, xpPage);
  }, [isAuthenticated, period, xpPage]);

  const summary = dashboard?.summary || {};
  const series = Array.isArray(dashboard?.series) ? dashboard.series : studyStats?.weekly_frequency || [];
  const heatmapDays = Array.isArray(dashboard?.heatmap) ? dashboard.heatmap : [];
  const coursePct = Number(
    studyStats?.course_progress?.percent ?? summary.level_progress_percent ?? 0
  );

  // Vẽ vòng tròn tiến độ SVG
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, coursePct)) / 100);

  const maxBar = Math.max(
    10,
    ...series.map((s) => Number(s.xp_earned ?? s.this_week_minutes ?? 0))
  );

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.bgMain }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadStats(period, xpPage)} />}
    >
      <LearningNavHeader
        badge="THỐNG KÊ CHUYÊN SÂU"
        title="Biểu đồ Hiệu suất & Heatmap 365 ngày"
        subtitle="Tổng hợp XP, Streak, từ vựng và lịch sử nhận thưởng"
        onBack={() => navigation.goBack()}
      />

      {loading && !dashboard && !studyStats ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 24 }} />
      ) : null}

      {/* Card Hạng & Tiến độ khóa học */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.rankRow}>
          <Svg width={96} height={96}>
            <Circle cx="48" cy="48" r={radius} stroke={colors.bgSurface} strokeWidth="9" fill="none" />
            <Circle
              cx="48"
              cy="48"
              r={radius}
              stroke={colors.accent}
              strokeWidth="9"
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              rotation="-90"
              origin="48, 48"
            />
            <SvgText x="48" y="53" textAnchor="middle" fill={colors.textPrimary} fontSize="16" fontWeight="900">
              {coursePct}%
            </SvgText>
          </Svg>

          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.rankBadge, { color: colors.goldLight }]}>
              {summary.rank_badge || '🌟'} Hạng {summary.rank_title || 'Thành viên'} • Lv.{summary.level || 1}
            </Text>
            <Text style={[styles.xpMain, { color: colors.textPrimary }]}>
              {Number(summary.total_xp ?? studyStats?.user?.total_xp ?? 0).toLocaleString('vi-VN')} XP
            </Text>
            <Text style={[styles.subInfo, { color: colors.textSecondary }]}>
              Đã thuộc {summary.mastered_words ?? 0} từ • {summary.quizzes_completed ?? 0} bài Quiz •{' '}
              {summary.arena_matches ?? 0} trận Đấu trường
            </Text>
          </View>
        </View>
      </View>

      {/* Bộ lọc biểu đồ cột SVG */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Biểu đồ XP theo thời gian</Text>
          <View style={styles.periodRow}>
            {[
              { key: '7d', label: '7 ngày' },
              { key: '30d', label: '30 ngày' },
              { key: 'monthly', label: '12 tháng' },
            ].map((p) => (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={[
                  styles.periodPill,
                  {
                    backgroundColor: period === p.key ? colors.accent : colors.bgSurface,
                    borderColor: period === p.key ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: period === p.key ? '#FFFFFF' : colors.textSecondary }}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Svg width={Math.max(310, series.length * 36)} height={150}>
            {series.map((bar, idx) => {
              const val = Number(bar.xp_earned ?? bar.this_week_minutes ?? 0);
              const barH = Math.max(6, (val / maxBar) * 100);
              const x = idx * 36 + 10;
              const y = 115 - barH;
              return (
                <React.Fragment key={idx}>
                  <Rect x={x} y={y} width={20} height={barH} rx={5} fill={colors.accent} />
                  <SvgText x={x + 10} y={136} textAnchor="middle" fill={colors.textMuted} fontSize="10">
                    {bar.label || bar.day_code || idx + 1}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </ScrollView>
      </View>

      {/* Contribution Heatmap 365 ngày dạng lưới GitHub */}
      {heatmapDays.length > 0 ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Heatmap chăm chỉ ({dashboard?.active_days_count || 0} ngày hoạt động)
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.heatGrid}>
              {heatmapDays.slice(-140).map((d, idx) => {
                const lvl = Math.min(4, Math.max(0, Number(d.intensity ?? d.level ?? 0)));
                return (
                  <View
                    key={d.date || idx}
                    style={[styles.heatCell, { backgroundColor: colors.heatmapLevels[lvl] }]}
                  />
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {/* Nhật ký XP chi tiết */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Lịch sử nhận điểm XP</Text>
        {xpLogs.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            {isAuthenticated ? 'Chưa có giao dịch XP nào.' : 'Đăng nhập để đồng bộ lịch sử XP từ MySQL.'}
          </Text>
        ) : (
          xpLogs.map((log, idx) => (
            <View key={log.id || idx} style={[styles.xpRow, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.xpDesc, { color: colors.textPrimary }]}>
                  {log.description || log.action_type}
                </Text>
                <Text style={[styles.xpTime, { color: colors.textMuted }]}>{log.created_at}</Text>
              </View>
              <Text style={[styles.xpDelta, { color: colors.goldLight }]}>+{log.xp_amount} XP</Text>
            </View>
          ))
        )}

        <BasePagination currentPage={xpPage} lastPage={xpLastPage} onPageChange={setXpPage} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rankBadge: { fontSize: 13, fontWeight: '800' },
  xpMain: { fontSize: 22, fontWeight: '900' },
  subInfo: { fontSize: 12, lineHeight: 17 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  periodRow: { flexDirection: 'row', gap: 6 },
  periodPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  heatGrid: {
    height: 112,
    flexWrap: 'wrap',
    gap: 4,
  },
  heatCell: { width: 12, height: 12, borderRadius: 3 },
  xpRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1 },
  xpDesc: { fontSize: 13.5, fontWeight: '700' },
  xpTime: { fontSize: 11.5, marginTop: 2 },
  xpDelta: { fontSize: 13.5, fontWeight: '900' },
});
