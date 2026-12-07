import { useCallback } from 'react';
import { useAudio } from '../context/AudioContext';

export function useSpeech() {
  const {
    settings,
    isSpeaking,
    activeAudioId,
    speak,
    speakBilingual,
    playRemoteAudioUrl,
    stopAllSpeech,
  } = useAudio();

  const speakWord = useCallback(
    (word, accent = 'en-US', opts = {}) => {
      const lang = accent === 'uk' || accent === 'en-GB' ? 'en-GB' : accent === 'vi' ? 'vi-VN' : accent || 'en-US';
      return speak(word, { ...opts, lang });
    },
    [speak]
  );

  const speakVietnamese = useCallback(
    (text, opts = {}) => {
      return speak(text, { ...opts, lang: 'vi-VN' });
    },
    [speak]
  );

  return {
    settings,
    isSpeaking,
    activeAudioId,
    speak,
    speakWord,
    speakVietnamese,
    speakBilingual,
    playRemoteAudioUrl,
    stopAllSpeech,
  };
}

export default useSpeech;
