import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from './AuthContext';

type ChatRoom = { id: string; user1_id: string; user2_id: string };
type UnreadMessage = { chat_id: string; sender_id: string };

type ChatUnreadContextValue = {
  totalUnread: number;
  unreadByFriend: Map<string, number>;
  isLoading: boolean;
  refetch: () => void;
};

const ChatUnreadContext = createContext<ChatUnreadContextValue | null>(null);

export function ChatUnreadProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const chatsQuery = useQuery({
    queryKey: ['chat-rooms', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chats' as never)
        .select('id,user1_id,user2_id')
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`);
      if (error) throw error;
      return (data ?? []) as ChatRoom[];
    },
  });

  const chatIdsKey = (chatsQuery.data ?? []).map((c) => c.id).join(',');

  const unreadQuery = useQuery({
    queryKey: ['chat-unread', user?.id, chatIdsKey],
    enabled: !!user?.id && chatsQuery.isSuccess,
    queryFn: async () => {
      const chatIds = (chatsQuery.data ?? []).map((c) => c.id);
      if (!chatIds.length) return [] as UnreadMessage[];

      const { data, error } = await supabase
        .from('messages' as never)
        .select('chat_id,sender_id')
        .in('chat_id', chatIds)
        .neq('sender_id', user?.id ?? '')
        .is('read_at', null);
      if (error) throw error;
      return (data ?? []) as UnreadMessage[];
    },
  });

  useEffect(() => {
    if (!user?.id) return;

    const invalidateUnread = () => {
      queryClient.invalidateQueries({ queryKey: ['chat-unread', user.id] });
    };

    const invalidateChatsAndUnread = () => {
      queryClient.invalidateQueries({ queryKey: ['chat-rooms', user.id] });
      invalidateUnread();
    };

    const channel = supabase
      .channel(`chat-unread-global-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => invalidateChatsAndUnread(),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        () => invalidateUnread(),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chats' },
        () => invalidateChatsAndUnread(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, user?.id]);

  const unreadByFriend = useMemo(() => {
    const map = new Map<string, number>();
    const chats = chatsQuery.data ?? [];
    const unreadRows = unreadQuery.data ?? [];
    if (!user?.id) return map;

    const friendByChat = new Map<string, string>();
    for (const chat of chats) {
      friendByChat.set(
        chat.id,
        chat.user1_id === user.id ? chat.user2_id : chat.user1_id,
      );
    }

    for (const row of unreadRows) {
      const friendId = friendByChat.get(row.chat_id);
      if (!friendId) continue;
      map.set(friendId, (map.get(friendId) ?? 0) + 1);
    }
    return map;
  }, [chatsQuery.data, unreadQuery.data, user?.id]);

  const totalUnread = useMemo(
    () => Array.from(unreadByFriend.values()).reduce((acc, n) => acc + n, 0),
    [unreadByFriend],
  );

  const refetch = () => {
    void chatsQuery.refetch();
    void unreadQuery.refetch();
  };

  const value = useMemo(
    () => ({
      totalUnread,
      unreadByFriend,
      isLoading: chatsQuery.isLoading || unreadQuery.isLoading,
      refetch,
    }),
    [totalUnread, unreadByFriend, chatsQuery.isLoading, unreadQuery.isLoading],
  );

  return (
    <ChatUnreadContext.Provider value={value}>{children}</ChatUnreadContext.Provider>
  );
}

export function useChatUnreadContext() {
  const context = useContext(ChatUnreadContext);
  if (!context) {
    throw new Error('useChatUnreadContext must be used within ChatUnreadProvider');
  }
  return context;
}
