import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { DateTimePicker, Host, type RgbaHex } from "@expo/ui/jetpack-compose";

import { testProps, viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppButton } from "../app-button";
import {
  isoDateToLocalDate,
  isoDateToUtcIsoString,
  utcDateToIsoDate,
} from "../date-picker-shared";
import type { PlatformDatePickerProps } from "./types";

// Compose Material 3 DatePicker lays out 7 x 48dp cells + 24dp horizontal padding = 360dp.
// On 360dp-wide phones (sw360dp), DatePickerDialog's hardcoded 360dp width touches the screen edges.
const NATIVE_PICKER_WIDTH = 360;
const DIALOG_HORIZONTAL_MARGIN = 16;

function toHexColor(color: string): RgbaHex | undefined {
  return color.startsWith("#") ? (color as RgbaHex) : undefined;
}

/**
 * Android Material 3 native DateTimePicker wrapped in an RN Modal so narrow
 * viewports keep horizontal margins via RN scaling without clipping columns.
 */
export function PlatformDatePicker({
  visible,
  seedIsoDate,
  minDateKey,
  maxDateKey,
  confirmLabel,
  cancelLabel,
  androidVariant,
  onConfirm,
  onDismiss,
  testID,
}: PlatformDatePickerProps) {
  const { colors, isDark, seedColor } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [draftIsoDate, setDraftIsoDate] = useState<string | null>(seedIsoDate);

  useEffect(() => {
    if (visible) {
      setDraftIsoDate(seedIsoDate);
    }
  }, [visible, seedIsoDate]);

  const initialDate = useMemo(
    () => isoDateToUtcIsoString(seedIsoDate),
    [seedIsoDate],
  );
  const selectableDates = useMemo(
    () => ({
      start: isoDateToLocalDate(minDateKey),
      end: isoDateToLocalDate(maxDateKey),
    }),
    [minDateKey, maxDateKey],
  );

  if (!visible) {
    return null;
  }

  const maxDialogWidth = Math.max(
    280,
    windowWidth - DIALOG_HORIZONTAL_MARGIN * 2,
  );
  const scale = Math.min(1, maxDialogWidth / NATIVE_PICKER_WIDTH);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onDismiss}
          {...testProps(
            testID ? `${testID}_backdrop` : undefined,
            "Close date picker",
          )}
        />

        <View
          {...viewTestProps(testID ? `${testID}_picker` : undefined)}
          style={[
            styles.dialog,
            { backgroundColor: colors.surfaceContainerHigh },
            scale < 1 ? { transform: [{ scale }] } : undefined,
          ]}
        >
          <Host
            matchContents={{ vertical: true }}
            style={styles.host}
            colorScheme={isDark ? "dark" : "light"}
            seedColor={seedColor}
            colorOverrides={{
              primary: toHexColor(colors.primary),
              onPrimary: toHexColor(colors.onPrimary),
              primaryContainer: toHexColor(colors.primaryContainer),
              onPrimaryContainer: toHexColor(colors.onPrimaryContainer),
              surface: toHexColor(colors.surface),
              surfaceContainerHigh: toHexColor(colors.surfaceContainerHigh),
              onSurface: toHexColor(colors.onSurface),
              onSurfaceVariant: toHexColor(colors.onSurfaceVariant),
              outline: toHexColor(colors.outline),
              outlineVariant: toHexColor(colors.outlineVariant),
            }}
          >
            <DateTimePicker
              initialDate={initialDate}
              variant={androidVariant}
              displayedComponents="date"
              selectableDates={selectableDates}
              color={colors.primary}
              elementColors={{
                containerColor: colors.surfaceContainerHigh,
                titleContentColor: colors.onSurfaceVariant,
                headlineContentColor: colors.onSurface,
                weekdayContentColor: colors.onSurfaceVariant,
                subheadContentColor: colors.onSurfaceVariant,
                navigationContentColor: colors.onSurfaceVariant,
                yearContentColor: colors.onSurface,
                currentYearContentColor: colors.primary,
                selectedYearContentColor: colors.onPrimary,
                selectedYearContainerColor: colors.primary,
                dayContentColor: colors.onSurface,
                selectedDayContentColor: colors.onPrimary,
                selectedDayContainerColor: colors.primary,
                todayContentColor: colors.primary,
                todayDateBorderColor: colors.primary,
                dividerColor: colors.outlineVariant,
              }}
              onDateSelected={(date) => {
                setDraftIsoDate(date ? utcDateToIsoDate(date) : null);
              }}
            />
          </Host>

          <View style={styles.footer}>
            <AppButton
              label={cancelLabel}
              variant="text"
              onPress={onDismiss}
              testID={testID ? `${testID}_cancel` : undefined}
            />
            <AppButton
              label={confirmLabel}
              variant="text"
              isDisabled={draftIsoDate === null}
              onPress={() => {
                if (draftIsoDate) {
                  onConfirm(draftIsoDate);
                }
              }}
              testID={testID ? `${testID}_confirm` : undefined}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  dialog: {
    width: NATIVE_PICKER_WIDTH,
    borderRadius: 28,
    overflow: "hidden",
    elevation: 6,
  },
  host: {
    width: NATIVE_PICKER_WIDTH,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 14,
  },
});
