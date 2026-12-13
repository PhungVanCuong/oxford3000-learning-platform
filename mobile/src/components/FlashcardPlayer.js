import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useLearning } from '../context/LearningContext';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../hooks/useToast';
import { extractTappableTokens, normalizeLookupQuery } from '../utils/quickLookup';
import { normalizeFlashcard } from '../utils/normalizers';

function cleanSpell(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[.,?!:;"'_\-()/\\[\]]/g, '');
}

function isSpellMatch(input, target) {
  if (!input || !target) return false;
  const normInput = cleanSpell(input);
  const normTarget = cleanSpell(target);
  if (normInput === normTarget) return true;
  const parts = String(target)
    .split(/[,/|]/)
    .map(cleanSpell)
    .filter(Boolean);
  return parts.includes(normInput);
}

export default function FlashcardPlayer({
  words = [],
  currentIndex = 0,
  categoryTitle = '',
  onIndexChange,
  onStatusChange,
  onOpenSpeakAi,
  onTypingFocus,
  autoPlayAudio = false,
  autoAdvanceOnStatus = true,
  getStatusFn = null,
}) {
  const { colors, isDark } = useTheme();
  const { openQuickLookup } = useLearning();
  const { speakWord } = useSpeech();
  const toast = useToast();

  const [isFlipped, setIsFlipped] = useState(false);
  const [typedWord, setTypedWord] = useState('');
  const [typingState, setTypingState] = useState(null); // null | 'correct' | 'wrong'
  const [showAnswerReveal, setShowAnswerReveal] = useState(false);
  const [deckCompletedNotice, setDeckCompletedNotice] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isTypingFocused, setIsTypingFocused] = useState(false);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const backScrollRef = useRef(null);
  const lastStatusActionRef = useRef({ key: null, at: 0 });

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvt, () => {
      setIsKeyboardVisible(true);
      setTimeout(() => backScrollRef.current?.scrollToEnd({ animated: true }), 80);
    });
    const s2 = Keyboard.addListener(hideEvt, () => {
      setIsKeyboardVisible(false);
      setIsTypingFocused(false);
    });
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const normalizedWords = useMemo(
    () => (Array.isArray(words) ? words.map((w, i) => normalizeFlashcard(w, { fallbackId: `card_${i}` })).filter(Boolean) : []),
    [words]
  );

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, normalizedWords.length - 1));
  const rawItem = words[safeIndex] || null;
  const card = normalizedWords[safeIndex] || null;

  const wordText = card?.word || '';
  const ipaText = card?.ipa || '';
  const posText = card?.partOfSpeech || '';
  const meaningVi = card?.meaningVi || '';
  const definitionEn = card?.definitionEn || '';
  const exampleEn = card?.exampleEn || '';
  const exampleVi = card?.exampleVi || '';
  const examplesList = card?.examplesList || [];
  const patternText = card?.pattern || '';
  const noteText = card?.note || '';
  const cefrBadge = card?.cefrLevel || '';
  const topCategoryLabel = categoryTitle || card?.categoryLabel || 'OXVOCAB • THẺ 3D SONG NGỮ';

  const cardStatus = getStatusFn ? getStatusFn(rawItem || card, safeIndex) : card?.status || null;
  const isCurrentMastered = cardStatus === 'mastered' || cardStatus === 'remembered';
  const isCurrentLearning = cardStatus === 'learning' || cardStatus === 'needs_review';

  // Chỉ reset lật/gõ khi chuyển sang thẻ mới (theo safeIndex + wordText), KHÔNG reset khi chỉ đổi status
  useEffect(() => {
    setIsFlipped(false);
    setTypedWord('');
    setTypingState(null);
    setShowAnswerReveal(false);
    flipAnim.setValue(0);
    if (autoPlayAudio && wordText) {
      speakWord(wordText, 'en-US');
    }
  }, [safeIndex, wordText, autoPlayAudio, flipAnim, speakWord]);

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

  // Nội suy 3D chuẩn chống lỗi mất mặt sau trên Android Hermes/Fabric & iOS
  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 89.9, 90, 180],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 89.9, 90, 180],
    outputRange: [0, 0, 1, 1],
  });

  const handleCopy = async (text) => {
    const val = String(text || wordText).trim();
    if (!val) return;
    await Clipboard.setStringAsync(val);
    toast.saved(`Đã sao chép "${val}"`);
  };

  const handleCheckTyping = () => {
    if (!typedWord.trim() || !wordText) return;
    if (isSpellMatch(typedWord, wordText)) {
      setTypingState('correct');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      speakWord(wordText, 'en-US');
      toast.success(`Chính xác: "${wordText}"!`);
    } else {
      setTypingState('wrong');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  };

  const handleRevealAnswer = () => {
    if (!wordText) return;
    setTypedWord(wordText);
    setShowAnswerReveal(true);
    setTypingState('correct');
    speakWord(wordText, 'en-US');
  };

  const handleMarkStatus = (nextStatus) => {
    const cardKey = String(card?.id ?? `${safeIndex}:${wordText}`);
    const now = Date.now();
    // Chống double-tap trên cùng 1 thẻ trong 150ms nhưng vẫn cho phép bấm nhanh các thẻ kế tiếp!
    if (lastStatusActionRef.current.key === cardKey && now - lastStatusActionRef.current.at < 150) {
      return;
    }
    lastStatusActionRef.current = { key: cardKey, at: now };

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onStatusChange?.(rawItem || card, safeIndex, nextStatus);

    if (autoAdvanceOnStatus) {
      if (safeIndex < normalizedWords.length - 1) {
        setDeckCompletedNotice(false);
        onIndexChange?.(safeIndex + 1);
      } else {
        setDeckCompletedNotice(true);
      }
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setDeckCompletedNotice(false);
      onIndexChange?.(safeIndex - 1);
    }
  };

  const handleNext = () => {
    if (safeIndex < normalizedWords.length - 1) {
      setDeckCompletedNotice(false);
      onIndexChange?.(safeIndex + 1);
    }
  };

  const handleRestartDeck = () => {
    setDeckCompletedNotice(false);
    onIndexChange?.(0);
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

  if (!card) {
    return (
      <View style={[styles.emptyBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="albums-outline" size={32} color={colors.textMuted} />
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Chưa có thẻ từ vựng trong mục này.
        </Text>
      </View>
    );
  }

  const rememberedCount = normalizedWords.filter((w, i) => {
    const st = getStatusFn ? getStatusFn(words[i] || w, i) : w?.status;
    return st === 'mastered' || st === 'remembered';
  }).length;
  const reviewCount = normalizedWords.filter((w, i) => {
    const st = getStatusFn ? getStatusFn(words[i] || w, i) : w?.status;
    return st === 'learning' || st === 'needs_review';
  }).length;

  const backBg = isDark ? '#102A24' : '#F1F7F5';
  const backSurface = isDark ? '#163830' : '#E5F1EC';
  const backBorder = isDark ? 'rgba(52, 211, 153, 0.30)' : '#CFE4DC';
  const backTextPrimary = isDark ? '#F1F5F9' : '#0F172A';
  const backTextSecondary = isDark ? '#A7F3D0' : '#334155';
  const backMeaningColor = isDark ? '#6EE7B7' : '#047857';

  const compactForKeyboard = isKeyboardVisible && (isTypingFocused || isFlipped);

  return (
    <View style={styles.wrapper}>
      {/* Thanh trạng thái tiến độ + chỉ số thẻ (tự thu gọn khi bàn phím đang mở nhập từ) */}
      {!compactForKeyboard ? (
        <View style={[styles.topStats, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <View style={styles.statGroup}>
            <View style={[styles.statusBadge, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.statusBadgeText, { color: colors.accentLight }]}>
                ✔ Đã nhớ: {rememberedCount}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.statusBadgeText, { color: colors.goldLight }]}>
                ↺ Cần ôn: {reviewCount}
              </Text>
            </View>
          </View>
          <View style={[styles.counterPill, { backgroundColor: colors.accent }]}>
            <Text style={styles.counterText}>
              {safeIndex + 1} / {normalizedWords.length}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Khung thẻ 3D — khi mở bàn phím chuyển sang chế độ gõ linh hoạt (không position:absolute, không overflow:hidden cắt chữ) */}
      <View
        style={[
          styles.cardStage,
          compactForKeyboard
            ? {
                height: undefined,
                minHeight: 240,
                overflow: 'visible',
              }
            : null,
        ]}
      >
        {/* ================= MẶT TRƯỚC ================= */}
        <Animated.View
          pointerEvents={isFlipped || compactForKeyboard ? 'none' : 'auto'}
          style={[
            styles.cardFace,
            compactForKeyboard ? { display: 'none' } : null,
            {
              opacity: frontOpacity,
              zIndex: isFlipped ? 0 : 2,
              borderColor: isCurrentMastered
                ? '#10b981'
                : isCurrentLearning
                ? '#f59e0b'
                : 'rgba(94, 234, 212, 0.25)',
              transform: [{ perspective: 1000 }, { rotateY: frontRotateY }],
            },
          ]}
        >
          <LinearGradient
            colors={['#02231d', '#04382f', '#064e40']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.frontGradient}
          >
            {/* Header Mặt Trước */}
            <View style={styles.faceHeader}>
              <Text style={styles.frontCategory} numberOfLines={1}>
                {topCategoryLabel}
              </Text>
              <View style={styles.faceTools}>
                <TouchableOpacity onPress={() => handleCopy(wordText)} style={styles.frontToolChip}>
                  <Ionicons name="copy-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.frontToolText}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openQuickLookup(wordText)}
                  style={[styles.frontToolChip, { backgroundColor: '#fbbf24', borderColor: '#fbbf24' }]}
                >
                  <Ionicons name="search" size={12} color="#151e1d" />
                  <Text style={[styles.frontToolText, { color: '#151e1d' }]}>Tra nhanh</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Status & CEFR Badges */}
            <View style={styles.badgeStrip}>
              {cefrBadge ? (
                <View style={styles.cefrPill}>
                  <Text style={styles.cefrPillText}>{cefrBadge}</Text>
                </View>
              ) : null}
              {posText ? (
                <View style={styles.posPill}>
                  <Text style={styles.posPillText}>{posText.toUpperCase()}</Text>
                </View>
              ) : null}
              <View
                style={[
                  styles.statePill,
                  {
                    backgroundColor: isCurrentMastered
                      ? '#10b981'
                      : isCurrentLearning
                      ? '#f59e0b'
                      : 'rgba(255,255,255,0.16)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statePillText,
                    { color: isCurrentLearning ? '#151e1d' : '#FFFFFF' },
                  ]}
                >
                  {isCurrentMastered ? '✔ ĐÃ GHI NHỚ' : isCurrentLearning ? 'CẦN ÔN' : 'CHƯA HỌC'}
                </Text>
              </View>
            </View>

            {/* Nội dung chính Mặt Trước (chạm vùng trống để lật thẻ) */}
            <ScrollView
              style={styles.faceScroll}
              contentContainerStyle={styles.faceScrollContent}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              <Pressable onPress={handleToggleFlip} style={styles.centerPressArea}>
                <Text style={styles.frontWord} selectable>
                  {wordText}
                </Text>

                {ipaText ? <Text style={styles.frontIpa}>{ipaText}</Text> : null}

                {/* Nút Nghe US / UK trực tiếp trên mặt trước */}
                <View style={styles.audioPillRow}>
                  <TouchableOpacity
                    onPress={() => speakWord(wordText, 'en-US')}
                    style={styles.audioChip}
                  >
                    <Ionicons name="volume-high" size={14} color="#fbbf24" />
                    <Text style={styles.audioChipText}>NGHE US</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => speakWord(wordText, 'en-GB')}
                    style={styles.audioChip}
                  >
                    <Ionicons name="volume-medium" size={14} color="#5eead4" />
                    <Text style={styles.audioChipText}>UK</Text>
                  </TouchableOpacity>
                </View>

                {/* Câu ví dụ tiếng Anh */}
                {exampleEn ? (
                  <View style={styles.frontExampleBox}>
                    <View style={styles.frontExampleHeader}>
                      <Text style={styles.frontExampleTag}>CÂU VÍ DỤ SONG NGỮ</Text>
                      <TouchableOpacity
                        onPress={() => speakWord(exampleEn, 'en-US')}
                        style={styles.listenSentenceBtn}
                      >
                        <Ionicons name="volume-high" size={12} color="#fbbf24" />
                        <Text style={styles.listenSentenceText}>Nghe câu</Text>
                      </TouchableOpacity>
                    </View>
                    {renderTappableSentence(exampleEn, styles.frontExampleText)}
                  </View>
                ) : null}
              </Pressable>
            </ScrollView>

            {/* Footer Mặt Trước */}
            <Pressable onPress={handleToggleFlip} style={styles.frontFooter}>
              <Ionicons name="sync-outline" size={14} color="#fbbf24" />
              <Text style={styles.frontFooterText}>
                Chạm thẻ để lật xem nghĩa tiếng Việt & gõ kiểm tra
              </Text>
            </Pressable>
          </LinearGradient>
        </Animated.View>

        {/* ================= MẶT SAU: NGHĨA TIẾNG VIỆT & BẢN DỊCH ================= */}
        <Animated.View
          pointerEvents={isFlipped || compactForKeyboard ? 'auto' : 'none'}
          style={[
            styles.cardFace,
            compactForKeyboard
              ? {
                  position: 'relative',
                  top: undefined,
                  bottom: undefined,
                  left: undefined,
                  right: undefined,
                  height: undefined,
                  overflow: 'visible',
                  opacity: 1,
                  zIndex: 5,
                  backgroundColor: backBg,
                  borderColor: colors.accent,
                  borderWidth: 1.5,
                  transform: [],
                }
              : [
                  styles.cardBackAbsolute,
                  {
                    opacity: backOpacity,
                    zIndex: isFlipped ? 2 : 0,
                    backgroundColor: backBg,
                    borderColor: backBorder,
                    transform: [{ perspective: 1000 }, { rotateY: backRotateY }],
                  },
                ],
          ]}
        >
          <View style={[styles.backInner, compactForKeyboard ? { flex: 0 } : null]}>
            {/* Header Mặt Sau — gọn đẹp, rõ nút Nghe & Đóng bàn phím khi đang gõ */}
            {compactForKeyboard ? (
              <View style={[styles.faceHeader, { borderBottomWidth: 1, borderBottomColor: backBorder, paddingBottom: 8, marginBottom: 4 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' }}>
                  {cefrBadge ? (
                    <View style={[styles.backBadge, { backgroundColor: colors.accent }]}>
                      <Text style={styles.backBadgeText}>{cefrBadge}</Text>
                    </View>
                  ) : null}
                  {posText ? (
                    <View style={[styles.backToolChip, { backgroundColor: backSurface, borderColor: backBorder }]}>
                      <Text style={[styles.backToolText, { color: backTextSecondary }]}>{posText.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: backTextSecondary }}>
                    Thẻ {safeIndex + 1}/{normalizedWords.length}
                  </Text>
                </View>
                <View style={styles.faceTools}>
                  <TouchableOpacity
                    onPress={() => speakWord(wordText, 'en-US')}
                    style={[styles.backToolChip, { backgroundColor: colors.accent, borderColor: colors.accent }]}
                  >
                    <Ionicons name="volume-high" size={13} color="#FFFFFF" />
                    <Text style={[styles.backToolText, { color: '#FFFFFF' }]}>Nghe</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Keyboard.dismiss()}
                    style={[styles.backToolChip, { backgroundColor: backSurface, borderColor: backBorder }]}
                  >
                    <Ionicons name="chevron-down" size={13} color={backTextPrimary} />
                    <Text style={[styles.backToolText, { color: backTextPrimary }]}>Đóng</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.faceHeader}>
                <View style={[styles.backBadge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.backBadgeText}>MẶT SAU • NGHĨA VIỆT</Text>
                </View>
                <View style={styles.faceTools}>
                  <TouchableOpacity
                    onPress={() => handleCopy(meaningVi || wordText)}
                    style={[styles.backToolChip, { backgroundColor: backSurface, borderColor: backBorder }]}
                  >
                    <Ionicons name="copy-outline" size={12} color={backTextPrimary} />
                    <Text style={[styles.backToolText, { color: backTextPrimary }]}>Copy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openQuickLookup(meaningVi || wordText)}
                    style={[styles.backToolChip, { backgroundColor: '#fbbf24', borderColor: '#fbbf24' }]}
                  >
                    <Ionicons name="search" size={12} color="#151e1d" />
                    <Text style={[styles.backToolText, { color: '#151e1d' }]}>Tra</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleToggleFlip}
                    style={[styles.backToolChip, { backgroundColor: backSurface, borderColor: backBorder }]}
                  >
                    <Ionicons name="return-up-back" size={12} color={backTextPrimary} />
                    <Text style={[styles.backToolText, { color: backTextPrimary }]}>Lật</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Nội dung Mặt Sau — không bị cắt chữ khi đang mở bàn phím */}
            <ScrollView
              ref={backScrollRef}
              style={compactForKeyboard ? { flexGrow: 0 } : styles.faceScroll}
              contentContainerStyle={[
                styles.backScrollContent,
                compactForKeyboard ? { paddingVertical: 8, gap: 8 } : null,
              ]}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {compactForKeyboard ? (
                <View style={{ width: '100%', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.viCaption, { color: backTextSecondary }]}>
                    GÕ LẠI TỪ TIẾNG ANH CHO NGHĨA NÀY:
                  </Text>
                  <Text
                    style={[
                      styles.viMeaning,
                      {
                        color: backMeaningColor,
                        fontSize: 19,
                        lineHeight: 26,
                        flexWrap: 'wrap',
                        width: '100%',
                        textAlign: 'center',
                      },
                    ]}
                  >
                    {meaningVi || 'Chưa có nghĩa tiếng Việt cho thẻ này'}
                  </Text>
                  <Text style={{ fontSize: 12, color: backTextSecondary, fontWeight: '700' }}>
                    Gợi ý: {wordText ? `${wordText.charAt(0).toUpperCase()}${' •'.repeat(Math.max(0, Math.min(12, wordText.length - 1)))} (${wordText.length} ký tự)` : ''}
                    {ipaText ? `  ${ipaText}` : ''}
                  </Text>
                  {exampleVi ? (
                    <Text
                      style={{
                        fontSize: 12,
                        color: backTextPrimary,
                        textAlign: 'center',
                        opacity: 0.9,
                        lineHeight: 17,
                      }}
                    >
                      🇻🇳 {exampleVi}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Pressable onPress={handleToggleFlip} style={{ width: '100%', alignItems: 'center', gap: 8 }}>
                {/* Nhắc lại từ gốc + IPA + Loa */}
                <View style={styles.backWordRefRow}>
                  <Text style={[styles.backWordRef, { color: backTextPrimary }]} numberOfLines={1}>
                    {wordText}
                  </Text>
                  {ipaText ? (
                    <Text style={[styles.backIpaRef, { color: backTextSecondary }]}>{ipaText}</Text>
                  ) : null}
                  <TouchableOpacity
                    onPress={() => speakWord(wordText, 'en-US')}
                    style={[styles.miniAudioBtn, { backgroundColor: colors.accent }]}
                  >
                    <Ionicons name="volume-high" size={13} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.viCaption, { color: backTextSecondary }]}>
                  DỊCH NGHĨA TIẾNG VIỆT:
                </Text>

                {/* Nghĩa Tiếng Việt nổi bật */}
                {renderTappableSentence(meaningVi || 'Chưa có nghĩa tiếng Việt cho thẻ này', [
                  styles.viMeaning,
                  { color: backMeaningColor },
                ])}

                {/* Định nghĩa tiếng Anh phụ (nếu có khác với nghĩa tiếng Việt) */}
                {definitionEn ? (
                  <Text style={[styles.defEnText, { color: backTextSecondary }]}>
                    {definitionEn}
                  </Text>
                ) : null}

                {/* Mẫu câu / Cấu trúc (Curriculum / CEFR) */}
                {patternText ? (
                  <View style={[styles.backInfoBox, { backgroundColor: backSurface, borderColor: backBorder }]}>
                    <Text style={[styles.backInfoLabel, { color: colors.accentLight }]}>
                      MẪU CÂU / CẤU TRÚC
                    </Text>
                    <Text style={[styles.backInfoText, { color: backTextPrimary }]}>
                      {patternText}
                    </Text>
                  </View>
                ) : null}

                {/* Bản dịch câu ví dụ song ngữ (cả Tiếng Việt lẫn Tiếng Anh) */}
                {exampleVi || exampleEn ? (
                  <View style={[styles.backInfoBox, { backgroundColor: backSurface, borderColor: backBorder }]}>
                    <View style={styles.frontExampleHeader}>
                      <Text style={[styles.backInfoLabel, { color: colors.accentLight }]}>
                        VÍ DỤ SONG NGỮ (ANH – VIỆT)
                      </Text>
                      {exampleEn ? (
                        <TouchableOpacity
                          onPress={() => speakWord(exampleEn, 'en-US')}
                          style={[styles.miniAudioBtn, { backgroundColor: colors.accent }]}
                        >
                          <Ionicons name="volume-high" size={11} color="#FFFFFF" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {exampleVi ? (
                      <Text style={[styles.exampleViText, { color: backTextPrimary }]}>
                        🇻🇳 {exampleVi}
                      </Text>
                    ) : null}
                    {exampleEn ? (
                      <Text style={[styles.exampleSubEn, { color: backTextSecondary }]}>
                        🇬🇧 "{exampleEn}"
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {/* Danh sách nhiều câu ví dụ thực tế (Curriculum split '|') */}
                {examplesList.length > 1 ? (
                  <View style={[styles.backInfoBox, { backgroundColor: backSurface, borderColor: backBorder }]}>
                    <Text style={[styles.backInfoLabel, { color: colors.accentLight }]}>
                      CÂU VÍ DỤ THỰC TẾ ({examplesList.length})
                    </Text>
                    {examplesList.slice(0, 4).map((ex, idx) => (
                      <Text key={idx} style={[styles.exampleSubEn, { color: backTextPrimary }]}>
                        • {ex}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {/* Ghi chú / Mẹo nhớ */}
                {noteText ? (
                  <View style={[styles.backInfoBox, { backgroundColor: backSurface, borderColor: backBorder }]}>
                    <Text style={[styles.backInfoLabel, { color: colors.goldLight }]}>
                      MẸO GHI NHỚ / GHI CHÚ
                    </Text>
                    <Text style={[styles.backInfoText, { color: backTextPrimary }]}>{noteText}</Text>
                  </View>
                ) : null}
              </Pressable>
              )}

              {/* Ô gõ lại từ tiếng Anh — giữ nguyên 1 instance duy nhất để KHÔNG mất focus khi chuyển layout */}
              <View style={styles.typingContainer}>
                <View style={styles.typingRow}>
                  <TextInput
                    value={typedWord}
                    onChangeText={(txt) => {
                      setTypedWord(txt);
                      setTypingState(null);
                    }}
                    onFocus={() => {
                      setIsTypingFocused(true);
                      onTypingFocus?.();
                      setTimeout(() => backScrollRef.current?.scrollToEnd({ animated: true }), 120);
                    }}
                    onBlur={() => setIsTypingFocused(false)}
                    placeholder="Gõ lại từ tiếng Anh..."
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleCheckTyping}
                    style={[
                      styles.typingInput,
                      {
                        backgroundColor: colors.bgMain,
                        color: colors.textPrimary,
                        borderWidth: isTypingFocused ? 1.8 : 1,
                        borderColor:
                          typingState === 'correct'
                            ? colors.accent
                            : typingState === 'wrong'
                            ? colors.danger
                            : isTypingFocused
                            ? colors.accent
                            : backBorder,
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
                    onPress={handleRevealAnswer}
                    style={[styles.revealBtn, { backgroundColor: backSurface, borderColor: backBorder }]}
                  >
                    <Ionicons name="eye-outline" size={16} color={backTextPrimary} />
                  </TouchableOpacity>
                  {compactForKeyboard ? (
                    <TouchableOpacity
                      onPress={() => Keyboard.dismiss()}
                      style={[styles.revealBtn, { backgroundColor: backSurface, borderColor: backBorder }]}
                    >
                      <Ionicons name="chevron-down" size={16} color={backTextPrimary} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {typingState === 'correct' ? (
                  <Text style={[styles.feedbackText, { color: colors.accentLight }]}>
                    ✔ Chính xác! Đáp án: {wordText}
                  </Text>
                ) : typingState === 'wrong' ? (
                  <Text style={[styles.feedbackText, { color: colors.danger }]}>
                    ✖ Chưa chính xác — thử lại hoặc bấm biểu tượng mắt để xem đáp án.
                  </Text>
                ) : null}

                {showAnswerReveal ? (
                  <View style={[styles.revealBox, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                    <Text style={[styles.revealText, { color: colors.accentLight }]}>
                      Đáp án: {wordText} {ipaText ? `(${ipaText})` : ''}
                    </Text>
                  </View>
                ) : null}
              </View>
            </ScrollView>

            {/* Footer Mặt Sau */}
            {!compactForKeyboard ? (
              <Pressable onPress={handleToggleFlip} style={[styles.backFooter, { borderTopColor: backBorder }]}>
                <Ionicons name="sync-outline" size={13} color={backTextSecondary} />
                <Text style={[styles.backFooterText, { color: backTextSecondary }]}>
                  Chạm vùng trống để lật lại mặt trước
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      </View>

      {/* Banner hoàn thành lượt thẻ (không tự nhảy về thẻ 1) */}
      {deckCompletedNotice && !compactForKeyboard ? (
        <View style={[styles.completeBanner, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.completeTitle, { color: colors.accentLight }]}>
              🏆 Hoàn thành lượt thẻ 3D!
            </Text>
            <Text style={[styles.completeSub, { color: colors.textSecondary }]}>
              Đã ghi nhớ {rememberedCount}/{normalizedWords.length} thẻ trong bộ này.
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleRestartDeck}
            style={[styles.restartBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.restartBtnText}>Học lại thẻ 1</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Hàng 1 & 2 điều khiển: ẩn tạm khi bàn phím đang mở để giữ toàn bộ Thẻ 3D phía trên bàn phím */}
      {!compactForKeyboard ? (
        <>
          <View style={styles.controlRow}>
        <TouchableOpacity
          onPress={handlePrev}
          disabled={safeIndex <= 0}
          style={[
            styles.navBtn,
            {
              backgroundColor: colors.bgCard,
              borderColor: colors.border,
              opacity: safeIndex <= 0 ? 0.45 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
          <Text style={[styles.navBtnText, { color: colors.textPrimary }]}>Trước</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleToggleFlip}
          style={[styles.flipBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="sync" size={16} color="#FFFFFF" />
          <Text style={styles.flipBtnText}>Lật thẻ</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNext}
          disabled={safeIndex >= normalizedWords.length - 1}
          style={[
            styles.navBtn,
            {
              backgroundColor: colors.bgCard,
              borderColor: colors.border,
              opacity: safeIndex >= normalizedWords.length - 1 ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.navBtnText, { color: colors.textPrimary }]}>Tiếp</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Hàng 2: Nghe / Nói AI / Đã nhớ / Cần ôn */}
      <View style={styles.controlRow}>
        <TouchableOpacity
          onPress={() => speakWord(wordText, 'en-US')}
          style={[styles.actionChip, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
        >
          <Ionicons name="volume-high" size={16} color={colors.info} />
          <Text style={[styles.actionChipText, { color: colors.info }]}>Nghe</Text>
        </TouchableOpacity>

        {onOpenSpeakAi ? (
          <TouchableOpacity
            onPress={() => onOpenSpeakAi(card)}
            style={[styles.actionChip, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
          >
            <Ionicons name="mic-outline" size={16} color={colors.textPrimary} />
            <Text style={[styles.actionChipText, { color: colors.textPrimary }]}>Nói</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={() => handleMarkStatus('mastered')}
          style={[
            styles.actionChip,
            {
              backgroundColor: isCurrentMastered ? colors.accent : colors.accentSoft,
              borderColor: colors.accent,
            },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={isCurrentMastered ? '#FFFFFF' : colors.accentLight} />
          <Text style={[styles.actionChipText, { color: isCurrentMastered ? '#FFFFFF' : colors.accentLight }]}>
            Đã nhớ
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleMarkStatus('learning')}
          style={[
            styles.actionChip,
            {
              backgroundColor: isCurrentLearning ? colors.gold : colors.goldSoft,
              borderColor: colors.gold,
            },
          ]}
        >
          <Ionicons name="refresh-circle" size={16} color={isCurrentLearning ? '#151e1d' : colors.goldLight} />
          <Text style={[styles.actionChipText, { color: isCurrentLearning ? '#151e1d' : colors.goldLight }]}>
            Cần ôn
          </Text>
        </TouchableOpacity>
      </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 10 },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 13.5, fontWeight: '600', textAlign: 'center' },
  topStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  statGroup: { flexDirection: 'row', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusBadgeText: { fontSize: 12, fontWeight: '800' },
  counterPill: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999 },
  counterText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },

  cardStage: {
    width: '100%',
    height: 410,
    position: 'relative',
  },
  cardFace: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
  },
  cardBackAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  frontGradient: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  backInner: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  faceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  frontCategory: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: '#5eead4',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  faceTools: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  frontToolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  frontToolText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  badgeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  cefrPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(94,234,212,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(94,234,212,0.4)',
  },
  cefrPillText: { fontSize: 11, fontWeight: '900', color: '#5eead4' },
  posPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  posPillText: { fontSize: 10.5, fontWeight: '800', color: '#d1fae5' },
  statePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 'auto',
  },
  statePillText: { fontSize: 10.5, fontWeight: '900' },

  faceScroll: { flex: 1, marginVertical: 6 },
  faceScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 6,
  },
  centerPressArea: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },
  frontWord: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  frontIpa: {
    fontSize: 16,
    fontStyle: 'italic',
    color: '#a7f3d0',
    textAlign: 'center',
  },
  audioPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  audioChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#032b24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  audioChipText: { fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  frontExampleBox: {
    width: '100%',
    marginTop: 6,
    padding: 11,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    gap: 5,
  },
  frontExampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  frontExampleTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#5eead4',
    letterSpacing: 0.4,
  },
  listenSentenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  listenSentenceText: { fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' },
  frontExampleText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  frontFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.16)',
  },
  frontFooterText: { fontSize: 11.5, fontWeight: '600', color: 'rgba(255,255,255,0.78)' },

  backBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  backBadgeText: { fontSize: 10.5, fontWeight: '900', color: '#FFFFFF' },
  backToolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  backToolText: { fontSize: 11, fontWeight: '800' },
  backScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  backWordRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  backWordRef: { fontSize: 15, fontWeight: '900' },
  backIpaRef: { fontSize: 12.5, fontStyle: 'italic' },
  miniAudioBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viCaption: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  viMeaning: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 29,
  },
  defEnText: {
    fontSize: 12.5,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 18,
  },
  backInfoBox: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  backInfoLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  backInfoText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  exampleViText: { fontSize: 13.5, lineHeight: 19, fontWeight: '700' },
  exampleSubEn: { fontSize: 12.5, lineHeight: 18, fontStyle: 'italic' },

  typingContainer: { width: '100%', gap: 6, marginTop: 4 },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typingInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.2,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  checkBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  revealBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackText: { fontSize: 12, fontWeight: '800' },
  revealBox: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  revealText: { fontSize: 12.5, fontWeight: '800' },
  backFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 7,
    borderTopWidth: 1,
  },
  backFooterText: { fontSize: 11, fontWeight: '600' },

  completeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 11,
  },
  completeTitle: { fontSize: 13.5, fontWeight: '900' },
  completeSub: { fontSize: 12, marginTop: 2 },
  restartBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  restartBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },

  controlRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  navBtnText: { fontSize: 13, fontWeight: '800' },
  flipBtn: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  flipBtnText: { fontSize: 13.5, fontWeight: '900', color: '#FFFFFF' },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  actionChipText: { fontSize: 12, fontWeight: '800' },
});
