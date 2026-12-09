import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { testProps, viewTestProps } from "@/constants/test-ids";
import { useAppTheme } from "@/theme";

import { AppButton } from "../app-button";
import { AppIcon } from "../app-icon";
import { AppText } from "../app-text";
import {
  formatLocalDateKey,
  getDaysInMonth,
  parseIsoDate,
  toIsoDate,
} from "../date-picker-shared";
import type { PlatformDatePickerProps } from "./types";

const MONTH_NAMES = [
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

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAY_SHORT_NAMES = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"] as const;

function formatHeadlineDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return "";
  const local = new Date(parsed.year, parsed.monthIndex, parsed.day, 12, 0, 0);
  const weekday = WEEKDAY_SHORT_NAMES[local.getDay()];
  const month = MONTH_SHORT_NAMES[parsed.monthIndex];
  return `${weekday}, ${month} ${parsed.day}, ${parsed.year}`;
}

/**
 * Web/default fallback: Material 3 calendar modal fully themed with `useAppTheme()`.
 */
export function PlatformDatePicker({
  visible,
  seedIsoDate,
  minDateKey,
  maxDateKey,
  title,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onDismiss,
  testID,
}: PlatformDatePickerProps) {
  const { colors } = useAppTheme();

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const minParts = useMemo(() => parseIsoDate(minDateKey)!, [minDateKey]);
  const maxParts = useMemo(() => parseIsoDate(maxDateKey)!, [maxDateKey]);

  const [draftIsoDate, setDraftIsoDate] = useState(seedIsoDate);
  const [viewYear, setViewYear] = useState(
    () => parseIsoDate(seedIsoDate)?.year ?? currentYear,
  );
  const [viewMonth, setViewMonth] = useState(
    () => parseIsoDate(seedIsoDate)?.monthIndex ?? 0,
  );
  const [mode, setMode] = useState<"calendar" | "year">("calendar");

  useEffect(() => {
    if (!visible) return;
    setDraftIsoDate(seedIsoDate);
    const parsed = parseIsoDate(seedIsoDate);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.monthIndex);
    }
    setMode("calendar");
  }, [visible, seedIsoDate]);

  const canGoPrev =
    viewYear > minParts.year ||
    (viewYear === minParts.year && viewMonth > minParts.monthIndex);
  const canGoNext =
    viewYear < maxParts.year ||
    (viewYear === maxParts.year && viewMonth < maxParts.monthIndex);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarWeeks = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = getDaysInMonth(viewYear, viewMonth);
    const cells: (number | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      cells.push(day);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const weeks: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }, [viewYear, viewMonth]);

  const yearRows = useMemo(() => {
    const years: number[] = [];
    for (let y = minParts.year; y <= maxParts.year; y++) {
      years.push(y);
    }
    const rows: number[][] = [];
    for (let i = 0; i < years.length; i += 3) {
      rows.push(years.slice(i, i + 3));
    }
    return rows;
  }, [minParts.year, maxParts.year]);

  const handleSelectYear = (year: number) => {
    const minMonth = year === minParts.year ? minParts.monthIndex : 0;
    const maxMonth = year === maxParts.year ? maxParts.monthIndex : 11;
    setViewYear(year);
    setViewMonth((m) => Math.max(minMonth, Math.min(maxMonth, m)));
    setMode("calendar");
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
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
            {
              backgroundColor: colors.surfaceContainerHigh,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <View
            style={[
              styles.header,
              { borderBottomColor: colors.outlineVariant },
            ]}
          >
            {title ? (
              <AppText variant="labelMedium" color="onSurfaceVariant">
                {title}
              </AppText>
            ) : null}
            <AppText
              variant="headlineSmall"
              weight="semiBold"
              color="onSurface"
              style={styles.headlineDate}
            >
              {formatHeadlineDate(draftIsoDate)}
            </AppText>
          </View>

          <View style={styles.controlsRow}>
            <Pressable
              onPress={() =>
                setMode((prev) => (prev === "calendar" ? "year" : "calendar"))
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.monthYearButton,
                pressed && { backgroundColor: colors.surfaceContainerHighest },
              ]}
            >
              <AppText
                variant="labelLarge"
                weight="semiBold"
                color="onSurfaceVariant"
              >
                {`${MONTH_NAMES[viewMonth]} ${viewYear}`}
              </AppText>
              <AppIcon
                name={mode === "year" ? "menu-up" : "menu-down"}
                size={20}
                color={colors.onSurfaceVariant}
              />
            </Pressable>

            {mode === "calendar" ? (
              <View style={styles.navArrows}>
                <Pressable
                  onPress={handlePrevMonth}
                  disabled={!canGoPrev}
                  accessibilityRole="button"
                  {...testProps(
                    testID ? `${testID}_prev_month` : undefined,
                    "Previous month",
                  )}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    !canGoPrev && styles.disabledArrow,
                    pressed && {
                      backgroundColor: colors.surfaceContainerHighest,
                    },
                  ]}
                >
                  <AppIcon
                    name="chevron-left"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
                <Pressable
                  onPress={handleNextMonth}
                  disabled={!canGoNext}
                  accessibilityRole="button"
                  {...testProps(
                    testID ? `${testID}_next_month` : undefined,
                    "Next month",
                  )}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    !canGoNext && styles.disabledArrow,
                    pressed && {
                      backgroundColor: colors.surfaceContainerHighest,
                    },
                  ]}
                >
                  <AppIcon
                    name="chevron-right"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
              </View>
            ) : null}
          </View>

          {mode === "year" ? (
            <ScrollView
              style={styles.yearScroll}
              showsVerticalScrollIndicator={false}
            >
              {yearRows.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.yearRow}>
                  {row.map((year) => {
                    const isSelectedYear = year === viewYear;
                    const isCurrentYear = year === currentYear;
                    return (
                      <Pressable
                        key={year}
                        onPress={() => handleSelectYear(year)}
                        accessibilityRole="button"
                        style={[
                          styles.yearCell,
                          isSelectedYear && {
                            backgroundColor: colors.primary,
                          },
                          !isSelectedYear &&
                            isCurrentYear && {
                              borderWidth: 1,
                              borderColor: colors.primary,
                            },
                        ]}
                      >
                        <AppText
                          variant="bodyMedium"
                          weight={isSelectedYear ? "semiBold" : "medium"}
                          color={
                            isSelectedYear
                              ? colors.onPrimary
                              : isCurrentYear
                                ? colors.primary
                                : colors.onSurface
                          }
                        >
                          {String(year)}
                        </AppText>
                      </Pressable>
                    );
                  })}
                  {row.length < 3
                    ? Array.from({ length: 3 - row.length }).map((_, idx) => (
                        <View key={`empty_${idx}`} style={styles.yearSpacer} />
                      ))
                    : null}
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.calendarBody}>
              <View style={styles.weekRow}>
                {WEEKDAY_INITIALS.map((dayInitial, idx) => (
                  <View key={idx} style={styles.dayCellSlot}>
                    <AppText
                      variant="labelMedium"
                      color="onSurfaceVariant"
                      style={styles.weekdayLabel}
                    >
                      {dayInitial}
                    </AppText>
                  </View>
                ))}
              </View>

              {calendarWeeks.map((week, weekIdx) => (
                <View key={weekIdx} style={styles.weekRow}>
                  {week.map((day, dayIdx) => {
                    if (day === null) {
                      return <View key={dayIdx} style={styles.dayCellSlot} />;
                    }
                    const iso = toIsoDate(viewYear, viewMonth, day);
                    const isDisabled = iso < minDateKey || iso > maxDateKey;
                    const isSelected = iso === draftIsoDate;
                    const isToday = iso === todayKey;

                    return (
                      <View key={dayIdx} style={styles.dayCellSlot}>
                        <Pressable
                          onPress={() => setDraftIsoDate(iso)}
                          disabled={isDisabled}
                          accessibilityRole="button"
                          {...testProps(
                            testID ? `${testID}_day_${iso}` : undefined,
                            iso,
                          )}
                          style={({ pressed }) => [
                            styles.dayButton,
                            isSelected && {
                              backgroundColor: colors.primary,
                            },
                            !isSelected &&
                              isToday && {
                                borderWidth: 1,
                                borderColor: colors.primary,
                              },
                            !isSelected &&
                              pressed &&
                              !isDisabled && {
                                backgroundColor: colors.surfaceContainerHighest,
                              },
                            isDisabled && styles.disabledDay,
                          ]}
                        >
                          <AppText
                            variant="bodyMedium"
                            weight={
                              isSelected || isToday ? "semiBold" : "regular"
                            }
                            color={
                              isSelected
                                ? colors.onPrimary
                                : isToday
                                  ? colors.primary
                                  : isDisabled
                                    ? colors.onSurfaceVariant
                                    : colors.onSurface
                            }
                          >
                            {String(day)}
                          </AppText>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          )}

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
              onPress={() => onConfirm(draftIsoDate)}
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
    padding: 20,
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
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    gap: 4,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headlineDate: {
    lineHeight: 30,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  monthYearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  navArrows: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledArrow: {
    opacity: 0.35,
  },
  calendarBody: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    minHeight: 268,
  },
  weekRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  dayCellSlot: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  weekdayLabel: {
    textAlign: "center",
  },
  dayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledDay: {
    opacity: 0.35,
  },
  yearScroll: {
    height: 268,
    paddingHorizontal: 16,
  },
  yearRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  yearCell: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  yearSpacer: {
    flex: 1,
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
