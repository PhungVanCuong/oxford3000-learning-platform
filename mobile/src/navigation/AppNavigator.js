import React, { useState } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import AppHeader from '../components/AppHeader';
import ServerConfigModal from '../components/ServerConfigModal';
import MobileMenuDrawer, { ROUTE_TO_MOBILE_SCREEN } from '../components/MobileMenuDrawer';
import ToastContainer from '../components/toast/ToastContainer';
import AiAssistantModal from '../components/AiAssistantModal';
import QuickLookupPopup from '../components/QuickLookupPopup';
import LoginRequiredModal from '../components/LoginRequiredModal';
import { useTheme } from '../context/ThemeContext';
import { useReview } from '../context/ReviewContext';

// Screens - Auth
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

// Screens - User (Full 23 Web User Screens)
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

// Screens - Admin (Full 11 Web Admin Screens)
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminCurriculumScreen from '../screens/admin/AdminCurriculumScreen';
import AdminUsersRolesScreen from '../screens/admin/AdminUsersRolesScreen';
import AdminRolesPermissionsScreen from '../screens/admin/AdminRolesPermissionsScreen';
import AdminVocabulariesScreen from '../screens/admin/AdminVocabulariesScreen';
import AdminCefrScreen from '../screens/admin/AdminCefrScreen';
import AdminGrammarsScreen from '../screens/admin/AdminGrammarsScreen';
import AdminPhrasalVerbsScreen from '../screens/admin/AdminPhrasalVerbsScreen';
import AdminArenaScreen from '../screens/admin/AdminArenaScreen';
import AdminMediaPracticeScreen from '../screens/admin/AdminMediaPracticeScreen';
import AdminSystemSettingsScreen from '../screens/admin/AdminSystemSettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function EmptyMenuTab() {
  return null;
}

function MainTabs({ navigation }) {
  const { colors } = useTheme();
  const { dueItems } = useReview();
  const insets = useSafeAreaInsets();
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navigateFromUrl = (url) => {
    if (!url) return;
    const clean = String(url).split('?')[0];
    const matched = ROUTE_TO_MOBILE_SCREEN[clean];
    if (matched) {
      navigation.navigate(matched);
      return;
    }
    if (clean.includes('/history')) navigation.navigate('HistoryStudy');
    else if (clean.includes('/arena')) navigation.navigate('Arena');
    else if (clean.includes('/vocabulary-notebook')) navigation.navigate('VocabularyNotebook');
    else if (clean.includes('/curriculum')) navigation.navigate('CurriculumRoadmap');
    else if (clean.includes('/admin')) navigation.navigate('AdminDashboard');
    else if (clean.includes('/stats') || clean.includes('/activity')) navigation.navigate('ActivityStats');
  };

  return (
    <>
      <AppHeader
        onOpenProfile={() => navigation.navigate('Profile')}
        onOpenLogin={() => navigation.navigate('Login')}
        onOpenHistory={() => navigation.navigate('HistoryStudy')}
        onOpenServerConfig={() => setServerModalOpen(true)}
        onOpenAdmin={() => navigation.navigate('AdminDashboard')}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenNotificationAction={navigateFromUrl}
      />

      {/* Thanh Bottom Nav khớp 1-1 với Web Mobile UserLayout.vue: Trang chủ | Lộ trình | Ôn tập | Đấu trường | Menu */}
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
              ReviewTab: focused ? 'time' : 'time-outline',
              ArenaTab: focused ? 'trophy' : 'trophy-outline',
              MenuTab: 'grid',
            };
            return <Ionicons name={iconMap[route.name] || 'apps'} size={21} color={color} />;
          },
        })}
      >
        <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Trang chủ' }} />
        <Tab.Screen name="CurriculumTab" component={CurriculumRoadmapScreen} options={{ tabBarLabel: 'Lộ trình' }} />
        <Tab.Screen
          name="ReviewTab"
          component={ReviewSpacedRepetitionScreen}
          options={{
            tabBarLabel: 'Ôn tập',
            tabBarBadge: dueItems?.length > 0 ? (dueItems.length > 99 ? '99+' : dueItems.length) : undefined,
          }}
        />
        <Tab.Screen name="ArenaTab" component={ArenaScreen} options={{ tabBarLabel: 'Đấu trường' }} />
        <Tab.Screen
          name="MenuTab"
          component={EmptyMenuTab}
          options={{ tabBarLabel: 'Menu' }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setMenuOpen(true);
            },
          }}
        />
      </Tab.Navigator>

      <MobileMenuDrawer
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={(screenName, params) => navigation.navigate(screenName, params)}
        onOpenServerConfig={() => setServerModalOpen(true)}
      />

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

        {/* Learning & Modules (Full 23 Web User Screens) */}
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

        {/* Full 11 Admin Management Screens (1-1 Parity with Web Admin) */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="AdminCurriculum" component={AdminCurriculumScreen} />
        <Stack.Screen name="AdminUsersRoles" component={AdminUsersRolesScreen} />
        <Stack.Screen name="AdminRolesPermissions" component={AdminRolesPermissionsScreen} />
        <Stack.Screen name="AdminVocabularies" component={AdminVocabulariesScreen} />
        <Stack.Screen name="AdminCefr" component={AdminCefrScreen} />
        <Stack.Screen name="AdminGrammars" component={AdminGrammarsScreen} />
        <Stack.Screen name="AdminPhrasalVerbs" component={AdminPhrasalVerbsScreen} />
        <Stack.Screen name="AdminArena" component={AdminArenaScreen} />
        <Stack.Screen name="AdminMediaPractice" component={AdminMediaPracticeScreen} />
        <Stack.Screen name="AdminSystemSettings" component={AdminSystemSettingsScreen} />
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
