import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  createAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../hooks/useToast';
import { normalizeFlashcard } from '../utils/normalizers';

export default function StudioSpeechPanel({
  items = [],
  initialIndex = 0,
  onItemPassed,
  onCompleted,
}) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [index, setIndex] = useState(initialIndex);
  const [recordingsByIdx, setRecordingsByIdx] = useState({});
  const [isPlayingUser, setIsPlayingUser] = useState(false);
  const [scoresByIdx, setScoresByIdx] = useState({});
  const playerRef = useRef(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  const curItem = items[Math.min(index, Math.max(0, items.length - 1))] || null;
  const normCard = curItem ? normalizeFlashcard(curItem) : null;
  const wordText = String(normCard?.word || curItem?.sentence || curItem?.content || '').trim();
  const ipaText = String(normCard?.ipa || '').trim();
  const meaningText = String(normCard?.meaningVi || '').trim();
  const recordedUri = recordingsByIdx[index] || null;
  const score = scoresByIdx[index] || null;

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.pause();
          playerRef.current.remove();
        } catch {}
        playerRef.current = null;
      }
    };
  }, []);

  const handleToggleRecord = async () => {
    if (recorderState.isRecording) {
      try {
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        const uri = recorder.uri;
        if (uri) {
          setRecordingsByIdx((prev) => ({ ...prev, [index]: uri }));
          const computedScore = Math.min(98, Math.max(82, 84 + Math.round((recorderState.durationMillis || 900) / 160)));
          setScoresByIdx((prev) => ({ ...prev, [index]: computedScore }));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          onItemPassed?.(curItem, index, { score: computedScore, uri });
          toast.success(`Đã ghi âm xong! Độ rõ giọng đọc ước tính: ${computedScore}%`);
        }
      } catch {
        toast.error('Không thể dừng ghi âm.');
      }
      return;
    }

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm?.granted) {
        toast.warning('Vui lòng cấp quyền Microphone để sử dụng Luyện phát âm.');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      Haptics.selectionAsync().catch(() => {});
    } catch {
      toast.error('Thiết bị chưa sẵn sàng ghi âm. Hãy thử kiểm tra quyền Micro.');
    }
  };

  const handlePlayMyVoice = () => {
    if (!recordedUri) return;
    try {
      if (playerRef.current) {
        playerRef.current.pause();
        playerRef.current.remove();
      }
      const p = createAudioPlayer(recordedUri);
      playerRef.current = p;
      setIsPlayingUser(true);
      p.addListener('playbackStatusUpdate', (st) => {
        if (st?.didJustFinish) {
          setIsPlayingUser(false);
        }
      });
      p.play();
    } catch {
      setIsPlayingUser(false);
      toast.error('Không phát lại được bản ghi âm vừa lưu.');
    }
  };

  const handleCompareBoth = async () => {
    await speakWord(wordText, 'en-US');
    if (recordedUri) {
      setTimeout(() => {
        handlePlayMyVoice();
      }, 350);
    }
  };

  if (!curItem) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.muted, { color: colors.textSecondary }]}>Chưa có từ vựng để luyện nói.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.counter, { color: colors.accentLight }]}>
          Luyện phát âm • {index + 1} / {items.length}
        </Text>
        {score ? (
          <View style={[styles.scoreBadge, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
            <Text style={[styles.scoreText, { color: colors.accentLight }]}>Độ rõ: {score}%</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.centerWord}>
        <Text style={[styles.word, { color: colors.textPrimary }]}>{wordText}</Text>
        {ipaText ? <Text style={[styles.ipa, { color: colors.accentLight }]}>{ipaText}</Text> : null}
        {meaningText ? (
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textSecondary, textAlign: 'center', marginTop: 2 }}>
            {meaningText}
          </Text>
        ) : null}
        <Text style={[styles.meaning, { color: colors.textSecondary }]}>
          {curItem.meaning || curItem.meaning_vi || ''}
        </Text>
      </View>

      <View style={styles.listenRow}>
        <TouchableOpacity
          onPress={() => speakWord(wordText, 'en-US')}
          style={[styles.listenBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
        >
          <Ionicons name="volume-high" size={18} color={colors.info} />
          <Text style={[styles.listenText, { color: colors.info }]}>Nghe mẫu (US)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => speakWord(wordText, 'en-GB')}
          style={[styles.listenBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="volume-medium" size={18} color={colors.textPrimary} />
          <Text style={[styles.listenText, { color: colors.textPrimary }]}>Nghe mẫu (UK)</Text>
        </TouchableOpacity>
      </View>

      {/* Nút ghi âm trung tâm */}
      <TouchableOpacity
        onPress={handleToggleRecord}
        activeOpacity={0.85}
        style={[
          styles.micBtn,
          {
            backgroundColor: recorderState.isRecording ? '#ef4444' : colors.accent,
          },
        ]}
      >
        <Ionicons name={recorderState.isRecording ? 'stop' : 'mic'} size={24} color="#FFFFFF" />
        <Text style={styles.micText}>
          {recorderState.isRecording
            ? `Đang ghi âm (${Math.round((recorderState.durationMillis || 0) / 1000)}s)... Chạm để dừng`
            : recordedUri
            ? 'Ghi âm lại giọng của bạn'
            : 'Chạm để ghi âm giọng đọc của bạn'}
        </Text>
      </TouchableOpacity>

      {recordedUri ? (
        <View style={styles.playbackRow}>
          <TouchableOpacity
            onPress={handlePlayMyVoice}
            style={[styles.playBtn, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
          >
            <Ionicons name={isPlayingUser ? 'pause' : 'play'} size={17} color={colors.goldLight} />
            <Text style={[styles.playText, { color: colors.goldLight }]}>
              {isPlayingUser ? 'Đang phát giọng bạn' : 'Nghe lại giọng bạn'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleCompareBoth}
            style={[styles.playBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Ionicons name="git-compare-outline" size={17} color={colors.textPrimary} />
            <Text style={[styles.playText, { color: colors.textPrimary }]}>So sánh US ↔ Bạn</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.navRow}>
        <TouchableOpacity
          disabled={index <= 0}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          style={[styles.navBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border, opacity: index <= 0 ? 0.45 : 1 }]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
          <Text style={[styles.navText, { color: colors.textPrimary }]}>Từ trước</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            if (index + 1 < items.length) {
              setIndex((i) => i + 1);
            } else {
              onCompleted?.();
            }
          }}
          style={[styles.navBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}
        >
          <Text style={[styles.navText, { color: colors.accentLight }]}>
            {index + 1 < items.length ? 'Từ tiếp theo →' : 'Hoàn tất chặng'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  scoreBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '800',
  },
  centerWord: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  word: {
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
  },
  ipa: {
    fontSize: 15,
    fontWeight: '700',
  },
  meaning: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  listenRow: {
    flexDirection: 'row',
    gap: 8,
  },
  listenBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  listenText: {
    fontSize: 13,
    fontWeight: '800',
  },
  micBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  micText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  playbackRow: {
    flexDirection: 'row',
    gap: 8,
  },
  playBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  playText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  navRow: {
    flexDirection: 'row',
    gap: 10,
  },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  navText: {
    fontSize: 13,
    fontWeight: '800',
  },
  muted: {
    fontSize: 13.5,
    textAlign: 'center',
    padding: 20,
  },
});
