import type { ThemeColors } from '@/theme/colors';
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Switch,
  StyleSheet,
  Image,
  Alert,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

import { Screen } from "@/components/ui/Screen";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useTheme, useThemedStyles } from '@/context/ThemeContext';
import { me, updateProfile, uploadAvatar } from "@/api/auth";
import { errorMessage } from "@/lib/errors";
import type { UserOut } from "@/types/user";

export default function ProfileScreen() {
  const { logout } = useAuth();
  const { theme, colors, toggleTheme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isDark = theme === "dark";

  const textColor = colors.text;
  const mutedColor = colors.textMuted;

  const [user, setUser] = useState<UserOut | null>(null);
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = async () => {
    try {
      const data = await me();
      setUser(data);
      setFullName(data.full_name);
    } catch (e) {
      console.log(e);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  const onSave = async () => {
    if (!fullName.trim()) return;

    setSaving(true);

    try {
      await updateProfile({ full_name: fullName.trim() });
      Alert.alert("Успех", "Профиль обновлён");
      await loadProfile();
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const onPickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      const formData = new FormData();

      if (Platform.OS === "web") {
        const response = await fetch(file.uri);
        const blob = await response.blob();
        formData.append("file", blob, file.fileName || "avatar.jpg");
      } else {
        formData.append("file", {
          uri: file.uri,
          name: file.fileName || "avatar.jpg",
          type: file.mimeType || "image/jpeg",
        } as any);
      }

      await uploadAvatar(formData);
      Alert.alert("Успех", "Аватарка обновлена");
      await loadProfile();
    } catch (e) {
      Alert.alert("Ошибка", errorMessage(e));
    }
  };

  const avatarUrl =
    user?.avatar_url ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      user?.full_name || "U",
    )}`;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Аватарка и имя */}
        <View style={styles.section}>
          <Text style={[styles.title, { color: textColor }]}>Мой профиль</Text>

          <View style={styles.avatarContainer}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            <Button
              title="Сменить фото"
              variant="ghost"
              onPress={onPickAvatar}
            />
          </View>

          {user && (
            <>
              <Text style={[styles.label, { color: mutedColor }]}>ФИО</Text>

              <Input
                value={fullName}
                onChangeText={setFullName}
                placeholder="Ваше имя"
              />

              <Text style={[styles.label, { color: mutedColor }]}>Email</Text>

              <Text style={{ color: mutedColor, marginBottom: 12 }}>
                {user.email}
              </Text>

              <Button
                title={saving ? "Сохранение..." : "Сохранить изменения"}
                onPress={onSave}
                loading={saving}
              />
            </>
          )}
        </View>

        {/* Настройки */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: mutedColor }]}>Настройки</Text>

          <View style={styles.rowBetween}>
            <Text style={{ color: textColor, fontSize: 16 }}>Темная тема</Text>

            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{
                false: colors.buttonGray,
                true: colors.buttonPrimary,
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Button
            title="Управление проектом и ролями"
            onPress={() => router.push("/(main)/roles")}
          />
        </View>

        {/* Выход из аккаунта */}
        <View style={styles.section}>
          <Button
            title="Выйти из аккаунта"
            variant="danger"
            onPress={handleLogout}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    padding: 16,
    gap: 24,
    paddingBottom: 40,
  },
  section: {
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    textTransform: "uppercase",
    marginTop: 8,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  avatarContainer: {
    alignItems: "center",
    marginVertical: 16,
    gap: 8,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.border,
  },
});
