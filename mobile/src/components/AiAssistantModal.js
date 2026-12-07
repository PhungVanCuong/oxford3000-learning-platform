import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';

const SUGGESTED_PROMPTS = [
  'Giải thích cách dùng present perfect & past simple',
  'Đặt 3 câu ví dụ với từ "resilient" (B2)',
  'Phân biệt "affect" và "effect"',
  'Mẹo nhớ 20 từ vựng mỗi ngày hiệu quả',
];

export default function AiAssistantModal({ currentScreenName = 'OxVocab' }) {
  const { colors } = useTheme();
  const { isAdmin, isStaff } = useAuth();
  const insets = useSafeAreaInsets();
  const win = Dimensions.get('window');

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome_1',
      role: 'assistant',
      text: 'Xin chào! Mình là Gia sư AI OxVocab. Bạn cần giải thích ngữ pháp, đặt ví dụ hay luyện từ vựng nào?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  // Tọa độ bong bóng kéo thả mượt không bị trôi khi cuộn trang
  const pan = useRef(
    new Animated.ValueXY({
      x: win.width - 78,
      y: win.height - 155,
    })
  ).current;
  const currentPosRef = useRef({ x: win.width - 78, y: win.height - 155 });
  const dragDistanceRef = useRef(0);

  useEffect(() => {
    (async () => {
      const savedPos = await getJson(STORAGE_KEYS.AI_FAB_POS, null);
      if (savedPos && typeof savedPos.x === 'number' && typeof savedPos.y === 'number') {
        const clampedX = Math.max(12, Math.min(win.width - 68, savedPos.x));
        const clampedY = Math.max(80, Math.min(win.height - 120, savedPos.y));
        currentPosRef.current = { x: clampedX, y: clampedY };
        pan.setValue(currentPosRef.current);
      }
      const savedMsgs = await getJson(STORAGE_KEYS.AI_CHAT_MESSAGES, null);
      if (Array.isArray(savedMsgs) && savedMsgs.length > 0) {
        setMessages(savedMsgs);
      }
    })();
  }, [pan, win.height, win.width]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        dragDistanceRef.current = 0;
        pan.setOffset({ x: currentPosRef.current.x, y: currentPosRef.current.y });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: (_, g) => {
        dragDistanceRef.current = Math.abs(g.dx) + Math.abs(g.dy);
        pan.x.setValue(g.dx);
        pan.y.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        pan.flattenOffset();
        const rawX = currentPosRef.current.x + g.dx;
        const rawY = currentPosRef.current.y + g.dy;
        const snapRight = rawX > win.width / 2 - 30;
        const targetX = snapRight ? win.width - 74 : 14;
        const targetY = Math.max(76, Math.min(win.height - 130, rawY));
        currentPosRef.current = { x: targetX, y: targetY };
        setJson(STORAGE_KEYS.AI_FAB_POS, currentPosRef.current);

        Animated.spring(pan, {
          toValue: currentPosRef.current,
          useNativeDriver: false,
          friction: 7,
        }).start();

        if (dragDistanceRef.current < 10) {
          setOpen(true);
        }
      },
    })
  ).current;

  const sendMessage = async (customText = null) => {
    const clean = String(customText ?? input).trim();
    if (!clean || sending) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: clean };
    const nextList = [...messages, userMsg];
    setMessages(nextList);
    setJson(STORAGE_KEYS.AI_CHAT_MESSAGES, nextList.slice(-30));
    if (!customText) setInput('');
    setSending(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const res = await apiClient.post('/api/ai/chat', {
        message: clean,
        context: `Màn hình Mobile: ${currentScreenName}`,
        role_hint: isAdmin || isStaff ? 'admin' : 'student',
      });
      const reply =
        res.data?.data?.reply ||
        res.data?.data?.message ||
        res.data?.reply ||
        'Mình đã nhận câu hỏi của bạn! Hãy kiểm tra kết nối Backend Gemini API nếu muốn trả lời sâu hơn.';

      const botMsg = { id: `b_${Date.now()}`, role: 'assistant', text: String(reply) };
      setMessages((prev) => {
        const updated = [...prev, botMsg].slice(-30);
        setJson(STORAGE_KEYS.AI_CHAT_MESSAGES, updated);
        return updated;
      });
    } catch {
      const offlineMsg = {
        id: `b_${Date.now()}`,
        role: 'assistant',
        text: 'Hiện chưa kết nối được tới máy chủ AI Backend. Bạn hãy bật Laravel Backend LAN hoặc xem lại cấu hình tại Hồ sơ -> Server API nhé!',
      };
      setMessages((prev) => [...prev, offlineMsg]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const clearHistory = () => {
    const init = [
      {
        id: `welcome_${Date.now()}`,
        role: 'assistant',
        text: 'Cuộc trò chuyện đã được làm mới! Bạn muốn hỏi về từ vựng hay ngữ pháp nào?',
      },
    ];
    setMessages(init);
    setJson(STORAGE_KEYS.AI_CHAT_MESSAGES, init);
  };

  return (
    <>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.fabWrap,
          {
            transform: [{ translateX: pan.x }, { translateY: pan.y }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <View style={[styles.fabBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="sparkles" size={21} color="#FFFFFF" />
          <Text style={styles.fabLabel}>AI</Text>
        </View>
      </Animated.View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.overlay, { backgroundColor: colors.bgOverlay }]}
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 10),
              },
            ]}
          >
            {/* Header cố định */}
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={styles.headerLeft}>
                <View style={[styles.botAvatar, { backgroundColor: colors.accent }]}>
                  <Ionicons name="sparkles" size={17} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>Gia Sư AI OxVocab</Text>
                  <Text style={[styles.sub, { color: colors.accentLight }]}>Hỏi đáp song ngữ 24/7</Text>
                </View>
              </View>

              <View style={styles.headerTools}>
                <TouchableOpacity
                  onPress={clearHistory}
                  style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="close" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Vùng tin nhắn */}
            <ScrollView
              ref={scrollRef}
              style={styles.chatScroll}
              contentContainerStyle={styles.chatContent}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <View
                    key={m.id}
                    style={[
                      styles.bubble,
                      isUser ? styles.userBubble : styles.botBubble,
                      {
                        backgroundColor: isUser ? colors.accent : colors.bgSurface,
                        borderColor: isUser ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.bubbleText, { color: isUser ? '#FFFFFF' : colors.textPrimary }]}>
                      {m.text}
                    </Text>
                  </View>
                );
              })}

              {sending ? (
                <View style={[styles.bubble, styles.botBubble, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
                  <ActivityIndicator size="small" color={colors.accent} />
                </View>
              ) : null}
            </ScrollView>

            {/* Thanh đề xuất giữ cố định, cuộn ngang mượt mà không ép nút */}
            <View style={[styles.suggestBar, { borderTopColor: colors.border }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestContent}>
                {SUGGESTED_PROMPTS.map((p, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => sendMessage(p)}
                    style={[styles.suggestChip, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                  >
                    <Text style={[styles.suggestText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Thanh nhập liệu dưới cùng */}
            <View style={styles.composerRow}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Hỏi nghĩa từ, ngữ pháp, ví dụ..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.input,
                  { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary },
                ]}
              />
              <TouchableOpacity
                onPress={() => sendMessage()}
                disabled={sending || !input.trim()}
                style={[styles.sendBtn, { backgroundColor: colors.accent, opacity: !input.trim() ? 0.5 : 1 }]}
              >
                <Ionicons name="send" size={17} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fabWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 900,
  },
  fabBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fbbf24',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  fabLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    marginTop: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  headerTools: {
    flexDirection: 'row',
    gap: 8,
  },
  toolBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 14,
    gap: 10,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  suggestBar: {
    flexShrink: 0,
    borderTopWidth: 1,
    paddingVertical: 9,
  },
  suggestContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  suggestChip: {
    flexShrink: 0,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestText: {
    fontSize: 12,
    fontWeight: '700',
  },
  composerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
