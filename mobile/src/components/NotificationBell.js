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
  { key: 'xp_learning', label: 'XP & Bài học' },
  { key: 'edit', label: 'Chỉnh sửa' },
  { key: 'system', label: 'Hệ thống' },
];

export default function NotificationBell({ onNavigateHistory, onNavigateAction }) {
  const { colors } = useTheme();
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

  return (
    <>
      <TouchableOpacity
        onPress={handleOpen}
        hitSlop={8}
        style={[styles.bellBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
      >
        <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
          <Ionicons
            name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
            size={18}
            color={unreadCount > 0 ? colors.goldLight : colors.textPrimary}
          />
        </Animated.View>
        {unreadCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={[styles.overlay, { backgroundColor: colors.bgOverlay }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            {/* 1. Header cố định */}
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <View style={styles.titleLine}>
                  <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Thông báo</Text>
                  {unreadCount > 0 ? (
                    <View style={styles.newPill}>
                      <Text style={styles.newPillText}>{unreadCount} mới</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.sheetSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  Đồng bộ XP, bài học & chỉnh sửa theo thời gian thực
                </Text>
              </View>

              <TouchableOpacity
                onPress={markAllRead}
                style={[styles.headerActionBtn, { borderColor: colors.accentBorder, backgroundColor: colors.accentSoft }]}
              >
                <Ionicons name="checkmark-done" size={15} color={colors.accentLight} />
                <Text style={[styles.headerActionText, { color: colors.accentLight }]}>Đọc tất cả</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setOpen(false)}
                style={[styles.closeBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* 2. Thanh filter pills chống co ép flexShrink: 0 */}
            <View style={[styles.filterBarWrap, { borderBottomColor: colors.border }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterBarContent}
              >
                {FILTER_TABS.map((tab) => {
                  const active = activeCategory === tab.key;
                  const count = getTabCount(tab.key);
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
                      <Text style={[styles.filterPillText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                        {tab.label}
                        {count > 0 ? ` (${count})` : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 3. Thân cuộn danh sách thông báo */}
            <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent}>
              {!isAuthenticated ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="notifications-off-outline" size={34} color={colors.textMuted} />
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Chưa đăng nhập tài khoản</Text>
                  <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                    Đăng nhập để đồng bộ thông báo thưởng XP, hoàn thành chặng và đấu trường giữa Mobile & Web.
                  </Text>
                </View>
              ) : isLoading && items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <ActivityIndicator color={colors.accent} />
                </View>
              ) : items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="sparkles-outline" size={32} color={colors.accentLight} />
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Chưa có thông báo nào</Text>
                  <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                    Mọi tiến độ Thẻ 3D, Quiz, Nghe viết và phần thưởng XP sẽ xuất hiện tại đây.
                  </Text>
                </View>
              ) : (
                items.map((item) => {
                  const changes = Array.isArray(item.metadata?.changes) ? item.metadata.changes : [];
                  return (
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
                        styles.itemCard,
                        {
                          backgroundColor: item.is_read ? colors.bgMain : colors.bgSurface,
                          borderColor: item.is_read ? colors.border : colors.accentBorder,
                        },
                      ]}
                    >
                      <View style={[styles.itemIcon, { backgroundColor: colors.goldSoft }]}>
                        <Ionicons
                          name={item.xp_amount > 0 ? 'flash' : item.category === 'edit' ? 'create' : 'notifications'}
                          size={16}
                          color={item.xp_amount > 0 ? colors.goldLight : colors.accentLight}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.itemTopRow}>
                          <Text style={[styles.itemTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                            {item.title}
                          </Text>
                          {Number(item.xp_amount || 0) > 0 ? (
                            <View style={[styles.itemXpBadge, { backgroundColor: colors.gold }]}>
                              <Text style={styles.itemXpText}>+{item.xp_amount} XP</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={[styles.itemMsg, { color: colors.textSecondary }]}>{item.message}</Text>

                        {changes.slice(0, 3).map((ch, idx) => (
                          <Text key={idx} style={[styles.diffLine, { color: colors.info }]}>
                            • {ch.field}: {ch.old ?? '-'} → {ch.new ?? '-'}
                          </Text>
                        ))}

                        <View style={styles.itemMetaRow}>
                          <Text style={[styles.itemTime, { color: colors.textMuted }]}>
                            {formatRelativeTime(item.created_at || item.time_ago)}
                          </Text>
                          <View style={styles.itemTools}>
                            {!item.is_read ? <View style={[styles.unreadDot, { backgroundColor: colors.accent }]} /> : null}
                            <TouchableOpacity onPress={() => removeNotification(item.id)} hitSlop={8}>
                              <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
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
                    <Text style={[styles.loadMoreText, { color: colors.accentLight }]}>Xem thêm thông báo cũ</Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </ScrollView>

            {/* 4. Footer cố định */}
            <View style={[styles.sheetFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={clearRead}
                style={[styles.footerSecondary, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
              >
                <Ionicons name="trash-bin-outline" size={15} color={colors.textSecondary} />
                <Text style={[styles.footerSecText, { color: colors.textSecondary }]}>Xóa đã đọc</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setOpen(false);
                  onNavigateHistory?.();
                }}
                style={[styles.footerPrimary, { backgroundColor: colors.accent }]}
              >
                <Ionicons name="time-outline" size={16} color="#FFFFFF" />
                <Text style={styles.footerPrimaryText}>Lịch sử học tập →</Text>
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
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '84%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  newPill: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  newPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  sheetSub: {
    fontSize: 12,
    marginTop: 2,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  headerActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBarWrap: {
    flexShrink: 0,
    borderBottomWidth: 1,
  },
  filterBarContent: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    alignItems: 'center',
  },
  filterPill: {
    flexShrink: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 14,
    gap: 10,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  itemCard: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  itemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
  },
  itemXpBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  itemXpText: {
    color: '#151e1d',
    fontSize: 10.5,
    fontWeight: '900',
  },
  itemMsg: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  diffLine: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 3,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  itemTime: {
    fontSize: 11,
  },
  itemTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  loadMoreBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sheetFooter: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  footerSecText: {
    fontSize: 13,
    fontWeight: '700',
  },
  footerPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  footerPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
