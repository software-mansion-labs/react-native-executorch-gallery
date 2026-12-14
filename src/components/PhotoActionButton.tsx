import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CircularProgress } from '@/components/CircularProgress';
import { useCircularButtonPressAnimation } from '@/hooks/useCircularButtonPressAnimation';
import { tokens, useTheme, type Theme } from '@/theme';

/** Circular photo action with a firm, softly dimmed press response. */
export function PhotoActionButton({
  iconName,
  label,
  disabled,
  onPress,
  loading,
  primary,
  size = 'large',
  appearance,
}: {
  iconName: ComponentProps<typeof Ionicons>['name'];
  label: string;
  disabled: boolean;
  onPress: () => void;
  loading?: boolean;
  primary?: boolean;
  size?: 'small' | 'large';
  appearance?: Theme['scheme'];
}) {
  const { colors, iconSize } = useTheme(appearance);
  const small = size === 'small';
  const disabledPrimary = primary && disabled && !loading;
  const foreground = disabledPrimary ? colors.muted : primary ? colors.onAccent : colors.text;
  const background = disabledPrimary
    ? colors.promptDisabledAction
    : primary
      ? colors.accent
      : small
        ? undefined
        : colors.surface;
  const glyphSize = small ? iconSize.medium : iconSize.large;
  const press = useCircularButtonPressAnimation(disabled && !loading);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: !!loading }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        styles.button,
        small ? styles.small : styles.large,
        !disabledPrimary && press.animatedStyle,
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.button,
          small ? styles.smallFace : styles.large,
          { backgroundColor: background },
          small &&
            !primary && { borderColor: colors.promptBorder, borderWidth: borderWidth.hairline },
        ]}
      >
        {loading ? (
          <CircularProgress
            progress={100}
            indeterminate
            size={glyphSize}
            accessible={false}
            appearance={appearance}
            color={primary ? foreground : undefined}
          />
        ) : (
          <Ionicons name={iconName} size={glyphSize} color={foreground} />
        )}
      </View>
    </AnimatedPressable>
  );
}
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const { borderWidth, layout, radius } = tokens;
const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  small: { width: layout.touchTarget, height: layout.touchTarget },
  smallFace: { width: layout.compactPromptActionSize, height: layout.compactPromptActionSize },
  large: { width: layout.photoControlSize, height: layout.photoControlSize },
});
