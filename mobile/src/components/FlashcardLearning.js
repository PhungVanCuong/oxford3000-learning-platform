import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FlashcardPlayer from './FlashcardPlayer';
import { useTheme } from '../context/ThemeContext';

export default function FlashcardLearning({
  title = 'Thẻ 3D OxVocab',
  deckKey = '',
  words = [],
  onStatusChange,
  onOpenSpeakAi,
  onStartQuiz,
  onTypingFocus,
  getStatusFn,
}) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [kbVisible, setKbVisible] = useState(false);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvt, () => setKbVisible(true));
    const s2 = Keyboard.addListener(hideEvt, () => setKbVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  // Tách biệt hoàn toàn deck identity khỏi status mutations để KHÔNG BAO GIỜ bị nhảy về thẻ 1 khi bấm Lưu/Đã nhớ nhanh!
  const stableDeckIdentity = useMemo(() => {
    if (deckKey) return `key:${deckKey}`;
    return `ids:${(words || []).map((w, i) => w?.id ?? w?.word ?? w?.term ?? i).join('|')}`;
  }, [deckKey, words]);

  const prevIdentityRef = useRef(stableDeckIdentity);
  useEffect(() => {
    if (prevIdentityRef.current !== stableDeckIdentity) {
      prevIdentityRef.current = stableDeckIdentity;
      setIndex(0);
    }
  }, [stableDeckIdentity]);

  return (
    <View style={styles.container}>
      {!kbVisible ? (
        <View style={[styles.bar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.switchWrap}>
            <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>Tự phát âm</Text>
            <Switch
              value={autoPlay}
              onValueChange={setAutoPlay}
              trackColor={{ false: colors.bgSurface, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      ) : null}

      <FlashcardPlayer
        words={words}
        categoryTitle={title}
        currentIndex={Math.min(index, Math.max(0, words.length - 1))}
        onIndexChange={setIndex}
        onStatusChange={onStatusChange}
        onOpenSpeakAi={onOpenSpeakAi}
        onTypingFocus={onTypingFocus}
        autoPlayAudio={autoPlay}
        getStatusFn={getStatusFn}
      />

      {!kbVisible && onStartQuiz && words.length >= 2 ? (
        <TouchableOpacity
          onPress={onStartQuiz}
          style={[styles.quizBanner, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}
        >
          <Ionicons name="trophy-outline" size={20} color={colors.goldLight} />
          <Text style={[styles.quizBannerText, { color: colors.goldLight }]}>
            Làm bài trắc nghiệm củng cố chặng này →
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 10,
  },
  title: { flex: 1, fontSize: 14, fontWeight: '800' },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: { fontSize: 12, fontWeight: '700' },
  quizBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  quizBannerText: { fontSize: 13.5, fontWeight: '800' },
});
