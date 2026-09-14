import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Bell, MessageSquare } from 'lucide-react-native';
import { useNotifications } from '../hooks/useNotifications';
import { useChatUnread } from '../hooks/useChatUnread';
import { colors, radii } from '../theme';
import { typography } from '../lib/typography';

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View
      style={{
        position: 'absolute',
        top: -4,
        right: -4,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
      }}
    >
      <Text style={[typography.caption, { color: colors.primary, fontSize: 9, fontFamily: typography.bodyMedium.fontFamily }]}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

export function HeaderActionButtons() {
  const navigation = useNavigation<any>();
  const { unreadCount } = useNotifications();
  const { totalUnread } = useChatUnread();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TouchableOpacity
        onPress={() => navigation.navigate('Chat')}
        accessibilityLabel="Chat"
        style={{
          width: 40,
          height: 40,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.borderLight,
          backgroundColor: colors.ivoryLight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MessageSquare size={18} color={colors.primary} strokeWidth={1.6} />
        <Badge count={totalUnread} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('Notifications')}
        accessibilityLabel="Notificações"
        style={{
          width: 40,
          height: 40,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.borderLight,
          backgroundColor: colors.ivoryLight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Bell size={18} color={colors.primary} strokeWidth={1.6} />
        <Badge count={unreadCount} />
      </TouchableOpacity>
    </View>
  );
}
