import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import apiClient, { registerApiResponseHooks } from '../services/apiClient';
import { getItem, getJson, removeItem, setItem, setJson, STORAGE_KEYS } from '../services/storage';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginPromptMessage, setLoginPromptMessage] = useState('');

  const tokenRef = useRef('');
  tokenRef.current = token;

  const isAuthenticated = Boolean(token && user);
  const isGuest = !isAuthenticated;
  const userRole = String(user?.role || (user?.is_admin ? 'admin' : 'user')).toLowerCase();
  const userEmail = String(user?.email || '').toLowerCase();
  const isAdmin =
    userRole === 'admin' ||
    Boolean(user?.is_admin) ||
    userEmail === 'cuongphung1810@gmail.com';
  const isStaff =
    isAdmin || ['staff', 'moderator', 'editor', 'tutor'].includes(userRole);
  const permissions = useMemo(
    () => (Array.isArray(user?.permissions) ? user.permissions : []),
    [user?.permissions]
  );

  const hasPermission = useCallback(
    (perm) => {
      if (!isAuthenticated) return false;
      if (isAdmin) return true;
      if (!isStaff) return false;
      return permissions.includes('*') || permissions.includes(perm);
    },
    [isAuthenticated, isAdmin, isStaff, permissions]
  );

  const canViewReports = isAdmin || hasPermission('view_reports') || hasPermission('view_dashboard');
  const canManageCurriculum = isAdmin || hasPermission('manage_curriculum');
  const canViewStudents = isAdmin || hasPermission('view_students') || hasPermission('manage_users');
  const canManageUsers = isAdmin || hasPermission('manage_users');
  const canManageRoles = isAdmin || hasPermission('manage_roles');
  const canManageVocab = isAdmin || hasPermission('manage_vocab');
  const canManagePhrases = isAdmin || hasPermission('manage_phrases');
  const canManageArena = isAdmin || hasPermission('manage_arena');

  const hasAnyAdminAccess = useCallback(() => {
    if (!isAuthenticated) return false;
    if (isAdmin) return true;
    return isStaff && (permissions.length > 0 || ['moderator', 'editor', 'tutor'].includes(userRole));
  }, [isAuthenticated, isAdmin, isStaff, permissions, userRole]);

  const setSession = useCallback(
    async (newToken, newUser) => {
      setToken(newToken || '');
      setUser(newUser || null);
      if (newToken) {
        await setItem(STORAGE_KEYS.TOKEN, newToken);
      } else {
        await removeItem(STORAGE_KEYS.TOKEN);
      }
      if (newUser) {
        await setJson(STORAGE_KEYS.USER, newUser);
        if (newUser.theme_preference === 'light' || newUser.theme_preference === 'dark') {
          await setTheme(newUser.theme_preference);
        }
      } else {
        await removeItem(STORAGE_KEYS.USER);
      }
    },
    [setTheme]
  );

  const clearSession = useCallback(async () => {
    setToken('');
    setUser(null);
    setStats(null);
    await removeItem(STORAGE_KEYS.TOKEN);
    await removeItem(STORAGE_KEYS.USER);
  }, []);

  const fetchMe = useCallback(async () => {
    const activeToken = tokenRef.current || (await getItem(STORAGE_KEYS.TOKEN, ''));
    if (!activeToken) {
      return null;
    }
    try {
      const res = await apiClient.get('/api/auth/me');
      if (res.data?.status === 'success' && res.data?.data?.user) {
        const srvUser = res.data.data.user;
        const srvStats = res.data.data.stats || null;
        setUser(srvUser);
        setStats(srvStats);
        await setJson(STORAGE_KEYS.USER, srvUser);
        if (srvUser.theme_preference === 'light' || srvUser.theme_preference === 'dark') {
          await setTheme(srvUser.theme_preference);
        }
        return srvUser;
      }
      if (res.data?.status === 'guest') {
        await clearSession();
      }
      return null;
    } catch (err) {
      if (err?.response?.status === 401) {
        await clearSession();
      }
      return null;
    }
  }, [clearSession, setTheme]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [savedToken, savedUser] = await Promise.all([
        getItem(STORAGE_KEYS.TOKEN, ''),
        getJson(STORAGE_KEYS.USER, null),
      ]);
      if (!mounted) return;
      if (savedToken) {
        setToken(savedToken);
        tokenRef.current = savedToken;
        if (savedUser) setUser(savedUser);
        await fetchMe();
      }
      if (mounted) setIsHydrating(false);
    })();
    return () => {
      mounted = false;
    };
  }, [fetchMe]);

  // Kết nối hook cập nhật XP & 401 từ apiClient
  useEffect(() => {
    registerApiResponseHooks({
      onTotalXp: (newTotalXp) => {
        setUser((prev) => (prev ? { ...prev, xp_points: newTotalXp } : prev));
        setStats((prev) => (prev ? { ...prev, xp_points: newTotalXp } : prev));
      },
      onUnauthorized: () => {
        clearSession();
      },
    });
  }, [clearSession]);

  const login = useCallback(
    async ({ email, password }) => {
      setIsLoading(true);
      try {
        const res = await apiClient.post('/api/auth/login', { email, password });
        if (res.data?.status === 'success' && res.data?.data) {
          await setSession(res.data.data.token, res.data.data.user);
          await fetchMe();
          setShowLoginModal(false);
          return { success: true, user: res.data.data.user };
        }
        return { success: false, message: res.data?.message || 'Đăng nhập thất bại.' };
      } catch (err) {
        return {
          success: false,
          message: err?.response?.data?.message || 'Tài khoản hoặc mật khẩu không đúng.',
        };
      } finally {
        setIsLoading(false);
      }
    },
    [fetchMe, setSession]
  );

  const register = useCallback(
    async ({ name, email, password, password_confirmation, phone }) => {
      setIsLoading(true);
      try {
        const res = await apiClient.post('/api/auth/register', {
          name,
          email,
          password,
          password_confirmation: password_confirmation || password,
          phone: phone || null,
        });
        if (res.data?.status === 'success' && res.data?.data) {
          await setSession(res.data.data.token, res.data.data.user);
          await fetchMe();
          setShowLoginModal(false);
          return { success: true, user: res.data.data.user };
        }
        return { success: false, message: res.data?.message || 'Đăng ký thất bại.' };
      } catch (err) {
        const errors = err?.response?.data?.errors;
        const firstErr = errors ? Object.values(errors).flat()[0] : null;
        return {
          success: false,
          message: firstErr || err?.response?.data?.message || 'Không thể tạo tài khoản mới.',
        };
      } finally {
        setIsLoading(false);
      }
    },
    [fetchMe, setSession]
  );

  const updateProfile = useCallback(
    async (payload) => {
      setIsLoading(true);
      try {
        const res = await apiClient.post('/api/auth/profile', payload);
        if (res.data?.status === 'success' && res.data?.data?.user) {
          const nextUser = res.data.data.user;
          setUser(nextUser);
          await setJson(STORAGE_KEYS.USER, nextUser);
          if (nextUser.theme_preference) {
            await setTheme(nextUser.theme_preference);
          }
          return { success: true, user: nextUser, message: res.data?.message || 'Đã cập nhật hồ sơ.' };
        }
        return { success: false, message: res.data?.message || 'Không thể cập nhật hồ sơ.' };
      } catch (err) {
        return {
          success: false,
          message: err?.response?.data?.message || 'Lỗi khi cập nhật thông tin cá nhân.',
        };
      } finally {
        setIsLoading(false);
      }
    },
    [setTheme]
  );

  const logout = useCallback(async () => {
    try {
      if (tokenRef.current) {
        await apiClient.post('/api/auth/logout');
      }
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const requireLogin = useCallback(
    (msg = 'Bạn cần đăng nhập để đồng bộ tiến độ học tập và nhận điểm thưởng XP.') => {
      setLoginPromptMessage(msg);
      setShowLoginModal(true);
    },
    []
  );

  const value = useMemo(
    () => ({
      user,
      stats,
      token,
      isLoading,
      isHydrating,
      isAuthenticated,
      isGuest,
      userRole,
      isAdmin,
      isStaff,
      permissions,
      canViewReports,
      canManageCurriculum,
      canViewStudents,
      canManageUsers,
      canManageRoles,
      canManageVocab,
      canManagePhrases,
      canManageArena,
      showLoginModal,
      loginPromptMessage,
      setShowLoginModal,
      hasPermission,
      hasAnyAdminAccess,
      setSession,
      clearSession,
      fetchMe,
      login,
      register,
      updateProfile,
      logout,
      requireLogin,
    }),
    [
      user,
      stats,
      token,
      isLoading,
      isHydrating,
      isAuthenticated,
      isGuest,
      userRole,
      isAdmin,
      isStaff,
      permissions,
      canViewReports,
      canManageCurriculum,
      canViewStudents,
      canManageUsers,
      canManageRoles,
      canManageVocab,
      canManagePhrases,
      canManageArena,
      showLoginModal,
      loginPromptMessage,
      hasPermission,
      hasAnyAdminAccess,
      setSession,
      clearSession,
      fetchMe,
      login,
      register,
      updateProfile,
      logout,
      requireLogin,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider');
  }
  return ctx;
}
