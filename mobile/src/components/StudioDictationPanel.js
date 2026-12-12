import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useSpeech } from '../hooks/useSpeech';
import { diffDictationWords } from '../utils/dictationDiff';
import { normalizeFlashcard } from '../utils/normalizers';

export default function StudioDictationPanel({
  items = [],
  onItemPassed,
  onCompleted,
}) {
  const { colors } = useTheme();
  const { speakWord } = useSpeech();

  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(0.92);
  const [userText, setUserText] = useState('');
  const [checkedResult, setCheckedResult] = useState(null);
  const [showHint, setShowHint] = useState(false);

  const safeIndex = Math.min(index, Math.max(0, items.length - 1));
  const curItem = items[safeIndex] || null;
  const normCard = useMemo(() => (curItem ? normalizeFlashcard(curItem) : null), [curItem]);
  const targetSentence = useMemo(
    () =>
      String(
        curItem?.content ||
          curItem?.sentence ||
          normCard?.exampleEn ||
          normCard?.word ||
          ''
      ).trim(),
    [curItem, normCard]
  );
  const viHintText = useMemo(
    () =>
      String(
        curItem?.vietnamese ||
          normCard?.exampleVi ||
          normCard?.meaningVi ||
          ''
      ).trim(),
    [curItem, normCard]
  );

  const handlePlay = () => {
    if (!targetSentence) return;
    speakWord(targetSentence, 'en-US', { rate: speed });
  };

  const handleCheck = () => {
    if (!targetSentence) return;
    const diff = diffDictationWords(userText, targetSentence);
    setCheckedResult(diff);
    if (diff.accuracy >= 80) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onItemPassed?.(curItem, index, diff);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  };

  const handleNext = () => {
    setUserText('');
    setCheckedResult(null);
    setShowHint(false);
    if (index + 1 < items.length) {
      setIndex((i) => i + 1);
    } else {
      onCompleted?.();
    }
  };

  if (!curItem) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.muted, { color: colors.textSecondary }]}>Chưa có dữ liệu luyện nghe cho mục này.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.counter, { color: colors.accentLight }]}>
          Câu {index + 1} / {items.length}
        </Text>
        <View style={styles.speedRow}>
          {[
            { label: '0.7x', val: 0.7 },
            { label: '0.9x', val: 0.92 },
            { label: '1.0x', val: 1.0 },
          ].map((sp) => (
            <TouchableOpacity
              key={sp.label}
              onPress={() => setSpeed(sp.val)}
              style={[
                styles.speedPill,
                {
                  backgroundColor: speed === sp.val ? colors.accent : colors.bgSurface,
                  borderColor: speed === sp.val ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: speed === sp.val ? '#FFFFFF' : colors.textSecondary }}>
                {sp.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        onPress={handlePlay}
        style={[styles.playBigBtn, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
      >
        <Ionicons name="volume-high" size={24} color={colors.info} />
        <Text style={[styles.playBigText, { color: colors.info }]}>Nghe câu / từ chuẩn US</Text>
      </TouchableOpacity>

      {viHintText ? (
        <Text style={[styles.viHint, { color: colors.textSecondary }]}>
          Nghĩa gợi ý: {viHintText}
        </Text>
      ) : null}

      <TextInput
        value={userText}
        onChangeText={setUserText}
        multiline
        placeholder="Nghe kỹ và chép lại chính xác nội dung tiếng Anh..."
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        style={[
          styles.input,
          { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary },
        ]}
      />

      {showHint ? (
        <View style={[styles.hintBox, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
          <Text style={[styles.hintLabel, { color: colors.goldLight }]}>GỢI Ý ĐÁP ÁN:</Text>
          <Text style={[styles.hintText, { color: colors.textPrimary }]}>{targetSentence}</Text>
        </View>
      ) : null}

      {checkedResult ? (
        <View style={[styles.diffBox, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
          <Text
            style={[
              styles.diffTitle,
              { color: checkedResult.accuracy >= 80 ? colors.accentLight : colors.goldLight },
            ]}
          >
            Độ chính xác: {checkedResult.accuracy}% ({checkedResult.matchedCount}/{checkedResult.totalCount} từ)
          </Text>
          <View style={styles.tokensWrap}>
            {(checkedResult.tokens || []).map((tok, idx) => (
              <View
                key={idx}
                style={[
                  styles.tokenChip,
                  {
                    backgroundColor: tok.matched ? colors.accentSoft : colors.dangerSoft,
                    borderColor: tok.matched ? colors.accentBorder : colors.dangerBorder,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: tok.matched ? colors.accentLight : colors.danger }}>
                  {tok.target || tok.word}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity
          onPress={() => setShowHint((h) => !h)}
          style={[styles.secBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="bulb-outline" size={16} color={colors.goldLight} />
          <Text style={[styles.secText, { color: colors.textPrimary }]}>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleCheck} style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="checkmark-done" size={17} color="#FFFFFF" />
          <Text style={styles.primaryText}>Kiểm tra</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNext}
          style={[styles.secBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Text style={[styles.secText, { color: colors.textPrimary }]}>Tiếp →</Text>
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
    gap: 12,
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
  speedRow: {
    flexDirection: 'row',
    gap: 6,
  },
  speedPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  playBigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  playBigText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  viHint: {
    fontSize: 13,
    lineHeight: 19,
  },
  input: {
    minHeight: 86,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    fontSize: 14.5,
    textAlignVertical: 'top',
  },
  hintBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  hintLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  hintText: {
    fontSize: 14,
    fontWeight: '700',
  },
  diffBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  diffTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  tokensWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tokenChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  secText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  muted: {
    fontSize: 13.5,
    textAlign: 'center',
    padding: 20,
  },
});
