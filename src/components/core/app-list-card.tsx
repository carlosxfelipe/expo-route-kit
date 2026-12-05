import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { testProps, viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppIcon, type AppIconName } from "./app-icon";
import { AppText } from "./app-text";

export interface AppListCardProps {
  title: string;
  subtitle?: string;
  icon?: AppIconName;
  iconColor?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

export function AppListCard({
  title,
  subtitle,
  icon,
  iconColor,
  leading,
  trailing,
  showChevron = true,
  onPress,
  borderRadius = 12,
  style,
  testID,
  accessibilityLabel,
}: AppListCardProps) {
  const { colors } = useAppTheme();

  const effectiveLeading =
    leading ??
    (icon ? (
      <AppIcon name={icon} size={22} color={iconColor ?? colors.primary} />
    ) : null);

  const effectiveTrailing =
    trailing ??
    (showChevron ? (
      <AppIcon name="chevron-right" size={22} color={colors.onSurfaceVariant} />
    ) : null);

  const resolvedLabel =
    accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title);

  const leadingAndText = (
    <>
      {effectiveLeading ? (
        <View style={styles.leading}>{effectiveLeading}</View>
      ) : null}
      <View style={styles.content}>
        <AppText variant="bodyLarge" weight="medium" color="onSurface">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodyMedium" color="onSurfaceVariant">
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </>
  );

  // When a custom trailing widget (e.g. Switch) is provided alongside onPress,
  // keep it outside the Pressable so iOS XCUITest/Maestro can target both
  // independently instead of flattening trailing into the parent button.
  if (trailing) {
    return (
      <View
        {...viewTestProps(testID ? `${testID}_container` : undefined)}
        style={[
          styles.card,
          {
            borderRadius,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerLow,
          },
          style,
        ]}
      >
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole={onPress ? "button" : undefined}
          {...testProps(testID, resolvedLabel)}
          style={({ pressed }) => [
            styles.mainPressable,
            pressed && onPress ? { opacity: 0.72 } : undefined,
          ]}
        >
          {leadingAndText}
        </Pressable>
        <View style={styles.trailing}>{trailing}</View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      {...testProps(testID, resolvedLabel)}
      style={({ pressed }) => [
        styles.card,
        {
          borderRadius,
          borderColor: colors.outlineVariant,
          backgroundColor:
            pressed && onPress
              ? colors.surfaceContainerHigh
              : colors.surfaceContainerLow,
        },
        style,
      ]}
    >
      {leadingAndText}
      {effectiveTrailing ? (
        <View style={styles.trailing}>{effectiveTrailing}</View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
  },
  mainPressable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  leading: {
    marginRight: 16,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  trailing: {
    marginLeft: 12,
  },
});
