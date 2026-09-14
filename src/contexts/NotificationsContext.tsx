import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from './AuthContext';

export type AppNotification = {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  type:
    | 'friend_request'
    | 'friend_accepted'
    | 'friend_rejected'
    | 'message'
    | 'system';
  title: string;
  body: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

type NotificationsContextValue = {
  notifications: AppNotification[];
  isLoading: boolean;
  unreadCount: number;
  markAsRead: ReturnType<typeof useMutation<void, Error, string>>;
  markAllAsRead: ReturnType<typeof useMutation<void, Error, void>>;
  refetch: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
);

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const notificationsQuery = useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications' as never)
        .select('*')
        .eq('recipient_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AppNotification[];
    },
  });

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: ['notifications', user.id],
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, user?.id]);

  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications' as never)
        .update({ read_at: new Date().toISOString() } as never)
        .eq('id', notificationId)
        .is('read_at', null);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc(
        'mark_all_notifications_read' as never,
      );
      if (error) throw error;
    },
    onMutate: async () => {
      if (!user?.id) return;
      await queryClient.cancelQueries({ queryKey: ['notifications', user.id] });
      const previous = queryClient.getQueryData<AppNotification[]>([
        'notifications',
        user.id,
      ]);
      const now = new Date().toISOString();
      queryClient.setQueryData<AppNotification[]>(
        ['notifications', user.id],
        (old) =>
          (old ?? []).map((item) =>
            item.read_at ? item : { ...item, read_at: now },
          ),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (!user?.id || !context?.previous) return;
      queryClient.setQueryData(['notifications', user.id], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const unreadCount = (notificationsQuery.data ?? []).filter(
    (n) => !n.read_at,
  ).length;

  const value = useMemo(
    () => ({
      notifications: notificationsQuery.data ?? [],
      isLoading: notificationsQuery.isLoading,
      unreadCount,
      markAsRead,
      markAllAsRead,
      refetch: () => {
        void notificationsQuery.refetch();
      },
    }),
    [
      notificationsQuery.data,
      notificationsQuery.isLoading,
      unreadCount,
      markAsRead,
      markAllAsRead,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotificationsContext() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error(
      'useNotificationsContext must be used within NotificationsProvider',
    );
  }
  return context;
}
