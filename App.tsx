import React from 'react';

import {
  NavigationContainer,
  DarkTheme,
} from '@react-navigation/native';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import {
  Text,
  View,
  StyleSheet,
} from 'react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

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

    background: '#09090B',
    card: '#0D0D10',
    border: '#241417',
    text: '#FFFFFF',
    primary: '#D32F46',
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
      <Text
        style={[
          styles.icon,
          focused && styles.iconActive,
        ]}
      >
        {emoji}
      </Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={LayLayTheme}>
        <Tab.Navigator
          initialRouteName="Chat"
          screenOptions={{
            headerShown: false,

            tabBarStyle: {
              backgroundColor: '#0D0D10',

              borderTopColor: '#241417',
              borderTopWidth: 1,

              minHeight: 62,

              paddingTop: 5,
              paddingBottom: 5,
            },

            tabBarActiveTintColor: '#EF4057',
            tabBarInactiveTintColor: '#77777F',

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
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  emoji="💬"
                  focused={focused}
                />
              ),
            }}
          />

          <Tab.Screen
            name="Música"
            component={MusicScreen}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  emoji="🎵"
                  focused={focused}
                />
              ),
            }}
          />

          <Tab.Screen
            name="Casa"
            component={HomeScreen}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  emoji="🏠"
                  focused={focused}
                />
              ),
            }}
          />

          <Tab.Screen
            name="Vídeos"
            component={VideosScreen}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  emoji="🎬"
                  focused={focused}
                />
              ),
            }}
          />

          <Tab.Screen
            name="Config"
            component={SettingsScreen}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  emoji="⚙️"
                  focused={focused}
                />
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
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