import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Stack } from "expo-router";
import { Platform } from "react-native";

import { useAppTheme } from "@/theme";

export default function ExploreLayout() {
  const { colors, isDark } = useAppTheme();
  const isIos = Platform.OS === "ios";
  const hasLiquidGlass = isIos && isLiquidGlassAvailable();

  return (
    <Stack
      screenOptions={
        isIos
          ? {
              headerShown: true,
              headerLargeTitleEnabled: true,
              headerTransparent: true,
              headerBlurEffect: hasLiquidGlass
                ? undefined
                : isDark
                  ? "systemUltraThinMaterialDark"
                  : "systemUltraThinMaterialLight",
              scrollEdgeEffects: hasLiquidGlass ? { top: "soft" } : undefined,
              headerShadowVisible: false,
              headerLargeTitleShadowVisible: false,
              headerTintColor: colors.primary,
              headerTitleStyle: { color: colors.onSurface },
              headerLargeTitleStyle: { color: colors.onSurface },
              contentStyle: { backgroundColor: colors.surface },
            }
          : {
              headerShown: false,
              contentStyle: { backgroundColor: colors.surface },
            }
      }
    >
      <Stack.Screen name="index" options={{ title: "Explore" }} />
    </Stack>
  );
}
