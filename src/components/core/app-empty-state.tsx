import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppButton } from "./app-button";
import { AppIcon, type AppIconName } from "./app-icon";
import { AppText } from "./app-text";

export interface AppEmptyStateProps {
  icon: AppIconName;
  title: string;
  description?: string;
  actionLabel?: string;
  actionIcon?: AppIconName;
  onActionPress?: () => void;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  actionTestID?: string;
}

export function AppEmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onActionPress,
  iconColor,
  style,
  testID,
  actionTestID,
}: AppEmptyStateProps) {
  const { colors } = useAppTheme();

  return (
    <View {...viewTestProps(testID)} style={[styles.container, style]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surfaceContainerHighest },
        ]}
      >
        <AppIcon name={icon} size={30} color={iconColor ?? colors.primary} />
      </View>
      <AppText
        variant="titleMedium"
        color="onSurface"
        align="center"
        testID={testID ? `${testID}_title` : undefined}
        accessibilityLabel={title}
        style={styles.title}
      >
        {title}
      </AppText>
      {description ? (
        <AppText
          variant="bodyMedium"
          color="onSurfaceVariant"
          align="center"
          testID={testID ? `${testID}_description` : undefined}
          accessibilityLabel={description}
          style={styles.description}
        >
          {description}
        </AppText>
      ) : null}
      {actionLabel && onActionPress ? (
        <View style={styles.actionWrapper}>
          <AppButton
            label={actionLabel}
            leftIcon={actionIcon}
            variant="tonal"
            onPress={onActionPress}
            testID={actionTestID}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: 16,
  },
  description: {
    marginTop: 6,
  },
  actionWrapper: {
    marginTop: 20,
  },
});
