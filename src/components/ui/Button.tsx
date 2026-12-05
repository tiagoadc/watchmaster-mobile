import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii } from '../../theme';
import { typography } from '../../lib/typography';

type ButtonVariant = 'primary' | 'secondary' | 'premium' | 'gold' | 'destructive' | 'ghost';

type ButtonProps = PressableProps & {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

const HEIGHT = 46;

export function Button({
  label,
  variant = 'primary',
  loading,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const palette = {
    primary: {
      bg: colors.primary,
      border: colors.primary,
      text: colors.textOnBrand,
      indicator: colors.ivoryLight,
    },
    secondary: {
      bg: colors.ivoryLight,
      border: colors.primary,
      text: colors.primary,
      indicator: colors.primary,
    },
    premium: {
      bg: colors.primary,
      border: colors.gold,
      text: colors.textOnBrand,
      indicator: colors.gold,
    },
    gold: {
      bg: colors.gold,
      border: colors.gold,
      text: colors.primaryDark,
      indicator: colors.primaryDark,
    },
    destructive: {
      bg: colors.ivoryLight,
      border: colors.danger,
      text: colors.danger,
      indicator: colors.danger,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.primary,
      indicator: colors.primary,
    },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          minHeight: HEIGHT,
          borderRadius: radii.md,
          borderWidth: variant === 'ghost' ? 0 : 1,
          borderColor: palette.border,
          backgroundColor: palette.bg,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 18,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
        },
        variant === 'premium'
          ? { borderBottomWidth: 2, borderBottomColor: colors.gold }
          : null,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={palette.indicator} />
      ) : (
        <Text
          style={[
            typography.button,
            {
              color: palette.text,
              textTransform: 'uppercase',
            },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
