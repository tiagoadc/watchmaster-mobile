import React from 'react';
import { Text, type TextProps } from 'react-native';
import { colors } from '../theme';
import { typography } from '../lib/typography';

type ScreenTitleProps = TextProps & {
  children: React.ReactNode;
};

export function ScreenTitle({ children, style, className, ...props }: ScreenTitleProps) {
  return (
    <Text
      className={className}
      style={[typography.screenTitle, { color: colors.primary }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function DisplayTitle({ children, style, className, ...props }: ScreenTitleProps) {
  return (
    <Text
      className={className}
      style={[typography.sectionTitle, { color: colors.text }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function SectionTitle({ children, style, className, ...props }: ScreenTitleProps) {
  return (
    <Text
      className={className}
      style={[typography.sectionTitle, { color: colors.primary }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}
