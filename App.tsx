import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './auth/AuthProvider';
import { PreferencesProvider, usePreferences } from './settings/PreferencesProvider';
import { colors } from './theme/tokens';
import AuthScreen from './pages/AuthScreen';
import ChatScreen from './pages/ChatScreen';
import MusicScreen from './pages/MusicScreen';
import HomeScreen from './pages/HomeScreen';
import VideosScreen from './pages/VideosScreen';
import SettingsScreen from './pages/SettingsScreen';

const Tab = createBottomTabNavigator();

const LayLayTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    border: colors.border,
    text: colors.text,
    primary: colors.accent,
  },
};

function TabIcon({
  emoji,
  focused,
}: {
  emoji: string;
  focused: boolean;
}) {
  return (
    <View style={styles.iconContainer}>
      <Text style={[styles.icon, focused && styles.iconActive]}>{emoji}</Text>
    </View>
  );
}

function AppNavigator() {
  const { user, guest, loading } = useAuth();
  const { preferences, ready } = usePreferences();

  if (loading || ((user || guest) && !ready)) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!user && !guest) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer theme={LayLayTheme}>
      <Tab.Navigator
        key={user?.uid || 'guest'}
        initialRouteName={preferences.startTab}
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            minHeight: 62,
            paddingTop: 5,
            paddingBottom: 5,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.dim,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Chat"
          component={ChatScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="💬" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Música"
          component={MusicScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="🎵" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Casa"
          component={HomeScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Vídeos"
          component={VideosScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="🎬" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Config"
          component={SettingsScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <PreferencesProvider>
          <AppNavigator />
        </PreferencesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 20,
    opacity: 0.5,
  },
  iconActive: {
    opacity: 1,
  },
});
