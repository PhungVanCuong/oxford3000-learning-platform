import React, { useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FlashcardPlayer from './FlashcardPlayer';
import { useTheme } from '../context/ThemeContext';

export default function FlashcardLearning({
  title = 'Thẻ 3D OxVocab',
  words = [],
  onStatusChange,
  onOpenSpeakAi,
  onStartQuiz,
  getStatusFn,
}) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  return (
    <View style={styles.container}>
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

      <FlashcardPlayer
        words={words}
        currentIndex={Math.min(index, Math.max(0, words.length - 1))}
        onIndexChange={setIndex}
        onStatusChange={onStatusChange}
        onOpenSpeakAi={onOpenSpeakAi}
        autoPlayAudio={autoPlay}
        getStatusFn={getStatusFn}
      />

      {onStartQuiz && words.length >= 2 ? (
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
  container: {
    gap: 12,
  },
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
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  quizBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  quizBannerText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
