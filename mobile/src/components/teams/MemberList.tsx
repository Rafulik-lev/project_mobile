import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, StyleSheet } from 'react-native';
import type { MemberOut } from '@/types/team';

export function MemberList({ members }: { members: MemberOut[] }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      {members.map((m) => (
        <View key={m.user_id} style={styles.row}>
          <Text style={styles.name}>{m.full_name}</Text>
          <Text style={styles.role}>{m.role}</Text>
        </View>
      ))}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  name: { color: colors.text, fontSize: 15 },
  role: { color: colors.textMuted },
});