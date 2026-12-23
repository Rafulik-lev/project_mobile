import type { ThemeColors } from '@/theme/colors';
import { Pressable, Text, View, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

import type { TaskOut, TaskStatus } from "@/types/task";
import { formatDeadline, statusLabel } from "@/lib/format";
import { useTheme, useThemedStyles } from '@/context/ThemeContext';

const priorityInfo = {
  low: { label: "Не срочно" },
  medium: { label: "Средний" },
  high: { label: "Срочно" },
};

type Props = {
  task: TaskOut;
  onPress?: () => void;
  onChangeStatus?: (taskId: string, status: TaskStatus) => void;
  onApprove?: (id: string) => void;
};

export function TaskCard({ task, onPress, onChangeStatus, onApprove }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const textColor = colors.text;
  const mutedColor = colors.textMuted;
  const priorityColors = colors.priority[task.priority] || colors.priority.medium;
  const priority = priorityInfo[task.priority] || priorityInfo.medium;

  const isOverdue =
    !!task.deadline &&
    new Date(task.deadline) < new Date() &&
    task.status !== "done";

  const myId =
    Platform.OS === "web" && typeof localStorage !== "undefined"
      ? localStorage.getItem("userId")
      : null;

  const myApproval = task.approvals?.find(
    (approval) => approval.user_id === myId,
  );

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable onPress={onPress}>
        <View style={styles.statusRow}>
          <Text
            style={[styles.status, { color: colors.link }]}
          >
            {statusLabel[task.status] || "Неизвестный статус"}
          </Text>

          {task.scope === "global" && (
            <Ionicons name="globe-outline" size={17} color={colors.link} />
          )}
        </View>

        <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
          {task.title}
        </Text>

        {task.description ? (
          <Text
            style={[styles.description, { color: mutedColor }]}
            numberOfLines={2}
          >
            {task.description}
          </Text>
        ) : null}

        <View style={styles.deadlineRow}>
          <Ionicons
            name="time-outline"
            size={15}
            color={isOverdue ? colors.danger : mutedColor}
          />

          <Text
            style={[
              styles.deadline,
              { color: isOverdue ? colors.danger : mutedColor },
            ]}
          >
            {formatDeadline(task.deadline)}
          </Text>
        </View>

        <View style={styles.priority}>
          <View
            style={[styles.priorityDot, { backgroundColor: priorityColors.dot }]}
          />

          <Text style={[styles.priorityText, { color: priorityColors.text }]}>
            {priority.label}
          </Text>
        </View>
      </Pressable>

      {onChangeStatus && (
        <View style={styles.actions}>
          {task.status === "todo" && (
            <Button
              title="В работу"
              variant="ghost"
              onPress={() => onChangeStatus(task.id, "in_progress")}
            />
          )}

          {task.status === "in_progress" && (
            <Button
              title="Завершить"
              variant="ghost"
              onPress={() => onChangeStatus(task.id, "done")}
            />
          )}

          {task.status === "done" && (
            <Button
              title="Вернуть"
              variant="ghost"
              onPress={() => onChangeStatus(task.id, "todo")}
            />
          )}
        </View>
      )}

      {!task.is_approved && task.approvals?.length > 0 && (
        <View style={styles.approval}>
          <Badge
            label={`Голоса: ${
              task.approvals.filter((a) => a.is_approved).length
            }/${task.approvals.length}`}
            color={colors.warningText}
          />

          {(!myApproval || !myApproval.is_approved) && onApprove && (
            <Button
              title="Подтвердить"
              variant="ghost"
              onPress={() => onApprove(task.id)}
            />
          )}
        </View>
      )}
    </Card>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 12,
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },
  status: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    marginTop: 25,
    minHeight: 42,
  },
  description: {
    fontSize: 12,
    marginBottom: 8,
    lineHeight: 17,
  },
  deadlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
  },
  deadline: {
    flex: 1,
    fontSize: 11,
  },
  priority: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: "600",
  },
  actions: {
    marginTop: 6,
  },
  approval: {
    marginTop: 8,
    gap: 6,
  },
});
