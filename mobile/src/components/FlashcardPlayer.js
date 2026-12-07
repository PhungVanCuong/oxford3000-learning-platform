import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useLearning } from '../context/LearningContext';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../hooks/useToast';
import { extractTappableTokens, normalizeLookupQuery } from '../utils/quickLookup';

export default function FlashcardPlayer({
  words = [],
  currentIndex = 0,
  onIndexChange,
  onStatusChange,
  onOpenSpeakAi,
  autoPlayAudio = false,
  getStatusFn = null,
}) {
  const { colors } = useTheme();
  const { openQuickLookup } = useLearning();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [isFlipped, setIsFlipped] = useState(false);
  const [typedWord, setTypedWord] = useState('');
  const [typingState, setTypingState] = useState(null); // null | 'correct' | 'wrong'
  const [showAnswerReveal, setShowAnswerReveal] = useState(false);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const wordItem = words[currentIndex] || null;
  const wordText = String(wordItem?.word || wordItem?.english || wordItem?.term || '').trim();
  const ipaText = String(wordItem?.ipa || wordItem?.phonetic || '').trim();
  const posText = String(wordItem?.part_of_speech || wordItem?.pos || '').trim();
  const meaningText = String(wordItem?.meaning || wordItem?.meaning_vi || wordItem?.definition || '').trim();
  const exampleEn = String(wordItem?.example || wordItem?.example_sentence || '').trim();
  const exampleVi = String(wordItem?.example_vi || wordItem?.example_meaning || '').trim();
  const cefrBadge = String(wordItem?.cefr_level || wordItem?.level || '').trim();
  const cardStatus = getStatusFn ? getStatusFn(wordItem, currentIndex) : wordItem?.status || null;

  useEffect(() => {
    setIsFlipped(false);
    setTypedWord('');
    setTypingState(null);
    setShowAnswerReveal(false);
    flipAnim.setValue(0);
    if (autoPlayAudio && wordText) {
      speakWord(wordText, 'en-US');
    }
  }, [currentIndex, wordText, autoPlayAudio, flipAnim, speakWord]);

  const handleToggleFlip = () => {
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    Haptics.selectionAsync().catch(() => {});
    Animated.spring(flipAnim, {
      toValue: nextFlipped ? 180 : 0,
      friction: 8,
      tension: 12,
      useNativeDriver: true,
    }).start();
  };

  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  const handleCopy = async () => {
    if (!wordText) return;
    await Clipboard.setStringAsync(wordText);
    toast.saved(`Đã sao chép "${wordText}"`);
  };

  const handleCheckTyping = () => {
    const cleanInput = typedWord.trim().toLowerCase();
    const cleanTarget = wordText.toLowerCase();
    if (!cleanInput) return;
    if (cleanInput === cleanTarget) {
      setTypingState('correct');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast.success(`Chính xác: "${wordText}"!`);
    } else {
      setTypingState('wrong');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  };

  const handleMarkStatus = (nextStatus) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const resolvedStatus = cardStatus === nextStatus ? 'reset' : nextStatus;
    onStatusChange?.(wordItem, currentIndex, resolvedStatus);
  };

  const renderTappableSentence = (sentence, textStyle) => {
    if (!sentence) return null;
    const tokens = extractTappableTokens(sentence);
    return (
      <Text style={textStyle}>
        {tokens.map((tok, i) => {
          const clean = normalizeLookupQuery(tok);
          if (!clean || /^\s+$/.test(tok)) {
            return <Text key={i}>{tok}</Text>;
          }
          return (
            <Text
              key={i}
              onPress={(e) => {
                e?.stopPropagation?.();
                openQuickLookup(clean);
              }}
              style={{ textDecorationLine: 'underline', textDecorationStyle: 'dotted' }}
            >
              {tok}
            </Text>
          );
        })}
      </Text>
    );
  };

  if (!wordItem) {
    return (
      <View style={[styles.emptyBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Chưa có thẻ từ vựng trong mục này.</Text>
      </View>
    );
  }

  const rememberedCount = words.filter((w, i) => {
    const st = getStatusFn ? getStatusFn(w, i) : w?.status;
    return st === 'mastered' || st === 'remembered';
  }).length;
  const reviewCount = words.filter((w, i) => {
    const st = getStatusFn ? getStatusFn(w, i) : w?.status;
    return st === 'learning' || st === 'needs_review';
  }).length;

  return (
    <View style={styles.wrapper}>
      {/* Thanh trạng thái tiến độ + nút chỉ số thẻ */}
      <View style={[styles.topStats, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.statGroup}>
          <View style={[styles.statusBadge, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.statusBadgeText, { color: colors.accentLight }]}>
              Đã nhớ: {rememberedCount}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: colors.goldSoft }]}>
            <Text style={[styles.statusBadgeText, { color: colors.goldLight }]}>
              Cần ôn: {reviewCount}
            </Text>
          </View>
        </View>
        <View style={[styles.counterPill, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
          <Text style={[styles.counterText, { color: colors.textPrimary }]}>
            {currentIndex + 1} / {words.length}
          </Text>
        </View>
      </View>

      {/* Khung thẻ 3D */}
      <View style={styles.cardStage}>
        {/* MẶT TRƯỚC */}
        <Animated.View
          pointerEvents={isFlipped ? 'none' : 'auto'}
          style={[
            styles.cardFace,
            {
              backgroundColor: colors.flashcardFrontBg,
              borderColor:
                cardStatus === 'mastered' || cardStatus === 'remembered'
                  ? colors.accent
                  : cardStatus === 'learning' || cardStatus === 'needs_review'
                  ? colors.gold
                  : colors.border,
              transform: [{ perspective: 1000 }, { rotateY: frontRotateY }],
            },
          ]}
        >
          <Pressable style={styles.cardInnerPress} onPress={handleToggleFlip}>
            <View style={styles.faceHeader}>
              <View style={[styles.faceTag, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                <Text style={[styles.faceTagText, { color: colors.accentLight }]}>MẶT TRƯỚC • TỪ VỰNG</Text>
              </View>

              <View style={styles.faceTools} onStartShouldSetResponder={() => true}>
                <TouchableOpacity
                  onPress={handleCopy}
                  style={[styles.toolChip, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                >
                  <Ionicons name="copy-outline" size={13} color={colors.textSecondary} />
                  <Text style={[styles.toolChipText, { color: colors.textSecondary }]}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openQuickLookup(wordText)}
                  style={[styles.toolChip, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
                >
                  <Ionicons name="search" size={13} color={colors.goldLight} />
                  <Text style={[styles.toolChipText, { color: colors.goldLight }]}>Tra nhanh</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.centerContent}>
              {cefrBadge ? (
                <View style={[styles.cefrChip, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
                  <Text style={[styles.cefrChipText, { color: colors.info }]}>
                    {cefrBadge} {posText ? `• ${posText}` : ''}
                  </Text>
                </View>
              ) : posText ? (
                <Text style={[styles.posLabel, { color: colors.textMuted }]}>{posText}</Text>
              ) : null}

              <Text style={[styles.mainWord, { color: colors.textPrimary }]}>{wordText}</Text>
              {ipaText ? <Text style={[styles.ipaLabel, { color: colors.accentLight }]}>{ipaText}</Text> : null}

              {exampleEn ? (
                <View style={[styles.exampleBox, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
                  {renderTappableSentence(exampleEn, [styles.exampleEn, { color: colors.textSecondary }])}
                </View>
              ) : null}
            </View>

            <View style={styles.hintFooter}>
              <Ionicons name="sync-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.hintText, { color: colors.textMuted }]}>
                Chạm vào thẻ để lật xem nghĩa tiếng Việt & gõ kiểm tra
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        {/* MẶT SAU DỊU MẮT ĐỒNG BỘ */}
        <Animated.View
          pointerEvents={isFlipped ? 'auto' : 'none'}
          style={[
            styles.cardFace,
            styles.cardBackAbsolute,
            {
              backgroundColor: colors.flashcardBackBg,
              borderColor: colors.flashcardBackBorder,
              transform: [{ perspective: 1000 }, { rotateY: backRotateY }],
            },
          ]}
        >
          <Pressable style={styles.cardInnerPress} onPress={handleToggleFlip}>
            <View style={styles.faceHeader}>
              <View style={[styles.faceTag, { backgroundColor: colors.accentDark }]}>
                <Text style={[styles.faceTagText, { color: '#FFFFFF' }]}>MẶT SAU • NGHĨA & BẢN DỊCH</Text>
              </View>

              <View style={styles.faceTools} onStartShouldSetResponder={() => true}>
                <TouchableOpacity
                  onPress={handleCopy}
                  style={[styles.toolChip, { backgroundColor: colors.flashcardBackSurface, borderColor: colors.flashcardBackBorder }]}
                >
                  <Ionicons name="copy-outline" size={13} color={colors.textSecondary} />
                  <Text style={[styles.toolChipText, { color: colors.textSecondary }]}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openQuickLookup(meaningText || wordText)}
                  style={[styles.toolChip, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
                >
                  <Ionicons name="search" size={13} color={colors.goldLight} />
                  <Text style={[styles.toolChipText, { color: colors.goldLight }]}>Tra nhanh</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.centerContent}>
              <Text style={[styles.viCaption, { color: colors.textSecondary }]}>DỊCH NGHĨA TIẾNG VIỆT:</Text>
              {renderTappableSentence(meaningText || 'Chưa có nghĩa tiếng Việt', [
                styles.viMeaning,
                { color: colors.accentLight },
              ])}

              {exampleEn || exampleVi ? (
                <View
                  style={[
                    styles.exampleBox,
                    { backgroundColor: colors.flashcardBackSurface, borderColor: colors.flashcardBackBorder },
                  ]}
                >
                  {exampleVi ? (
                    <Text style={[styles.exampleViText, { color: colors.textPrimary }]}>{exampleVi}</Text>
                  ) : null}
                  {exampleEn ? (
                    <Text style={[styles.exampleSubEn, { color: colors.textSecondary }]}>"{exampleEn}"</Text>
                  ) : null}
                </View>
              ) : null}

              {/* Ô Gõ lại từ KHÔNG làm lật ngược thẻ */}
              <View
                style={styles.typingContainer}
                onStartShouldSetResponder={() => true}
              >
                <View style={styles.typingRow}>
                  <TextInput
                    value={typedWord}
                    onChangeText={(txt) => {
                      setTypedWord(txt);
                      setTypingState(null);
                    }}
                    placeholder="Gõ lại từ tiếng Anh..."
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onSubmitEditing={handleCheckTyping}
                    style={[
                      styles.typingInput,
                      {
                        backgroundColor: colors.bgMain,
                        color: colors.textPrimary,
                        borderColor:
                          typingState === 'correct'
                            ? colors.accent
                            : typingState === 'wrong'
                            ? colors.danger
                            : colors.border,
                      },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={handleCheckTyping}
                    style={[styles.checkBtn, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.checkBtnText}>Kiểm tra</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setShowAnswerReveal((v) => !v)}
                    style={[styles.revealBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
                  >
                    <Ionicons name={showAnswerReveal ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                {typingState === 'correct' ? (
                  <Text style={[styles.typingFeedback, { color: colors.accentLight }]}>
                    ✓ Chuẩn xác! "{wordText}"
                  </Text>
                ) : typingState === 'wrong' ? (
                  <Text style={[styles.typingFeedback, { color: colors.danger }]}>
                    Chưa khớp hoàn toàn, hãy thử lại hoặc bấm biểu tượng mắt để xem.
                  </Text>
                ) : showAnswerReveal ? (
                  <Text style={[styles.typingFeedback, { color: colors.goldLight }]}>
                    Đáp án: {wordText} {ipaText}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.hintFooter}>
              <Ionicons name="sync-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.hintText, { color: colors.textMuted }]}>
                Chạm vùng trống để lật lại mặt trước
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>

      {/* Thanh nút điều khiển chạm nhanh dưới thẻ */}
      <View style={styles.controlsGrid}>
        <TouchableOpacity
          disabled={currentIndex <= 0}
          onPress={() => onIndexChange?.(Math.max(0, currentIndex - 1))}
          style={[
            styles.ctrlBtn,
            { backgroundColor: colors.bgSurface, borderColor: colors.border, opacity: currentIndex <= 0 ? 0.45 : 1 },
          ]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
          <Text style={[styles.ctrlText, { color: colors.textPrimary }]}>Trước</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleToggleFlip}
          style={[styles.ctrlBtn, { backgroundColor: colors.accentDark, borderColor: colors.accent }]}
        >
          <Ionicons name="sync" size={16} color="#FFFFFF" />
          <Text style={[styles.ctrlText, { color: '#FFFFFF' }]}>Lật thẻ</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => speakWord(wordText, 'en-US')}
          style={[styles.ctrlBtn, { backgroundColor: colors.info, borderColor: colors.info }]}
        >
          <Ionicons name="volume-high" size={16} color="#FFFFFF" />
          <Text style={[styles.ctrlText, { color: '#FFFFFF' }]}>Nghe US</Text>
        </TouchableOpacity>

        {onOpenSpeakAi ? (
          <TouchableOpacity
            onPress={() => onOpenSpeakAi(wordItem)}
            style={[styles.ctrlBtn, { backgroundColor: '#0284c7', borderColor: '#0284c7' }]}
          >
            <Ionicons name="mic" size={16} color="#FFFFFF" />
            <Text style={[styles.ctrlText, { color: '#FFFFFF' }]}>Nói AI</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.actionBottomRow}>
        <TouchableOpacity
          onPress={() => handleMarkStatus('mastered')}
          style={[
            styles.markBtn,
            {
              backgroundColor:
                cardStatus === 'mastered' || cardStatus === 'remembered' ? colors.accent : colors.accentSoft,
              borderColor: colors.accent,
            },
          ]}
        >
          <Ionicons
            name="checkmark-circle"
            size={18}
            color={cardStatus === 'mastered' || cardStatus === 'remembered' ? '#FFFFFF' : colors.accentLight}
          />
          <Text
            style={[
              styles.markBtnText,
              {
                color: cardStatus === 'mastered' || cardStatus === 'remembered' ? '#FFFFFF' : colors.accentLight,
              },
            ]}
          >
            {cardStatus === 'mastered' || cardStatus === 'remembered' ? 'Đã nhớ (Chạm để hủy)' : 'Đã nhớ'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleMarkStatus('learning')}
          style={[
            styles.markBtn,
            {
              backgroundColor:
                cardStatus === 'learning' || cardStatus === 'needs_review' ? colors.gold : colors.goldSoft,
              borderColor: colors.gold,
            },
          ]}
        >
          <Ionicons
            name="refresh-circle"
            size={18}
            color={cardStatus === 'learning' || cardStatus === 'needs_review' ? '#151e1d' : colors.goldLight}
          />
          <Text
            style={[
              styles.markBtnText,
              {
                color: cardStatus === 'learning' || cardStatus === 'needs_review' ? '#151e1d' : colors.goldLight,
              },
            ]}
          >
            Cần ôn
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={currentIndex >= words.length - 1}
          onPress={() => onIndexChange?.(Math.min(words.length - 1, currentIndex + 1))}
          style={[
            styles.nextArrowBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.border,
              opacity: currentIndex >= words.length - 1 ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.ctrlText, { color: colors.textPrimary }]}>Tiếp</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  topStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  statGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  counterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  counterText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardStage: {
    minHeight: 330,
    position: 'relative',
  },
  cardFace: {
    minHeight: 330,
    borderRadius: 22,
    borderWidth: 1.5,
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
  },
  cardBackAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardInnerPress: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  faceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  faceTag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  faceTagText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  faceTools: {
    flexDirection: 'row',
    gap: 6,
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  toolChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  cefrChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  cefrChipText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  posLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  mainWord: {
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  ipaLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  exampleBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginTop: 6,
  },
  exampleEn: {
    fontSize: 13.5,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  viCaption: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  viMeaning: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 30,
  },
  exampleViText: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  exampleSubEn: {
    fontSize: 12.5,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
  typingContainer: {
    width: '100%',
    marginTop: 6,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typingInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '600',
  },
  checkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  checkBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  revealBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingFeedback: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
    textAlign: 'center',
  },
  hintFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  hintText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  controlsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ctrlBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  ctrlText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  actionBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  markBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  nextArrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  emptyBox: {
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
