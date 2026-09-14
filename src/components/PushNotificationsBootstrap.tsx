import React from 'react';
import { usePushNotifications } from '../hooks/usePushNotifications';

export function PushNotificationsBootstrap() {
  usePushNotifications();
  return null;
}
