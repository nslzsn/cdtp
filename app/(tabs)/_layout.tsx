import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { View, type ColorValue } from 'react-native';

import { StatusBadge } from '@/components/StatusBadge';
import type { IconName } from '@/components/ui';
import { tr } from '@/i18n/tr';
import { colors, font, space } from '@/theme';

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return (
      <Ionicons
        name={name}
        color={typeof color === 'string' ? color : colors.textDim}
        size={size}
      />
    );
  };
}

function HeaderBadge() {
  return (
    <View style={{ marginRight: space.md }}>
      <StatusBadge size="sm" />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.lg, fontWeight: '800' },
        headerRight: HeaderBadge,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textDim,
        tabBarLabelStyle: { fontSize: font.xs, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr.tabs.connect, tabBarIcon: icon('wifi') }} />
      <Tabs.Screen
        name="calibrate"
        options={{ title: tr.tabs.calibrate, tabBarIcon: icon('scan') }}
      />
      <Tabs.Screen name="tasks" options={{ title: tr.tabs.tasks, tabBarIcon: icon('list') }} />
      <Tabs.Screen name="history" options={{ title: tr.tabs.history, tabBarIcon: icon('time') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: tr.tabs.settings, tabBarIcon: icon('settings') }}
      />
    </Tabs>
  );
}
