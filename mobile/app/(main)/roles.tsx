import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, Switch, Pressable } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useTeam } from '@/context/TeamContext';
import { useTheme } from '@/context/ThemeContext';
import { 
  getTeamRoles, createRole, updateRole, deleteRole, 
  listMembers, inviteMember, changeMemberRole 
} from '@/api/teams';
import { errorMessage } from '@/lib/errors';

const PERMISSIONS = [
  { key: 'can_invite', label: 'Приглашать' },
  { key: 'can_kick', label: 'Кикать' },
  { key: 'can_create_task', label: 'Создавать задачи' },
  { key: 'can_assign_task', label: 'Назначать на других' },
  { key: 'can_view_all_tasks', label: 'Видеть все задачи' },
  { key: 'can_edit_tasks', label: 'Редактировать любые' },
  { key: 'can_delete_tasks', label: 'Удалять любые' },
];

export default function RolesScreen() {
  const { currentTeamId, currentTeam } = useTeam();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const textColor = isDark ? '#f9fafb' : '#111827';
  const mutedColor = isDark ? '#9ca3af' : '#6b7280';

  const [roles, setRoles] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  
  // Стейт для создания/редактирования роли
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [priority, setPriority] = useState('2');
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});

  const [inviteEmail, setInviteEmail] = useState('');

  const loadData = async () => {
    if (!currentTeamId) return;
    try {
      const [r, m] = await Promise.all([
        getTeamRoles(currentTeamId),
        listMembers(currentTeamId)
      ]);
      setRoles(r);
      setMembers(m);
    } catch (e) { console.log(e); }
  };

  useEffect(() => { loadData(); }, [currentTeamId]);

  if (!currentTeamId) {
    return <Screen><Text style={{ padding: 20, color: textColor }}>Сначала выберите команду во вкладке "Команды".</Text></Screen>;
  }

  const resetForm = () => {
    setEditingRoleId(null);
    setName('');
    setPriority('2');
    setPermissions({});
  };

  const onEdit = (role: any) => {
    setEditingRoleId(role.id);
    setName(role.name);
    setPriority(String(role.priority));
    setPermissions({
      can_invite: role.can_invite,
      can_kick: role.can_kick,
      can_create_task: role.can_create_task,
      can_assign_task: role.can_assign_task,
      can_view_all_tasks: role.can_view_all_tasks,
      can_edit_tasks: role.can_edit_tasks,
      can_delete_tasks: role.can_delete_tasks,
    });
  };

  const onSaveRole = async () => {
    if (!name.trim()) return Alert.alert('Ошибка', 'Введите название');
    try {
      const payload = {
        name: name.trim(),
        priority: parseInt(priority) || 2,
        ...permissions,
      };

      if (editingRoleId) {
        await updateRole(currentTeamId, editingRoleId, payload);
        Alert.alert('Успех', 'Роль обновлена');
      } else {
        await createRole(currentTeamId, payload);
        Alert.alert('Успех', 'Роль создана');
      }
      resetForm();
      loadData();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: textColor }]}>Управление: {currentTeam?.name}</Text>

        <Text style={[styles.sectionTitle, { color: mutedColor }]}>Участники</Text>
        {members.map(m => {
          const isOwner = currentTeam?.owner_id === m.user_id;
          return (
            <View key={m.user_id} style={[styles.card, { backgroundColor: isDark ? '#1f2937' : '#fff' }]}>
              <View style={styles.rowBetween}>
                <Text style={{ color: textColor, fontWeight: '600' }}>{m.full_name} {isOwner && '👑'}</Text>
                <Text style={{ color: isOwner ? '#f59e0b' : mutedColor }}>{isOwner ? 'Владелец' : (m.role?.name || 'Без роли')}</Text>
              </View>
              {!isOwner && (
                <Button title="Сменить роль" variant="ghost" onPress={() => {
                  Alert.alert('Выберите роль', `Для ${m.full_name}`, roles.map(r => ({
                    text: r.name,
                    onPress: async () => {
                      try { await changeMemberRole(currentTeamId, m.user_id, r.id); loadData(); } 
                      catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
                    }
                  })));
                }} />
              )}
            </View>
          );
        })}

        <Text style={[styles.sectionTitle, { color: mutedColor, marginTop: 16 }]}>Пригласить участника</Text>
        <Input placeholder="Email" value={inviteEmail} onChangeText={setInviteEmail} />
        <Button title="Пригласить" onPress={async () => {
          if (!inviteEmail.trim()) return;
          try { await inviteMember(currentTeamId, inviteEmail.trim()); setInviteEmail(''); Alert.alert('Успех', 'Приглашение отправлено'); } 
          catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
        }} />

        <Text style={[styles.sectionTitle, { color: mutedColor, marginTop: 24 }]}>Роли команды</Text>
        {roles.map(r => (
          <View key={r.id} style={[styles.card, { backgroundColor: isDark ? '#1f2937' : '#fff' }]}>
            <View style={styles.rowBetween}>
              <Text style={{ color: textColor }}>{r.name} (Вес: {r.priority})</Text>
              <View style={{ flexDirection: 'row' }}>
                <Button title="✏️" variant="ghost" onPress={() => onEdit(r)} />
                {r.name !== 'Участник' && (
                  <Button title="🗑" variant="ghost" onPress={async () => {
                    try { await deleteRole(currentTeamId, r.id); loadData(); } 
                    catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
                  }} />
                )}
              </View>
            </View>
          </View>
        ))}

        {/* Форма создания/редактирования роли */}
        <Text style={[styles.sectionTitle, { color: mutedColor, marginTop: 16 }]}>
          {editingRoleId ? 'Редактировать роль' : 'Создать новую роль'}
        </Text>
        <Input placeholder="Название" value={name} onChangeText={setName} />
        <Input placeholder="Вес (число)" value={priority} onChangeText={setPriority} keyboardType="numeric" />
        
        <Text style={[styles.label, { color: textColor }]}>Права:</Text>
        {PERMISSIONS.map(p => (
          <View key={p.key} style={styles.switchRow}>
            <Text style={{ color: textColor }}>{p.label}</Text>
            <Switch 
              value={!!permissions[p.key]} 
              onValueChange={(val) => setPermissions(prev => ({ ...prev, [p.key]: val }))} 
            />
          </View>
        ))}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button title={editingRoleId ? 'Сохранить' : 'Создать роль'} onPress={onSaveRole} />
          {editingRoleId && <Button title="Отмена" variant="ghost" onPress={resetForm} />}
        </View>

      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '600', textTransform: 'uppercase', marginBottom: 8, marginTop: 8 },
  card: { padding: 12, borderRadius: 8, gap: 4, marginBottom: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
});