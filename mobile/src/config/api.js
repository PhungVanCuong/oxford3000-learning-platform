import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getItem, setItem, removeItem, STORAGE_KEYS } from '../services/storage';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL || '';
const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '700306857167-g2i691htjgfkbu1vm24gupdsn0on0rmg.apps.googleusercontent.com';

let runtimeApiBaseUrl = '';

export function normalizeBaseUrl(rawUrl) {
  let clean = String(rawUrl || '').trim();
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean)) {
    clean = `http://${clean}`;
  }
  clean = clean.replace(/\/+$/, '');
  if (clean.endsWith('/api')) {
    clean = clean.slice(0, -4);
  }
  return clean;
}

/**
 * Suy ra host LAN từ Expo hostUri / debuggerHost nếu chưa có URL tường minh
 */
export function resolveDefaultApiBaseUrl() {
  if (ENV_API_URL && !ENV_API_URL.includes('localhost') && !ENV_API_URL.includes('127.0.0.1')) {
    return normalizeBaseUrl(ENV_API_URL);
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    '';

  if (hostUri) {
    const cleanHost = String(hostUri).replace(/^(https?|exp|exps):\/\//i, '').split(':')[0];
    if (cleanHost && cleanHost !== 'localhost' && cleanHost !== '127.0.0.1') {
      return `http://${cleanHost}:8000`;
    }
  }

  if (ENV_API_URL) {
    return normalizeBaseUrl(ENV_API_URL);
  }

  const extraUrl = Constants.expoConfig?.extra?.apiBaseUrl;
  if (extraUrl) {
    return normalizeBaseUrl(extraUrl);
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

export async function initApiBaseUrl() {
  const override = await getItem(STORAGE_KEYS.API_URL_OVERRIDE, '');
  if (override) {
    runtimeApiBaseUrl = normalizeBaseUrl(override);
  } else {
    runtimeApiBaseUrl = resolveDefaultApiBaseUrl();
  }
  return runtimeApiBaseUrl;
}

export function getApiBaseUrl() {
  if (!runtimeApiBaseUrl) {
    runtimeApiBaseUrl = resolveDefaultApiBaseUrl();
  }
  return runtimeApiBaseUrl;
}

export async function setApiBaseUrlOverride(newUrl) {
  const normalized = normalizeBaseUrl(newUrl);
  if (!normalized) {
    await removeItem(STORAGE_KEYS.API_URL_OVERRIDE);
    runtimeApiBaseUrl = resolveDefaultApiBaseUrl();
    return runtimeApiBaseUrl;
  }
  await setItem(STORAGE_KEYS.API_URL_OVERRIDE, normalized);
  runtimeApiBaseUrl = normalized;
  return runtimeApiBaseUrl;
}

export function getGoogleClientId() {
  return GOOGLE_CLIENT_ID;
}
