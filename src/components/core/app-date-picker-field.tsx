import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  type TextInput,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

import { testProps, viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppBottomSheet } from "./app-bottom-sheet";
import { AppButton } from "./app-button";
import { AppIcon } from "./app-icon";
import { AppText } from "./app-text";
import { AppTextField } from "./app-text-field";

export type DateDisplayFormat = "MM/DD/YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD";

export interface ParsedIsoDate {
  year: number;
  monthIndex: number; // 0-based (0 = January)
  day: number;
}

const DEFAULT_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const ITEM_HEIGHT = 40;
const VISIBLE_ITEMS = 7;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const VERTICAL_PADDING = (PICKER_HEIGHT - ITEM_HEIGHT) / 2;
const FADE_SLICE_OPACITIES = [
  0.96, 0.88, 0.76, 0.62, 0.46, 0.32, 0.2, 0.1, 0.04, 0,
] as const;

function isValidCalendarDate(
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

function getDaysInMonth(year: number, monthIndex: number): number {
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

interface WheelOption<T extends string | number> {
  value: T;
  label: string;
}

interface WheelItemProps<T extends string | number> {
  option: WheelOption<T>;
  index: number;
  scrollY: SharedValue<number>;
  textColor: string;
  align: "left" | "center" | "right";
  onPress: (index: number) => void;
  testID?: string;
}

function WheelItem<T extends string | number>({
  option,
  index,
  scrollY,
  textColor,
  align,
  onPress,
  testID,
}: WheelItemProps<T>) {
  const animatedStyle = useAnimatedStyle(() => {
    const centerOffset = index * ITEM_HEIGHT;
    const distance = (scrollY.value - centerOffset) / ITEM_HEIGHT;

    const opacity = interpolate(
      distance,
      [-3, -2, -1, 0, 1, 2, 3],
      [0.16, 0.36, 0.62, 1, 0.62, 0.36, 0.16],
      "clamp",
    );
    const scale = interpolate(
      distance,
      [-3, -2, -1, 0, 1, 2, 3],
      [0.74, 0.82, 0.92, 1.06, 0.92, 0.82, 0.74],
      "clamp",
    );
    const rotateXDeg = interpolate(
      distance,
      [-3, -2, -1, 0, 1, 2, 3],
      [54, 38, 18, 0, -18, -38, -54],
      "clamp",
    );
    const translateY = interpolate(
      distance,
      [-3, -2, -1, 0, 1, 2, 3],
      [-10, -4, -1, 0, 1, 4, 10],
      "clamp",
    );

    return {
      opacity,
      transform: [
        { perspective: 800 },
        { translateY },
        { rotateX: `${rotateXDeg}deg` },
        { scale },
      ],
    };
  });

  const justifyContent =
    align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  return (
    <Pressable
      onPress={() => onPress(index)}
      accessibilityRole="button"
      {...testProps(testID, option.label)}
      style={[styles.wheelItem, { justifyContent }]}
    >
      <Animated.View style={animatedStyle}>
        <AppText
          variant="titleMedium"
          weight="medium"
          color={textColor}
          numberOfLines={1}
          style={[styles.wheelItemText, { textAlign: align }]}
        >
          {option.label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

interface WheelColumnProps<T extends string | number> {
  options: WheelOption<T>[];
  selectedValue: T;
  onSelectValue: (value: T) => void;
  textColor: string;
  align?: "left" | "center" | "right";
  flex?: number;
  accessibilityLabel: string;
  testIDPrefix?: string;
}

function WheelColumn<T extends string | number>({
  options,
  selectedValue,
  onSelectValue,
  textColor,
  align = "center",
  flex = 1,
  accessibilityLabel,
  testIDPrefix,
}: WheelColumnProps<T>) {
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollY = useSharedValue(0);
  const isDraggingRef = useRef(false);
  const lastCommittedIndexRef = useRef(-1);

  const selectedIndex = useMemo(() => {
    const idx = options.findIndex((o) => o.value === selectedValue);
    return idx >= 0 ? idx : 0;
  }, [options, selectedValue]);

  const scrollToIndex = useCallback(
    (index: number, animated: boolean) => {
      const clamped = Math.max(0, Math.min(options.length - 1, index));
      const y = clamped * ITEM_HEIGHT;
      if (!animated) {
        scrollY.value = y;
      }
      scrollRef.current?.scrollTo({ y, animated });
    },
    [options.length, scrollY],
  );

  useEffect(() => {
    if (isDraggingRef.current) return;
    if (lastCommittedIndexRef.current === selectedIndex) return;
    lastCommittedIndexRef.current = selectedIndex;

    const frameId = requestAnimationFrame(() => {
      scrollToIndex(selectedIndex, false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [selectedIndex, scrollToIndex]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const commitOffset = useCallback(
    (offsetY: number) => {
      const rawIndex = Math.round(offsetY / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(options.length - 1, rawIndex));
      lastCommittedIndexRef.current = clampedIndex;
      const option = options[clampedIndex];
      if (option && option.value !== selectedValue) {
        onSelectValue(option.value);
      }
    },
    [options, selectedValue, onSelectValue],
  );

  const handleScrollBeginDrag = () => {
    isDraggingRef.current = true;
  };

  const handleScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocityY = e.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocityY) < 0.05) {
      isDraggingRef.current = false;
      commitOffset(e.nativeEvent.contentOffset.y);
    }
  };

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    isDraggingRef.current = false;
    commitOffset(e.nativeEvent.contentOffset.y);
  };

  const handleItemPress = (index: number) => {
    isDraggingRef.current = false;
    lastCommittedIndexRef.current = index;
    scrollToIndex(index, true);
    const option = options[index];
    if (option && option.value !== selectedValue) {
      onSelectValue(option.value);
    }
  };

  return (
    <View style={[styles.wheelColumn, { flex }]}>
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        bounces
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        contentContainerStyle={styles.wheelContent}
        accessibilityLabel={accessibilityLabel}
      >
        {options.map((option, index) => (
          <WheelItem
            key={String(option.value)}
            option={option}
            index={index}
            scrollY={scrollY}
            textColor={textColor}
            align={align}
            onPress={handleItemPress}
            testID={
              testIDPrefix
                ? `${testIDPrefix}_${String(option.value)}`
                : undefined
            }
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function WheelFadeOverlay({
  color,
  edge,
}: {
  color: string;
  edge: "top" | "bottom";
}) {
  const opacities =
    edge === "top" ? FADE_SLICE_OPACITIES : [...FADE_SLICE_OPACITIES].reverse();

  return (
    <View
      pointerEvents="none"
      style={[
        styles.fadeOverlay,
        edge === "top" ? styles.fadeTop : styles.fadeBottom,
      ]}
    >
      {opacities.map((opacity, index) => (
        <View
          key={index}
          style={[styles.fadeSlice, { backgroundColor: color, opacity }]}
        />
      ))}
    </View>
  );
}

export interface AppDatePickerFieldProps {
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
  /** Visual date mask and wheel column ordering. Defaults to `"MM/DD/YYYY"`. */
  displayFormat?: DateDisplayFormat;
  /** Minimum selectable/valid date in ISO `YYYY-MM-DD` format. */
  minDate?: string;
  /** Maximum selectable/valid date in ISO `YYYY-MM-DD` format. */
  maxDate?: string;
  /** Initial wheel position (ISO `YYYY-MM-DD`) when opening the picker with no value. */
  initialPickerDate?: string;
  /** Title shown in the bottom sheet header. Defaults to `label`. */
  pickerTitle?: string;
  /** Confirm button label inside the bottom sheet. Defaults to `"Confirm"`. */
  confirmLabel?: string;
  /** Cancel button label inside the bottom sheet. Defaults to `"Cancel"`. */
  cancelLabel?: string;
  /** Error message when a typed date is not a valid calendar date. */
  invalidDateMessage?: string;
  /** Error message when a typed date falls outside `[minDate, maxDate]`. */
  outOfRangeMessage?: string;
  /** 12 month labels starting from January. Defaults to English month names. */
  monthNames?: readonly string[];
  /** Column accessibility labels (`day`, `month`, `year`). */
  columnLabels?: { day: string; month: string; year: string };
  /** Optional custom validation hook receiving a valid ISO `YYYY-MM-DD` date. */
  validate?: (isoDate: string) => string | undefined;
  /** Optional trailing text displayed inside the picker's summary card. */
  formatSummaryDetail?: (draftIsoDate: string) => string | undefined;
  /** Whether to show the summary card above the wheel. Defaults to true only when `formatSummaryDetail` returns text. */
  showSummaryCard?: boolean;
  enabled?: boolean;
  labelBackgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Date input field combining masked keyboard entry with a 3-column bottom-sheet
 * wheel picker. Always stores and emits normalized ISO `YYYY-MM-DD` strings.
 */
export function AppDatePickerField({
  value,
  onChange,
  label = "Date",
  hintText,
  helperText,
  errorText,
  displayFormat = "MM/DD/YYYY",
  minDate,
  maxDate,
  initialPickerDate,
  pickerTitle,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  invalidDateMessage = "Invalid date",
  outOfRangeMessage,
  monthNames = DEFAULT_MONTH_NAMES,
  columnLabels = { day: "Day", month: "Month", year: "Year" },
  validate,
  formatSummaryDetail,
  showSummaryCard,
  enabled = true,
  labelBackgroundColor,
  style,
  testID,
  accessibilityLabel,
}: AppDatePickerFieldProps) {
  const { colors } = useAppTheme();

  const { minDateKey, maxDateKey, minYear, maxYear, defaultPickerParsed } =
    useMemo(() => {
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
        ? toIsoDate(
            parsedInitial.year,
            parsedInitial.monthIndex,
            parsedInitial.day,
          )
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
    }, [minDate, maxDate, initialPickerDate]);

  const [displayText, setDisplayText] = useState(() =>
    formatDateDisplay(value, displayFormat),
  );
  const [internalError, setInternalError] = useState<string | undefined>();
  const [pickerOpen, setPickerOpen] = useState(false);

  const [draftYear, setDraftYear] = useState(defaultPickerParsed.year);
  const [draftMonth, setDraftMonth] = useState(defaultPickerParsed.monthIndex);
  const [draftDay, setDraftDay] = useState(defaultPickerParsed.day);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const wasPickerOpenRef = useRef(false);

  const blurField = () => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  };

  useEffect(() => {
    if (wasPickerOpenRef.current && !pickerOpen) {
      blurField();
      const timerId = setTimeout(blurField, 250);
      wasPickerOpenRef.current = false;
      return () => clearTimeout(timerId);
    }
    wasPickerOpenRef.current = pickerOpen;
  }, [pickerOpen]);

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
    (year: number, monthIndex: number, day: number) => {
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
    },
    [minYear, maxYear, minDateKey, maxDateKey],
  );

  const yearOptions = useMemo<WheelOption<number>[]>(() => {
    const items: WheelOption<number>[] = [];
    for (let y = minYear; y <= maxYear; y++) {
      items.push({ value: y, label: String(y) });
    }
    return items;
  }, [minYear, maxYear]);

  const monthOptions = useMemo<WheelOption<number>[]>(() => {
    const minMonth =
      draftYear === minYear ? Number(minDateKey.slice(5, 7)) - 1 : 0;
    const maxMonth =
      draftYear === maxYear ? Number(maxDateKey.slice(5, 7)) - 1 : 11;
    const items: WheelOption<number>[] = [];
    for (let m = minMonth; m <= maxMonth; m++) {
      items.push({ value: m, label: monthNames[m] ?? String(m + 1) });
    }
    return items;
  }, [draftYear, minYear, maxYear, minDateKey, maxDateKey, monthNames]);

  const dayOptions = useMemo<WheelOption<number>[]>(() => {
    const minMonth =
      draftYear === minYear ? Number(minDateKey.slice(5, 7)) - 1 : 0;
    const maxMonth =
      draftYear === maxYear ? Number(maxDateKey.slice(5, 7)) - 1 : 11;
    const maxDaysInMonth = getDaysInMonth(draftYear, draftMonth);
    const minDay =
      draftYear === minYear && draftMonth === minMonth
        ? Number(minDateKey.slice(8, 10))
        : 1;
    const maxDay =
      draftYear === maxYear && draftMonth === maxMonth
        ? Math.min(maxDaysInMonth, Number(maxDateKey.slice(8, 10)))
        : maxDaysInMonth;
    const items: WheelOption<number>[] = [];
    for (let d = minDay; d <= maxDay; d++) {
      items.push({ value: d, label: String(d) });
    }
    return items;
  }, [draftYear, draftMonth, minYear, maxYear, minDateKey, maxDateKey]);

  const resolvedOutOfRangeMessage = useMemo(() => {
    if (outOfRangeMessage) return outOfRangeMessage;
    return `Date must be between ${formatDateDisplay(minDateKey, displayFormat)} and ${formatDateDisplay(maxDateKey, displayFormat)}`;
  }, [outOfRangeMessage, minDateKey, maxDateKey, displayFormat]);

  const handleTextInput = (raw: string) => {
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
  };

  const openPicker = () => {
    if (!enabled) return;
    blurField();
    const parsedValue = parseIsoDate(value);
    const seed = parsedValue ?? defaultPickerParsed;
    const clamped = clampDraftDate(seed.year, seed.monthIndex, seed.day);
    setDraftYear(clamped.year);
    setDraftMonth(clamped.month);
    setDraftDay(clamped.day);
    setPickerOpen(true);
  };

  const handleSelectYear = useCallback(
    (year: number) => {
      const clamped = clampDraftDate(year, draftMonth, draftDay);
      setDraftYear(clamped.year);
      setDraftMonth(clamped.month);
      setDraftDay(clamped.day);
    },
    [clampDraftDate, draftMonth, draftDay],
  );

  const handleSelectMonth = useCallback(
    (month: number) => {
      const clamped = clampDraftDate(draftYear, month, draftDay);
      setDraftYear(clamped.year);
      setDraftMonth(clamped.month);
      setDraftDay(clamped.day);
    },
    [clampDraftDate, draftYear, draftDay],
  );

  const handleSelectDay = useCallback(
    (day: number) => {
      const clamped = clampDraftDate(draftYear, draftMonth, day);
      setDraftDay(clamped.day);
    },
    [clampDraftDate, draftYear, draftMonth],
  );

  const draftIsoDate = useMemo(
    () => toIsoDate(draftYear, draftMonth, draftDay),
    [draftYear, draftMonth, draftDay],
  );
  const draftDisplayDate = useMemo(
    () => formatDateDisplay(draftIsoDate, displayFormat),
    [draftIsoDate, displayFormat],
  );
  const draftSummaryDetail = useMemo(
    () => formatSummaryDetail?.(draftIsoDate),
    [formatSummaryDetail, draftIsoDate],
  );

  const handleConfirm = () => {
    blurField();
    const customError = validate?.(draftIsoDate);
    if (customError) {
      setInternalError(customError);
      setDisplayText(draftDisplayDate);
      if (value !== "") {
        onChange("");
      }
      setPickerOpen(false);
      return;
    }

    setInternalError(undefined);
    setDisplayText(draftDisplayDate);
    onChange(draftIsoDate);
    setPickerOpen(false);
  };

  const effectiveErrorText = errorText ?? internalError;

  const dayColumn = (
    <WheelColumn
      key="day"
      options={dayOptions}
      selectedValue={draftDay}
      onSelectValue={handleSelectDay}
      textColor={colors.onSurface}
      align={displayFormat === "DD/MM/YYYY" ? "right" : "center"}
      flex={0.8}
      accessibilityLabel={columnLabels.day}
      testIDPrefix={testID ? `${testID}_day` : undefined}
    />
  );

  const monthColumn = (
    <WheelColumn
      key="month"
      options={monthOptions}
      selectedValue={draftMonth}
      onSelectValue={handleSelectMonth}
      textColor={colors.onSurface}
      align={displayFormat === "MM/DD/YYYY" ? "right" : "center"}
      flex={1.5}
      accessibilityLabel={columnLabels.month}
      testIDPrefix={testID ? `${testID}_month` : undefined}
    />
  );

  const yearColumn = (
    <WheelColumn
      key="year"
      options={yearOptions}
      selectedValue={draftYear}
      onSelectValue={handleSelectYear}
      textColor={colors.onSurface}
      align={displayFormat === "YYYY-MM-DD" ? "right" : "left"}
      flex={1}
      accessibilityLabel={columnLabels.year}
      testIDPrefix={testID ? `${testID}_year` : undefined}
    />
  );

  const orderedColumns =
    displayFormat === "DD/MM/YYYY"
      ? [dayColumn, monthColumn, yearColumn]
      : displayFormat === "YYYY-MM-DD"
        ? [yearColumn, monthColumn, dayColumn]
        : [monthColumn, dayColumn, yearColumn];

  return (
    <View style={[styles.wrapper, style]}>
      <AppTextField
        value={displayText}
        onChangeText={handleTextInput}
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
            onPress={openPicker}
            disabled={!enabled}
            hitSlop={8}
            accessibilityRole="button"
            {...testProps(
              testID ? `${testID}_toggle_btn` : undefined,
              `Open ${label} calendar`,
            )}
            style={({ pressed }) => [
              styles.calendarBtn,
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
          style={styles.helperText}
        >
          {helperText}
        </AppText>
      ) : null}

      <AppBottomSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={pickerTitle ?? label}
        testID={testID ? `${testID}_picker` : undefined}
      >
        {(showSummaryCard ?? Boolean(draftSummaryDetail)) ? (
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: colors.surfaceContainer,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <AppText
              variant="titleMedium"
              weight="semiBold"
              color="onSurface"
              testID={testID ? `${testID}_picker_summary_date` : undefined}
            >
              {draftDisplayDate}
            </AppText>
            {draftSummaryDetail ? (
              <AppText
                variant="bodyMedium"
                color="onSurfaceVariant"
                testID={testID ? `${testID}_picker_summary_detail` : undefined}
              >
                {draftSummaryDetail}
              </AppText>
            ) : null}
          </View>
        ) : null}

        <View
          style={styles.wheelContainer}
          {...viewTestProps(testID ? `${testID}_wheel` : undefined)}
        >
          <View
            pointerEvents="none"
            style={[
              styles.selectionHighlight,
              { backgroundColor: colors.surfaceContainerHighest },
            ]}
          />

          <View style={styles.wheelColumns}>{orderedColumns}</View>

          <WheelFadeOverlay color={colors.surfaceContainerLow} edge="top" />
          <WheelFadeOverlay color={colors.surfaceContainerLow} edge="bottom" />
        </View>

        <View style={styles.footerActions}>
          <AppButton
            label={cancelLabel}
            variant="outlined"
            onPress={() => setPickerOpen(false)}
            style={styles.footerButton}
            testID={testID ? `${testID}_cancel` : undefined}
          />
          <AppButton
            label={confirmLabel}
            variant="filled"
            leftIcon="check"
            onPress={handleConfirm}
            style={styles.footerButton}
            testID={testID ? `${testID}_confirm` : undefined}
          />
        </View>
      </AppBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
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
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  wheelContainer: {
    position: "relative",
    height: PICKER_HEIGHT,
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 20,
  },
  selectionHighlight: {
    position: "absolute",
    left: 4,
    right: 4,
    top: VERTICAL_PADDING,
    height: ITEM_HEIGHT,
    borderRadius: 999,
  },
  wheelColumns: {
    flexDirection: "row",
    height: PICKER_HEIGHT,
    paddingHorizontal: 16,
  },
  wheelColumn: {
    height: PICKER_HEIGHT,
  },
  wheelContent: {
    paddingVertical: VERTICAL_PADDING,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  wheelItemText: {
    fontSize: 18,
    lineHeight: 22,
  },
  fadeOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    height: ITEM_HEIGHT * 1.4,
    flexDirection: "column",
  },
  fadeTop: {
    top: 0,
  },
  fadeBottom: {
    bottom: 0,
  },
  fadeSlice: {
    flex: 1,
  },
  footerActions: {
    flexDirection: "row",
    gap: 12,
  },
  footerButton: {
    flex: 1,
  },
});
