import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AdminShell from '../../components/AdminShell';
import apiClient from '../../services/apiClient';
import { useTheme } from '../../context/ThemeContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';

export default function AdminSystemSettingsScreen({ navigation }) {
  const { colors } = useTheme();
  const { speakWord, speakVietnamese } = useSpeech();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [aiConfig, setAiConfig] = useState({
    temperature: 0.6,
    max_tokens: 1200,
    system_prompt_extra: '',
    enable_context_aware: true,
  });

  const [audioDefaults, setAudioDefaults] = useState({
    en_voice: '',
    vi_voice: '',
    speech_rate: 1.0,
    speech_pitch: 1.0,
    speech_volume: 1.0,
    auto_play: true,
    sound_effects: true,
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/admin/system-settings');
      const d = res.data?.data || {};
      if (d.ai_config) setAiConfig((prev) => ({ ...prev, ...d.ai_config }));
      if (d.audio_defaults) setAudioDefaults((prev) => ({ ...prev, ...d.audio_defaults }));
    } catch {
      toast.error('Không tải được cấu hình hệ thống.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveAll = async () => {
    setSaving(true);
    try {
      const res = await apiClient.put('/api/admin/system-settings', {
        ai_config: aiConfig,
        audio_defaults: audioDefaults,
      });
      toast.success(res.data?.message || 'Đã lưu cấu hình hệ thống!');
    } catch {
      toast.error('Không lưu được cấu hình hệ thống.');
    }
    setSaving(false);
  };

  return (
    <AdminShell
      title="Cấu hình Hệ thống"
      subtitle="AI Tutor & Chuẩn Âm thanh Mặc định"
      activeScreen="AdminSystemSettings"
      navigation={navigation}
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {loading ? <ActivityIndicator color={colors.accent} size="large" /> : null}

        {/* Cấu hình AI Chatbot */}
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Gia sư AI OxVocab (Gemini)</Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary }]}>Temperature (0.0–1.0)</Text>
              <TextInput
                value={String(aiConfig.temperature)}
                keyboardType="decimal-pad"
                onChangeText={(v) => setAiConfig((c) => ({ ...c, temperature: Number(v) || 0.6 }))}
                style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary }]}>Max Tokens</Text>
              <TextInput
                value={String(aiConfig.max_tokens)}
                keyboardType="numeric"
                onChangeText={(v) => setAiConfig((c) => ({ ...c, max_tokens: Number(v) || 1200 }))}
                style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary }]}
              />
            </View>
          </View>

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>System Prompt bổ sung toàn cục</Text>
          <TextInput
            value={aiConfig.system_prompt_extra}
            multiline
            onChangeText={(v) => setAiConfig((c) => ({ ...c, system_prompt_extra: v }))}
            placeholder="VD: Luôn giải thích ngắn gọn bằng tiếng Việt kèm ví dụ thực tế..."
            placeholderTextColor={colors.textMuted}
            style={[styles.inp, { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary, minHeight: 80 }]}
          />

          <View style={styles.switchRow}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>
              Nhận biết ngữ cảnh trang đang học
            </Text>
            <Switch
              value={Boolean(aiConfig.enable_context_aware)}
              onValueChange={(v) => setAiConfig((c) => ({ ...c, enable_context_aware: v }))}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Cấu hình Âm thanh TTS mặc định */}
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Âm thanh TTS Mặc định</Text>

          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tốc độ đọc: {Number(audioDefaults.speech_rate).toFixed(2)}x</Text>
          <View style={{ flexDirection: 'row', gap: 7 }}>
            {[0.75, 0.9, 1.0, 1.15, 1.3].map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setAudioDefaults((a) => ({ ...a, speech_rate: r }))}
                style={[
                  styles.ratePill,
                  {
                    backgroundColor: Math.abs(audioDefaults.speech_rate - r) < 0.04 ? colors.accent : colors.bgSurface,
                    borderColor: Math.abs(audioDefaults.speech_rate - r) < 0.04 ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: Math.abs(audioDefaults.speech_rate - r) < 0.04 ? '#FFFFFF' : colors.textPrimary }}>
                  {r}x
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.switchRow}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>Tự động phát âm thẻ mới</Text>
            <Switch
              value={Boolean(audioDefaults.auto_play)}
              onValueChange={(v) => setAudioDefaults((a) => ({ ...a, auto_play: v }))}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>Bật hiệu ứng âm thanh</Text>
            <Switch
              value={Boolean(audioDefaults.sound_effects)}
              onValueChange={(v) => setAudioDefaults((a) => ({ ...a, sound_effects: v }))}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <TouchableOpacity
              onPress={() => speakWord('System audio configuration is active.', 'en-US')}
              style={[styles.previewBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.info }}>Thử giọng Anh</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => speakVietnamese('Cấu hình giọng đọc tiếng Việt đang hoạt động.')}
              style={[styles.previewBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.accentLight }}>Thử tiếng Việt</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity onPress={saveAll} disabled={saving} style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
          <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontWeight: '900' }}>
            {saving ? 'Đang lưu cấu hình...' : 'Lưu toàn bộ Cấu hình Hệ thống'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 36, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '900' },
  lbl: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  inp: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  ratePill: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  previewBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  saveBtn: { borderRadius: 13, paddingVertical: 14, alignItems: 'center' },
});
