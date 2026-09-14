import React from 'react';
import { Text, View } from 'react-native';
import { colors } from '../../theme';
import { typography } from '../../lib/typography';
import { Button } from './Button';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <View
        style={{
          width: 54,
          height: 54,
          borderRadius: 27,
          borderWidth: 1,
          borderColor: colors.borderDark,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.gold,
          }}
        />
      </View>
      <Text style={[typography.sectionTitle, { color: colors.primary, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textMuted, textAlign: 'center', marginTop: 10, maxWidth: 280 },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={{ marginTop: 22, minWidth: 200 }} />
      ) : null}
    </View>
  );
}
