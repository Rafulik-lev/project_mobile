
import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  Pressable,
} from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useTeam } from '@/context/TeamContext';
import { useTheme } from '@/context/ThemeContext';
import { createTeam } from '@/api/teams';
import { errorMessage } from '@/lib/errors';

export default function TeamsScreen() {
  const { teams, currentTeamId, selectTeam, refresh } = useTeam();
  const { theme } = useTheme();

  const isDark = theme === 'dark';

  const [newTeamName, setNewTeamName] = useState('');
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const colors = {
    background: isDark ? '#111827' : '#F5F8FF',
    card: isDark ? '#1F2937' : '#E3F2FD',
    text: isDark ? '#F9FAFB' : '#1F2937',
    muted: isDark ? '#9CA3AF' : '#6B7280',
    primary: '#4338CA',
    secondary: '#64B5F6',
    border: isDark ? '#374151' : '#D7E8F8',
  };

  const onCreateTeam = async () => {
    if (!newTeamName.trim()) {
      Alert.alert('Внимание', 'Введите название проекта');
      return;
    }

    setCreating(true);

    try {
      const newTeam = await createTeam({
        name: newTeamName.trim(),
      });

      setNewTeamName('');
      await refresh();
      selectTeam(newTeam.id);
      setShowCreateForm(false);

      Alert.alert('Успех', 'Проект создан');
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Верхняя панель */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Мои проекты</Text>
          <Text style={styles.headerSubtitle}>
            Выберите проект для работы
          </Text>
        </View>

        {/* Кнопка добавления */}
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            { opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => setShowCreateForm(!showCreateForm)}
        >
          <Text style={styles.addButtonIcon}>
            {showCreateForm ? '−' : '+'}
          </Text>
          <Text style={styles.addButtonText}>
            {showCreateForm
              ? 'Закрыть форму'
              : 'Добавить новый проект'}
          </Text>
        </Pressable>

        {/* Форма создания */}
        {showCreateForm && (
          <View
            style={[
              styles.createCard,
              {
                backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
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
              title={creating ? 'Создаём...' : 'Создать проект'}
              onPress={onCreateTeam}
              loading={creating}
            />
          </View>
        )}

        {/* Список проектов */}
        <View style={styles.projectsHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Список проектов
          </Text>

          <Text style={[styles.projectCount, { color: colors.muted }]}>
            {teams.length}
          </Text>
        </View>

        {teams.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card },
            ]}
          >
            <Text style={styles.emptyIcon}>📁</Text>

            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Пока нет проектов
            </Text>

            <Text style={[styles.emptyDescription, { color: colors.muted }]}>
              Создайте свой первый проект, чтобы начать работу
            </Text>
          </View>
        ) : (
          <View style={styles.projectsGrid}>
            {teams.map((team) => {
              const isActive = currentTeamId === team.id;

              return (
                <Pressable
                  key={team.id}
                  onPress={() => selectTeam(team.id)}
                  style={({ pressed }) => [
                    styles.projectCard,
                    {
                      backgroundColor: isDark ? '#1F2937' : '#E3F2FD',
                      borderColor: isActive
                        ? colors.primary
                        : colors.border,
                      borderWidth: isActive ? 2 : 1,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={styles.projectCardTop}>
                    <View
                      style={[
                        styles.projectIcon,
                        { backgroundColor: colors.secondary },
                      ]}
                    >
                      <Text style={styles.projectIconText}>
                        {team.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    {isActive && (
                      <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>
                          Активен
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text
                    style={[styles.projectName, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {team.name}
                  </Text>

                  <Text style={[styles.projectHint, { color: colors.muted }]}>
                    Открыть проект →
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 28,
  },

  header: {
    backgroundColor: '#4338CA',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '700',
  },

  headerSubtitle: {
    color: '#E0E7FF',
    fontSize: 14,
    marginTop: 7,
  },

  addButton: {
    backgroundColor: '#64B5F6',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 24,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  addButtonIcon: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '500',
    marginRight: 10,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  createCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  projectsHeader: {
    marginHorizontal: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  projectCount: {
    fontSize: 14,
    fontWeight: '600',
  },

  projectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    rowGap: 12,
  },

  projectCard: {
    width: '48%',
    minHeight: 145,
    padding: 14,
    borderRadius: 14,
    justifyContent: 'space-between',
  },

  projectCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  projectIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectIconText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  activeBadge: {
    backgroundColor: '#4338CA',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },

  activeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },

  projectName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 9,
  },

  projectHint: {
    fontSize: 11,
  },

  emptyCard: {
    marginHorizontal: 16,
    padding: 28,
    borderRadius: 14,
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 38,
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 7,
  },

  emptyDescription: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
