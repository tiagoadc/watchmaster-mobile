import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { fontFamilies, typography } from '../lib/typography';

type DisplayTextProps = TextProps & {
  weight?: keyof typeof fontFamilies.display;
  size?: keyof typeof typography;
};

type BodyTextProps = TextProps & {
  weight?: keyof typeof fontFamilies.body;
  size?: keyof typeof typography;
};

export function DisplayText({
  weight = 'bold',
  size,
  style,
  ...props
}: DisplayTextProps) {
  const preset = size ? typography[size] : null;

  return (
    <Text
      style={[
        preset ?? { fontFamily: fontFamilies.display[weight] },
        style as TextStyle,
      ]}
      {...props}
    />
  );
}

export function BodyText({
  weight = 'regular',
  size,
  style,
  ...props
}: BodyTextProps) {
  const preset = size ? typography[size] : null;

  return (
    <Text
      style={[
        preset ?? { fontFamily: fontFamilies.body[weight] },
        style as TextStyle,
      ]}
      {...props}
    />
  );
}
