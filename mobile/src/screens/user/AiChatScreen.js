import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';
import { TTS_EMOTION_PRESETS } from '../../utils/rankTiers';

const QUICK_SUGGESTIONS = [
  'Giải thích nhanh 12 thì tiếng Anh',
  'Đặt 3 ví dụ song ngữ với từ "resilient"',
  'Tạo mini-quiz 3 câu về giới từ',
  'Sửa lỗi ngữ pháp & cách diễn đạt tự nhiên',
];

const INLINE_SPEEDS = [0.75, 1.0, 1.25, 1.5];

export default function AiChatScreen({ route }) {
  const { colors, isDark } = useTheme();
  const { isAuthenticated } = useAuth();
  const { settings, updateAudioSettings } = useAudio();
  const { speakBilingual, isSpeaking, stopAllSpeech } = useSpeech();
  const toast = useToast();

  const contextScreen = route?.params?.contextScreen || 'Học tiếng Anh OxVocab';

  const [sessions, setSessions] = useState([]);
  const [showSessions, setShowSessions] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Xin chào! Mình là Gia sư AI OxVocab. Bạn cần giải thích từ vựng, ngữ pháp, đặt ví dụ song ngữ hay luyện mini-quiz hôm nay?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const hasUserSentMessage = useMemo(
    () => messages.some((m) => m.role === 'user'),
    [messages]
  );

  const activeEmotion = useMemo(
    () => TTS_EMOTION_PRESETS.find((e) => e.key === (settings.emotionStyle || 'cute')) || TTS_EMOTION_PRESETS[0],
    [settings.emotionStyle]
  );

  const loadSessions = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient.get('/api/ai/sessions');
      const list = res.data?.data || [];
      setSessions(Array.isArray(list) ? list : []);
    } catch {}
  };

  useEffect(() => {
    loadSessions();
  }, [isAuthenticated]);

  const openSession = async (id) => {
    setShowSessions(false);
    setSessionId(id);
    try {
      const res = await apiClient.get(`/api/ai/sessions/${id}`);
      const msgs = res.data?.data?.messages || res.data?.messages || [];
      if (Array.isArray(msgs) && msgs.length > 0) {
        setMessages(msgs);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
      }
    } catch {
      toast.error('Không tải được lịch sử đoạn chat.');
    }
  };

  const handleNewChat = () => {
    stopAllSpeech();
    setSessionId(null);
    setShowSessions(false);
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'assistant',
        content: 'Bắt đầu đoạn hội thoại mới! Bạn muốn hỏi ngữ pháp, dịch câu hay tạo bài tập trắc nghiệm nào?',
      },
    ]);
  };

  const handleDeleteSession = async (id) => {
    try {
      await apiClient.delete(`/api/ai/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (sessionId === id) handleNewChat();
    } catch {}
  };

  const handleSend = async (customText = null) => {
    const text = String(customText ?? input).trim();
    if (!text || sending) return;
    setInput('');

    const userMsg = { id: `u_${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      const res = await apiClient.post('/api/ai/chat', {
        message: text,
        session_id: sessionId,
        page_context: { screen: contextScreen, platform: 'mobile_app' },
      });
      const data = res.data?.data || res.data || {};
      const reply = data.reply || data.message || data.content || 'Mình đã ghi nhận câu hỏi của bạn.';
      if (data.session_id) setSessionId(data.session_id);
      setMessages((prev) => [...prev, { id: `a_${Date.now()}`, role: 'assistant', content: reply }]);
      loadSessions();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: err?.response?.data?.message || 'Kết nối AI đang tạm gián đoạn. Vui lòng thử lại sau giây lát.',
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 90);
    }
  };

  const palette = isDark
    ? {
        bg: '#0B1916',
        headerBg: '#0F241F',
        userBubble: '#0F766E',
        aiBubble: '#142C26',
        aiBorder: 'rgba(52, 211, 153, 0.22)',
        inputBg: '#122621',
      }
    : {
        bg: '#F4F8F6',
        headerBg: '#FFFFFF',
        userBubble: '#047857',
        aiBubble: '#FFFFFF',
        aiBorder: '#D5E5DF',
        inputBg: '#FFFFFF',
      };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 92 : 0}
    >
      {/* Clean 1-row Chat Header */}
      <View style={[styles.header, { backgroundColor: palette.headerBg, borderBottomColor: colors.border }]}>
        <View style={[styles.aiAvatar, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
          <Ionicons name="sparkles" size={16} color={colors.accentLight} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            Gia sư AI OxVocab
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
            Song ngữ Anh–Việt • {activeEmotion.badge} {activeEmotion.label} • {Number(settings.speechRate || 1).toFixed(2)}x
          </Text>
        </View>

        {isSpeaking ? (
          <TouchableOpacity
            onPress={stopAllSpeech}
            style={[styles.hBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
          >
            <Ionicons name="stop" size={15} color={colors.danger} />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={() => setShowSessions((v) => !v)}
          style={[styles.hBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="time-outline" size={16} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNewChat}
          style={[styles.hBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
        >
          <Ionicons name="add" size={18} color={colors.accentLight} />
        </TouchableOpacity>
      </View>

      {/* Inline Voice Speed Bar */}
      <View style={[styles.speedBar, { backgroundColor: palette.headerBg, borderBottomColor: colors.border }]}>
        <Ionicons name="volume-medium-outline" size={14} color={colors.accentLight} />
        <Text style={[styles.speedLabel, { color: colors.textSecondary }]}>Tốc độ đọc AI:</Text>
        <View style={styles.speedPills}>
          {INLINE_SPEEDS.map((spd) => {
            const active = Math.abs(Number(settings.speechRate || 1) - spd) < 0.05;
            return (
              <TouchableOpacity
                key={spd}
                onPress={() => updateAudioSettings({ speechRate: spd })}
                style={[
                  styles.speedPill,
                  {
                    backgroundColor: active ? colors.accent : colors.bgSurface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: active ? '#FFFFFF' : colors.textSecondary }}>
                  {spd}x
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Collapsible Sessions History Panel */}
      {showSessions ? (
        <View style={[styles.sessionBox, { backgroundColor: colors.bgCard, borderBottomColor: colors.border }]}>
          <View style={styles.sessionHead}>
            <Text style={[styles.sessionTitle, { color: colors.textPrimary }]}>
              Lịch sử hội thoại ({sessions.length})
            </Text>
            <TouchableOpacity onPress={() => setShowSessions(false)}>
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          {sessions.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 12, paddingVertical: 6 }}>
              {isAuthenticated ? 'Chưa có đoạn chat đã lưu.' : 'Đăng nhập để lưu lịch sử trò chuyện AI.'}
            </Text>
          ) : (
            <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
              {sessions.map((s) => (
                <View key={s.id} style={[styles.sessionRow, { borderBottomColor: colors.border }]}>
                  <TouchableOpacity onPress={() => openSession(s.id)} style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontSize: 12.5, fontWeight: '700' }} numberOfLines={1}>
                      {s.title || `Đoạn chat #${s.id}`}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteSession(s.id)} style={{ padding: 4 }}>
                    <Ionicons name="trash-outline" size={15} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      ) : null}

      {/* Messages Feed */}
      <ScrollView
        ref={scrollRef}
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <View
              key={m.id}
              style={[
                styles.msgRow,
                isUser ? styles.msgRowUser : styles.msgRowAi,
              ]}
            >
              <View
                style={[
                  styles.bubble,
                  isUser
                    ? { backgroundColor: palette.userBubble, borderBottomRightRadius: 4 }
                    : {
                        backgroundColor: palette.aiBubble,
                        borderColor: palette.aiBorder,
                        borderWidth: 1,
                        borderBottomLeftRadius: 4,
                      },
                ]}
              >
                <Text
                  selectable
                  style={[
                    styles.msgText,
                    { color: isUser ? '#FFFFFF' : colors.textPrimary },
                  ]}
                >
                  {m.content}
                </Text>

                {!isUser ? (
                  <View style={styles.aiActions}>
                    <TouchableOpacity
                      onPress={() => speakBilingual(m.content)}
                      style={[styles.aiActBtn, { backgroundColor: colors.accentSoft }]}
                    >
                      <Ionicons name="volume-high-outline" size={13} color={colors.accentLight} />
                      <Text style={[styles.aiActText, { color: colors.accentLight }]}>Nghe song ngữ</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={async () => {
                        await Clipboard.setStringAsync(m.content);
                        toast.saved('Đã sao chép câu trả lời AI!');
                      }}
                      style={[styles.aiActBtn, { backgroundColor: colors.bgSurface }]}
                    >
                      <Ionicons name="copy-outline" size={13} color={colors.textSecondary} />
                      <Text style={[styles.aiActText, { color: colors.textSecondary }]}>Sao chép</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}

        {sending ? (
          <View style={styles.msgRowAi}>
            <View style={[styles.bubble, { backgroundColor: palette.aiBubble, borderColor: palette.aiBorder, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
              <ActivityIndicator size="small" color={colors.accentLight} />
              <Text style={{ color: colors.textSecondary, fontSize: 12.5 }}>Gia sư AI đang soạn câu trả lời...</Text>
            </View>
          </View>
        ) : null}

        {/* Suggestion chips — automatically hidden after user sends a message */}
        {!hasUserSentMessage ? (
          <View style={styles.suggWrap}>
            <Text style={[styles.suggTitle, { color: colors.textMuted }]}>Gợi ý hỏi nhanh:</Text>
            <View style={styles.suggGrid}>
              {QUICK_SUGGESTIONS.map((q) => (
                <TouchableOpacity
                  key={q}
                  onPress={() => handleSend(q)}
                  style={[styles.suggChip, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                >
                  <Ionicons name="sparkles-outline" size={13} color={colors.accentLight} />
                  <Text style={[styles.suggText, { color: colors.textPrimary }]} numberOfLines={2}>
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Input Composer */}
      <View style={[styles.composer, { backgroundColor: palette.headerBg, borderTopColor: colors.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Hỏi từ vựng, ngữ pháp, dịch song ngữ..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={1000}
          style={[
            styles.input,
            { backgroundColor: palette.inputBg, borderColor: colors.border, color: colors.textPrimary },
          ]}
        />
        <TouchableOpacity
          onPress={() => handleSend()}
          disabled={!input.trim() || sending}
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() && !sending ? colors.accent : colors.bgSurface },
          ]}
        >
          <Ionicons
            name="send"
            size={17}
            color={input.trim() && !sending ? '#FFFFFF' : colors.textMuted}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 14.5, fontWeight: '900' },
  headerSub: { fontSize: 11, fontWeight: '600' },
  hBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  speedLabel: { fontSize: 11, fontWeight: '700' },
  speedPills: { flexDirection: 'row', gap: 5, marginLeft: 'auto' },
  speedPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  sessionBox: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  sessionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  sessionTitle: { fontSize: 12.5, fontWeight: '800' },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  feed: { flex: 1 },
  feedContent: { padding: 12, paddingBottom: 18, gap: 10 },
  msgRow: { flexDirection: 'row', width: '100%' },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAi: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '88%',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  msgText: { fontSize: 13.5, lineHeight: 20 },
  aiActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  aiActBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  aiActText: { fontSize: 11, fontWeight: '700' },
  suggWrap: { marginTop: 8, gap: 8 },
  suggTitle: { fontSize: 11.5, fontWeight: '700' },
  suggGrid: { gap: 7 },
  suggChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  suggText: { flex: 1, fontSize: 12.5, fontWeight: '700' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
