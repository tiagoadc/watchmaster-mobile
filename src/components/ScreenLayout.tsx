import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { AppHeader } from './AppHeader';

interface ScreenLayoutProps {
  children: React.ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  showActions?: boolean;
}

export function ScreenLayout({
  children,
  title,
  showBack,
  onBack,
  showActions = true,
}: ScreenLayoutProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <AppHeader title={title} showBack={showBack} onBack={onBack} showActions={showActions} />
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}
