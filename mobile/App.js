import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import ErrorBoundary from './src/components/ErrorBoundary';
import { initApiBaseUrl } from './src/config/api';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { ToastProvider } from './src/context/ToastContext';
import { AuthProvider } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { AudioProvider } from './src/context/AudioContext';
import { HistoryProvider } from './src/context/HistoryContext';
import { LearningProvider } from './src/context/LearningContext';
import { DailyStudyProvider } from './src/context/DailyStudyContext';
import { QuizProvider } from './src/context/QuizContext';
import { ReviewProvider } from './src/context/ReviewContext';
import AppNavigator from './src/navigation/AppNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

function OxVocabShell() {
  const { isDark, colors } = useTheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await initApiBaseUrl();
      setReady(true);
      await SplashScreen.hideAsync().catch(() => {});
    })();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgMain, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} translucent={false} backgroundColor={colors.bgHeader} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <NotificationProvider>
                  <AudioProvider>
                    <HistoryProvider>
                      <LearningProvider>
                        <DailyStudyProvider>
                          <QuizProvider>
                            <ReviewProvider>
                              <OxVocabShell />
                            </ReviewProvider>
                          </QuizProvider>
                        </DailyStudyProvider>
                      </LearningProvider>
                    </HistoryProvider>
                  </AudioProvider>
                </NotificationProvider>
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
