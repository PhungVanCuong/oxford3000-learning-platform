import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import apiClient from '../services/apiClient';
import { getApiBaseUrl } from '../config/api';
import { getJson, setJson, STORAGE_KEYS } from '../services/storage';
import { TTS_EMOTION_PRESETS } from '../utils/rankTiers';
import { useAuth } from './AuthContext';

const AudioContext = createContext(null);

export const DEFAULT_AUDIO_SETTINGS = {
  speechRate: 1.0,
  speechPitch: 1.05,
  speechVolume: 1.0,
  enVoice: '',
  viVoice: '',
  enGender: 'female',
  viGender: 'female',
  emotionStyle: 'cute',
  autoPlay: true,
  soundEffects: true,
};

function fromServerPayload(d = {}) {
  return {
    enVoice: d.en_voice ?? d.enVoice ?? '',
    viVoice: d.vi_voice ?? d.viVoice ?? '',
    enGender: d.en_gender ?? d.enGender ?? 'female',
    viGender: d.vi_gender ?? d.viGender ?? 'female',
    emotionStyle: d.emotion_style ?? d.emotionStyle ?? 'cute',
    speechRate: Number(d.speech_rate ?? d.speechRate ?? 1.0),
    speechPitch: Number(d.speech_pitch ?? d.speechPitch ?? 1.05),
    speechVolume: Number(d.speech_volume ?? d.speechVolume ?? 1.0),
    autoPlay: d.auto_play !== undefined ? Boolean(d.auto_play) : d.autoPlay !== undefined ? Boolean(d.autoPlay) : true,
    soundEffects:
      d.sound_effects !== undefined ? Boolean(d.sound_effects) : d.soundEffects !== undefined ? Boolean(d.soundEffects) : true,
  };
}

function toServerPayload(s) {
  return {
    en_voice: s.enVoice || '',
    vi_voice: s.viVoice || '',
    en_gender: s.enGender || 'female',
    vi_gender: s.viGender || 'female',
    emotion_style: s.emotionStyle || 'cute',
    speech_rate: Number(s.speechRate ?? 1.0),
    speech_pitch: Number(s.speechPitch ?? 1.05),
    speech_volume: Number(s.speechVolume ?? 1.0),
    auto_play: Boolean(s.autoPlay),
    sound_effects: Boolean(s.soundEffects),
  };
}

