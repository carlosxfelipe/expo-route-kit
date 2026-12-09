export type IosNativeDatePickerStyle = "graphical" | "wheel";
export type AndroidNativeDatePickerVariant = "picker" | "input";

export interface PlatformDatePickerProps {
  visible: boolean;
  seedIsoDate: string;
  minDateKey: string;
  maxDateKey: string;
  title: string;
  confirmLabel: string;
  cancelLabel: string;
  iosPickerStyle: IosNativeDatePickerStyle;
  iosLocale?: string;
  androidVariant: AndroidNativeDatePickerVariant;
  onConfirm: (isoDate: string) => void;
  onDismiss: () => void;
  testID?: string;
}
