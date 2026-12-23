import type { ThemeColors } from '@/theme/colors';
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  Pressable,
  TextInput,
} from "react-native";
import { router } from "expo-router";

import { Screen } from "@/components/ui/Screen";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useTeam } from "@/context/TeamContext";
import { useTheme, useThemedStyles } from '@/context/ThemeContext';
import { createTeam } from "@/api/teams";
import { errorMessage } from "@/lib/errors";

export default function TeamsScreen() {
  const { teams, currentTeamId, selectTeam, refresh } = useTeam();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [newTeamName, setNewTeamName] = useState("");
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");

  const filteredTeams = useMemo(() => {
    return teams.filter((team) =>
      team.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
  }, [teams, search]);

  const onCreateTeam = async () => {
    if (!newTeamName.trim()) {
      Alert.alert("Внимание", "Введите название проекта");
      return;
    }

    setCreating(true);

    try {
      const newTeam = await createTeam({
        name: newTeamName.trim(),
      });

      setNewTeamName("");
      await refresh();
      selectTeam(newTeam.id);
      setShowCreateForm(false);

      Alert.alert("Успех", "Проект создан");
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  const openProject = (teamId: string) => {
    selectTeam(teamId);
    router.push("/(main)/tasks");
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}> </Text>

        <Pressable
          onPress={() => {
            setShowSearch(!showSearch);
            setSearch("");
          }}
          style={styles.searchButton}
        >
          <Text style={styles.searchIcon}>⌕</Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {showSearch && (
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.inputBorder,
              },
            ]}
          >
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Поиск проектов..."
              placeholderTextColor={colors.placeholder}
              style={[styles.searchInput, { color: colors.text }]}
              autoFocus
            />
            <Pressable onPress={() => setSearch("")}>
              <Text style={{ color: colors.textMuted, fontSize: 20 }}>×</Text>
            </Pressable>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            { opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => setShowCreateForm(!showCreateForm)}
        >
          <Text style={styles.addButtonText}>
            {showCreateForm ? "−  Закрыть форму" : "+  Добавить новый проект"}
          </Text>
        </Pressable>

        {showCreateForm && (
          <View
            style={[
              styles.createCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Новый проект
            </Text>

            <Input
              placeholder="Название проекта"
              value={newTeamName}
              onChangeText={setNewTeamName}
            />

            <Button
              title={creating ? "Создаём..." : "Создать проект"}
              onPress={onCreateTeam}
              loading={creating}
            />
          </View>
        )}

        <View style={styles.projectsGrid}>
          {filteredTeams.map((team) => {
            const isActive = currentTeamId === team.id;

            return (
              <Pressable
                key={team.id}
                onPress={() => openProject(team.id)}
                style={({ pressed }) => [
                  styles.projectCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isActive ? colors.primary : colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={colors.projectGradient}
                  locations={[0.1, 0.325, 0.55, 0.775, 1]}
                  start={{ x: 0, y: 0.75 }}
                  end={{ x: 1, y: 0 }}
                  style={[StyleSheet.absoluteFillObject, { borderRadius: 12 }]}
                  pointerEvents="none"
                />

                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.projectCircle,
                      { backgroundColor: colors.projectLabel },
                    ]}
                  >
                    <Text style={styles.projectLetter}>
                      {team.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  {isActive && <View style={styles.activeDot} />}
                </View>

                <View style={styles.cardBottom}>
                  <Text
                    style={[styles.projectName, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {team.name}
                  </Text>

                  <View style={styles.projectBadge}>
                    <Text style={styles.projectBadgeText}>{team.name}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        {filteredTeams.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📁</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Проекты не найдены
            </Text>
            <Text style={[styles.emptyDescription, { color: colors.textMuted }]}>
              Создайте новый проект или измените поисковый запрос.
            </Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  topBar: {
    height: 54,
    backgroundColor: colors.header,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
  },

  topBarTitle: {
    color: colors.headerText,
    fontSize: 18,
    fontWeight: "700",
  },

  searchButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  searchIcon: {
    color: colors.headerText,
    fontSize: 32,
  },

  container: {
    paddingTop: 16,
    paddingBottom: 30,
  },

  addButton: {
    backgroundColor: colors.buttonPrimary,
    marginHorizontal: 16,
    marginBottom: 66,
    minHeight: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },

  addButtonText: {
    color: colors.buttonText,
    fontSize: 17,
    fontWeight: "700",
  },

  searchBox: {
    height: 46,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
  },

  createCard: {
    marginHorizontal: 16,
    marginTop: -48,
    marginBottom: 24,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },

  projectsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    rowGap: 22,
  },

  projectCard: {
    width: "47%",
    height: 126,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: "space-between",
    elevation: 5,
    shadowColor: colors.shadow,
    shadowOpacity: 0.23,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 4 },
  },

  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  projectCircle: {
    width: 25,
    height: 25,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  projectLetter: {
    color: colors.projectLabelText,
    fontWeight: "800",
    fontSize: 13,
  },

  activeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.success,
  },

  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },

  projectName: {
    flex: 1,
    fontSize: 17,
    fontWeight: "800",
  },

  projectBadge: {
    backgroundColor: colors.projectLabel,
    borderRadius: 18,
    paddingHorizontal: 9,
    paddingVertical: 5,
    maxWidth: "55%",
  },

  projectBadgeText: {
    color: colors.projectLabelText,
    fontSize: 10,
    fontWeight: "600",
  },

  emptyCard: {
    alignItems: "center",
    padding: 28,
  },

  emptyIcon: {
    fontSize: 38,
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 7,
  },

  emptyDescription: {
    fontSize: 13,
    textAlign: "center",
  },
});
