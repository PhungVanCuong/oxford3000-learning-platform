import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

/**
 * Wrapper chuẩn cho mọi màn hình có Thẻ 3D / Ô nhập liệu:
 * - Tự tránh bàn phím cả iOS (padding) lẫn Android (height + softwareKeyboardLayoutMode=resize)
 * - Tự cuộn vùng nội dung để ô nhập & Thẻ 3D luôn nổi phía trên mép bàn phím.
 */
const KeyboardSafeScrollView = forwardRef(function KeyboardSafeScrollView(
  { children, style, contentContainerStyle, keyboardVerticalOffset, refreshControl, ...rest },
  ref
) {
  const scrollRef = useRef(null);
  const [kbPad, setKbPad] = useState(0);

  useImperativeHandle(ref, () => ({
    scrollTo: (opts) => scrollRef.current?.scrollTo?.(opts),
    scrollToEnd: (opts) => scrollRef.current?.scrollToEnd?.(opts),
    scrollForTyping: () => {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd?.({ animated: true });
      }, 110);
    },
  }));

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvt, (e) => {
      const h = e?.endCoordinates?.height || 0;
      setKbPad(Platform.OS === 'android' ? Math.min(80, Math.round(h * 0.22)) : 16);
    });
    const s2 = Keyboard.addListener(hideEvt, () => setKbPad(0));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  return (
    <KeyboardAvoidingView
      style={[{ flex: 1 }, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardVerticalOffset ?? (Platform.OS === 'ios' ? 88 : 16)}
    >
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[contentContainerStyle, kbPad > 0 ? { paddingBottom: kbPad + 24 } : null]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        {...rest}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

export default KeyboardSafeScrollView;
