
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

function TabIcon({
  symbol,
  color,
}: {
  symbol: string;
  color: string;
}) {
  return (
    <Text style={{ fontSize: 21, color }}>
      {symbol}
    </Text>
  );
}

export default function MainLayout() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const backgroundColor = isDark ? '#111827' : '#ffffff';
  const borderColor = isDark ? '#374151' : '#e5e7eb';
  const textColor = isDark ? '#f9fafb' : '#111827';

  return (
    <Tabs
      screenOptions={{
        headerShown: true,

        headerStyle: {
          backgroundColor,
        },
        headerTintColor: textColor,

        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: isDark ? '#9ca3af' : '#9ca3af',

        tabBarStyle: {
          backgroundColor,
          borderTopColor: borderColor,
          borderTopWidth: 1,
          height: 66,
          paddingTop: 7,
          paddingBottom: 7,
        },

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Задачи',
          headerShown: false,
          tabBarLabel: 'Задачи',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="▤" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="teams"
        options={{
          title: 'Команды',
          tabBarLabel: 'Команды',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="♧" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Уведомления',
          tabBarLabel: 'Уведомления',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="♧" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="roles"
        options={{
          title: 'Управление',
          tabBarLabel: 'Управление',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="⚙" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Профиль',
          tabBarLabel: 'Профиль',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="●" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
