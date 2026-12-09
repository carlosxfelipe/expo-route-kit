import {
  type ComponentRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Keyboard,
  Pressable,
  type StyleProp,
  StyleSheet,
  type TextInput,
  View,
  type ViewStyle,
} from "react-native";

import { testProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppIcon } from "./app-icon";
import { AppText } from "./app-text";
import { AppTextField } from "./app-text-field";

export type DateDisplayFormat = "MM/DD/YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD";

export interface ParsedIsoDate {
  year: number;
  monthIndex: number; // 0-based (0 = January)
  day: number;
}

export interface BaseDatePickerFieldProps {
  /** Selected date in ISO `YYYY-MM-DD` format, or `""` when empty. */
  value: string;
  /** Called with a valid ISO `YYYY-MM-DD` date, or `""` while incomplete/cleared. */
  onChange: (isoDate: string) => void;
  /** Floating field label. Defaults to `"Date"`. */
  label?: string;
  /** Placeholder shown when focused. Defaults to the active `displayFormat`. */
  hintText?: string;
  /** Helper caption displayed below the field when no error is active. */
  helperText?: string;
  /** External validation error message (overrides internal validation errors). */
  errorText?: string;
  /** Visual date mask and formatting order. Defaults to `"MM/DD/YYYY"`. */
  displayFormat?: DateDisplayFormat;
  /** Minimum selectable/valid date in ISO `YYYY-MM-DD` format. */
  minDate?: string;
  /** Maximum selectable/valid date in ISO `YYYY-MM-DD` format. */
  maxDate?: string;
  /** Initial picker date (ISO `YYYY-MM-DD`) when opening the picker with no value. */
  initialPickerDate?: string;
  /** Title shown in the picker header where supported. Defaults to `label`. */
  pickerTitle?: string;
  /** Confirm button label inside the picker. Defaults to `"Confirm"`. */
  confirmLabel?: string;
  /** Cancel button label inside the picker. Defaults to `"Cancel"`. */
  cancelLabel?: string;
  /** Error message when a typed date is not a valid calendar date. */
  invalidDateMessage?: string;
  /** Error message when a typed date falls outside `[minDate, maxDate]`. */
  outOfRangeMessage?: string;
  /** Optional custom validation hook receiving a valid ISO `YYYY-MM-DD` date. */
  validate?: (isoDate: string) => string | undefined;
  enabled?: boolean;
  labelBackgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

export function isValidCalendarDate(
  year: number,
  monthIndex: number,
  day: number,
): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    !Number.isInteger(day) ||
    year < 1 ||
    monthIndex < 0 ||
    monthIndex > 11 ||
    day < 1
  ) {
    return false;
  }
  const parsed = new Date(0);
  parsed.setFullYear(year, monthIndex, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === monthIndex &&
    parsed.getDate() === day
  );
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  const date = new Date(0);
  date.setFullYear(year, monthIndex + 1, 0);
  return date.getDate();
}

