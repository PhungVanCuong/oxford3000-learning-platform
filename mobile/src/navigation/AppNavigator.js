import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import AppHeader from '../components/AppHeader';
import ServerConfigModal from '../components/ServerConfigModal';
import MobileMenuDrawer, { ROUTE_TO_MOBILE_SCREEN } from '../components/MobileMenuDrawer';
import ToastContainer from '../components/toast/ToastContainer';
import QuickLookupPopup from '../components/QuickLookupPopup';
import LoginRequiredModal from '../components/LoginRequiredModal';
import ScreenContainer from '../components/ScreenContainer';
import { useTheme } from '../context/ThemeContext';

// Screens - Auth
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

// Screens - User (Full 23 Web User Screens + Dedicated Center AI Chat Screen)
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
import AiChatScreen from '../screens/user/AiChatScreen';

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
const RootStack = createNativeStackNavigator();
const HomeStackNav = createNativeStackNavigator();
const LearningStackNav = createNativeStackNavigator();
const AiChatStackNav = createNativeStackNavigator();
const ArenaStackNav = createNativeStackNavigator();

const SHARED_USER_SCREENS = [
  ['Home', HomeScreen],
  ['CurriculumRoadmap', CurriculumRoadmapScreen],
  ['CurriculumStageDetail', CurriculumStageDetailScreen],
  ['DailyStudy', DailyStudyScreen],
  ['TopicRoadmap', TopicRoadmapScreen],
  ['TopicDetail', TopicDetailScreen],
  ['CefrVocabulary', CefrVocabularyScreen],
  ['Grammar', GrammarScreen],
  ['GrammarDetail', GrammarDetailScreen],
  ['PhrasalVerbs', PhrasalVerbsScreen],
  ['Dictation', DictationScreen],
  ['WritingPractice', WritingPracticeScreen],
  ['Dictionary', DictionaryScreen],
  ['VocabularyNotebook', VocabularyNotebookScreen],
  ['ReviewSpacedRepetition', ReviewSpacedRepetitionScreen],
  ['Ipa', IpaScreen],
  ['Tips', TipsScreen],
  ['Arena', ArenaScreen],
  ['ArenaRoom', ArenaRoomScreen],
  ['HistoryStudy', HistoryStudyScreen],
  ['ActivityStats', ActivityStatsScreen],
  ['KnowledgeTree', KnowledgeTreeScreen],
  ['Profile', ProfileScreen],
  ['AiChat', AiChatScreen],
];

function renderNestedStack(StackComp, initialName) {
  return function NestedUserStack() {
    return (
      <StackComp.Navigator
        initialRouteName={initialName}
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      >
        {SHARED_USER_SCREENS.map(([name, Comp]) => (
          <StackComp.Screen key={name} name={name} component={Comp} />
        ))}
      </StackComp.Navigator>
    );
  };
}

const HomeStackScreen = renderNestedStack(HomeStackNav, 'Home');
const LearningStackScreen = renderNestedStack(LearningStackNav, 'CurriculumRoadmap');
const AiChatStackScreen = renderNestedStack(AiChatStackNav, 'AiChat');
const ArenaStackScreen = renderNestedStack(ArenaStackNav, 'Arena');

function EmptyMenuTab() {
  return null;
}

function SafeAuthWrapper(ScreenComp) {
  return function WrappedAuth(props) {
    return (
      <ScreenContainer includeTop includeBottom>
        <ScreenComp {...props} />
      </ScreenContainer>
    );
  };
}

const SafeLoginScreen = SafeAuthWrapper(LoginScreen);
const SafeRegisterScreen = SafeAuthWrapper(RegisterScreen);
const SafeForgotPasswordScreen = SafeAuthWrapper(ForgotPasswordScreen);

