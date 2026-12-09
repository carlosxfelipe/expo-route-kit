import { DatePickerDialog, Host, type RgbaHex } from "@expo/ui/jetpack-compose";

import { useAppTheme } from "@/theme";

import {
  isoDateToLocalDate,
  isoDateToUtcIsoString,
  utcDateToIsoDate,
} from "../date-picker-shared";
import type { PlatformDatePickerProps } from "./types";

function toHexColor(color: string): RgbaHex | undefined {
  return color.startsWith("#") ? (color as RgbaHex) : undefined;
}

/**
 * Android Material 3 native DatePickerDialog powered by `@expo/ui/jetpack-compose`.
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
}: PlatformDatePickerProps) {
  const { colors, isDark, seedColor } = useAppTheme();

  if (!visible) {
    return null;
  }

  return (
    <Host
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
      <DatePickerDialog
        initialDate={isoDateToUtcIsoString(seedIsoDate)}
        variant={androidVariant}
        selectableDates={{
          start: isoDateToLocalDate(minDateKey),
          end: isoDateToLocalDate(maxDateKey),
        }}
        confirmButtonLabel={confirmLabel}
        dismissButtonLabel={cancelLabel}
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
        onDateSelected={(date) => onConfirm(utcDateToIsoDate(date))}
        onDismissRequest={onDismiss}
      />
    </Host>
  );
}