export function formatLocalDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toIsoDate(
  year: number,
  monthIndex: number,
  day: number,
): string {
  return `${String(year).padStart(4, "0")}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseIsoDate(isoDate: string): ParsedIsoDate | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, monthIndex, day)) {
    return undefined;
  }
  return { year, monthIndex, day };
}

export function formatDateDisplay(
  isoDate: string,
  format: DateDisplayFormat = "MM/DD/YYYY",
): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return "";
  const yyyy = String(parsed.year).padStart(4, "0");
  const mm = String(parsed.monthIndex + 1).padStart(2, "0");
  const dd = String(parsed.day).padStart(2, "0");

  switch (format) {
    case "DD/MM/YYYY":
      return `${dd}/${mm}/${yyyy}`;
    case "YYYY-MM-DD":
      return `${yyyy}-${mm}-${dd}`;
    case "MM/DD/YYYY":
      return `${mm}/${dd}/${yyyy}`;
  }
}

export function formatDateInputMask(
  raw: string,
  format: DateDisplayFormat = "MM/DD/YYYY",
): string {
  const trimmed = raw.trim();
  if (format !== "YYYY-MM-DD" && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const formatted = formatDateDisplay(trimmed, format);
    if (formatted) return formatted;
  }

  const digits = trimmed.replace(/\D+/g, "").slice(0, 8);
  if (format === "YYYY-MM-DD") {
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
  }

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function parseDisplayToIsoDate(
  display: string,
  format: DateDisplayFormat = "MM/DD/YYYY",
): string | undefined {
  const trimmed = display.trim();
  if (format === "YYYY-MM-DD") {
    const parsed = parseIsoDate(trimmed);
    return parsed
      ? toIsoDate(parsed.year, parsed.monthIndex, parsed.day)
      : undefined;
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return undefined;

  const first = Number(match[1]);
  const second = Number(match[2]);
  const year = Number(match[3]);
  const monthIndex = (format === "DD/MM/YYYY" ? second : first) - 1;
  const day = format === "DD/MM/YYYY" ? first : second;

  if (!isValidCalendarDate(year, monthIndex, day)) {
    return undefined;
  }
  return toIsoDate(year, monthIndex, day);
}

/** Converts an ISO `YYYY-MM-DD` key into a local noon `Date` to avoid DST/midnight shifts. */
export function isoDateToLocalDate(isoDate: string): Date | undefined {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return undefined;
  return new Date(parsed.year, parsed.monthIndex, parsed.day, 12, 0, 0, 0);
}

/** Extracts the local calendar day as an ISO `YYYY-MM-DD` string. */
export function localDateToIsoDate(date: Date): string {
  return formatLocalDateKey(date);
}

/** Converts an ISO `YYYY-MM-DD` key into a UTC midnight timestamp string for Material 3 Compose pickers. */
export function isoDateToUtcIsoString(isoDate: string): string | undefined {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return undefined;
  return `${toIsoDate(parsed.year, parsed.monthIndex, parsed.day)}T00:00:00.000Z`;
}

/** Extracts the UTC calendar day returned by Material 3 Compose pickers as an ISO `YYYY-MM-DD` string. */
export function utcDateToIsoDate(date: Date): string {
  return toIsoDate(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

export function clampDateComponents(
  year: number,
  monthIndex: number,
  day: number,
  minDateKey: string,
  maxDateKey: string,
  minYear: number,
  maxYear: number,
): { year: number; month: number; day: number } {
  const clampedYear = Math.max(minYear, Math.min(maxYear, year));
  const minMonth =
    clampedYear === minYear ? Number(minDateKey.slice(5, 7)) - 1 : 0;
  const maxMonth =
    clampedYear === maxYear ? Number(maxDateKey.slice(5, 7)) - 1 : 11;
  const clampedMonth = Math.max(minMonth, Math.min(maxMonth, monthIndex));

  const maxDaysInMonth = getDaysInMonth(clampedYear, clampedMonth);
  const minDay =
    clampedYear === minYear && clampedMonth === minMonth
      ? Number(minDateKey.slice(8, 10))
      : 1;
  const maxDay =
    clampedYear === maxYear && clampedMonth === maxMonth
      ? Math.min(maxDaysInMonth, Number(maxDateKey.slice(8, 10)))
      : maxDaysInMonth;
  const clampedDay = Math.max(minDay, Math.min(maxDay, day));

  return { year: clampedYear, month: clampedMonth, day: clampedDay };
}

export function resolveDateBounds(
  minDate?: string,
  maxDate?: string,
  initialPickerDate?: string,
) {
  const today = new Date();
  const currentYear = today.getFullYear();
  const fallbackMin = `${String(currentYear - 120).padStart(4, "0")}-01-01`;
  const fallbackMax = `${String(currentYear + 50).padStart(4, "0")}-12-31`;

  const parsedMin = minDate ? parseIsoDate(minDate) : undefined;
  const parsedMax = maxDate ? parseIsoDate(maxDate) : undefined;

  let resolvedMin = parsedMin
    ? toIsoDate(parsedMin.year, parsedMin.monthIndex, parsedMin.day)
    : fallbackMin;
  let resolvedMax = parsedMax
    ? toIsoDate(parsedMax.year, parsedMax.monthIndex, parsedMax.day)
    : fallbackMax;

  if (resolvedMin > resolvedMax) {
    [resolvedMin, resolvedMax] = [resolvedMax, resolvedMin];
  }

  const minParts = parseIsoDate(resolvedMin)!;
  const maxParts = parseIsoDate(resolvedMax)!;

  const todayKey = formatLocalDateKey(today);
  const parsedInitial = initialPickerDate
    ? parseIsoDate(initialPickerDate)
    : undefined;
  let candidateKey = parsedInitial
    ? toIsoDate(parsedInitial.year, parsedInitial.monthIndex, parsedInitial.day)
    : todayKey;

  if (candidateKey < resolvedMin) candidateKey = resolvedMin;
  if (candidateKey > resolvedMax) candidateKey = resolvedMax;

  return {
    minDateKey: resolvedMin,
    maxDateKey: resolvedMax,
    minYear: minParts.year,
    maxYear: maxParts.year,
    defaultPickerParsed: parseIsoDate(candidateKey)!,
  };
}

export interface UseDatePickerFieldOptions {
  value: string;
  onChange: (isoDate: string) => void;
  errorText?: string;
  displayFormat?: DateDisplayFormat;
  minDate?: string;
  maxDate?: string;
  initialPickerDate?: string;
  invalidDateMessage?: string;
  outOfRangeMessage?: string;
  validate?: (isoDate: string) => string | undefined;
  enabled?: boolean;
}

/**
 * Shared state, input masking, range bounds, and validation for date picker field components.
 */
export function useDatePickerField({
  value,
  onChange,
  errorText,
  displayFormat = "MM/DD/YYYY",
  minDate,
  maxDate,
  initialPickerDate,
  invalidDateMessage = "Invalid date",
  outOfRangeMessage,
  validate,
  enabled = true,
}: UseDatePickerFieldOptions) {
  const { minDateKey, maxDateKey, minYear, maxYear, defaultPickerParsed } =
    useMemo(
      () => resolveDateBounds(minDate, maxDate, initialPickerDate),
      [minDate, maxDate, initialPickerDate],
    );

  const [displayText, setDisplayText] = useState(() =>
    formatDateDisplay(value, displayFormat),
  );
  const [internalError, setInternalError] = useState<string | undefined>();
  const [pickerOpen, setPickerOpen] = useState(false);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const wasPickerOpenRef = useRef(false);

  const blurField = useCallback(() => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  useEffect(() => {
    if (wasPickerOpenRef.current && !pickerOpen) {
      blurField();
      const timerId = setTimeout(blurField, 250);
      wasPickerOpenRef.current = false;
      return () => clearTimeout(timerId);
    }
    wasPickerOpenRef.current = pickerOpen;
  }, [pickerOpen, blurField]);

  useEffect(() => {
    if (!value) {
      setDisplayText((prev) =>
        parseDisplayToIsoDate(prev, displayFormat) !== undefined ? "" : prev,
      );
      return;
    }
    if (parseIsoDate(value)) {
      const expectedDisplay = formatDateDisplay(value, displayFormat);
      setDisplayText((prev) =>
        prev === expectedDisplay ? prev : expectedDisplay,
      );
    }
  }, [value, displayFormat]);

  const clampDraftDate = useCallback(
    (year: number, monthIndex: number, day: number) =>
      clampDateComponents(
        year,
        monthIndex,
        day,
        minDateKey,
        maxDateKey,
        minYear,
        maxYear,
      ),
    [minDateKey, maxDateKey, minYear, maxYear],
  );

  const resolvedOutOfRangeMessage = useMemo(() => {
    if (outOfRangeMessage) return outOfRangeMessage;
    return `Date must be between ${formatDateDisplay(minDateKey, displayFormat)} and ${formatDateDisplay(maxDateKey, displayFormat)}`;
  }, [outOfRangeMessage, minDateKey, maxDateKey, displayFormat]);

  const handleTextInput = useCallback(
    (raw: string) => {
      const formatted = formatDateInputMask(raw, displayFormat);
      setDisplayText(formatted);
      if (formatted.length < 10) {
        setInternalError(undefined);
        if (value !== "") {
          onChange("");
        }
        return;
      }

      const iso = parseDisplayToIsoDate(formatted, displayFormat);
      if (!iso) {
        setInternalError(invalidDateMessage);
        if (value !== "") {
          onChange("");
        }
        return;
      }

      if (iso < minDateKey || iso > maxDateKey) {
        setInternalError(resolvedOutOfRangeMessage);
        if (value !== "") {
          onChange("");
        }
        return;
      }

      const customError = validate?.(iso);
      if (customError) {
        setInternalError(customError);
        if (value !== "") {
          onChange("");
        }
        return;
      }

      setInternalError(undefined);
      onChange(iso);
    },
    [
      displayFormat,
      value,
      onChange,
      invalidDateMessage,
      minDateKey,
      maxDateKey,
      resolvedOutOfRangeMessage,
      validate,
    ],
  );

  const getSeedParsedDate = useCallback(() => {
    const parsedValue = parseIsoDate(value);
    const seed = parsedValue ?? defaultPickerParsed;
    return clampDraftDate(seed.year, seed.monthIndex, seed.day);
  }, [value, defaultPickerParsed, clampDraftDate]);

  const getSeedIsoDate = useCallback(() => {
    const seed = getSeedParsedDate();
    return toIsoDate(seed.year, seed.month, seed.day);
  }, [getSeedParsedDate]);

  const openPicker = useCallback(
    (
      onBeforeOpen?: (seed: {
        year: number;
        month: number;
        day: number;
      }) => void,
    ) => {
      if (!enabled) return;
      blurField();
      const clamped = getSeedParsedDate();
      onBeforeOpen?.(clamped);
      setPickerOpen(true);
    },
    [enabled, blurField, getSeedParsedDate],
  );

  const closePicker = useCallback(() => {
    setPickerOpen(false);
  }, []);

  const commitIsoDate = useCallback(
    (isoDate: string) => {
      blurField();
      const formatted = formatDateDisplay(isoDate, displayFormat);

      if (isoDate < minDateKey || isoDate > maxDateKey) {
        setInternalError(resolvedOutOfRangeMessage);
        setDisplayText(formatted);
        if (value !== "") {
          onChange("");
        }
        setPickerOpen(false);
        return;
      }

      const customError = validate?.(isoDate);
      if (customError) {
        setInternalError(customError);
        setDisplayText(formatted);
        if (value !== "") {
          onChange("");
        }
        setPickerOpen(false);
        return;
      }

      setInternalError(undefined);
      setDisplayText(formatted);
      onChange(isoDate);
      setPickerOpen(false);
    },
    [
      blurField,
      displayFormat,
      minDateKey,
      maxDateKey,
      resolvedOutOfRangeMessage,
      validate,
      value,
      onChange,
    ],
  );

  return {
    minDateKey,
    maxDateKey,
    minYear,
    maxYear,
    defaultPickerParsed,
    displayText,
    effectiveErrorText: errorText ?? internalError,
    pickerOpen,
    setPickerOpen,
    inputRef,
    blurField,
    clampDraftDate,
    handleTextInput,
    getSeedParsedDate,
    getSeedIsoDate,
    openPicker,
    closePicker,
    commitIsoDate,
  };
}

export interface DatePickerInputShellProps {
  displayText: string;
  onChangeText: (raw: string) => void;
  label: string;
  hintText?: string;
  displayFormat: DateDisplayFormat;
  helperText?: string;
  effectiveErrorText?: string;
  enabled: boolean;
  labelBackgroundColor?: string;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
  pickerOpen: boolean;
  onOpenPicker: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
  children?: ReactNode;
}

/**
 * Shared masked text input + calendar trigger button + helper caption wrapper.
 */
export function DatePickerInputShell({
  displayText,
  onChangeText,
  label,
  hintText,
  displayFormat,
  helperText,
  effectiveErrorText,
  enabled,
  labelBackgroundColor,
  inputRef,
  pickerOpen,
  onOpenPicker,
  style,
  testID,
  accessibilityLabel,
  children,
}: DatePickerInputShellProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[sharedStyles.wrapper, style]}>
      <AppTextField
        value={displayText}
        onChangeText={onChangeText}
        label={label}
        hintText={hintText ?? displayFormat}
        keyboardType="number-pad"
        maxLength={10}
        enabled={enabled}
        errorText={effectiveErrorText}
        labelBackgroundColor={labelBackgroundColor}
        inputRef={inputRef}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        suffixIcon={
          <Pressable
            onPress={onOpenPicker}
            disabled={!enabled}
            hitSlop={8}
            accessibilityRole="button"
            {...testProps(
              testID ? `${testID}_toggle_btn` : undefined,
              `Open ${label} calendar`,
            )}
            style={({ pressed }) => [
              sharedStyles.calendarBtn,
              (pickerOpen || pressed) && {
                backgroundColor: colors.primaryContainer,
              },
            ]}
          >
            <AppIcon
              name="calendar-month-outline"
              size={20}
              color={
                pickerOpen ? colors.onPrimaryContainer : colors.onSurfaceVariant
              }
            />
          </Pressable>
        }
      />

      {helperText && !effectiveErrorText ? (
        <AppText
          variant="bodySmall"
          color="onSurfaceVariant"
          testID={testID ? `${testID}_helper` : undefined}
          style={sharedStyles.helperText}
        >
          {helperText}
        </AppText>
      ) : null}

      {children}
    </View>
  );
}

const sharedStyles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  calendarBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  helperText: {
    marginTop: 4,
    marginLeft: 4,
  },
});