function MainTabs({ navigation }) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const activeTabRef = useRef('HomeTab');

  // Navigate inside the currently active Tab's nested Stack so Bottom Tab Bar NEVER disappears!
  const navigateInsideTab = (screenName, params = undefined) => {
    if (!screenName) return;
    if (screenName.startsWith('Admin') || screenName === 'Login' || screenName === 'Register' || screenName === 'ForgotPassword') {
      navigation.navigate(screenName, params);
      return;
    }
    if (screenName === 'Home') {
      navigation.navigate('MainTabs', { screen: 'HomeTab', params: { screen: 'Home', params } });
      return;
    }
    if (screenName === 'CurriculumRoadmap') {
      navigation.navigate('MainTabs', { screen: 'LearningTab', params: { screen: 'CurriculumRoadmap', params } });
      return;
    }
    if (screenName === 'AiChat') {
      navigation.navigate('MainTabs', { screen: 'AiChatTab', params: { screen: 'AiChat', params } });
      return;
    }
    if (screenName === 'Arena') {
      navigation.navigate('MainTabs', { screen: 'ArenaTab', params: { screen: 'Arena', params } });
      return;
    }
    const targetTab = activeTabRef.current || 'HomeTab';
    navigation.navigate('MainTabs', {
      screen: targetTab,
      params: { screen: screenName, params },
    });
  };

  const navigateFromUrl = (url) => {
    if (!url) return;
    const clean = String(url).split('?')[0];
    const matched = ROUTE_TO_MOBILE_SCREEN[clean];
    if (matched) {
      navigateInsideTab(matched);
      return;
    }
    if (clean.includes('/history')) navigateInsideTab('HistoryStudy');
    else if (clean.includes('/arena')) navigateInsideTab('Arena');
    else if (clean.includes('/vocabulary-notebook')) navigateInsideTab('VocabularyNotebook');
    else if (clean.includes('/curriculum')) navigateInsideTab('CurriculumRoadmap');
    else if (clean.includes('/admin')) navigation.navigate('AdminDashboard');
    else if (clean.includes('/stats') || clean.includes('/activity')) navigateInsideTab('ActivityStats');
    else if (clean.includes('/profile')) navigateInsideTab('Profile');
  };

  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 6);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMain }}>
      <AppHeader
        onOpenProfile={() => navigateInsideTab('Profile')}
        onOpenLogin={() => navigation.navigate('Login')}
        onOpenHistory={() => navigateInsideTab('HistoryStudy')}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenNotificationAction={navigateFromUrl}
      />

      {/* 5 Fixed Bottom Tabs: Trang chủ | Lộ trình | AI Chat (Center Elevated) | Đấu trường | Menu */}
      <Tab.Navigator
        screenListeners={{
          state: (e) => {
            const idx = e?.data?.state?.index;
            const routes = e?.data?.state?.routes;
            if (typeof idx === 'number' && routes?.[idx]?.name && routes[idx].name !== 'MenuTab') {
              activeTabRef.current = routes[idx].name;
            }
          },
        }}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.tabActive,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            backgroundColor: colors.tabBarBg,
            borderTopColor: colors.tabBarBorder,
            borderTopWidth: 1,
            height: 60 + bottomPad,
            paddingBottom: bottomPad,
            paddingTop: 5,
          },
          tabBarLabelStyle: {
            fontSize: 10.5,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused, color }) => {
            if (route.name === 'AiChatTab') {
              return (
                <View style={[styles.aiTabOuter, { borderColor: colors.tabBarBg }]}>
                  <LinearGradient
                    colors={focused ? ['#10B981', '#F59E0B'] : isDark ? ['#0F766E', '#065F46'] : ['#059669', '#0D9488']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.aiTabCircle}
                  >
                    <Ionicons name="sparkles" size={21} color="#FFFFFF" />
                  </LinearGradient>
                </View>
              );
            }
            const iconMap = {
              HomeTab: focused ? 'home' : 'home-outline',
              LearningTab: focused ? 'map' : 'map-outline',
              ArenaTab: focused ? 'trophy' : 'trophy-outline',
              MenuTab: 'grid',
            };
            return <Ionicons name={iconMap[route.name] || 'apps'} size={20} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStackScreen}
          options={{ tabBarLabel: 'Trang chủ' }}
          listeners={({ navigation: tabNav }) => ({
            tabPress: () => {
              tabNav.navigate('HomeTab', { screen: 'Home' });
            },
          })}
        />
        <Tab.Screen
          name="LearningTab"
          component={LearningStackScreen}
          options={{ tabBarLabel: 'Lộ trình' }}
          listeners={({ navigation: tabNav }) => ({
            tabPress: () => {
              tabNav.navigate('LearningTab', { screen: 'CurriculumRoadmap' });
            },
          })}
        />
        <Tab.Screen
          name="AiChatTab"
          component={AiChatStackScreen}
          options={{
            tabBarLabel: 'AI Chat',
          }}
          listeners={({ navigation: tabNav }) => ({
            tabPress: () => {
              tabNav.navigate('AiChatTab', { screen: 'AiChat' });
            },
          })}
        />
        <Tab.Screen
          name="ArenaTab"
          component={ArenaStackScreen}
          options={{ tabBarLabel: 'Đấu trường' }}
          listeners={({ navigation: tabNav }) => ({
            tabPress: () => {
              tabNav.navigate('ArenaTab', { screen: 'Arena' });
            },
          })}
        />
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
        onNavigate={(screenName, params) => navigateInsideTab(screenName, params)}
        onOpenServerConfig={() => setServerModalOpen(true)}
      />

      <ServerConfigModal visible={serverModalOpen} onClose={() => setServerModalOpen(false)} />
    </View>
  );
}

export default function AppNavigator() {
  const { colors, isDark } = useTheme();
  const navRef = useRef(null);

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
    <NavigationContainer ref={navRef} theme={navTheme}>
      <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <RootStack.Screen name="MainTabs" component={MainTabs} />

        {/* Auth (SafeArea protected) */}
        <RootStack.Screen name="Login" component={SafeLoginScreen} />
        <RootStack.Screen name="Register" component={SafeRegisterScreen} />
        <RootStack.Screen name="ForgotPassword" component={SafeForgotPasswordScreen} />

        {/* Admin Suite (Full 11 Web Admin Screens — SafeArea via AdminShell) */}
        <RootStack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <RootStack.Screen name="AdminCurriculum" component={AdminCurriculumScreen} />
        <RootStack.Screen name="AdminUsersRoles" component={AdminUsersRolesScreen} />
        <RootStack.Screen name="AdminRolesPermissions" component={AdminRolesPermissionsScreen} />
        <RootStack.Screen name="AdminVocabularies" component={AdminVocabulariesScreen} />
        <RootStack.Screen name="AdminCefr" component={AdminCefrScreen} />
        <RootStack.Screen name="AdminGrammars" component={AdminGrammarsScreen} />
        <RootStack.Screen name="AdminPhrasalVerbs" component={AdminPhrasalVerbsScreen} />
        <RootStack.Screen name="AdminArena" component={AdminArenaScreen} />
        <RootStack.Screen name="AdminMediaPractice" component={AdminMediaPracticeScreen} />
        <RootStack.Screen name="AdminSystemSettings" component={AdminSystemSettingsScreen} />
      </RootStack.Navigator>

      {/* Global Overlays (NO Floating AI Bubble on Mobile — AI Chat lives cleanly in Center Bottom Tab!) */}
      <QuickLookupPopup />
      <LoginRequiredModal onPressLogin={() => navRef.current?.navigate('Login')} />
      <ToastContainer />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  aiTabOuter: {
    marginTop: -18,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  aiTabCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
