import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminShell from '../../components/AdminShell';
import BaseModal from '../../components/BaseModal';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

export default function AdminArenaScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [tab, setTab] = useState('rooms'); // 'rooms' | 'questions' | 'leaderboard'
  const [rooms, setRooms] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [qModalOpen, setQModalOpen] = useState(false);
  const [qForm, setQForm] = useState({ id: null, prompt: '', opt0: '', opt1: '', opt2: '', opt3: '', correctIdx: 0, explanation: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, qRes, lbRes] = await Promise.all([
        apiClient.get('/api/admin/arena/rooms', { params: { status: statusFilter !== 'all' ? statusFilter : undefined, per_page: 50 } }),
        apiClient.get('/api/admin/arena/questions').catch(() => null),
        apiClient.get('/api/arena/leaderboard').catch(() => null),
      ]);
      const rList = rRes.data?.data?.rooms || rRes.data?.data || [];
      setRooms(Array.isArray(rList) ? rList : []);
      setQuestions(Array.isArray(qRes?.data?.data) ? qRes.data.data : []);
      const lb = lbRes?.data?.data?.leaderboard || lbRes?.data?.data || [];
      setLeaderboard(Array.isArray(lb) ? lb : []);
    } catch {
      toast.error('Không tải được dữ liệu Đấu trường.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const closeRoom = async (room) => {
    try {
      await apiClient.post(`/api/admin/arena/rooms/${room.id}/close`);
      toast.success(`Đã đóng phòng "${room.room_code}"!`);
      loadAll();
    } catch {
      toast.error('Không đóng được phòng.');
    }
  };

  const deleteRoom = (room) => {
    Alert.alert('Xóa phòng Đấu trường?', `Xóa phòng ${room.room_code}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/arena/rooms/${room.id}`);
            toast.info('Đã xóa phòng.');
            loadAll();
          } catch {
            toast.error('Không xóa được phòng.');
          }
        },
      },
    ]);
  };

  const openQModal = (q = null) => {
    if (q) {
      const opts = Array.isArray(q.options) ? q.options : ['', '', '', ''];
      setQForm({
        id: q.id,
        prompt: q.prompt || '',
        opt0: opts[0] || '',
        opt1: opts[1] || '',
        opt2: opts[2] || '',
        opt3: opts[3] || '',
        correctIdx: Math.max(0, opts.indexOf(q.correct_answer)),
        explanation: q.explanation || '',
      });
    } else {
      setQForm({ id: null, prompt: '', opt0: '', opt1: '', opt2: '', opt3: '', correctIdx: 0, explanation: '' });
    }
    setQModalOpen(true);
  };

  const saveQuestion = async () => {
    const validOpts = [qForm.opt0, qForm.opt1, qForm.opt2, qForm.opt3].map((s) => s.trim()).filter(Boolean);
    if (!qForm.prompt.trim() || validOpts.length < 2) {
      toast.warning('Nhập câu hỏi và ít nhất 2 đáp án.');
      return;
    }
    setSaving(true);
    try {
      const correct = [qForm.opt0, qForm.opt1, qForm.opt2, qForm.opt3][qForm.correctIdx]?.trim() || validOpts[0];
      await apiClient.post('/api/admin/arena/questions', {
        id: qForm.id,
        prompt: qForm.prompt.trim(),
        options: validOpts,
        correct_answer: correct,
        explanation: qForm.explanation.trim(),
      });
      toast.success('Đã lưu câu hỏi Ngân hàng Đấu trường!');
      setQModalOpen(false);
      loadAll();
    } catch {
      toast.error('Không lưu được câu hỏi.');
    }
    setSaving(false);
  };

  const deleteQuestion = (q) => {
    Alert.alert('Xóa câu hỏi?', 'Xóa câu hỏi này khỏi Ngân hàng đề Đấu trường?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/admin/arena/questions/${q.id}`);
            toast.info('Đã xóa câu hỏi.');
            loadAll();
          } catch {
            toast.error('Không xóa được câu hỏi.');
          }
        },
      },
    ]);
  };

  return (
    <AdminShell
      title="Quản lý Đấu trường"
      subtitle={`${rooms.length} phòng • ${questions.length} câu hỏi ngân hàng`}
      activeScreen="AdminArena"
      navigation={navigation}
      rightAction={
        <TouchableOpacity onPress={() => openQModal(null)} style={[styles.topBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {[
            { key: 'rooms', label: `Phòng (${rooms.length})` },
            { key: 'questions', label: `Ngân hàng (${questions.length})` },
            { key: 'leaderboard', label: 'Bảng Vàng' },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, { backgroundColor: tab === t.key ? colors.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: tab === t.key ? '#FFFFFF' : colors.textSecondary }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {tab === 'rooms' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {['all', 'waiting', 'playing', 'finished', 'closed'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor: statusFilter === st ? colors.gold : colors.bgCard,
                    borderColor: statusFilter === st ? colors.gold : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: statusFilter === st ? '#151e1d' : colors.textPrimary }}>
                    {st === 'all' ? 'Tất cả' : st}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {rooms.map((r) => (
              <View key={r.id} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary }}>
                    {r.room_name || r.title} ({r.room_code})
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Chủ phòng: {r.host_name} • Trạng thái: {r.status} • {r.participants_count || 0}/{r.max_players} người
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {r.status !== 'closed' && r.status !== 'finished' ? (
                    <TouchableOpacity onPress={() => closeRoom(r)} style={[styles.miniPill, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.goldLight }}>Đóng</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity onPress={() => deleteRoom(r)} style={[styles.miniPill, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                    <Ionicons name="trash" size={14} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        ) : tab === 'questions' ? (
          questions.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={{ color: colors.textSecondary }}>Chưa có câu hỏi tùy chỉnh. Nhấn + ở góc trên để thêm câu hỏi mới.</Text>
            </View>
          ) : (
            questions.map((q) => (
              <View key={q.id} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>{q.prompt}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.accentLight }}>Đáp án: {q.correct_answer}</Text>
                </View>
                <View style={{ gap: 6 }}>
                  <TouchableOpacity onPress={() => openQModal(q)} style={[styles.miniBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                    <Ionicons name="pencil" size={14} color={colors.info} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteQuestion(q)} style={[styles.miniBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                    <Ionicons name="trash" size={14} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )
        ) : (
          leaderboard.map((u, idx) => (
            <View key={u.user_id || idx} style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={{ width: 30, fontSize: 14, fontWeight: '900', color: colors.goldLight }}>#{u.rank || idx + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>{u.name}</Text>
                <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{u.tier_name} • {u.arena_matches || 0} trận</Text>
              </View>
              <Text style={{ fontSize: 13.5, fontWeight: '900', color: colors.accentLight }}>
                {Number(u.xp_points ?? 0).toLocaleString('vi-VN')} XP
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <BaseModal visible={qModalOpen} onClose={() => setQModalOpen(false)} title={qForm.id ? 'Sửa Câu hỏi Đấu trường' : 'Thêm Câu hỏi Ngân hàng'}>
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Nội dung câu hỏi *</Text>
        <TextInput value={qForm.prompt} multiline onChangeText={(v) => setQForm((f) => ({ ...f, prompt: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ marginTop: 6 }}>
            <TouchableOpacity onPress={() => setQForm((f) => ({ ...f, correctIdx: i }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <Ionicons name={qForm.correctIdx === i ? 'radio-button-on' : 'radio-button-off'} size={15} color={qForm.correctIdx === i ? colors.accentLight : colors.textMuted} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: qForm.correctIdx === i ? colors.accentLight : colors.textSecondary }}>
                Đáp án {String.fromCharCode(65 + i)} {qForm.correctIdx === i ? '(ĐÚNG)' : ''}
              </Text>
            </TouchableOpacity>
            <TextInput
              value={qForm[`opt${i}`]}
              onChangeText={(v) => setQForm((f) => ({ ...f, [`opt${i}`]: v }))}
              style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
            />
          </View>
        ))}
        <Text style={[styles.lbl, { color: colors.textSecondary }]}>Giải thích đáp án</Text>
        <TextInput value={qForm.explanation} onChangeText={(v) => setQForm((f) => ({ ...f, explanation: v }))} style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]} />
        <TouchableOpacity onPress={saveQuestion} disabled={saving} style={[styles.submitBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.submitText}>{saving ? 'Đang lưu...' : 'Lưu Câu hỏi'}</Text>
        </TouchableOpacity>
      </BaseModal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 34, gap: 10 },
  topBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', borderRadius: 13, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  miniPill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 8, fontSize: 13.5 },
  submitBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
