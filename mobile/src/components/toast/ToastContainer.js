import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastContext } from '../../context/ToastContext';
import ToastItem from './ToastItem';

export default function ToastContainer({ onPressAction }) {
  const { toasts, removeToast } = useToastContext();
  const insets = useSafeAreaInsets();

  if (!toasts || toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: Math.max(insets.top + 8, 16),
        },
      ]}
    >
      {toasts.map((t) => (
        <ToastItem
          key={t.id}
          toast={t}
          onDismiss={removeToast}
          onPressAction={(item) => {
            removeToast(item.id);
            onPressAction?.(item);
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 9999,
    gap: 8,
  },
});
