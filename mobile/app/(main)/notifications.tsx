import type { ThemeColors } from '@/theme/colors';
import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { Screen } from "@/components/ui/Screen";
import { Button } from "@/components/ui/Button";
import { useTheme, useThemedStyles } from '@/context/ThemeContext';
import { useTeam } from "@/context/TeamContext";

import { getMyNotifications, getUpcomingTasks } from "@/api/tasks";
import { formatDeadline } from "@/lib/format";
import { errorMessage } from "@/lib/errors";

import type { NotificationOut } from "@/types/notifications";
import type { TaskOut } from "@/types/task";

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { currentTeamId } = useTeam();

  const [notifs, setNotifs] = useState<NotificationOut[]>([]);
  const [upcoming, setUpcoming] = useState<TaskOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;

    setLoading(true);
    setError(null);

    try {
      const [notifications, tasks] = await Promise.all([
        getMyNotifications(),
        currentTeamId ? getUpcomingTasks(currentTeamId) : Promise.resolve([]),
      ]);

      if (id !== requestId.current) return;

      setNotifs(notifications || []);
      setUpcoming(tasks || []);
    } catch (e) {
      if (id === requestId.current) {
        setError(errorMessage(e));
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
    }
  }, [currentTeamId]);

  useFocusEffect(
    useCallback(() => {
      load();

      return () => {
        requestId.current++;
      };
    }, [load]),
  );

  const renderItem = ({ item }: { item: NotificationOut }) => (
    <View style={[styles.card, { backgroundColor: colors.notificationCard }]}>
      <Text style={styles.notificationTitle}>{item.message}</Text>

      <View style={styles.dateRow}>
        <Ionicons name="notifications-outline" size={15} color={colors.notificationText} />

        <Text style={styles.dateText}>
          {new Date(item.created_at).toLocaleString("ru-RU")}
        </Text>
      </View>
    </View>
  );

  return (
    <Screen style={{ backgroundColor: colors.bg }}>
      {/* Верхняя панель */}
      <View style={[styles.header, { backgroundColor: colors.header }]}>
        <Pressable
          style={styles.backButton}
          accessibilityLabel="На главный экран"
          onPress={() => router.navigate("/(main)/teams")}
        >
          <Ionicons name="arrow-back" size={26} color={colors.headerText} />
        </Pressable>

        <Text style={styles.headerTitle}>Уведомления</Text>
      </View>

      <FlatList
        data={notifs}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={load}
            tintColor={colors.link}
          />
        }
        ListHeaderComponent={
          <View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Дедлайны задач
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <Text style={{ color: colors.danger }}>{error}</Text>

                <Button title="Повторить" onPress={load} />
              </View>
            )}

            {loading && upcoming.length === 0 && (
              <ActivityIndicator
                color={colors.link}
                size="large"
                style={{ marginVertical: 30 }}
              />
            )}

            {/* Карточки дедлайнов */}
            {upcoming.map((task) => (
              <Pressable
                key={task.id}
                onPress={() => router.push(`/(main)/tasks/${task.id}`)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: colors.notificationCard,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={styles.taskTitle} numberOfLines={2}>
                  {task.title}
                </Text>

                <View style={styles.dateRow}>
                  <Ionicons name="time-outline" size={15} color={colors.notificationText} />

                  <Text style={styles.dateText}>
                    {formatDeadline(task.deadline)}
                  </Text>
                </View>
              </Pressable>
            ))}

            {!loading && !error && upcoming.length === 0 && (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="calendar-outline"
                  size={44}
                  color={colors.textMuted}
                />

                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Нет ближайших дедлайнов
                </Text>
              </View>
            )}

            {notifs.length > 0 && (
              <Text
                style={[
                  styles.sectionTitle,
                  styles.systemTitle,
                  { color: colors.text },
                ]}
              >
                Системные уведомления
              </Text>
            )}
          </View>
        }
      />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    height: 55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },

  backButton: {
    width: 40,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    color: colors.headerText,
    fontSize: 26,
    fontWeight: "400",
    textAlign: "right",
    marginRight: 4,
  },

  container: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 32,
  },

  sectionTitle: {
    fontSize: 25,
    fontWeight: "700",
    marginBottom: 23,
  },

  systemTitle: {
    marginTop: 20,
    marginBottom: 15,
    fontSize: 20,
  },

  card: {
    minHeight: 60,
    borderRadius: 10,
    marginBottom: 11,
    paddingHorizontal: 17,
    paddingVertical: 10,
    justifyContent: "center",
    gap: 4,
  },

  taskTitle: {
    color: colors.notificationText,
    fontSize: 19,
    fontWeight: "700",
  },

  notificationTitle: {
    color: colors.notificationText,
    fontSize: 16,
    fontWeight: "600",
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  dateText: {
    color: colors.notificationText,
    fontSize: 11,
    fontWeight: "600",
  },

  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 35,
  },

  emptyText: {
    fontSize: 15,
    textAlign: "center",
  },

  errorBox: {
    gap: 10,
    marginBottom: 16,
  },
});
