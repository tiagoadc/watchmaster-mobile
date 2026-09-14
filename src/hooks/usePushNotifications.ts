import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { navigateFromNotification } from '../lib/navigationRef';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const tokenResponse = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Alertas',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#A88B4A',
    });
  }

  return tokenResponse.data;
}

export function usePushNotifications() {
  const { user } = useAuth();
  const registeredTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const setup = async () => {
      try {
        const token = await registerForPushNotificationsAsync();
        if (!token || cancelled) return;

        registeredTokenRef.current = token;

        await supabase.rpc('register_push_token' as never, {
          p_expo_push_token: token,
          p_platform: Platform.OS,
          p_device_name: Device.modelName ?? null,
        } as never);
      } catch (error) {
        console.warn('[push] register error:', error);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      const token = registeredTokenRef.current;
      if (token) {
        void supabase.rpc('unregister_push_token' as never, {
          p_expo_push_token: token,
        } as never);
      }
    };
  }, [user?.id]);

  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as {
          type?: string;
          entity_type?: string;
          entity_id?: string;
        };
        navigateFromNotification(data);
      },
    );

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      // Realtime + React Query cuidam da inbox; push só alerta o usuário.
    });

    return () => {
      responseSub.remove();
      receivedSub.remove();
    };
  }, []);
}
