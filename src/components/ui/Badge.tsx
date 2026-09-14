import React from 'react';
import { Text, View } from 'react-native';
import { colors, radii } from '../../theme';
import { typography } from '../../lib/typography';

type BadgeTone = 'neutral' | 'gold' | 'success' | 'danger';

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const palette = {
    neutral: { bg: colors.ivory, text: colors.text, border: colors.borderLight },
    gold: { bg: 'rgba(168,139,74,0.12)', text: colors.goldDark, border: colors.borderDark },
    success: { bg: 'rgba(13,40,24,0.08)', text: colors.primary, border: colors.borderLight },
    danger: { bg: 'rgba(139,58,50,0.08)', text: colors.danger, border: 'rgba(139,58,50,0.2)' },
  }[tone];

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: radii.sm,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        paddingHorizontal: 8,
        paddingVertical: 4,
      }}
    >
      <Text
        style={[
          typography.caption,
          {
            color: palette.text,
            letterSpacing: 1,
            textTransform: 'uppercase',
            fontSize: 10,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}
