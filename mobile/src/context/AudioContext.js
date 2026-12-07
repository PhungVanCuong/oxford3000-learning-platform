import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import apiClient from '../services/apiClient';
import { getApiBaseUrl } from '../config/api';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { useAuth } from './AuthContext';

const AudioContext = createContext(null);

export const DEFAULT_AUDIO_SETTINGS = {
  speechRate: 0.92,
  speechPitch: 1.0,
  enVoice: 'en-US',
  viVoice: 'vi-VN',
  autoPlay: true,
  soundEffects: true,
};

export function cleanSpeechText(rawText) {
  let txt = String(rawText || '');
  txt = txt.replace(/<[^>]+>/g, ' ');
  txt = txt.replace(/\/[^/\n]+\//g, ' '); // Loại bỏ phiên âm IPA /.../ khỏi chuỗi đọc
  txt = txt.replace(/\[[^\]]*\]/g, ' ');
  txt = txt.replace(/[•▪♦►★☆🔥🎯📚💡⚠️✅❌✨🎧🎤✍️]/g, ' ');
  txt = txt.replace(/\s+/g, ' ').trim();
  return txt;
}

export function segmentBilingualText(rawText) {
  const cleaned = cleanSpeechText(rawText);
  if (!cleaned) return [];
  const vnRegex =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;
  const parts = cleaned.split(/(?<=[.!?;])\s+|\n+/).filter(Boolean);
  return parts.map((chunk) => ({
    text: chunk.trim(),
    lang: vnRegex.test(chunk) ? 'vi-VN' : 'en-US',
  }));
}

export function AudioProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_AUDIO_SETTINGS);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeAudioId, setActiveAudioId] = useState(null);
  const activePlayerRef = useRef(null);
  const stopFlagRef = useRef(false);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
    }).catch(() => {});

    (async () => {
      const saved = await getJson(STORAGE_KEYS.AUDIO_SETTINGS, null);
      if (saved && typeof saved === 'object') {
        setSettings((prev) => ({ ...prev, ...saved }));
      }
    })();
  }, []);

  const syncSettingsFromServer = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient.get('/api/profile/audio-settings');
      if (res.data?.status === 'success' && res.data?.data) {
        const merged = { ...DEFAULT_AUDIO_SETTINGS, ...res.data.data };
        setSettings(merged);
        await setJson(STORAGE_KEYS.AUDIO_SETTINGS, merged);
      }
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) syncSettingsFromServer();
  }, [isAuthenticated, syncSettingsFromServer]);

  const updateAudioSettings = useCallback(
    async (partial) => {
      const merged = { ...settings, ...partial };
      setSettings(merged);
      await setJson(STORAGE_KEYS.AUDIO_SETTINGS, merged);
      if (isAuthenticated) {
        try {
          await apiClient.put('/api/profile/audio-settings', merged);
        } catch {}
      }
      return merged;
    },
    [isAuthenticated, settings]
  );

  const releaseActivePlayer = useCallback(() => {
    if (activePlayerRef.current) {
      try {
        activePlayerRef.current.pause();
        activePlayerRef.current.remove();
      } catch {}
      activePlayerRef.current = null;
    }
  }, []);

  const stopAllSpeech = useCallback(async () => {
    stopFlagRef.current = true;
    try {
      await Speech.stop();
    } catch {}
    releaseActivePlayer();
    setIsSpeaking(false);
    setActiveAudioId(null);
  }, [releaseActivePlayer]);

  const playServerTtsFallback = useCallback(
    (text, lang = 'en-US') => {
      return new Promise((resolve) => {
        const clean = cleanSpeechText(text);
        const base = getApiBaseUrl();
        if (!clean || !base) {
          resolve(false);
          return;
        }
        const url = `${base}/api/tts/speak?text=${encodeURIComponent(clean)}&lang=${encodeURIComponent(lang)}`;
        try {
          releaseActivePlayer();
          const player = createAudioPlayer(url);
          activePlayerRef.current = player;
          const timer = setTimeout(() => {
            releaseActivePlayer();
            resolve(false);
          }, 12000);
          player.addListener('playbackStatusUpdate', (st) => {
            if (st?.didJustFinish) {
              clearTimeout(timer);
              releaseActivePlayer();
              resolve(true);
            }
          });
          player.play();
        } catch {
          resolve(false);
        }
      });
    },
    [releaseActivePlayer]
  );

  const speakSingle = useCallback(
    (text, { lang = 'en-US', rate = null, pitch = null, audioId = null, useFallback = true } = {}) => {
      const cleaned = cleanSpeechText(text);
      if (!cleaned) return Promise.resolve();

      return new Promise((resolve) => {
        setIsSpeaking(true);
        if (audioId) setActiveAudioId(audioId);

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          setIsSpeaking(false);
          setActiveAudioId(null);
          resolve();
        };

        try {
          Speech.speak(cleaned, {
            language: lang || (lang.startsWith('vi') ? 'vi-VN' : 'en-US'),
            rate: Number(rate ?? settings.speechRate ?? 0.92),
            pitch: Number(pitch ?? settings.speechPitch ?? 1.0),
            onDone: finish,
            onStopped: finish,
            onError: async () => {
              if (useFallback) {
                await playServerTtsFallback(cleaned, lang);
              }
              finish();
            },
          });
        } catch {
          if (useFallback) {
            playServerTtsFallback(cleaned, lang).finally(finish);
          } else {
            finish();
          }
        }
      });
    },
    [playServerTtsFallback, settings.speechPitch, settings.speechRate]
  );

  const speak = useCallback(
    async (text, opts = {}) => {
      await stopAllSpeech();
      stopFlagRef.current = false;
      await speakSingle(text, opts);
    },
    [speakSingle, stopAllSpeech]
  );

  const speakBilingual = useCallback(
    async (text, opts = {}) => {
      await stopAllSpeech();
      stopFlagRef.current = false;
      const segments = segmentBilingualText(text);
      for (const seg of segments) {
        if (stopFlagRef.current) break;
        await speakSingle(seg.text, { ...opts, lang: seg.lang });
      }
    },
    [speakSingle, stopAllSpeech]
  );

  const playRemoteAudioUrl = useCallback(
    (url, audioId = null) => {
      return new Promise(async (resolve) => {
        await stopAllSpeech();
        if (!url) {
          resolve(false);
          return;
        }
        try {
          setIsSpeaking(true);
          if (audioId) setActiveAudioId(audioId);
          const player = createAudioPlayer(url);
          activePlayerRef.current = player;
          player.addListener('playbackStatusUpdate', (st) => {
            if (st?.didJustFinish) {
              releaseActivePlayer();
              setIsSpeaking(false);
              setActiveAudioId(null);
              resolve(true);
            }
          });
          player.play();
        } catch {
          setIsSpeaking(false);
          setActiveAudioId(null);
          resolve(false);
        }
      });
    },
    [releaseActivePlayer, stopAllSpeech]
  );

  const value = useMemo(
    () => ({
      settings,
      isSpeaking,
      activeAudioId,
      updateAudioSettings,
      syncSettingsFromServer,
      speak,
      speakBilingual,
      playRemoteAudioUrl,
      stopAllSpeech,
      cleanSpeechText,
    }),
    [
      settings,
      isSpeaking,
      activeAudioId,
      updateAudioSettings,
      syncSettingsFromServer,
      speak,
      speakBilingual,
      playRemoteAudioUrl,
      stopAllSpeech,
    ]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio phải được dùng bên trong AudioProvider');
  }
  return ctx;
}
