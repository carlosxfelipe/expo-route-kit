import { useState } from "react";

import {
  type BaseDatePickerFieldProps,
  DatePickerInputShell,
  toIsoDate,
  useDatePickerField,
} from "./date-picker-shared";
import { PlatformDatePicker } from "./native-date-picker/platform-date-picker";
import type {
  AndroidNativeDatePickerVariant,
  IosNativeDatePickerStyle,
} from "./native-date-picker/types";

export type {
  AndroidNativeDatePickerVariant,
  IosNativeDatePickerStyle,
} from "./native-date-picker/types";

export interface AppDatePickerFieldProps extends BaseDatePickerFieldProps {
  /** SwiftUI DatePicker presentation style on iOS. Defaults to `"graphical"`. */
  iosPickerStyle?: IosNativeDatePickerStyle;
  /** Locale identifier passed to SwiftUI `DatePicker` on iOS. Defaults to `"en_US"`. */
  iosLocale?: string;
  /** Material 3 DatePickerDialog display mode on Android. Defaults to `"picker"`. */
  androidVariant?: AndroidNativeDatePickerVariant;
}

/**
 * Date input field combining masked keyboard entry with each platform's native
 * date picker (`@expo/ui/jetpack-compose` on Android, `@expo/ui/swift-ui` on iOS,
 * and a themed Material 3 calendar modal on Web). Always stores and emits ISO `YYYY-MM-DD`.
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
  validate,
  enabled = true,
  labelBackgroundColor,
  iosPickerStyle = "graphical",
  iosLocale = "en_US",
  androidVariant = "picker",
  style,
  testID,
  accessibilityLabel,
}: AppDatePickerFieldProps) {
  const {
    minDateKey,
    maxDateKey,
    displayText,
    effectiveErrorText,
    pickerOpen,
    inputRef,
    handleTextInput,
    getSeedIsoDate,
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

  const [seedIsoDate, setSeedIsoDate] = useState(getSeedIsoDate);

  const openPicker = () => {
    openSharedPicker((clamped) => {
      setSeedIsoDate(toIsoDate(clamped.year, clamped.month, clamped.day));
    });
  };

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
      <PlatformDatePicker
        visible={pickerOpen}
        seedIsoDate={seedIsoDate}
        minDateKey={minDateKey}
        maxDateKey={maxDateKey}
        title={pickerTitle ?? label}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        iosPickerStyle={iosPickerStyle}
        iosLocale={iosLocale}
        androidVariant={androidVariant}
        onConfirm={commitIsoDate}
        onDismiss={closePicker}
        testID={testID}
      />
    </DatePickerInputShell>
  );
}
