import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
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
import { AppText } from "./app-text";
import {
  type BaseDatePickerFieldProps,
  type DateDisplayFormat,
  DatePickerInputShell,
  formatDateDisplay,
  formatDateInputMask,
  formatLocalDateKey,
  getDaysInMonth,
  parseDisplayToIsoDate,
  parseIsoDate,
  type ParsedIsoDate,
  toIsoDate,
  useDatePickerField,
} from "./date-picker-shared";

export {
  type DateDisplayFormat,
  formatDateDisplay,
  formatDateInputMask,
  formatLocalDateKey,
  parseDisplayToIsoDate,
  parseIsoDate,
  type ParsedIsoDate,
  toIsoDate,
};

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

export interface AppDatePickerFieldProps extends BaseDatePickerFieldProps {
  /** 12 month labels starting from January. Defaults to English month names. */
  monthNames?: readonly string[];
  /** Column accessibility labels (`day`, `month`, `year`). */
  columnLabels?: { day: string; month: string; year: string };
  /** Optional trailing text displayed inside the picker's summary card. */
  formatSummaryDetail?: (draftIsoDate: string) => string | undefined;
  /** Whether to show the summary card above the wheel. Defaults to true only when `formatSummaryDetail` returns text. */
  showSummaryCard?: boolean;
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

  const {
    minDateKey,
    maxDateKey,
    minYear,
    maxYear,
    defaultPickerParsed,
    displayText,
    effectiveErrorText,
    pickerOpen,
    inputRef,
    clampDraftDate,
    handleTextInput,
    openPicker: openSharedPicker,
    closePicker,
    commitIsoDate,
  } = useDatePickerField({
    value,
    onChange,
    errorText,
    displayFormat,
    minDate,
    maxDate,
    initialPickerDate,
    invalidDateMessage,
    outOfRangeMessage,
    validate,
    enabled,
  });

  const [draftYear, setDraftYear] = useState(defaultPickerParsed.year);
  const [draftMonth, setDraftMonth] = useState(defaultPickerParsed.monthIndex);
  const [draftDay, setDraftDay] = useState(defaultPickerParsed.day);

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

  const openPicker = () => {
    openSharedPicker((clamped) => {
      setDraftYear(clamped.year);
      setDraftMonth(clamped.month);
      setDraftDay(clamped.day);
    });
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
    commitIsoDate(draftIsoDate);
  };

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
    <DatePickerInputShell
      displayText={displayText}
      onChangeText={handleTextInput}
      label={label}
      hintText={hintText}
      displayFormat={displayFormat}
      helperText={helperText}
      effectiveErrorText={effectiveErrorText}
      enabled={enabled}
      labelBackgroundColor={labelBackgroundColor}
      inputRef={inputRef}
      pickerOpen={pickerOpen}
      onOpenPicker={openPicker}
      style={style}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
    >
      <AppBottomSheet
        visible={pickerOpen}
        onClose={closePicker}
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
            onPress={closePicker}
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
    </DatePickerInputShell>
  );
}

const styles = StyleSheet.create({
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