export function cleanSpeechText(rawText) {
  let txt = String(rawText || '');
  txt = txt.replace(/<[^>]+>/g, ' ');
  txt = txt.replace(/\/[^/\n]+\//g, ' ');
  txt = txt.replace(/\[[^\]]*\]/g, ' ');
  txt = txt.replace(/[*#`_~|>]/g, ' ');
  txt = txt.replace(/[•▪♦►★☆🔥🎯📚💡⚠️✅❌✨🎧🎤✍️🌸☀️🎓⚡]/g, ' ');
  txt = txt.replace(/\s+/g, ' ').trim();
  return txt;
}

const VN_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

export function segmentBilingualText(rawText) {
  const cleaned = cleanSpeechText(rawText);
  if (!cleaned) return [];
  if (!VN_REGEX.test(cleaned)) {
    return [{ text: cleaned, lang: 'en-US' }];
  }

  const rawParts = cleaned.split(/(\n+|:\s+|\s+[–—-]\s+|(?<=[.!?;])\s+)/);
  const segs = [];
  for (const part of rawParts) {
    const t = String(part || '').trim().replace(/^[–—:\-()]+|[–—:\-()]+$/g, '').trim();
    if (!t) continue;
    const quoted = t.match(/^([^"“]+)\s+["“]([A-Za-z0-9\s,'’.?!-]+)["”](.*)$/);
    if (quoted && VN_REGEX.test(t)) {
      if (quoted[1].trim()) segs.push({ text: quoted[1].trim(), lang: 'vi-VN' });
      if (quoted[2].trim()) segs.push({ text: quoted[2].trim(), lang: 'en-US' });
      if (quoted[3].trim()) {
        const tail = quoted[3].trim();
        segs.push({ text: tail, lang: VN_REGEX.test(tail) ? 'vi-VN' : 'en-US' });
      }
      continue;
    }
    segs.push({ text: t, lang: VN_REGEX.test(t) ? 'vi-VN' : 'en-US' });
  }

  // Merge adjacent segments of same base language
  const merged = [];
  for (const s of segs) {
    const base = s.lang.startsWith('vi') ? 'vi' : 'en';
    const last = merged[merged.length - 1];
    if (last && (last.lang.startsWith('vi') ? 'vi' : 'en') === base) {
      last.text = `${last.text}, ${s.text}`;
    } else {
      merged.push({ ...s });
    }
  }
  return merged.length ? merged : [{ text: cleaned, lang: 'vi-VN' }];
}

function classifyVoiceGender(v) {
  const lower = `${v?.name || ''} ${v?.identifier || ''}`.toLowerCase();
  if (/namminh|male|david|guy|george|mark|james|paul|daniel|ryan|andrew|minh|tpd|tpc/.test(lower) && !/female|hoaimy|samantha|aria|jenny|linh|lan|sfg|tpa/.test(lower)) {
    return 'male';
  }
  return 'female';
}

export function AudioProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_AUDIO_SETTINGS);
  const [availableVoices, setAvailableVoices] = useState([]);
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
        setSettings((prev) => ({ ...prev, ...fromServerPayload(saved) }));
      }
      try {
        const list = await Speech.getAvailableVoicesAsync();
        if (Array.isArray(list)) {
          setAvailableVoices(
            list.map((v) => ({
              identifier: v.identifier,
              name: v.name || v.identifier,
              language: v.language || '',
              gender: classifyVoiceGender(v),
            }))
          );
        }
      } catch {}
    })();
  }, []);

  const enVoices = useMemo(
    () => availableVoices.filter((v) => String(v.language || '').toLowerCase().startsWith('en')),
    [availableVoices]
  );

  const viVoices = useMemo(
    () => availableVoices.filter((v) => String(v.language || '').toLowerCase().startsWith('vi')),
    [availableVoices]
  );

  const syncSettingsFromServer = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient.get('/api/profile/audio-settings');
      if (res.data?.status === 'success' && res.data?.data) {
        const merged = { ...DEFAULT_AUDIO_SETTINGS, ...fromServerPayload(res.data.data) };
        setSettings(merged);
        await setJson(STORAGE_KEYS.AUDIO_SETTINGS, merged);
      }
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) syncSettingsFromServer();
  }, [isAuthenticated, syncSettingsFromServer]);

  const updateAudioSettings = useCallback(
    async (partial, { saveRemote = true } = {}) => {
      const merged = { ...settings, ...partial };
      setSettings(merged);
      await setJson(STORAGE_KEYS.AUDIO_SETTINGS, merged);
      if (isAuthenticated && saveRemote) {
        try {
          await apiClient.put('/api/profile/audio-settings', toServerPayload(merged));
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
    (text, lang = 'vi-VN') => {
      return new Promise((resolve) => {
        const clean = cleanSpeechText(text);
        const base = getApiBaseUrl();
        if (!clean || !base) {
          resolve(false);
          return;
        }
        const isVi = String(lang).toLowerCase().startsWith('vi');
        const gender = isVi ? settings.viGender : settings.enGender;
        const url = `${base}/api/tts/speak?q=${encodeURIComponent(clean.slice(0, 210))}&lang=${encodeURIComponent(lang)}&gender=${encodeURIComponent(gender)}&emotion=${encodeURIComponent(settings.emotionStyle || 'cute')}&rate=${encodeURIComponent(settings.speechRate || 1.0)}`;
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
    [releaseActivePlayer, settings.enGender, settings.viGender, settings.emotionStyle, settings.speechRate]
  );

  const pickDeviceVoiceId = useCallback(
    (lang) => {
      const isVi = String(lang || '').toLowerCase().startsWith('vi');
      const explicit = isVi ? settings.viVoice : settings.enVoice;
      if (explicit && explicit !== 'en-US' && explicit !== 'vi-VN' && explicit !== 'cloud_vi') {
        return explicit;
      }
      const wantGender = isVi ? settings.viGender : settings.enGender;
      const pool = isVi ? viVoices : enVoices;
      if (!pool.length) return undefined;
      const genderMatch = pool.find((v) => v.gender === wantGender);
      return (genderMatch || pool[0])?.identifier;
    },
    [enVoices, viVoices, settings.enVoice, settings.viVoice, settings.enGender, settings.viGender]
  );

  const speakSingle = useCallback(
    (text, { lang = 'en-US', rate = null, pitch = null, audioId = null, useFallback = true } = {}) => {
      const cleaned = cleanSpeechText(text);
      if (!cleaned) return Promise.resolve();

      const isVi = String(lang || '').toLowerCase().startsWith('vi');
      if (isVi && settings.viVoice === 'cloud_vi') {
        setIsSpeaking(true);
        if (audioId) setActiveAudioId(audioId);
        return playServerTtsFallback(cleaned, 'vi-VN').finally(() => {
          setIsSpeaking(false);
          setActiveAudioId(null);
        });
      }

      const preset = TTS_EMOTION_PRESETS.find((p) => p.key === settings.emotionStyle) || TTS_EMOTION_PRESETS[0];
      const wantMale = (isVi ? settings.viGender : settings.enGender) === 'male';
      const genderPitchOffset = wantMale ? -0.10 : 0.04;

      const baseRate = rate !== null ? Number(rate) : Number(settings.speechRate || 1.0);
      const effectiveRate = Math.min(2.0, Math.max(0.5, baseRate * (rate !== null ? 1 : preset.rateFactor || 1)));
      const effectivePitch = Math.min(
        1.5,
        Math.max(0.65, Number(pitch ?? settings.speechPitch ?? 1.0) + (preset.pitchOffset || 0) + genderPitchOffset)
      );
      const voiceId = pickDeviceVoiceId(lang);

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

        const safetyTimer = setTimeout(finish, Math.max(4500, Math.min(22000, cleaned.length * 145)));

        const speechOpts = {
          language: lang,
          rate: effectiveRate,
          pitch: effectivePitch,
          onDone: () => {
            clearTimeout(safetyTimer);
            finish();
          },
          onStopped: () => {
            clearTimeout(safetyTimer);
            finish();
          },
          onError: async () => {
            clearTimeout(safetyTimer);
            if (useFallback) {
              await playServerTtsFallback(cleaned, lang);
            }
            finish();
          },
        };
        if (voiceId) {
          speechOpts.voice = voiceId;
        }

        try {
          Speech.speak(cleaned, speechOpts);
        } catch {
          clearTimeout(safetyTimer);
          if (useFallback) {
            playServerTtsFallback(cleaned, lang).finally(finish);
          } else {
            finish();
          }
        }
      });
    },
    [settings, pickDeviceVoiceId, playServerTtsFallback]
  );

  const speak = useCallback(
    async (text, opts = {}) => {
      await stopAllSpeech();
      stopFlagRef.current = false;
      return speakSingle(text, opts);
    },
    [stopAllSpeech, speakSingle]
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
    [stopAllSpeech, speakSingle]
  );

  const playRemoteAudioUrl = useCallback(
    async (url, audioId = null) => {
      await stopAllSpeech();
      if (!url) return false;
      return new Promise((resolve) => {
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
    [stopAllSpeech, releaseActivePlayer]
  );

  const value = useMemo(
    () => ({
      settings,
      enVoices,
      viVoices,
      isSpeaking,
      activeAudioId,
      updateAudioSettings,
      syncSettingsFromServer,
      speak,
      speakBilingual,
      playRemoteAudioUrl,
      stopAllSpeech,
    }),
    [
      settings,
      enVoices,
      viVoices,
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
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
}
