import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { BrandMark } from '../brand/BrandMark';

type AuthScaffoldProps = {
  children: React.ReactNode;
  variant?: 'default' | 'boutique';
};

export function AuthScaffold({ children, variant = 'default' }: AuthScaffoldProps) {
  const insets = useSafeAreaInsets();
  const boutique = variant === 'boutique';

  return (
    <View style={{ flex: 1, backgroundColor: boutique ? colors.primary : colors.ivoryLight }}>
      <StatusBar barStyle="light-content" />
      {boutique ? (
        <View style={{ height: insets.top, backgroundColor: colors.primary }} />
      ) : (
        <View
          style={{
            backgroundColor: colors.primary,
            paddingTop: insets.top + 10,
            paddingBottom: 16,
            paddingHorizontal: 24,
            alignItems: 'center',
          }}
        >
          <BrandMark variant="dark" size={44} />
        </View>
      )}

      <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: 24,
              paddingTop: 28,
              paddingBottom: 32,
            }}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
