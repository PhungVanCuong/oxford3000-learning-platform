import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import LearningNavHeader from '../../components/LearningNavHeader';
import BaseModal from '../../components/BaseModal';
import PublicProfileModal from '../../components/PublicProfileModal';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

const CAT_LABELS = {
  vocab_3000: 'Oxford 3000',
  curriculum: '25 Chủ đề IELTS',
  grammar: 'Ngữ pháp CEFR',
  daily: 'Học theo ngày',
  arena_bank: 'Ngân hàng Arena',
};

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
  const [timeLeft, setTimeLeft] = useState(15);

  // Host Room Settings Editor Modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publicUserId, setPublicUserId] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [editForm, setEditForm] = useState({
    room_name: '',
    category: 'vocab_3000',
    cefr_level: 'ALL',
    question_count: 10,
    time_per_question: 15,
    max_players: 10,
    is_private: false,
    password: '',
  });

  const qStartAtRef = useRef(Date.now());
  const pollRef = useRef(null);

  const syncRoom = async () => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/sync`);
      const d = res.data?.data;
      if (d) {
        setRoom(d);
        if (d.status === 'finished') fetchMe();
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
  const timePerQ = Number(room?.time_per_question || 15);

  useEffect(() => {
    setPickedOption(null);
    setAnswerFeedback(null);
    setTimeLeft(timePerQ);
    qStartAtRef.current = Date.now();
  }, [myQIndex, room?.status, timePerQ]);

  useEffect(() => {
    if (room?.status !== 'playing' || !currentQuestion || pickedOption !== null) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [room?.status, currentQuestion, pickedOption]);

  const openRoomSettings = () => {
    if (!room) return;
    setEditForm({
      room_name: room.room_name || '',
      category: room.category || 'vocab_3000',
      cefr_level: room.cefr_level || 'ALL',
      question_count: Number(room.question_count || 10),
      time_per_question: Number(room.time_per_question || 15),
      max_players: Number(room.max_players || 10),
      is_private: Boolean(room.is_private),
      password: '',
    });
    setSettingsOpen(true);
  };

  const handleSaveRoomSettings = async () => {
    if (!editForm.room_name.trim()) {
      toast.warning('Nhập tên phòng thi đấu.');
      return;
    }
    setSavingSettings(true);
    try {
      const payload = {
        room_name: editForm.room_name.trim(),
        category: editForm.category,
        cefr_level: editForm.cefr_level,
        question_count: editForm.question_count,
        time_per_question: editForm.time_per_question,
        max_players: editForm.max_players,
        is_private: editForm.is_private,
      };
      if (editForm.is_private && editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }
      const res = await apiClient.put(`/api/arena/rooms/${targetKey}/settings`, payload);
      if (res.data?.data) setRoom(res.data.data);
      setSettingsOpen(false);
      toast.success('Đã cập nhật & đồng bộ cài đặt phòng tới mọi thí sinh!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không cập nhật được cấu hình phòng.');
    }
    setSavingSettings(false);
  };

  const handleToggleReady = async () => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/toggle-ready`);
      if (res.data?.data) setRoom(res.data.data);
    } catch {}
  };

  const handleStartMatch = async (rematch = false) => {
    try {
      const res = await apiClient.post(`/api/arena/rooms/${targetKey}/start`, { rematch });
      if (res.data?.data) setRoom(res.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Chưa bắt đầu được trận đấu.');
    }
  };

  const handleTransferHost = (player) => {
    Alert.alert('Chuyển quyền Chủ phòng?', `Chuyển quyền Chủ phòng cho ${player.name}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Chuyển quyền',
        onPress: async () => {
          try {
            const res = await apiClient.post(`/api/arena/rooms/${targetKey}/transfer-host`, { user_id: player.user_id });
            if (res.data?.data) setRoom(res.data.data);
            toast.info(`Đã chuyển quyền Chủ phòng cho ${player.name}.`);
          } catch {
            toast.error('Không chuyển được quyền chủ phòng.');
          }
        },
      },
    ]);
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
      Haptics.notificationAsync(
        payload?.is_correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
      if (payload?.room_state) setRoom(payload.room_state);
      else setTimeout(syncRoom, 450);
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
    <KeyboardSafeScrollView style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge={`MÃ PHÒNG: ${room?.room_code || roomCode}`}
        title={room?.room_name || 'Phòng Đấu trường OxVocab'}
        subtitle={`${CAT_LABELS[room?.category] || room?.category || 'Oxford 3000'} • ${room?.cefr_level || 'ALL'} • ${room?.question_count || 10} câu (${timePerQ}s) • ${participants.length}/${room?.max_players || 20} người`}
        onBack={handleLeave}
        rightSlot={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {room?.is_host && room?.status === 'waiting' ? (
              <TouchableOpacity
                onPress={openRoomSettings}
                style={[styles.copyCodeBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Ionicons name="settings-outline" size={14} color={colors.info} />
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.info }}>Sửa</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={async () => {
                await Clipboard.setStringAsync(String(room?.room_code || roomCode || ''));
                toast.saved('Đã sao chép mã phòng mời bạn bè!');
              }}
              style={[styles.copyCodeBtn, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
            >
              <Ionicons name="copy-outline" size={14} color={colors.goldLight} />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.goldLight }}>Copy</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Sảnh chờ (Waiting / Countdown) */}
      {room?.status === 'waiting' || room?.status === 'countdown' ? (
        <View style={{ gap: 11 }}>
          {room.status === 'countdown' ? (
            <View style={[styles.countdownCard, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
              <Text style={[styles.countdownNum, { color: colors.goldLight }]}>
                ⏳ Trận đấu bắt đầu sau {room.countdown_seconds_left || 3}s...
              </Text>
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Thí sinh trong phòng ({participants.length}/{room.max_players || 20})
              </Text>
              {room.is_private ? (
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.danger }}>🔒 Riêng tư</Text>
              ) : (
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.accentLight }}>🌐 Công khai</Text>
              )}
            </View>

            {participants.map((p) => (
              <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
                <TouchableOpacity
                  onPress={() => setPublicUserId(p.user_id)}
                  activeOpacity={0.78}
                  style={{ flex: 1 }}
                >
                  <Text style={[styles.playerName, { color: colors.textPrimary }]}>
                    {p.tier_badge || '🌟'} {p.name} {p.is_host ? '👑' : ''}
                  </Text>
                  <Text style={[styles.playerMeta, { color: colors.textSecondary }]}>
                    {Number(p.xp || 0).toLocaleString('vi-VN')} XP • {p.is_ready ? 'Đã sẵn sàng' : 'Đang chờ'} • Chạm xem hồ sơ
                  </Text>
                </TouchableOpacity>

                <View style={[styles.readyPill, { backgroundColor: p.is_ready ? colors.accentSoft : colors.bgSurface }]}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: p.is_ready ? colors.accentLight : colors.textMuted }}>
                    {p.is_ready ? 'Sẵn sàng' : 'Chờ'}
                  </Text>
                </View>

                {room?.is_host && !p.is_host ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity onPress={() => handleTransferHost(p)} style={{ padding: 4 }}>
                      <Ionicons name="key-outline" size={16} color={colors.goldLight} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleKick(p.user_id)} style={{ padding: 4 }}>
                      <Ionicons name="close-circle" size={17} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}

            <View style={styles.lobbyBtns}>
              {!room?.is_host ? (
                <TouchableOpacity
                  onPress={handleToggleReady}
                  style={[styles.primaryBtn, { backgroundColor: meParticipant?.is_ready ? colors.gold : colors.accent }]}
                >
                  <Text style={[styles.primaryText, { color: meParticipant?.is_ready ? '#151e1d' : '#FFFFFF' }]}>
                    {meParticipant?.is_ready ? 'Hủy sẵn sàng' : 'Bấm Sẵn sàng'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={openRoomSettings}
                    style={[styles.secBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                  >
                    <Ionicons name="settings-outline" size={16} color={colors.textPrimary} />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>Cài đặt</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStartMatch(false)}
                    style={[styles.primaryBtn, { flex: 1.5, backgroundColor: colors.accent }]}
                  >
                    <Ionicons name="play" size={16} color="#FFFFFF" />
                    <Text style={styles.primaryText}>Bắt đầu thi đấu</Text>
                  </TouchableOpacity>
                </View>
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
            <Text style={{ fontSize: 13, fontWeight: '900', color: timeLeft <= 5 ? colors.danger : colors.info }}>
              ⏱ {timeLeft}s
            </Text>
            <Text style={[styles.matchScore, { color: colors.goldLight }]}>{room.my_score || 0} đ</Text>
          </View>

          <View style={[styles.timerTrack, { backgroundColor: colors.bgSurface }]}>
            <View
              style={[
                styles.timerFill,
                {
                  width: `${Math.min(100, Math.round((timeLeft / Math.max(1, timePerQ)) * 100))}%`,
                  backgroundColor: timeLeft <= 5 ? colors.danger : colors.accent,
                },
              ]}
            />
          </View>

          <Text style={[styles.prompt, { color: colors.textPrimary }]}>{currentQuestion.prompt}</Text>

          <View style={{ gap: 8 }}>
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
                  <Text style={[styles.optText, { color: colors.textPrimary }]}>
                    {String.fromCharCode(65 + idx)}. {opt}
                  </Text>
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
              <Text style={{ fontSize: 13, fontWeight: '800', color: answerFeedback.is_correct ? colors.accentLight : colors.danger }}>
                {answerFeedback.is_correct
                  ? `Chính xác! +${answerFeedback.earned_points || 15} điểm`
                  : `Chưa đúng! Đáp án: ${answerFeedback.correct_answer || ''}`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Tổng kết Podium Top 1-2-3 & Bảng điểm Live */}
      {room?.status === 'playing' || room?.status === 'finished' ? (
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.goldLight }]}>
            {room.status === 'finished' ? '🏆 Bảng Xếp Hạng Chung Cuộc' : '📊 Bảng điểm Live'}
          </Text>
          {participants.map((p, idx) => (
            <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.rankNum, { color: idx === 0 ? colors.goldLight : colors.textSecondary }]}>
                {idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.playerName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                  Đúng {p.correct_count || 0} • TB {((p.avg_response_ms || 0) / 1000).toFixed(1)}s
                </Text>
              </View>
              <Text style={[styles.liveScore, { color: colors.accentLight }]}>{p.score} đ</Text>
            </View>
          ))}

          {room.status === 'finished' ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {room.is_host ? (
                <TouchableOpacity onPress={() => handleStartMatch(true)} style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.accent }]}>
                  <Ionicons name="refresh" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryText}>Đấu ván mới</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={handleLeave}
                style={[styles.secBtn, { flex: 1, backgroundColor: colors.bgSurface, borderColor: colors.border }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>Về sảnh Arena</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Khung Chat trực tuyến trong phòng */}
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>💬 Trò chuyện phòng đấu</Text>
        <View style={styles.chatList}>
          {messages.length === 0 ? (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>Chưa có tin nhắn nào...</Text>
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
            <Ionicons name="send" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Modal Chỉnh Sửa Cài Đặt Phòng (Chủ Phòng) */}
      <BaseModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} title="Chỉnh sửa cài đặt phòng">
        <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tên phòng *</Text>
          <TextInput
            value={editForm.room_name}
            onChangeText={(v) => setEditForm((f) => ({ ...f, room_name: v }))}
            style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
          />

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Bộ đề thi đấu</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {['vocab_3000', 'curriculum', 'grammar'].map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setEditForm((f) => ({ ...f, category: c }))}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: editForm.category === c ? colors.accent : colors.bgSurface,
                    borderColor: editForm.category === c ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: editForm.category === c ? '#FFFFFF' : colors.textPrimary }}>
                  {CAT_LABELS[c]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Cấp độ CEFR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <TouchableOpacity
                key={lvl}
                onPress={() => setEditForm((f) => ({ ...f, cefr_level: lvl }))}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: editForm.cefr_level === lvl ? colors.gold : colors.bgSurface,
                    borderColor: editForm.cefr_level === lvl ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: editForm.cefr_level === lvl ? '#151e1d' : colors.textPrimary }}>
                  {lvl}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Số câu hỏi: {editForm.question_count}</Text>
          <View style={{ flexDirection: 'row', gap: 7 }}>
            {[5, 10, 15, 20].map((n) => (
              <TouchableOpacity
                key={n}
                onPress={() => setEditForm((f) => ({ ...f, question_count: n }))}
                style={[styles.numPill, { backgroundColor: editForm.question_count === n ? colors.accent : colors.bgSurface, borderColor: editForm.question_count === n ? colors.accent : colors.border }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: editForm.question_count === n ? '#FFFFFF' : colors.textPrimary }}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Thời gian/câu: {editForm.time_per_question}s</Text>
          <View style={{ flexDirection: 'row', gap: 7 }}>
            {[10, 15, 20, 30].map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setEditForm((f) => ({ ...f, time_per_question: s }))}
                style={[styles.numPill, { backgroundColor: editForm.time_per_question === s ? colors.info : colors.bgSurface, borderColor: editForm.time_per_question === s ? colors.info : colors.border }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: editForm.time_per_question === s ? '#FFFFFF' : colors.textPrimary }}>{s}s</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>Phòng riêng tư (có mật khẩu)</Text>
            <Switch
              value={editForm.is_private}
              onValueChange={(v) => setEditForm((f) => ({ ...f, is_private: v }))}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          {editForm.is_private ? (
            <TextInput
              value={editForm.password}
              onChangeText={(v) => setEditForm((f) => ({ ...f, password: v }))}
              secureTextEntry
              placeholder="Đổi mật khẩu mới (để trống nếu giữ nguyên)"
              placeholderTextColor={colors.textMuted}
              style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, marginTop: 6 }]}
            />
          ) : null}

          <TouchableOpacity
            onPress={handleSaveRoomSettings}
            disabled={savingSettings}
            style={[styles.primaryBtn, { backgroundColor: colors.accent, marginTop: 14 }]}
          >
            <Text style={styles.primaryText}>{savingSettings ? 'Đang đồng bộ...' : 'Lưu & Đồng bộ cài đặt phòng'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </BaseModal>

      <PublicProfileModal
        visible={!!publicUserId}
        userId={publicUserId}
        onClose={() => setPublicUserId(null)}
      />
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 12, paddingBottom: 34, gap: 11 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copyCodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  countdownCard: { borderRadius: 15, borderWidth: 1.5, padding: 13, alignItems: 'center' },
  countdownNum: { fontSize: 17, fontWeight: '900' },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 9 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8, borderBottomWidth: 1 },
  playerName: { fontSize: 13.5, fontWeight: '800' },
  playerMeta: { fontSize: 11.5, marginTop: 1 },
  readyPill: { paddingHorizontal: 9, paddingVertical: 3.5, borderRadius: 999 },
  lobbyBtns: { marginTop: 4 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 11,
  },
  secBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 11,
    borderWidth: 1,
  },
  primaryText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  matchTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  matchQNum: { fontSize: 13, fontWeight: '800' },
  matchScore: { fontSize: 13.5, fontWeight: '900' },
  timerTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 3 },
  prompt: { fontSize: 16.5, fontWeight: '800', lineHeight: 24 },
  optBtn: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 12 },
  optText: { fontSize: 14, fontWeight: '700' },
  feedbackBox: { borderWidth: 1, borderRadius: 11, padding: 10 },
  rankNum: { width: 28, fontSize: 14, fontWeight: '900', textAlign: 'center' },
  liveScore: { fontSize: 14, fontWeight: '900' },
  chatList: { gap: 4 },
  chatLine: { fontSize: 12.5, lineHeight: 18 },
  chatComposer: { flexDirection: 'row', gap: 7, marginTop: 4 },
  chatInput: { flex: 1, borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 8, fontSize: 13 },
  sendBtn: { width: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  miniPill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, borderWidth: 1 },
  numPill: { flex: 1, paddingVertical: 8, borderRadius: 9, borderWidth: 1, alignItems: 'center' },
});
