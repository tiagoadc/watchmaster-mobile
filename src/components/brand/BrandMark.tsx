import React from 'react';
import { Image, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { brand, colors } from '../../theme';
import { typography } from '../../lib/typography';

const mark = require('../../../assets/brand/mark.png');

type BrandMarkProps = {
  variant?: 'dark' | 'light' | 'mono' | 'compact';
  size?: number;
  showWordmark?: boolean;
  established?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function BrandMark({
  variant = 'dark',
  size = 56,
  showWordmark = true,
  established = true,
  style,
}: BrandMarkProps) {
  const titleColor = variant === 'light' ? colors.primary : colors.gold;
  const metaColor = variant === 'light' ? colors.textMuted : colors.ivory;

  return (
    <View style={[{ alignItems: 'center' }, style]}>
      <Image
        source={mark}
        style={
          {
            width: size,
            height: size,
            tintColor: variant === 'light' ? colors.primary : undefined,
            resizeMode: 'contain',
          } as ImageStyle
        }
      />
      {showWordmark && variant !== 'compact' ? (
        <>
          <Text style={[typography.brand, { color: titleColor, marginTop: 8, fontSize: 18 }]}>
            {brand.name}
          </Text>
          {established ? (
            <Text
              style={[
                typography.caption,
                {
                  color: metaColor,
                  letterSpacing: 3,
                  marginTop: 4,
                  textTransform: 'uppercase',
                },
              ]}
            >
              {brand.established}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
