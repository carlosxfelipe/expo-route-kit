import { Stack, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AppBannerCard,
  AppHeader,
  type AppIconName,
  AppListCard,
  AppText,
  useSnackbar,
} from "@/components/core";
import { testIds, viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

interface ShortcutItem {
  icon: AppIconName;
  title: string;
  subtitle: string;
  route: "/explore" | "/profile";
  testID: string;
}

const GITHUB_REPO_URL = "https://github.com/carlosxfelipe/expo-route-kit";

const SHORTCUTS: readonly ShortcutItem[] = [
  {
    icon: "compass-outline",
    title: "Explore",
    subtitle: "Browse features and sections",
    route: "/explore",
    testID: testIds.home.exploreCard,
  },
  {
    icon: "account-outline",
    title: "Profile",
    subtitle: "Account and preferences",
    route: "/profile",
    testID: testIds.home.profileCard,
  },
];

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const { showSnackbar } = useSnackbar();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isIos = Platform.OS === "ios";

  return (
    <View
      {...viewTestProps(testIds.home.screen)}
      style={[styles.screen, { backgroundColor: colors.surface }]}
    >
      {isIos ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="bell"
            accessibilityLabel="Notifications"
            onPress={() => showSnackbar("3 new notifications")}
          >
            <Stack.Toolbar.Badge>3</Stack.Toolbar.Badge>
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      ) : (
        <AppHeader
          title="Home"
          rightIcon="bell-outline"
          rightIconTooltip="Notifications"
          rightIconBadgeCount={3}
          onRightIconPress={() => showSnackbar("3 new notifications")}
          testID={testIds.home.header}
          rightIconTestID={testIds.home.notificationsButton}
        />
      )}
      <ScrollView
        {...viewTestProps(testIds.home.scroll)}
        contentInsetAdjustmentBehavior={isIos ? "automatic" : undefined}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: 16 + insets.left,
            paddingRight: 16 + insets.right,
            paddingBottom: isIos ? 24 : 24 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppBannerCard
          title="Welcome to Expo Route Kit"
          description="Starter template configured with expo-router and a persistent bottom navigation shell."
          testID={testIds.home.welcomeBanner}
        />

        <AppText variant="titleMedium" style={styles.sectionTitle}>
          Quick Navigation
        </AppText>
        {SHORTCUTS.map((item) => (
          <AppListCard
            key={item.route}
            icon={item.icon}
            title={item.title}
            subtitle={item.subtitle}
            onPress={() => router.navigate(item.route)}
            testID={item.testID}
          />
        ))}

        <AppText variant="titleMedium" style={styles.sectionTitle}>
          Resources
        </AppText>
        <AppListCard
          icon="github"
          title="GitHub Repository"
          subtitle="carlosxfelipe/expo-route-kit"
          onPress={() => {
            void WebBrowser.openBrowserAsync(GITHUB_REPO_URL).catch(() => {
              showSnackbar("Could not open GitHub repository");
            });
          }}
          testID={testIds.home.githubCard}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 8,
  },
});
