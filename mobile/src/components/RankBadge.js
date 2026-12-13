import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { calculateRank, RANK_TIERS } from '../utils/rankTiers';

export default function RankBadge({
  xp = 0,
  rankInfo = null,
  tierKey = '',
  size = 'md', // sm | md | lg | xl
  showLabel = true,
}) {
  const tier = useMemo(() => {
    if (rankInfo && rankInfo.tier_key) {
      return {
        tier_index: rankInfo.tier_index || 1,
        tier_key: rankInfo.tier_key,
        tier_vi: rankInfo.tier_vi || rankInfo.tier_name || 'Sắt',
        division_label: rankInfo.division_label || rankInfo.division || '',
        primary_color: rankInfo.primary_color || '#5C5852',
        secondary_color: rankInfo.secondary_color || '#8C857B',
      };
    }
    if (tierKey) {
      const found = RANK_TIERS.find((t) => t.key === tierKey);
      if (found) {
        return {
          tier_index: found.index,
          tier_key: found.key,
          tier_vi: found.name_vi,
          division_label: found.has_divisions ? 'IV–I' : 'LP',
          primary_color: found.primary,
          secondary_color: found.secondary,
        };
      }
    }
    return calculateRank(xp);
  }, [xp, rankInfo, tierKey]);

  const svgPx = size === 'sm' ? 22 : size === 'lg' ? 44 : size === 'xl' ? 60 : 30;
  const uid = `${tier.tier_key}_${svgPx}`;

  return (
    <View style={styles.wrap}>
      <Svg width={svgPx} height={svgPx} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`w_${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={tier.secondary_color} />
            <Stop offset="1" stopColor={tier.primary_color} />
          </LinearGradient>
          <LinearGradient id={`c_${uid}`} x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={tier.secondary_color} />
            <Stop offset="0.55" stopColor={tier.primary_color} />
            <Stop offset="1" stopColor="#0F172A" />
          </LinearGradient>
        </Defs>

        {tier.tier_index >= 2 && (
          <>
            <Path d="M14 20 L3 14 L8 27 L4 35 L16 39 Z" fill={`url(#w_${uid})`} opacity="0.92" />
            <Path d="M50 20 L61 14 L56 27 L60 35 L48 39 Z" fill={`url(#w_${uid})`} opacity="0.92" />
          </>
        )}

        {tier.tier_index >= 4 && (
          <>
            <Path d="M17 16 L8 7 L19 11 L24 17 Z" fill={tier.secondary_color} />
            <Path d="M47 16 L56 7 L45 11 L40 17 Z" fill={tier.secondary_color} />
          </>
        )}

        {tier.tier_index >= 8 && (
          <Path
            d="M22 14 L26 4 L32 10 L38 4 L42 14 Z"
            fill={tier.secondary_color}
            stroke={tier.primary_color}
            strokeWidth="1.2"
          />
        )}

        <Path
          d="M32 9 L49 16 L46 39 L32 56 L18 39 L15 16 Z"
          fill={`url(#c_${uid})`}
          stroke={tier.secondary_color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        <Path
          d="M32 14 L44 19 L42 36 L32 49 L22 36 L20 19 Z"
          fill="rgba(15,23,42,0.45)"
          stroke={tier.secondary_color}
          strokeOpacity="0.6"
          strokeWidth="1.1"
        />

        <Polygon
          points="32,19 39,29 32,42 25,29"
          fill={tier.secondary_color}
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1"
        />
        <Polygon points="32,22 36,29 32,37 28,29" fill="#FFFFFF" fillOpacity="0.45" />
      </Svg>

      {showLabel ? (
        <View
          style={[
            styles.pill,
            {
              borderColor: tier.secondary_color,
              backgroundColor: `${tier.primary_color}26`,
            },
          ]}
        >
          <Text
            style={[
              styles.pillText,
              {
                color: tier.secondary_color,
                fontSize: size === 'sm' ? 10.5 : size === 'lg' || size === 'xl' ? 12.5 : 11.5,
              },
            ]}
            numberOfLines={1}
          >
            {tier.tier_vi}
            {tier.division_label ? ` ${tier.division_label}` : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pillText: {
    fontWeight: '800',
  },
});
