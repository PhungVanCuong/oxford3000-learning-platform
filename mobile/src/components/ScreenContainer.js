import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

/**
 * SafeArea wrapper ensuring no screen or modal ever overlaps the Android/iOS status bar,
 * notch / Dynamic Island, or bottom multitasking gesture bar.
 */
export default function ScreenContainer({
  children,
  includeTop = true,
  includeBottom = true,
  style,
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const topPad = includeTop
    ? Math.max(insets.top, Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0)
    : 0;
  const bottomPad = includeBottom ? Math.max(insets.bottom, 6) : 0;

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.bgMain,
          paddingTop: topPad,
          paddingBottom: bottomPad,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
