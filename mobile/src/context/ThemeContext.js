import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import { getThemeColors } from '../theme/colors';
import { getItem, setItem, STORAGE_KEYS } from '../services/storage';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = Appearance.getColorScheme() === 'light' ? 'light' : 'dark';
  const [theme, setThemeState] = useState('dark');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await getItem(STORAGE_KEYS.THEME, '');
      if (mounted) {
        if (saved === 'light' || saved === 'dark') {
          setThemeState(saved);
        } else {
          setThemeState(systemScheme === 'light' ? 'dark' : 'dark'); // Mặc định Emerald Dark chuẩn OxVocab
        }
        setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [systemScheme]);

  const setTheme = useCallback(async (nextTheme) => {
    const clean = nextTheme === 'light' ? 'light' : 'dark';
    setThemeState(clean);
    await setItem(STORAGE_KEYS.THEME, clean);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      setItem(STORAGE_KEYS.THEME, next);
      return next;
    });
  }, []);

  const colors = useMemo(() => getThemeColors(theme), [theme]);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme !== 'light',
      isLight: theme === 'light',
      colors,
      hydrated,
      setTheme,
      toggleTheme,
    }),
    [theme, colors, hydrated, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme phải được dùng bên trong ThemeProvider');
  }
  return ctx;
}
