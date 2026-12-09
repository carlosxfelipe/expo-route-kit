import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import {
  BottomSheet,
  Button,
  DatePicker,
  Group,
  Host,
  HStack,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  datePickerStyle,
  environment,
  font,
  padding,
  presentationDragIndicator,
  tint,
} from "@expo/ui/swift-ui/modifiers";

import { useAppTheme } from "@/theme";

import { isoDateToLocalDate, localDateToIsoDate } from "../date-picker-shared";
import type { PlatformDatePickerProps } from "./types";

/**
 * iOS native SwiftUI BottomSheet + DatePicker powered by `@expo/ui/swift-ui`.
 */
export function PlatformDatePicker({
  visible,
  seedIsoDate,
  minDateKey,
  maxDateKey,
  title,
  confirmLabel,
  cancelLabel,
  iosPickerStyle,
  iosLocale,
  onConfirm,
  onDismiss,
}: PlatformDatePickerProps) {
  const { colors, isDark } = useAppTheme();
  const [draftIsoDate, setDraftIsoDate] = useState(seedIsoDate);

  useEffect(() => {
    if (visible) {
      setDraftIsoDate(seedIsoDate);
    }
  }, [visible, seedIsoDate]);

  const selectionDate = isoDateToLocalDate(draftIsoDate);
  const startDate = isoDateToLocalDate(minDateKey);
  const endDate = isoDateToLocalDate(maxDateKey);

  return (
    <Host
      pointerEvents="none"
      style={styles.hiddenHost}
      colorScheme={isDark ? "dark" : "light"}
      seedColor={colors.primary}
    >
      <BottomSheet
        isPresented={visible}
        onIsPresentedChange={(isPresented) => {
          if (!isPresented) {
            onDismiss();
          }
        }}
        onDismiss={onDismiss}
        fitToContents
      >
        <Group
          modifiers={[
            presentationDragIndicator("visible"),
            padding({ horizontal: 20, top: 20, bottom: 16 }),
          ]}
        >
          <VStack spacing={16} alignment="center">
            <HStack alignment="center">
              <Button role="cancel" label={cancelLabel} onPress={onDismiss} />
              <Spacer />
              {title ? (
                <Text
                  modifiers={[
                    font({ textStyle: "headline", weight: "semibold" }),
                  ]}
                >
                  {title}
                </Text>
              ) : null}
              <Spacer />
              <Button
                label={confirmLabel}
                onPress={() => onConfirm(draftIsoDate)}
                modifiers={[
                  buttonStyle("borderedProminent"),
                  tint(colors.primary),
                ]}
              />
            </HStack>

            <DatePicker
              selection={selectionDate}
              range={
                startDate || endDate
                  ? { start: startDate, end: endDate }
                  : undefined
              }
              displayedComponents={["date"]}
              onDateChange={(date) => setDraftIsoDate(localDateToIsoDate(date))}
              modifiers={[
                datePickerStyle(iosPickerStyle),
                tint(colors.primary),
                ...(iosLocale ? [environment("locale", iosLocale)] : []),
              ]}
            />
          </VStack>
        </Group>
      </BottomSheet>
    </Host>
  );
}

const styles = StyleSheet.create({
  hiddenHost: {
    position: "absolute",
    width: 0,
    height: 0,
  },
});
