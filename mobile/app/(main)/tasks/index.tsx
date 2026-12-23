import type { ThemeColors } from '@/theme/colors';
import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { Screen } from "@/components/ui/Screen";
import { Spinner } from "@/components/ui/Spinner";
import { TaskCard } from "@/components/tasks/TaskCard";
import { Button } from "@/components/ui/Button";

import { useTeam } from "@/context/TeamContext";
import { useTasks } from "@/hooks/useTasks";
import { useTheme, useThemedStyles } from '@/context/ThemeContext';

import { updateTask, approveTask, exportTasks } from "@/api/tasks";
import { errorMessage } from "@/lib/errors";
import type { TaskStatus } from "@/types/task";

const FILTERS: { title: string; status: TaskStatus | null }[] = [
  { title: "Все", status: null },
  { title: "К выполнению", status: "todo" },
  { title: "В работе", status: "in_progress" },
  { title: "Готово", status: "done" },
  { title: "Заблокировано", status: "blocked" },
];

export default function TasksScreen() {
  const { currentTeamId, currentTeam } = useTeam();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { tasks, isLoading, error, refresh } = useTasks(currentTeamId);

  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [activeFilter, setActiveFilter] = useState<TaskStatus | null>(null);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesStatus =
        activeFilter === null || task.status === activeFilter;

      const matchesSearch =
        task.title.toLowerCase().includes(query) ||
        (task.description || "").toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [tasks, activeFilter, search]);

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      await updateTask(taskId, { status });
      await refresh();
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    }
  };

  const handleApprove = async (taskId: string) => {
    try {
      await approveTask(taskId);
      await refresh();
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    }
  };

  const onExport = async () => {
    if (!currentTeamId) return;

    try {
      const blob = await exportTasks(currentTeamId);

      if (Platform.OS === "web") {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");

        a.href = url;
        a.download = `tasks_${currentTeamId}.csv`;
        a.click();

        window.URL.revokeObjectURL(url);
      } else {
        Alert.alert("Экспорт", "На телефоне экспорт пока в разработке.");
      }
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    }
  };

  if (!currentTeamId) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Text style={{ color: colors.text, fontSize: 20 }}>
            Сначала выберите проект
          </Text>

          <Button
            title="Перейти к проектам"
            onPress={() => router.navigate("/(main)/teams")}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen style={{ backgroundColor: colors.bg }}>
      <View style={[styles.header, { backgroundColor: colors.header }]}>
        <Pressable
          onPress={() => router.navigate("/(main)/teams")}
          style={styles.iconButton}
          accessibilityLabel="К проектам"
        >
          <Ionicons name="arrow-back" size={25} color={colors.headerText} />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {currentTeam?.name || "Задачи"}
        </Text>

        <Pressable
          accessibilityLabel="Поиск задач"
          style={styles.iconButton}
          onPress={() => {
            setShowSearch(!showSearch);
            setSearch("");
          }}
        >
          <Ionicons name="search-outline" size={24} color={colors.headerText} />
        </Pressable>

        <Pressable
          accessibilityLabel="Экспорт задач"
          onPress={onExport}
          style={styles.iconButton}
        >
          <Ionicons name="download-outline" size={24} color={colors.headerText} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} />
        }
      >
        {showSearch && (
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Поиск задач..."
            placeholderTextColor={colors.placeholder}
            style={[
              styles.searchInput,
              {
                color: colors.text,
                backgroundColor: colors.inputBackground,
              },
            ]}
            autoFocus
          />
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((filter) => {
            const selected = activeFilter === filter.status;

            const count =
              filter.status === null
                ? tasks.length
                : tasks.filter((t) => t.status === filter.status).length;

            return (
              <Pressable
                key={filter.status || "all"}
                onPress={() => setActiveFilter(filter.status)}
                style={[
                  styles.filter,
                  {
                    backgroundColor: selected ? colors.buttonPrimary : colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: selected ? colors.buttonText : colors.text },
                  ]}
                >
                  {filter.title} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.title, { color: colors.text }]}>Список задач</Text>

        {error && (
          <View style={{ gap: 8, marginBottom: 16 }}>
            <Text style={{ color: colors.danger }}>{error}</Text>
            <Button title="Повторить" onPress={refresh} />
          </View>
        )}

        {isLoading && tasks.length === 0 ? (
          <Spinner />
        ) : filteredTasks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="clipboard-outline" size={42} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted }}>Задачи не найдены</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredTasks.map((task) => (
              <View key={task.id} style={styles.gridItem}>
                <TaskCard
                  task={task}
                  onPress={() => router.push(`/(main)/tasks/${task.id}`)}
                  onChangeStatus={handleStatusChange}
                  onApprove={handleApprove}
                />
              </View>
            ))}
          </View>
        )}

        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/(main)/tasks/create")}
        >
          <Ionicons name="add" size={23} color={colors.buttonText} />

          <Text style={styles.addButtonText}>Добавить новую карточку</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  headerTitle: {
    flex: 1,
    color: colors.headerText,
    fontSize: 20,
    fontWeight: "700",
  },
  iconButton: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    padding: 16,
    paddingBottom: 30,
  },
  searchInput: {
    minHeight: 46,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    fontSize: 15,
  },
  filters: {
    gap: 8,
    paddingBottom: 20,
  },
  filter: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
    marginBottom: 18,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 16,
  },
  gridItem: {
    width: "48%",
  },
  addButton: {
    minHeight: 48,
    backgroundColor: colors.buttonPrimary,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 24,
    paddingHorizontal: 10,
  },
  addButtonText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "700",
  },
  empty: {
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
});
