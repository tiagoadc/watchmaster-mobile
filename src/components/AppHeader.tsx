import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { HeaderActionButtons } from './HeaderActionButtons';
import { typography } from '../lib/typography';
import { colors } from '../theme';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  showActions?: boolean;
}

export function AppHeader({ title, showBack, onBack, showActions = true }: AppHeaderProps) {
  const navigation = useNavigation<any>();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
        backgroundColor: colors.bg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 }}>
        {showBack && (
          <TouchableOpacity onPress={handleBack} style={{ marginRight: 8, padding: 4 }}>
            <ChevronLeft size={22} color={colors.primary} strokeWidth={1.6} />
          </TouchableOpacity>
        )}
        {title ? (
          <Text style={[typography.sectionTitle, { color: colors.primary }]} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
      </View>

      {showActions ? <HeaderActionButtons /> : null}
    </View>
  );
}
