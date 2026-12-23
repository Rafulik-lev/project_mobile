import { useTheme } from '@/context/ThemeContext';
import { Stack } from "expo-router";

export default function TasksLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: true, headerStyle: { backgroundColor: colors.header }, headerTintColor: colors.headerText }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />

      <Stack.Screen name="create" options={{ title: "Новая задача" }} />

      <Stack.Screen name="[id]" options={{ title: "Задача" }} />
    </Stack>
  );
}
