import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { useNotifications, type AppNotification } from '../hooks/useNotifications';
import { formatRelativeTime } from '../lib/relativeTime';

function openNotificationTarget(
  navigation: {
    navigate: (name: string, params?: object) => void;
    dispatch: (action: unknown) => void;
  },
  notification: AppNotification,
) {
  if (notification.type === 'message' || notification.entity_type === 'chat') {
    navigation.navigate('Chat', {
      chatId: notification.entity_id ?? undefined,
      friendId: notification.actor_id ?? undefined,
    });
    return;
  }

  if (
    notification.type === 'friend_request' ||
    notification.type === 'friend_accepted' ||
    notification.type === 'friend_rejected'
  ) {
    navigation.dispatch(
      CommonActions.navigate({
        name: 'Tabs',
        params: { screen: 'CommunityTab' },
      }),
    );
  }
}

export function NotificationsScreen() {
  const navigation = useNavigation<{
    navigate: (name: string, params?: object) => void;
    dispatch: (action: unknown) => void;
  }>();
  const { notifications, isLoading, unreadCount, markAllAsRead } =
    useNotifications();
  const markingRef = useRef(false);

  useFocusEffect(
    React.useCallback(() => {
      if (markingRef.current || unreadCount <= 0) return;
      markingRef.current = true;
      void markAllAsRead
        .mutateAsync()
        .catch(() => {
          // badge volta no próximo refetch se falhar
        })
        .finally(() => {
          markingRef.current = false;
        });
    }, [markAllAsRead, unreadCount]),
  );

  const handlePress = (notification: AppNotification) => {
    try {
      openNotificationTarget(navigation, notification);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível abrir esta notificação.';
      Alert.alert('Erro', message);
    }
  };

  return (
    <ScreenLayout title="Notificações" showBack showActions={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-4 pt-4">
          <View className="mb-6">
            <Text className="text-primary text-xl font-bold">
              Central de alertas
            </Text>
          </View>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : notifications.length === 0 ? (
            <View className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-8 items-center">
              <Bell size={32} color="#4A4A4A" />
              <Text className="text-secondary text-center mt-4">
                Você ainda não possui notificações.
              </Text>
            </View>
          ) : (
            notifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                onPress={() => handlePress(notification)}
                className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-3"
              >
                <View className="flex-1">
                  <Text className="text-primary font-medium">
                    {notification.title}
                  </Text>
                  {notification.body ? (
                    <Text className="text-secondary text-sm mt-1">
                      {notification.body}
                    </Text>
                  ) : null}
                  <Text className="text-secondary text-xs mt-2">
                    {formatRelativeTime(notification.created_at)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </ScreenLayout>
  );
}
