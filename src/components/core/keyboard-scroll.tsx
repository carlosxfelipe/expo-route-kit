import { type ComponentRef, useCallback, useEffect, useRef } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  type ScrollViewProps,
  type StyleProp,
  StyleSheet,
  type TargetedEvent,
  TextInput,
  type ViewStyle,
} from "react-native";

const KEYBOARD_BOTTOM_CLEARANCE = 36;
const KEYBOARD_TOP_CLEARANCE = 16;

/**
 * Tracks a ScrollView's vertical scroll offset and automatically scrolls any
 * focused descendant TextInput into view above the software keyboard.
 */
export function useKeyboardAutoScroll(
  externalOnScroll?: ScrollViewProps["onScroll"],
) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollOffsetRef = useRef(0);
  const keyboardTopRef = useRef<number | null>(null);
  const focusedTargetRef = useRef<unknown>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleScrollIntoView = useCallback((delayMs: number) => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }

    scrollTimerRef.current = setTimeout(() => {
      scrollTimerRef.current = null;

      const keyboardTop = keyboardTopRef.current;
      const scrollNode = scrollRef.current;
      if (keyboardTop == null || !scrollNode) {
        return;
      }

      const focused = TextInput.State.currentlyFocusedInput();
      if (!focused?.measureInWindow || focused !== focusedTargetRef.current) {
        return;
      }

      scrollNode.measureInWindow((_sx, scrollTop) => {
        focused.measureInWindow((_ix, inputY, _iw, inputHeight) => {
          if (inputHeight <= 0) return;

          const bottomOverlap =
            inputY + inputHeight + KEYBOARD_BOTTOM_CLEARANCE - keyboardTop;
          const topOverlap = scrollTop + KEYBOARD_TOP_CLEARANCE - inputY;

          if (bottomOverlap > 0) {
            scrollNode.scrollTo({
              y: Math.max(0, scrollOffsetRef.current + bottomOverlap),
              animated: true,
            });
          } else if (topOverlap > 0) {
            scrollNode.scrollTo({
              y: Math.max(0, scrollOffsetRef.current - topOverlap),
              animated: true,
            });
          }
        });
      });
    }, delayMs);
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      keyboardTopRef.current = event.endCoordinates.screenY;
      scheduleScrollIntoView(Platform.OS === "ios" ? 50 : 80);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardTopRef.current = null;
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, [scheduleScrollIntoView]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
      externalOnScroll?.(event);
    },
    [externalOnScroll],
  );

  const onFocusCapture = useCallback(
    (event: NativeSyntheticEvent<TargetedEvent>) => {
      focusedTargetRef.current = event.target;
      if (keyboardTopRef.current != null) {
        scheduleScrollIntoView(60);
      }
    },
    [scheduleScrollIntoView],
  );

  return {
    scrollRef,
    scrollViewProps: {
      onScroll,
      scrollEventThrottle: 16 as const,
      onFocusCapture,
    },
  };
}

export interface KeyboardAvoidingScrollViewProps extends ScrollViewProps {
  containerStyle?: StyleProp<ViewStyle>;
  keyboardVerticalOffset?: number;
}

/**
 * KeyboardAvoidingView + ScrollView configured for edge-to-edge Android and iOS,
 * automatically scrolling focused inputs clear of the software keyboard.
 */
export function KeyboardAvoidingScrollView({
  containerStyle,
  keyboardVerticalOffset,
  keyboardShouldPersistTaps = "handled",
  onScroll,
  children,
  ...rest
}: KeyboardAvoidingScrollViewProps) {
  const { scrollRef, scrollViewProps } = useKeyboardAutoScroll(onScroll);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "web" ? undefined : "padding"}
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={[styles.flex, containerStyle]}
    >
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        {...rest}
        {...scrollViewProps}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
