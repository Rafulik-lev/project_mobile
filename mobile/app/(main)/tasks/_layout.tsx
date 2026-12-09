import { Stack } from 'expo-router';

export default function TasksLayout() {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: 'Задачи' }} />
      <Stack.Screen name="create" options={{ title: 'Новая задача' }} />
      <Stack.Screen name="[id]" options={{ title: 'Задача' }} />
    </Stack>
  );
}