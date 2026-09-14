import React from 'react';
import { View, StatusBar } from 'react-native';
import { colors } from '../theme';

interface TabShellProps {
  children: React.ReactNode;
}

export function TabShell({ children }: TabShellProps) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
