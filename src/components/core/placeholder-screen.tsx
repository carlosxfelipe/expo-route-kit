import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppHeader } from "./app-header";
import { AppText } from "./app-text";

export interface PlaceholderScreenProps {
  title: string;
  description: string;
  testID?: string;
  headerTestID?: string;
  titleTestID?: string;
  descriptionTestID?: string;
}

export function PlaceholderScreen({
  title,
  description,
  testID,
  headerTestID,
  titleTestID,
  descriptionTestID,
}: PlaceholderScreenProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      {...viewTestProps(testID)}
      style={[styles.container, { backgroundColor: colors.surface }]}
    >
      <AppHeader title={title} testID={headerTestID} />
      <View
        style={[
          styles.body,
          {
            paddingLeft: 24 + insets.left,
            paddingRight: 24 + insets.right,
            paddingBottom: 24 + insets.bottom,
          },
        ]}
      >
        <AppText
          variant="headlineSmall"
          color="onSurface"
          align="center"
          testID={titleTestID}
          accessibilityLabel={title}
        >
          {title}
        </AppText>
        <AppText
          variant="bodyMedium"
          color="onSurfaceVariant"
          align="center"
          testID={descriptionTestID}
          accessibilityLabel={description}
          style={styles.description}
        >
          {description}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  description: {
    marginTop: 8,
  },
});
