import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";

import { testProps } from "@/constants/test-ids";
import { type AppColorScheme, type AppTypography, useAppTheme } from "@/theme";

export type AppTextVariant = keyof AppTypography;
export type AppTextWeight =
  "regular" | "medium" | "semiBold" | "bold" | "extraBold";
export type AppTextColor = keyof AppColorScheme | (string & {});

const WEIGHT_MAP: Record<AppTextWeight, TextStyle["fontWeight"]> = {
  regular: "400",
  medium: "500",
  semiBold: "600",
  bold: "700",
  extraBold: "800",
};

export interface AppTextProps extends Omit<TextProps, "style"> {
  variant?: AppTextVariant;
  weight?: AppTextWeight;
  color?: AppTextColor;
  align?: TextStyle["textAlign"];
  style?: StyleProp<TextStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

function resolveTextColor(
  colors: AppColorScheme,
  color?: AppTextColor,
): string | undefined {
  if (!color) return undefined;
  if (Object.prototype.hasOwnProperty.call(colors, color)) {
    return colors[color as keyof AppColorScheme];
  }
  return color;
}

/**
 * Theme-aware text component using the active AppTheme typography and color tokens.
 */
export function AppText({
  variant = "bodyMedium",
  weight,
  color,
  align,
  style,
  testID,
  accessibilityLabel,
  children,
  ...rest
}: AppTextProps) {
  const { colors, typography } = useAppTheme();
  const resolvedColor = resolveTextColor(colors, color);

  return (
    <Text
      {...rest}
      {...testProps(testID, accessibilityLabel)}
      style={[
        typography[variant],
        weight ? { fontWeight: WEIGHT_MAP[weight] } : undefined,
        resolvedColor ? { color: resolvedColor } : undefined,
        align ? { textAlign: align } : undefined,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
