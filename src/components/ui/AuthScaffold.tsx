import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, colors } from '../../theme';
import { typography } from '../../lib/typography';
import { BrandMark } from '../brand/BrandMark';

export function AuthScaffold({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivoryLight }}>
      <StatusBar barStyle="light-content" />
      <View
        style={{
          backgroundColor: colors.primary,
          paddingTop: insets.top + 18,
          paddingBottom: 28,
          paddingHorizontal: 24,
          alignItems: 'center',
        }}
      >
        <BrandMark variant="dark" size={52} />
        <View
          style={{
            width: 48,
            height: 1,
            backgroundColor: colors.gold,
            marginTop: 18,
            opacity: 0.7,
          }}
        />
        <Text
          style={[
            typography.caption,
            {
              color: colors.ivory,
              letterSpacing: 3.2,
              textAlign: 'center',
              marginTop: 14,
            },
          ]}
        >
          {brand.motto}
        </Text>
      </View>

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
