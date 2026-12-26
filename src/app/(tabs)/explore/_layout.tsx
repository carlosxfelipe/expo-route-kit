import { Stack } from "expo-router";

import { useTabStackScreenOptions } from "@/layouts/native-stack-options";

export default function ExploreLayout() {
  const screenOptions = useTabStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: "Explore" }} />
    </Stack>
  );
}
