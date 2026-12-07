import React, { useState } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import AppHeader from '../components/AppHeader';
import ServerConfigModal from '../components/ServerConfigModal';
import ToastContainer from '../components/toast/ToastContainer';
import AiAssistantModal from '../components/AiAssistantModal';
import QuickLookupPopup from '../components/QuickLookupPopup';
import LoginRequiredModal from '../components/LoginRequiredModal';
import { useTheme } from '../context/ThemeContext';

// Screens - Auth
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

// Screens - User
import HomeScreen from '../screens/user/HomeScreen';
import CurriculumRoadmapScreen from '../screens/user/CurriculumRoadmapScreen';
import CurriculumStageDetailScreen from '../screens/user/CurriculumStageDetailScreen';
import DailyStudyScreen from '../screens/user/DailyStudyScreen';
import TopicRoadmapScreen from '../screens/user/TopicRoadmapScreen';
import TopicDetailScreen from '../screens/user/TopicDetailScreen';
import CefrVocabularyScreen from '../screens/user/CefrVocabularyScreen';
import GrammarScreen from '../screens/user/GrammarScreen';
import GrammarDetailScreen from '../screens/user/GrammarDetailScreen';
import PhrasalVerbsScreen from '../screens/user/PhrasalVerbsScreen';
import DictationScreen from '../screens/user/DictationScreen';
import WritingPracticeScreen from '../screens/user/WritingPracticeScreen';
import DictionaryScreen from '../screens/user/DictionaryScreen';
import VocabularyNotebookScreen from '../screens/user/VocabularyNotebookScreen';
import ReviewSpacedRepetitionScreen from '../screens/user/ReviewSpacedRepetitionScreen';
import IpaScreen from '../screens/user/IpaScreen';
import TipsScreen from '../screens/user/TipsScreen';
import ArenaScreen from '../screens/user/ArenaScreen';
import ArenaRoomScreen from '../screens/user/ArenaRoomScreen';
import HistoryStudyScreen from '../screens/user/HistoryStudyScreen';
import ActivityStatsScreen from '../screens/user/ActivityStatsScreen';
import KnowledgeTreeScreen from '../screens/user/KnowledgeTreeScreen';
import ProfileScreen from '../screens/user/ProfileScreen';

// Screens - Admin
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [serverModalOpen, setServerModalOpen] = useState(false);

  return (
    <>
      <AppHeader
        onOpenProfile={() => navigation.navigate('ProfileTab')}
        onOpenLogin={() => navigation.navigate('Login')}
        onOpenHistory={() => navigation.navigate('HistoryStudy')}
        onOpenServerConfig={() => setServerModalOpen(true)}
        onOpenNotificationAction={(url) => {
          if (!url) return;
          if (url.includes('/history')) navigation.navigate('HistoryStudy');
          else if (url.includes('/arena')) navigation.navigate('ArenaTab');
          else if (url.includes('/vocabulary-notebook')) navigation.navigate('VocabularyNotebook');
          else if (url.includes('/curriculum')) navigation.navigate('CurriculumTab');
          else if (url.includes('/activity-stats')) navigation.navigate('ActivityStats');
        }}
      />

      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.tabActive,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarStyle: {
            backgroundColor: colors.tabBarBg,
            borderTopColor: colors.tabBarBorder,
            height: 58 + Math.max(insets.bottom, 6),
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
          tabBarIcon: ({ focused, color }) => {
            const iconMap = {
              HomeTab: focused ? 'home' : 'home-outline',
              CurriculumTab: focused ? 'map' : 'map-outline',
              CefrTab: focused ? 'layers' : 'layers-outline',
              ArenaTab: focused ? 'trophy' : 'trophy-outline',
              ProfileTab: focused ? 'person' : 'person-outline',
            };
            return <Ionicons name={iconMap[route.name] || 'apps'} size={21} color={color} />;
          },
        })}
      >
        <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Trang chủ' }} />
        <Tab.Screen name="CurriculumTab" component={CurriculumRoadmapScreen} options={{ tabBarLabel: 'Lộ trình' }} />
        <Tab.Screen name="CefrTab" component={CefrVocabularyScreen} options={{ tabBarLabel: 'Thẻ 3D' }} />
        <Tab.Screen name="ArenaTab" component={ArenaScreen} options={{ tabBarLabel: 'Đấu trường' }} />
        <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ tabBarLabel: 'Hồ sơ' }} />
      </Tab.Navigator>

      <ServerConfigModal visible={serverModalOpen} onClose={() => setServerModalOpen(false)} />
    </>
  );
}

export default function AppNavigator() {
  const { colors, isDark } = useTheme();
  const navRef = React.useRef(null);
  const [currentRouteName, setCurrentRouteName] = useState('HomeTab');

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.accent,
      background: colors.bgMain,
      card: colors.bgCard,
      text: colors.textPrimary,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer
      ref={navRef}
      theme={navTheme}
      onStateChange={() => {
        const route = navRef.current?.getCurrentRoute();
        if (route?.name) setCurrentRouteName(route.name);
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />

        {/* Auth */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />

        {/* Learning & Modules */}
        <Stack.Screen name="CurriculumRoadmap" component={CurriculumRoadmapScreen} />
        <Stack.Screen name="CurriculumStageDetail" component={CurriculumStageDetailScreen} />
        <Stack.Screen name="DailyStudy" component={DailyStudyScreen} />
        <Stack.Screen name="TopicRoadmap" component={TopicRoadmapScreen} />
        <Stack.Screen name="TopicDetail" component={TopicDetailScreen} />
        <Stack.Screen name="CefrVocabulary" component={CefrVocabularyScreen} />
        <Stack.Screen name="Grammar" component={GrammarScreen} />
        <Stack.Screen name="GrammarDetail" component={GrammarDetailScreen} />
        <Stack.Screen name="PhrasalVerbs" component={PhrasalVerbsScreen} />
        <Stack.Screen name="Dictation" component={DictationScreen} />
        <Stack.Screen name="WritingPractice" component={WritingPracticeScreen} />
        <Stack.Screen name="Dictionary" component={DictionaryScreen} />
        <Stack.Screen name="VocabularyNotebook" component={VocabularyNotebookScreen} />
        <Stack.Screen name="ReviewSpacedRepetition" component={ReviewSpacedRepetitionScreen} />
        <Stack.Screen name="Ipa" component={IpaScreen} />
        <Stack.Screen name="Tips" component={TipsScreen} />
        <Stack.Screen name="Arena" component={ArenaScreen} />
        <Stack.Screen name="ArenaRoom" component={ArenaRoomScreen} />
        <Stack.Screen name="HistoryStudy" component={HistoryStudyScreen} />
        <Stack.Screen name="ActivityStats" component={ActivityStatsScreen} />
        <Stack.Screen name="KnowledgeTree" component={KnowledgeTreeScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />

        {/* Admin Quick Suite */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      </Stack.Navigator>

      {/* Lớp phủ toàn cục luôn đứng yên bất kể cuộn trang */}
      <ToastContainer
        onPressAction={(toast) => {
          const url = toast?.actionUrl || '';
          if (url.includes('/history')) navRef.current?.navigate('HistoryStudy');
          else if (url.includes('/arena')) navRef.current?.navigate('Arena');
        }}
      />
      <QuickLookupPopup />
      <LoginRequiredModal
        onNavigateLogin={() => navRef.current?.navigate('Login')}
        onNavigateRegister={() => navRef.current?.navigate('Register')}
      />
      <AiAssistantModal currentScreenName={currentRouteName} />
    </NavigationContainer>
  );
}
