import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { getStreakFlameInfo } from '../utils/rankTiers';

export default function StreakFlameBadge({
  days = 0,
  flameInfo = null,
  size = 'md', // sm | md | lg
  showLabel = true,
  compact = true,
}) {
  const flame = flameInfo || getStreakFlameInfo(days);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (flame.level < 3) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [flame.level, pulseAnim]);

  const iconPx = size === 'sm' ? 15 : size === 'lg' ? 24 : 19;

  return (
    <View
      style={[
        styles.pill,
        {
          borderColor: flame.secondary,
          backgroundColor: `${flame.primary}22`,
          paddingHorizontal: size === 'sm' ? 7 : size === 'lg' ? 12 : 9,
          paddingVertical: size === 'sm' ? 2 : size === 'lg' ? 5 : 3,
        },
      ]}
    >
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <Svg width={iconPx} height={iconPx} viewBox="0 0 32 32">
          {flame.level >= 3 && (
            <Path
              d="M16 2 C21 9 27 13 27 20 C27 26.2 22 30 16 30 C10 30 5 26.2 5 20 C5 14 9 10 11 7 C11.5 10.5 13 11 13 11 C13 7 14.5 4 16 2 Z"
              fill={flame.primary}
              opacity="0.38"
            />
          )}
          <Path
            d="M16 4 C20 10 24.5 13.5 24.5 19.5 C24.5 24.8 20.7 28.5 16 28.5 C11.3 28.5 7.5 24.8 7.5 19.5 C7.5 15.2 10 12 12 9.5 C12.2 12 13.5 13 13.5 13 C13.5 9.5 14.7 6.5 16 4 Z"
            fill={flame.primary}
          />
          {flame.level >= 1 && (
            <Path
              d="M16 10.5 C18.8 14 21.5 16.5 21.5 20.5 C21.5 24.2 19 27 16 27 C13 27 10.5 24.2 10.5 20.5 C10.5 17 12.6 14.8 14.2 13 C14.5 14.6 15.1 15 15.1 15 C15.1 13 15.5 11.7 16 10.5 Z"
              fill={flame.secondary}
            />
          )}
          {flame.level >= 2 && (
            <Path
              d="M16 16.5 C17.8 18.6 19 20.2 19 22.3 C19 24.5 17.6 26 16 26 C14.4 26 13 24.5 13 22.3 C13 20.2 14.2 18.6 16 16.5 Z"
              fill={flame.core}
            />
          )}
          {flame.level >= 4 && (
            <>
              <Circle cx="8" cy="9" r="1.4" fill={flame.core} />
              <Circle cx="24" cy="8" r="1.3" fill={flame.secondary} />
            </>
          )}
          {flame.level >= 5 && <Circle cx="16" cy="2.2" r="1.4" fill={flame.core} />}
        </Svg>
      </Animated.View>

      <Text
        style={[
          styles.numText,
          { color: flame.secondary, fontSize: size === 'sm' ? 11 : size === 'lg' ? 14 : 12 },
        ]}
      >
        {flame.days}
      </Text>
      {showLabel ? (
        <Text
          style={[
            styles.labelText,
            { color: flame.secondary, fontSize: size === 'sm' ? 10 : size === 'lg' ? 12 : 11 },
          ]}
          numberOfLines={1}
        >
          {compact ? 'ngày' : flame.label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
  },
  numText: {
    fontWeight: '900',
  },
  labelText: {
    fontWeight: '700',
    opacity: 0.92,
  },
});
