import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../hooks/useToast';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';

const SUGGESTED_PROMPTS = [
  'Phân biệt Present Perfect & Past Simple',
  'Đặt 2 câu ví dụ từ "resilient" (B2)',
  'Mẹo nhớ từ vựng lâu không quên',
];

const WELCOME_MSG = {
  id: 'welcome_1',
  role: 'assistant',
  text: 'Chào bạn! Mình là Gia sư AI OxVocab. Bạn cần giải thích ngữ pháp, dịch câu hay đặt ví dụ nào?',
};

export default function AiAssistantModal({ currentScreenName = 'OxVocab' }) {
  const { colors, isDark } = useTheme();
  const { isAdmin, isStaff } = useAuth();
  const { speakWord, speakVietnamese } = useSpeech();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const win = Dimensions.get('window');

  const defaultPos = { x: win.width - 62, y: win.height - 148 };

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const pan = useRef(new Animated.ValueXY(defaultPos)).current;
  const currentPosRef = useRef(defaultPos);
  const dragDistanceRef = useRef(0);

  useEffect(() => {
    (async () => {
      const savedPos = await getJson(STORAGE_KEYS.AI_FAB_POS, null);
      if (savedPos && typeof savedPos.x === 'number' && typeof savedPos.y === 'number') {
        const clampedX = Math.max(10, Math.min(win.width - 58, savedPos.x));
        const clampedY = Math.max(76, Math.min(win.height - 126, savedPos.y));
        currentPosRef.current = { x: clampedX, y: clampedY };
        pan.setValue(currentPosRef.current);
      }
      const savedMsgs = await getJson(STORAGE_KEYS.AI_CHAT_MESSAGES, null);
      if (Array.isArray(savedMsgs) && savedMsgs.length > 0) {
        setMessages(savedMsgs);
      }
    })();
  }, [pan, win.height, win.width]);

  const resetFabPosition = () => {
    const pos = { x: win.width - 62, y: win.height - 148 };
    currentPosRef.current = pos;
    setJson(STORAGE_KEYS.AI_FAB_POS, pos);
    Animated.spring(pan, { toValue: pos, useNativeDriver: false, friction: 7 }).start();
    toast.info('Đã đặt lại vị trí nút AI.');
  };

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
        const snapRight = rawX > win.width / 2 - 24;
        const targetX = snapRight ? win.width - 60 : 12;
        const targetY = Math.max(76, Math.min(win.height - 126, rawY));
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

  const hasUserMessages = messages.some((m) => m.role === 'user');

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
        page_context: currentScreenName,
        role_hint: isAdmin || isStaff ? 'admin' : 'student',
      });
      const reply =
        res.data?.data?.reply ||
        res.data?.data?.message ||
        res.data?.reply ||
        'Mình đã nhận câu hỏi! Hãy thử hỏi cụ thể hơn về từ vựng hoặc ngữ pháp nhé.';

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
        text: 'Chưa kết nối được máy chủ AI. Kiểm tra Backend LAN trong Menu -> Cấu hình IP Backend nhé.',
      };
      setMessages((prev) => [...prev, offlineMsg]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const clearHistory = () => {
    const init = [{ ...WELCOME_MSG, id: `welcome_${Date.now()}` }];
    setMessages(init);
    setJson(STORAGE_KEYS.AI_CHAT_MESSAGES, init);
  };

  const handleCopyText = async (txt) => {
    await Clipboard.setStringAsync(String(txt || ''));
    toast.saved('Đã sao chép câu trả lời AI.');
  };

  const handleSpeakMsg = (txt) => {
    const s = String(txt || '').trim();
    if (!s) return;
    if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s)) {
      speakVietnamese(s);
    } else {
      speakWord(s, 'en-US');
    }
  };

  // Bảng màu hài hòa, cực dễ nhìn cho cả Dark Mode & Light Mode
  const sheetBg = isDark ? '#0D1F1B' : '#F8FAFC';
  const headerBg = isDark ? '#112923' : '#FFFFFF';
  const userBubbleBg = isDark ? '#0F766E' : '#047857';
  const botBubbleBg = isDark ? '#152D27' : '#FFFFFF';
  const botBubbleBorder = isDark ? 'rgba(255,255,255,0.09)' : '#E2E8F0';
  const botTextColor = isDark ? '#ECFDF5' : '#0F172A';
  const inputBg = isDark ? '#142924' : '#FFFFFF';

  return (
    <>
      {/* Bong bóng nổi nhỏ gọn 48x48 tinh tế, không nhãn thừa */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.fabWrap,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
        ]}
        {...panResponder.panHandlers}
      >
        <View style={[styles.fabBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="sparkles" size={21} color="#FFFFFF" />
        </View>
      </Animated.View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.overlay}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />

          <View
            style={[
              styles.sheet,
              {
                backgroundColor: sheetBg,
                borderColor: botBubbleBorder,
                paddingBottom: Math.max(insets.bottom, 10),
              },
            ]}
          >
            {/* Header 1 thanh tối giản */}
            <View style={[styles.header, { backgroundColor: headerBg, borderBottomColor: botBubbleBorder }]}>
              <View style={styles.headerLeft}>
                <View style={[styles.botAvatar, { backgroundColor: colors.accent }]}>
                  <Ionicons name="sparkles" size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: botTextColor }]} numberOfLines={1}>
                    Gia sư AI OxVocab
                  </Text>
                  <Text style={[styles.contextLine, { color: colors.accentLight }]} numberOfLines={1}>
                    Ngữ cảnh: {currentScreenName}
                  </Text>
                </View>
              </View>

              <View style={styles.headerTools}>
                <TouchableOpacity
                  onPress={clearHistory}
                  hitSlop={4}
                  style={[styles.toolBtn, { backgroundColor: botBubbleBg, borderColor: botBubbleBorder }]}
                >
                  <Ionicons name="create-outline" size={15} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={resetFabPosition}
                  hitSlop={4}
                  style={[styles.toolBtn, { backgroundColor: botBubbleBg, borderColor: botBubbleBorder }]}
                >
                  <Ionicons name="locate-outline" size={15} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  hitSlop={4}
                  style={[styles.toolBtn, { backgroundColor: botBubbleBg, borderColor: botBubbleBorder }]}
                >
                  <Ionicons name="close" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Vùng tin nhắn cuộn độc lập */}
            <ScrollView
              ref={scrollRef}
              style={styles.chatScroll}
              contentContainerStyle={styles.chatContent}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <View key={m.id} style={[styles.msgGroup, isUser ? styles.msgRight : styles.msgLeft]}>
                    <View
                      style={[
                        styles.bubble,
                        isUser
                          ? { backgroundColor: userBubbleBg, borderColor: userBubbleBg, borderBottomRightRadius: 4 }
                          : { backgroundColor: botBubbleBg, borderColor: botBubbleBorder, borderBottomLeftRadius: 4 },
                      ]}
                    >
                      <Text style={[styles.bubbleText, { color: isUser ? '#FFFFFF' : botTextColor }]}>
                        {m.text}
                      </Text>
                    </View>
                    {!isUser ? (
                      <View style={styles.botActions}>
                        <TouchableOpacity onPress={() => handleCopyText(m.text)} style={styles.miniAction}>
                          <Ionicons name="copy-outline" size={12} color={colors.textMuted} />
                          <Text style={[styles.miniActionTxt, { color: colors.textMuted }]}>Copy</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleSpeakMsg(m.text)} style={styles.miniAction}>
                          <Ionicons name="volume-high-outline" size={13} color={colors.textMuted} />
                          <Text style={[styles.miniActionTxt, { color: colors.textMuted }]}>Nghe</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                );
              })}

              {sending ? (
                <View style={[styles.bubble, { alignSelf: 'flex-start', backgroundColor: botBubbleBg, borderColor: botBubbleBorder }]}>
                  <ActivityIndicator size="small" color={colors.accent} />
                </View>
              ) : null}
            </ScrollView>

            {/* Chip gợi ý gọn — tự ẩn ngay khi người dùng bắt đầu chat */}
            {!hasUserMessages ? (
              <View style={[styles.suggestBar, { borderTopColor: botBubbleBorder }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestContent}>
                  {SUGGESTED_PROMPTS.map((p, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => sendMessage(p)}
                      style={[styles.suggestChip, { backgroundColor: botBubbleBg, borderColor: botBubbleBorder }]}
                    >
                      <Text style={[styles.suggestText, { color: colors.textSecondary }]} numberOfLines={1}>
                        {p}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Ô nhập tin nhắn gọn gàng */}
            <View style={[styles.composerRow, { borderTopColor: botBubbleBorder }]}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Hỏi từ vựng, ngữ pháp, ví dụ..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={600}
                style={[styles.input, { backgroundColor: inputBg, borderColor: botBubbleBorder, color: botTextColor }]}
              />
              <TouchableOpacity
                onPress={() => sendMessage()}
                disabled={sending || !input.trim()}
                style={[styles.sendBtn, { backgroundColor: colors.accent, opacity: !input.trim() || sending ? 0.5 : 1 }]}
              >
                <Ionicons name="send" size={16} color="#FFFFFF" />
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
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(110, 231, 183, 0.55)',
    elevation: 6,
    shadowColor: '#00b074',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 12, 10, 0.56)',
    justifyContent: 'flex-end',
    paddingHorizontal: 8,
  },
  sheet: {
    height: '78%',
    maxHeight: 620,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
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
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: 0 },
  botAvatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14.5, fontWeight: '900' },
  contextLine: { fontSize: 11, fontWeight: '700' },
  headerTools: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chatScroll: { flex: 1, minHeight: 0 },
  chatContent: { padding: 12, gap: 10 },
  msgGroup: { maxWidth: '86%' },
  msgRight: { alignSelf: 'flex-end' },
  msgLeft: { alignSelf: 'flex-start' },
  bubble: {
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleText: { fontSize: 13.5, lineHeight: 20 },
  botActions: { flexDirection: 'row', gap: 12, marginTop: 4, paddingLeft: 4 },
  miniAction: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  miniActionTxt: { fontSize: 11, fontWeight: '700' },

  suggestBar: { flexShrink: 0, borderTopWidth: 1, paddingVertical: 8 },
  suggestContent: { paddingHorizontal: 12, gap: 7 },
  suggestChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 230,
  },
  suggestText: { fontSize: 11.5, fontWeight: '700' },

  composerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 11,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 38,
    maxHeight: 90,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
