import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, shadows } from '../../theme';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
};

export function Card({ children, style, padded = true }: CardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.ivoryLight,
          borderWidth: 1,
          borderColor: colors.borderLight,
          borderRadius: radii.lg,
          padding: padded ? 16 : 0,
        },
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}
