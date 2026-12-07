import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import LearningNavHeader from '../../components/LearningNavHeader';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

export default function ArenaRoomScreen({ route, navigation }) {
  const { roomId, roomCode } = route.params || {};
  const targetKey = roomId || roomCode;
  const { colors } = useTheme();
  const { user, fetchMe } = useAuth();
  const toast = useToast();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatText, setChatText] = useState('');
  const [pickedOption, setPickedOption] = useState(null);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const qStartAtRef = useRef(Date.now());
  const pollRef = useRef(null);

  const syncRoom = async () => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/sync`);
      const d = res.data?.data;
      if (d) {
        setRoom(d);
        if (d.status === 'finished') {
          fetchMe();
        }
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    syncRoom();
    pollRef.current = setInterval(syncRoom, 1500);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      apiClient.post(`/api/arena/rooms/${targetKey}/leave`).catch(() => {});
    };
  }, [targetKey]);

  const myQIndex = Number(room?.my_question_index ?? 0);
  const questions = Array.isArray(room?.questions) ? room.questions : [];
  const currentQuestion = questions[myQIndex] || null;

  useEffect(() => {
    setPickedOption(null);
    setAnswerFeedback(null);
    qStartAtRef.current = Date.now();
  }, [myQIndex, room?.status]);

  const handleToggleReady = async () => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/toggle-ready`);
      if (res.data?.data) setRoom(res.data.data);
    } catch {}
  };

  const handleStartMatch = async () => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/start`);
      if (res.data?.data) setRoom(res.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Chưa bắt đầu được trận đấu.');
    }
  };

  const handleKick = async (userId) => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/kick`, { user_id: userId });
      if (res.data?.data) setRoom(res.data.data);
    } catch {}
  };

  const handleSendChat = async () => {
    const msg = chatText.trim();
    if (!msg) return;
    setChatText('');
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/chat`, { message: msg });
      if (res.data?.data) setRoom(res.data.data);
    } catch {}
  };

  const handleAnswer = async (opt) => {
    if (pickedOption !== null || !currentQuestion) return;
    setPickedOption(opt);
    const timeTakenMs = Math.max(300, Date.now() - qStartAtRef.current);
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/answer`, {
        question_order: currentQuestion.question_order || myQIndex + 1,
        question_index: myQIndex,
        selected_option: opt,
        time_taken_ms: timeTakenMs,
      });
      const payload = res.data?.data || res.data;
      setAnswerFeedback(payload);
      if (payload?.is_correct) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
      if (payload?.room_state) {
        setRoom(payload.room_state);
      } else {
        setTimeout(syncRoom, 500);
      }
    } catch {}
  };

  const handleLeave = async () => {
    try {
      await apiClient.post(`/api/arena/rooms/${targetKey}/leave`);
    } catch {}
    navigation.goBack();
  };

  if (loading && !room) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgMain }]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const participants = Array.isArray(room?.participants) ? room.participants : [];
  const messages = Array.isArray(room?.messages) ? room.messages : [];
  const meParticipant = participants.find((p) => Number(p.user_id) === Number(user?.id) || p.is_current_user);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`MÃ PHÒNG: ${room?.room_code || roomCode}`}
        title={room?.room_name || 'Phòng Đấu trường OxVocab'}
        subtitle={`Chủ phòng: ${room?.host_name || 'Host'} • ${participants.length} người chơi`}
        onBack={handleLeave}
        rightSlot={
          <TouchableOpacity
            onPress={async () => {
              await Clipboard.setStringAsync(String(room?.room_code || roomCode || ''));
              toast.saved('Đã sao chép mã phòng!');
            }}
            style={[styles.copyCodeBtn, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
          >
            <Ionicons name="copy-outline" size={14} color={colors.goldLight} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.goldLight }}>Copy</Text>
          </TouchableOpacity>
        }
      />

      {/* Sảnh chờ (Waiting / Countdown) */}
      {room?.status === 'waiting' || room?.status === 'countdown' ? (
        <View style={{ gap: 12 }}>
          {room.status === 'countdown' ? (
            <View style={[styles.countdownCard, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
              <Text style={[styles.countdownNum, { color: colors.goldLight }]}>
                Trận đấu bắt đầu sau {room.countdown_seconds_left || 3}s...
              </Text>
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Danh sách thí sinh ({participants.length})
            </Text>
            {participants.map((p) => (
              <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.playerName, { color: colors.textPrimary }]}>
                    {p.tier_badge || '🌟'} {p.name} {p.is_host ? '(Chủ phòng)' : ''}
                  </Text>
                  <Text style={[styles.playerMeta, { color: colors.textSecondary }]}>
                    {p.xp} XP • {p.is_ready ? 'Đã sẵn sàng' : 'Đang chuẩn bị'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.readyPill,
                    { backgroundColor: p.is_ready ? colors.accentSoft : colors.bgSurface },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: p.is_ready ? colors.accentLight : colors.textMuted }}>
                    {p.is_ready ? 'Sẵn sàng' : 'Chờ'}
                  </Text>
                </View>

                {room?.is_host && !p.is_host ? (
                  <TouchableOpacity onPress={() => handleKick(p.user_id)} style={{ padding: 4 }}>
                    <Ionicons name="close-circle" size={18} color={colors.danger} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}

            <View style={styles.lobbyBtns}>
              {!room?.is_host ? (
                <TouchableOpacity
                  onPress={handleToggleReady}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: meParticipant?.is_ready ? colors.gold : colors.accent },
                  ]}
                >
                  <Text style={styles.primaryText}>
                    {meParticipant?.is_ready ? 'Hủy sẵn sàng' : 'Bấm Sẵn sàng'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={handleStartMatch}
                  style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                >
                  <Ionicons name="play" size={17} color="#FFFFFF" />
                  <Text style={styles.primaryText}>Bắt đầu trận đấu</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ) : null}

      {/* Đang thi đấu (Playing) */}
      {room?.status === 'playing' && currentQuestion ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <View style={styles.matchTop}>
            <Text style={[styles.matchQNum, { color: colors.accentLight }]}>
              Câu {myQIndex + 1} / {questions.length}
            </Text>
            <Text style={[styles.matchScore, { color: colors.goldLight }]}>Điểm: {room.my_score || 0}</Text>
          </View>

          <Text style={[styles.prompt, { color: colors.textPrimary }]}>{currentQuestion.prompt}</Text>

          <View style={{ gap: 9 }}>
            {(currentQuestion.options || []).map((opt, idx) => {
              const isPicked = pickedOption === opt;
              return (
                <TouchableOpacity
                  key={idx}
                  disabled={pickedOption !== null}
                  onPress={() => handleAnswer(opt)}
                  style={[
                    styles.optBtn,
                    {
                      backgroundColor: isPicked ? colors.accentSoft : colors.bgSurface,
                      borderColor: isPicked ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.optText, { color: colors.textPrimary }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {answerFeedback ? (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: answerFeedback.is_correct ? colors.accentSoft : colors.dangerSoft,
                  borderColor: answerFeedback.is_correct ? colors.accent : colors.danger,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 13.5,
                  fontWeight: '800',
                  color: answerFeedback.is_correct ? colors.accentLight : colors.danger,
                }}
              >
                {answerFeedback.is_correct
                  ? `Chính xác! +${answerFeedback.earned_points || 15} điểm`
                  : `Chưa đúng! Đáp án: ${answerFeedback.correct_answer || ''}`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Bảng điểm Trực tiếp / Tổng kết */}
      {room?.status === 'playing' || room?.status === 'finished' ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.goldLight }]}>
            {room.status === 'finished' ? 'Bảng Xếp Hạng Chung Cuộc' : 'Bảng điểm Live'}
          </Text>
          {participants.map((p, idx) => (
            <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.rankNum, { color: idx === 0 ? colors.goldLight : colors.textSecondary }]}>
                #{idx + 1}
              </Text>
              <Text style={[styles.playerName, { color: colors.textPrimary, flex: 1 }]} numberOfLines={1}>
                {p.name}
              </Text>
              <Text style={[styles.liveScore, { color: colors.accentLight }]}>{p.score} đ</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Khung Chat trực tuyến trong phòng */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Trò chuyện phòng đấu</Text>
        <View style={styles.chatList}>
          {messages.length === 0 ? (
            <Text style={{ fontSize: 12.5, color: colors.textMuted }}>Chưa có tin nhắn nào...</Text>
          ) : (
            messages.slice(-8).map((m) => (
              <Text key={m.id} style={[styles.chatLine, { color: colors.textPrimary }]}>
                <Text style={{ fontWeight: '800', color: colors.accentLight }}>{m.user_name}: </Text>
                {m.message}
              </Text>
            ))
          )}
        </View>

        <View style={styles.chatComposer}>
          <TextInput
            value={chatText}
            onChangeText={setChatText}
            onSubmitEditing={handleSendChat}
            placeholder="Nhắn tin với đối thủ Web & Mobile..."
            placeholderTextColor={colors.textMuted}
            style={[styles.chatInput, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />
          <TouchableOpacity onPress={handleSendChat} style={[styles.sendBtn, { backgroundColor: colors.accent }]}>
            <Ionicons name="send" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copyCodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  countdownCard: { borderRadius: 16, borderWidth: 1.5, padding: 14, alignItems: 'center' },
  countdownNum: { fontSize: 18, fontWeight: '900' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  playerName: { fontSize: 14, fontWeight: '800' },
  playerMeta: { fontSize: 12, marginTop: 1 },
  readyPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  lobbyBtns: { marginTop: 6 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  matchTop: { flexDirection: 'row', justifyContent: 'space-between' },
  matchQNum: { fontSize: 13.5, fontWeight: '800' },
  matchScore: { fontSize: 14, fontWeight: '900' },
  prompt: { fontSize: 17.5, fontWeight: '800', lineHeight: 25 },
  optBtn: { borderWidth: 1.5, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13 },
  optText: { fontSize: 14.5, fontWeight: '700' },
  feedbackBox: { borderWidth: 1, borderRadius: 12, padding: 11 },
  rankNum: { width: 28, fontSize: 14, fontWeight: '900' },
  liveScore: { fontSize: 14.5, fontWeight: '900' },
  chatList: { gap: 4 },
  chatLine: { fontSize: 13, lineHeight: 19 },
  chatComposer: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chatInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13.5 },
  sendBtn: { width: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
