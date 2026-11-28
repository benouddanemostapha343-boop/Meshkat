import React, { PropsWithChildren } from "react";
import { Pressable, ScrollView, StyleSheet, StyleProp, Text, TextProps, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing } from "../theme";

export function Page({ children, scroll = true, safeTop = true }: PropsWithChildren<{ scroll?: boolean; safeTop?: boolean }>) {
  const content = scroll
    ? <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{children}</ScrollView>
    : <View style={[styles.content, { flex: 1 }]}>{children}</View>;
  return <SafeAreaView edges={safeTop ? undefined : ["left", "right", "bottom"]} style={styles.page}>{content}</SafeAreaView>;
}

export function Label({ children, style, ...props }: TextProps) {
  return <Text {...props} style={[styles.text, style]}>{children}</Text>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ActionButton({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
    </Pressable>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionTitle}><Label style={styles.sectionText}>{title}</Label>{action && <Pressable onPress={onAction}><Label style={styles.actionText}>{action}</Label></Pressable>}</View>;
}

export function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
  return <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, (value / max) * 100))}%` }]} /></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 34 },
  text: { color: colors.ink, fontSize: 15, textAlign: "right", writingDirection: "rtl" },
  card: { backgroundColor: colors.paper, borderRadius: 20, padding: spacing.md, borderWidth: 1, borderColor: colors.line, gap: 8 },
  button: { minHeight: 52, backgroundColor: colors.emerald, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  buttonText: { color: colors.paper, fontSize: 16, fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: colors.paleEmerald, borderWidth: 1, borderColor: "#D3E5DB" },
  secondaryText: { color: colors.emerald },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  sectionTitle: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  sectionText: { fontSize: 18, fontWeight: "700" },
  actionText: { color: colors.emerald, fontWeight: "700", fontSize: 13 },
  progressTrack: { height: 8, backgroundColor: colors.line, borderRadius: 9, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.gold, borderRadius: 9, alignSelf: "flex-end" },
});
