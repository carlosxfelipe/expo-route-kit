import { Stack } from "expo-router";

import { useTabStackScreenOptions } from "@/layouts/native-stack-options";

export default function HomeLayout() {
  const screenOptions = useTabStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: "Home" }} />
    </Stack>
  );
}
