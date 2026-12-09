import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';
import { useTeam } from '@/context/TeamContext';
import { getMyNotifications, getUpcomingTasks } from '@/api/tasks';
import { formatDeadline } from '@/lib/format';
import { errorMessage } from '@/lib/errors';
import type { NotificationOut } from '@/types/notifications';
import type { TaskOut } from '@/types/task';

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { currentTeamId } = useTeam();
  
  const [notifs, setNotifs] = useState<NotificationOut[]>([]);
  const [upcoming, setUpcoming] = useState<TaskOut[]>([]);
  const [loading, setLoading] = useState(true);

  const textColor = isDark ? '#f9fafb' : '#111827';
  const mutedColor = isDark ? '#9ca3af' : '#6b7280';
  const bgColor = isDark ? '#1f2937' : '#fff';

  const load = async () => {
    setLoading(true);
    try {
      const [n, u] = await Promise.all([
        getMyNotifications(),
        currentTeamId ? getUpcomingTasks(currentTeamId) : Promise.resolve([])
      ]);
      setNotifs(n || []);
      setUpcoming(u || []);
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [currentTeamId]);

  if (loading) return <Spinner />;

  const renderItem = ({ item }: { item: NotificationOut }) => (
    <View style={[styles.card, { backgroundColor: bgColor }]}>
      <Text style={[styles.message, { color: textColor }]}>{item.message}</Text>
      <Text style={[styles.meta, { color: mutedColor }]}>
        {new Date(item.created_at).toLocaleString('ru-RU')}
      </Text>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={notifs}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListHeaderComponent={
          <View>
            
            {notifs.length > 0 && (
              <Text style={[styles.sectionTitle, { color: mutedColor }]}>Системные</Text>
            )}

            {/* Блок дедлайнов */}
            {upcoming.length > 0 && (
              <View style={{ marginTop: notifs.length > 0 ? 24 : 0 }}>
                <Text style={[styles.sectionTitle, { color: mutedColor }]}>Дедлайны задач</Text>
                {upcoming.map(t => (
                  <Pressable 
                    key={t.id} 
                    onPress={() => router.push(`/(main)/tasks/${t.id}`)}
                    style={[styles.card, { backgroundColor: bgColor, borderLeftColor: '#ef4444', borderLeftWidth: 4 }]}
                  >
                    <Text style={[styles.message, { color: textColor, fontWeight: '600' }]}>{t.title}</Text>
                    <Text style={[styles.meta, { color: '#ef4444' }]}>
                      ⏰ {formatDeadline(t.deadline)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {notifs.length === 0 && upcoming.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyIcon}>📭</Text>
                <Text style={[styles.emptyText, { color: mutedColor }]}>У вас нет новых уведомлений</Text>
              </View>
            )}
          </View>
        }
        ListFooterComponent={<View style={{ height: 40 }} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '600', textTransform: 'uppercase', marginBottom: 8, marginTop: 8 },
  card: { padding: 16, borderRadius: 10, marginBottom: 8, gap: 4 },
  message: { fontSize: 15 },
  meta: { fontSize: 12 },
  emptyBox: { alignItems: 'center', marginTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});