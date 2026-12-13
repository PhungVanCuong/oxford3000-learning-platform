import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/formatters';

const FILTER_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'unread', label: 'Chưa đọc' },
  { key: 'xp_learning', label: 'XP & Học' },
  { key: 'edit', label: 'Chỉnh sửa' },
  { key: 'system', label: 'Hệ thống' },
];

export default function NotificationBell({ onNavigateHistory, onNavigateAction }) {
  const { colors, isDark } = useTheme();
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const {
    items,
    unreadCount,
    countsByCategory,
    hasMore,
    activeCategory,
    setActiveCategory,
    isLoading,
    isLoadingMore,
    bellPulse,
    fetchNotifications,
    loadMoreNotifications,
    markRead,
    markAllRead,
    removeNotification,
    clearRead,
  } = useNotifications();

  const [open, setOpen] = useState(false);
  const pulseScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!bellPulse) return;
    Animated.sequence([
      Animated.spring(pulseScale, { toValue: 1.2, useNativeDriver: true }),
      Animated.spring(pulseScale, { toValue: 1, useNativeDriver: true }),
    ]).start();
  }, [bellPulse, pulseScale]);

  const handleOpen = () => {
    setOpen(true);
    if (isAuthenticated) {
      fetchNotifications({ category: activeCategory, limit: 15 });
    }
  };

  const handleSelectCategory = (key) => {
    setActiveCategory(key);
    fetchNotifications({ category: key, limit: 15 });
  };

  const getTabCount = (key) => {
    if (!countsByCategory) return 0;
    if (key === 'xp_learning') {
      return (
        Number(countsByCategory.xp_learning || 0) ||
        Number(countsByCategory.xp || 0) +
          Number(countsByCategory.learning || 0) +
          Number(countsByCategory.achievement || 0) +
          Number(countsByCategory.arena || 0)
      );
    }
    return Number(countsByCategory[key] || 0);
  };

  const cardBg = isDark ? '#12211e' : '#FFFFFF';
  const unreadBg = isDark ? '#19302b' : '#F0FDF4';
  const readBg = isDark ? '#0f1c19' : '#F8FAFC';

  return (
    <>
      <TouchableOpacity
        onPress={handleOpen}
        hitSlop={6}
        style={[styles.bellBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
      >
        <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
          <Ionicons
            name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
            size={17}
            color={unreadCount > 0 ? colors.goldLight : colors.textPrimary}
          />
        </Animated.View>
        {unreadCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.overlay, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={[styles.popoverCard, { backgroundColor: cardBg, borderColor: colors.border }]}>
            {/* Tầng 1: Header siêu gọn 1 hàng */}
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={styles.titleWrap}>
                <Ionicons name="notifications" size={16} color={colors.accentLight} />
                <Text style={[styles.title, { color: colors.textPrimary }]}>Thông báo</Text>
                {unreadCount > 0 ? (
                  <View style={styles.newPill}>
                    <Text style={styles.newPillText}>{unreadCount > 99 ? '99+' : unreadCount} mới</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  onPress={markAllRead}
                  hitSlop={4}
                  style={[styles.iconAction, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
                >
                  <Ionicons name="checkmark-done" size={14} color={colors.accentLight} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={clearRead}
                  hitSlop={4}
                  style={[styles.iconAction, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="trash-bin-outline" size={14} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  hitSlop={4}
                  style={[styles.iconAction, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="close" size={15} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Tầng 2: Thanh Tab lọc nhỏ gọn, flexShrink: 0 chống co ép tuyệt đối */}
            <View style={[styles.filterBar, { borderBottomColor: colors.border }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterContent}
              >
                {FILTER_TABS.map((tab) => {
                  const active = activeCategory === tab.key;
                  const cnt = getTabCount(tab.key);
                  const displayCnt = cnt > 99 ? '99+' : cnt;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      onPress={() => handleSelectCategory(tab.key)}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: active ? colors.accent : colors.bgSurface,
                          borderColor: active ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.filterText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                        {tab.label}
                        {cnt > 0 ? ` (${displayCnt})` : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Tầng 3: Danh sách cuộn độc lập */}
            <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              {!isAuthenticated ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="notifications-off-outline" size={28} color={colors.textMuted} />
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Chưa đăng nhập</Text>
                  <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                    Đăng nhập để đồng bộ thông báo thưởng XP & bài học.
                  </Text>
                </View>
              ) : isLoading && items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <ActivityIndicator color={colors.accent} />
                </View>
              ) : items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="sparkles-outline" size={26} color={colors.accentLight} />
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Không có thông báo</Text>
                  <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                    Các thông báo XP, bài học và hệ thống sẽ hiển thị gọn tại đây.
                  </Text>
                </View>
              ) : (
                items.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => {
                      markRead(item.id);
                      if (item.action_url && onNavigateAction) {
                        setOpen(false);
                        onNavigateAction(item.action_url);
                      }
                    }}
                    activeOpacity={0.85}
                    style={[
                      styles.itemRow,
                      {
                        backgroundColor: item.is_read ? readBg : unreadBg,
                        borderColor: item.is_read ? colors.border : colors.accentBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.itemIcon,
                        { backgroundColor: item.xp_amount > 0 ? colors.goldSoft : colors.accentSoft },
                      ]}
                    >
                      <Ionicons
                        name={item.xp_amount > 0 ? 'flash' : item.category === 'edit' ? 'create' : 'notifications'}
                        size={14}
                        color={item.xp_amount > 0 ? colors.goldLight : colors.accentLight}
                      />
                    </View>

                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.itemHead}>
                        <Text style={[styles.itemTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        {Number(item.xp_amount || 0) > 0 ? (
                          <View style={[styles.xpTag, { backgroundColor: colors.gold }]}>
                            <Text style={styles.xpTagText}>+{item.xp_amount} XP</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.itemMsg, { color: colors.textSecondary }]} numberOfLines={2}>
                        {item.message}
                      </Text>
                      <View style={styles.itemMeta}>
                        <Text style={[styles.timeText, { color: colors.textMuted }]}>
                          {formatRelativeTime(item.created_at || item.time_ago)}
                        </Text>
                        <View style={styles.rowTools}>
                          {!item.is_read ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
                          <TouchableOpacity onPress={() => removeNotification(item.id)} hitSlop={8}>
                            <Ionicons name="trash-outline" size={13} color={colors.textMuted} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}

              {hasMore ? (
                <TouchableOpacity
                  onPress={loadMoreNotifications}
                  disabled={isLoadingMore}
                  style={[styles.loadMoreBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  {isLoadingMore ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>Xem thêm thông báo cũ</Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </ScrollView>

            {/* Tầng 4: Footer 1 dòng thanh mảnh */}
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => {
                  setOpen(false);
                  onNavigateHistory?.();
                }}
                style={[styles.footerBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
              >
                <Ionicons name="time-outline" size={14} color={colors.accentLight} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>Lịch sử học tập</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setActiveCategory('all');
                  fetchNotifications({ category: 'all', limit: 25 });
                }}
                style={[styles.footerBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Ionicons name="list-outline" size={14} color={colors.textPrimary} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>Xem tất cả</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bellBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 12, 10, 0.56)',
    justifyContent: 'flex-end',
    paddingHorizontal: 10,
  },
  popoverCard: {
    height: '66%',
    maxHeight: 520,
    minHeight: 320,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  header: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 15, fontWeight: '900' },
  newPill: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  newPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconAction: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterBar: {
    flexShrink: 0,
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  filterContent: {
    paddingHorizontal: 12,
    gap: 6,
    alignItems: 'center',
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 11.5, fontWeight: '800' },

  listScroll: { flex: 1, minHeight: 0 },
  listContent: { padding: 10, gap: 7 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 6 },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  emptyDesc: { fontSize: 12, textAlign: 'center', paddingHorizontal: 16 },

  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: 12,
    borderWidth: 1,
    padding: 9,
  },
  itemIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  itemHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  itemTitle: { flex: 1, fontSize: 12.5, fontWeight: '800' },
  xpTag: { paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 999 },
  xpTagText: { color: '#151e1d', fontSize: 10, fontWeight: '900' },
  itemMsg: { fontSize: 11.5, lineHeight: 16 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  timeText: { fontSize: 10.5 },
  rowTools: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  loadMoreBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 2,
  },

  footer: {
    flexShrink: 0,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
});
