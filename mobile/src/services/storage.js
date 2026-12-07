import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  TOKEN: 'oxford_token',
  USER: 'oxford_user',
  THEME: 'oxvocab_theme',
  API_URL_OVERRIDE: 'oxvocab_api_url_override',
  QUICK_NAV_IDS: 'oxvocab_quick_nav_ids',
  DAILY_PROGRESS: 'oxvocab_daily_progress_v2',
  AUDIO_SETTINGS: 'oxvocab_audio_settings_v1',
  REVIEW_CARD_STATES: 'oxvocab_review_card_states_v1',
  CEFR_PROGRESS: 'oxvocab_cefr_progress_v1',
  WRITING_BEST_SCORES: 'oxvocab_writing_best_v1',
  STUDY_HISTORY_GUEST: 'oxvocab_guest_history_v1',
  AI_CHAT_MESSAGES: 'oxvocab_ai_chat_messages_v1',
  AI_FAB_POS: 'oxvocab_ai_fab_pos_v1',
  ARENA_GUEST_STATS: 'oxvocab_arena_guest_stats_v1',
  NOTEBOOK_WORDS: 'oxvocab_notebook_words_v1',
};

export async function getItem(key, fallback = null) {
  try {
    const val = await AsyncStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

export async function setItem(key, value) {
  try {
    if (value === null || value === undefined) {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, String(value));
    }
    return true;
  } catch {
    return false;
  }
}

export async function removeItem(key) {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export async function getJson(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function setJson(key, obj) {
  try {
    if (obj === null || obj === undefined) {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, JSON.stringify(obj));
    }
    return true;
  } catch {
    return false;
  }
}
