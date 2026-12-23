import type { ThemeColors } from '@/theme/colors';

import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Screen } from '@/components/ui/Screen';
import { useTeam } from '@/context/TeamContext';
import { useTheme, useThemedStyles } from '@/context/ThemeContext';

export default function SearchScreen() {
  const { teams, selectTeam } = useTeam();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [search, setSearch] = useState('');

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const textColor = colors.text;
  const cardColor = colors.card;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Поиск</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={22} color={colors.link} />

          <TextInput
            placeholder="Найти проект"
            placeholderTextColor={colors.placeholder}
            value={search}
            onChangeText={setSearch}
            style={styles.input}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {filteredTeams.map(team => (
          <Pressable
            key={team.id}
            style={[styles.card, { backgroundColor: cardColor }]}
            onPress={() => {
              selectTeam(team.id);
              router.push('/(main)/tasks');
            }}
          >
            <Ionicons name="folder-outline" size={26} color={colors.link} />

            <Text style={[styles.projectName, { color: textColor }]}>
              {team.name}
            </Text>
          </Pressable>
        ))}

        {filteredTeams.length === 0 && (
          <Text style={{ color: textColor, textAlign: 'center' }}>
            Проекты не найдены
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    backgroundColor: colors.header,
    padding: 16,
    gap: 12,
  },

  title: {
    color: colors.headerText,
    fontSize: 24,
    fontWeight: '700',
  },

  searchBox: {
    backgroundColor: colors.inputBackground,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },

  input: {
    flex: 1,
    minHeight: 46,
    color: colors.text,
    fontSize: 16,
  },

  container: {
    padding: 16,
    gap: 12,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },

  projectName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
  },
});
