import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

export default function LearningContentCards({ variant = 'vocabulary', size = 84 }) {
  const { colors } = useTheme();
  const s = Number(size || 84);

  const renderArtwork = () => {
    switch (variant) {
      case 'arena':
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Defs>
              <SvgLinearGradient id="arenaGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#f59e0b" />
                <Stop offset="1" stopColor="#ef4444" />
              </SvgLinearGradient>
            </Defs>
            <Circle cx="48" cy="48" r="42" fill={colors.goldSoft} stroke="#f59e0b" strokeWidth="2.5" />
            <Path d="M32 28 L64 28 L58 52 C56 60 40 60 38 52 Z" fill="url(#arenaGrad)" />
            <Rect x="44" y="56" width="8" height="12" rx="2" fill="#fbbf24" />
            <Rect x="34" y="68" width="28" height="7" rx="3.5" fill="#f59e0b" />
          </Svg>
        );
      case 'grammar':
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Circle cx="48" cy="48" r="42" fill={colors.infoSoft} stroke="#38bdf8" strokeWidth="2.5" />
            <Rect x="24" y="26" width="48" height="44" rx="10" fill={colors.bgCard} stroke="#38bdf8" strokeWidth="2" />
            <Path d="M32 40 H64 M32 50 H56 M32 60 H48" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
            <Circle cx="66" cy="28" r="9" fill="#00b074" />
          </Svg>
        );
      case 'listening':
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Circle cx="48" cy="48" r="42" fill={colors.accentSoft} stroke="#10b981" strokeWidth="2.5" />
            <Path d="M26 52 V44 C26 31 70 31 70 44 V52" stroke="#10b981" strokeWidth="5" fill="none" strokeLinecap="round" />
            <Rect x="22" y="48" width="11" height="20" rx="5" fill="#00b074" />
            <Rect x="63" y="48" width="11" height="20" rx="5" fill="#00b074" />
          </Svg>
        );
      case 'writing':
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Circle cx="48" cy="48" r="42" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" strokeWidth="2.5" />
            <Path d="M28 66 L36 64 L66 34 L58 26 L28 56 Z" fill="#a78bfa" />
            <Path d="M26 70 H70" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
          </Svg>
        );
      case 'tree':
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Circle cx="48" cy="48" r="42" fill={colors.accentSoft} stroke="#10b981" strokeWidth="2.5" />
            <Rect x="44" y="50" width="8" height="24" rx="3" fill="#b45309" />
            <Circle cx="48" cy="38" r="18" fill="#00b074" />
            <Circle cx="35" cy="44" r="12" fill="#10b981" />
            <Circle cx="61" cy="44" r="12" fill="#10b981" />
            <Circle cx="52" cy="30" r="4" fill="#fbbf24" />
          </Svg>
        );
      default:
        return (
          <Svg width={s} height={s} viewBox="0 0 96 96">
            <Circle cx="48" cy="48" r="42" fill={colors.accentSoft} stroke="#00b074" strokeWidth="2.5" />
            <Rect x="26" y="24" width="44" height="48" rx="10" fill={colors.bgCard} stroke="#10b981" strokeWidth="2.5" />
            <SvgText x="48" y="48" textAnchor="middle" fill="#10b981" fontSize="18" fontWeight="900">
              3D
            </SvgText>
            <Path d="M34 58 H62" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          </Svg>
        );
    }
  };

  return <View style={styles.wrap}>{renderArtwork()}</View>;
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
