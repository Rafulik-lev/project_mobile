import { Tabs, router } from 'expo-router';
import { Pressable, Text } from 'react-native';

export default function MainLayout() {
  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen 
        name="tasks" 
        options={{ 
          title: 'Задачи',
          headerShown: false, // Убираем стандартный заголовок, у нас есть свой
        }} 
      />
      <Tabs.Screen name="teams" options={{ title: 'Команды' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Уведомление' }} />
      <Tabs.Screen name="roles" options={{ title: 'Управление' }} />
      <Tabs.Screen name="profile" options={{ title: 'Профиль' }} />
    </Tabs>
  );
}