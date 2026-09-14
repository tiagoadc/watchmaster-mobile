import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

function navigateNested(name: string, params?: object) {
  if (!navigationRef.isReady()) return;
  (navigationRef.navigate as (screen: string, params?: object) => void)(name, params);
}

export function openPaywall(feature?: string) {
  navigateNested('Main', {
    screen: 'Paywall',
    params: { feature },
  });
}

export function navigateFromNotification(data: {
  type?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  actor_id?: string | null;
}) {
  if (!navigationRef.isReady()) return;

  if (data.type === 'message' || data.entity_type === 'chat') {
    navigateNested('Main', {
      screen: 'Chat',
      params: {
        chatId: data.entity_id ?? undefined,
        friendId: data.actor_id ?? undefined,
      },
    });
    return;
  }

  if (
    data.type === 'friend_request' ||
    data.type === 'friend_accepted' ||
    data.type === 'friend_rejected'
  ) {
    navigateNested('Main', {
      screen: 'Tabs',
      params: { screen: 'CommunityTab' },
    });
    return;
  }

  if (
    data.type === 'post_like' ||
    data.type === 'post_comment' ||
    data.entity_type === 'post'
  ) {
    navigateNested('Main', {
      screen: 'Tabs',
      params: {
        screen: 'FeedTab',
        params: { postId: data.entity_id ?? undefined },
      },
    });
    return;
  }

  navigateNested('Main', { screen: 'Notifications' });
}
