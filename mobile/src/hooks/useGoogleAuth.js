import { useCallback, useMemo } from 'react';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import apiClient from '../services/apiClient';
import { getApiBaseUrl, getGoogleClientId } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from './useToast';

WebBrowser.maybeCompleteAuthSession();

/**
 * Hook Google OAuth cho Expo Go (Expo SDK 58):
 * Sử dụng expo-auth-session / expo-web-browser gọi qua Backend OAuth 2.0 / AuthSession
 * và tự động đồng bộ Sanctum Bearer Token về AuthContext.
 */
export function useGoogleAuth() {
  const { setSession, fetchMe } = useAuth();
  const toast = useToast();

  const redirectUri = useMemo(
    () =>
      AuthSession.makeRedirectUri({
        scheme: 'oxvocab',
        path: 'auth/google/callback',
      }),
    []
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const mobileRedirect = encodeURIComponent(redirectUri);
      const res = await apiClient.get(`/api/auth/google/url?mobile_redirect=${mobileRedirect}`);
      const authUrl = res.data?.data?.url;

      if (!authUrl) {
        // Fallback trực tiếp mở trang /auth/google nếu endpoint URL không khả dụng
        const directUrl = `${getApiBaseUrl()}/auth/google?mobile_redirect=${mobileRedirect}`;
        const result = await WebBrowser.openAuthSessionAsync(directUrl, redirectUri);
        return await handleBrowserResult(result);
      }

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      return await handleBrowserResult(result);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Không thể khởi tạo phiên đăng nhập Google. Vui lòng kiểm tra kết nối LAN tới Backend.';
      toast.error(msg, 'Lỗi Google OAuth');
      return { success: false, message: msg };
    }

    async function handleBrowserResult(result) {
      if (!result || result.type !== 'success' || !result.url) {
        return { success: false, cancelled: true };
      }
      const queryPart = result.url.split('?')[1] || '';
      const params = new URLSearchParams(queryPart.split('#')[0]);
      const errorMsg = params.get('error');
      if (errorMsg) {
        toast.error(decodeURIComponent(errorMsg), 'Google OAuth thất bại');
        return { success: false, message: decodeURIComponent(errorMsg) };
      }

      const token = params.get('token');
      const code = params.get('code');
      const state = params.get('state');
      const rawUser = params.get('user');

      if (token) {
        let parsedUser = null;
        if (rawUser) {
          try {
            parsedUser = JSON.parse(atob(decodeURIComponent(rawUser)));
          } catch {}
        }
        await setSession(token, parsedUser);
        await fetchMe();
        toast.success('Đăng nhập bằng tài khoản Google thành công!');
        return { success: true };
      }

      if (code) {
        const apiRes = await apiClient.post('/api/auth/google/callback', {
          code,
          state,
          redirect_uri: redirectUri,
        });
        if (apiRes.data?.status === 'success' && apiRes.data?.data?.token) {
          await setSession(apiRes.data.data.token, apiRes.data.data.user);
          await fetchMe();
          toast.success('Đăng nhập bằng tài khoản Google thành công!');
          return { success: true };
        }
      }

      return { success: false, message: 'Không nhận được mã xác thực từ Google.' };
    }
  }, [fetchMe, redirectUri, setSession, toast]);

  return {
    redirectUri,
    googleClientId: getGoogleClientId(),
    loginWithGoogle,
  };
}

export default useGoogleAuth;
