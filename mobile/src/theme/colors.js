export const DARK_COLORS = {
  mode: 'dark',
  isDark: true,
  bgMain: '#151e1d',
  bgHeader: '#182422',
  bgCard: '#1c2826',
  bgSurface: '#233331',
  bgSurfaceAlt: '#1e2c2a',
  bgElevated: '#283a37',
  bgMuted: '#20302e',
  bgOverlay: 'rgba(6, 12, 11, 0.72)',

  border: '#2b3e3c',
  borderLight: '#334a47',
  borderAccent: '#00b074',

  textPrimary: '#F1F5F9',
  textSecondary: '#8FA7A3',
  textMuted: '#6D8783',
  textOnAccent: '#FFFFFF',
  textOnGold: '#151e1d',

  accent: '#00b074',
  accentDark: '#008055',
  accentLight: '#10b981',
  accentSoft: 'rgba(0, 176, 116, 0.16)',
  accentBorder: 'rgba(16, 185, 129, 0.35)',

  gold: '#f59e0b',
  goldLight: '#fbbf24',
  goldSoft: 'rgba(245, 158, 11, 0.16)',
  goldBorder: 'rgba(245, 158, 11, 0.38)',

  info: '#38bdf8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  infoBorder: 'rgba(56, 189, 248, 0.35)',

  danger: '#f87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  dangerBorder: 'rgba(248, 113, 113, 0.35)',

  warning: '#fbbf24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',

  // Bảng màu dịu mắt cho mặt sau thẻ 3D (đồng bộ tông Emerald Dark)
  flashcardFrontBg: '#1c2826',
  flashcardBackBg: '#192a27',
  flashcardBackSurface: '#213532',
  flashcardBackBorder: '#2f4b46',

  // Canvas luyện viết 4 dòng kẻ
  canvasBg: '#162220',
  canvasMidLine: '#38bdf8',
  canvasBaseLine: '#f87171',
  canvasGuideLine: 'rgba(143, 167, 163, 0.32)',
  canvasGhostText: 'rgba(143, 167, 163, 0.24)',

  // Thanh điều hướng dưới cùng
  tabBarBg: '#141d1c',
  tabBarBorder: '#2b3e3c',
  tabActive: '#10b981',
  tabInactive: '#8FA7A3',

  // Heatmap levels 0..4
  heatmapLevels: ['#1f2f2d', '#065f46', '#047857', '#059669', '#10b981'],
};

export const LIGHT_COLORS = {
  mode: 'light',
  isDark: false,
  bgMain: '#F8FAFC',
  bgHeader: '#FFFFFF',
  bgCard: '#FFFFFF',
  bgSurface: '#F1F5F9',
  bgSurfaceAlt: '#E9F2EE',
  bgElevated: '#FFFFFF',
  bgMuted: '#E2E8F0',
  bgOverlay: 'rgba(15, 23, 42, 0.56)',

  border: '#CBD5E1',
  borderLight: '#E2E8F0',
  borderAccent: '#008055',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnAccent: '#FFFFFF',
  textOnGold: '#0F172A',

  accent: '#008055',
  accentDark: '#065f46',
  accentLight: '#00b074',
  accentSoft: 'rgba(0, 176, 116, 0.12)',
  accentBorder: 'rgba(0, 128, 85, 0.3)',

  gold: '#d97706',
  goldLight: '#f59e0b',
  goldSoft: 'rgba(217, 119, 6, 0.12)',
  goldBorder: 'rgba(217, 119, 6, 0.35)',

  info: '#0284c7',
  infoSoft: 'rgba(2, 132, 199, 0.12)',
  infoBorder: 'rgba(2, 132, 199, 0.32)',

  danger: '#dc2626',
  dangerSoft: 'rgba(220, 38, 38, 0.1)',
  dangerBorder: 'rgba(220, 38, 38, 0.32)',

  warning: '#d97706',
  warningSoft: 'rgba(217, 119, 6, 0.14)',

  // Bảng màu dịu mắt cho mặt sau thẻ 3D Light Mode (mint nhạt, không chói trắng)
  flashcardFrontBg: '#FFFFFF',
  flashcardBackBg: '#F1F8F5',
  flashcardBackSurface: '#E4F1EC',
  flashcardBackBorder: '#BFE0D2',

  canvasBg: '#F7FBF9',
  canvasMidLine: '#0284c7',
  canvasBaseLine: '#dc2626',
  canvasGuideLine: 'rgba(100, 116, 139, 0.3)',
  canvasGhostText: 'rgba(15, 23, 42, 0.14)',

  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E2E8F0',
  tabActive: '#008055',
  tabInactive: '#64748B',

  heatmapLevels: ['#E2E8F0', '#A7F3D0', '#6EE7B7', '#10B981', '#047857'],
};

export const LEVEL_BADGE_COLORS = {
  A1: '#00b074',
  A2: '#0ea5e9',
  B1: '#f43f5e',
  B2: '#f59e0b',
  C1: '#6366f1',
  C2: '#ec4899',
};

export function getThemeColors(themeName) {
  return themeName === 'light' ? LIGHT_COLORS : DARK_COLORS;
}
