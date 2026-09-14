import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  MessageSquare,
  Search,
  Send,
} from 'lucide-react-native';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { createNotification } from '../lib/createNotification';
import { useChatUnread } from '../hooks/useChatUnread';
import { UserAvatar } from '../components/UserAvatar';
import { ScreenLayout } from '../components/ScreenLayout';
import { useSubscription } from '../hooks/useSubscription';

type FriendProfile = {
  id: string;
  nickname: string | null;
  username: string | null;
  avatar_url: string | null;
  gender?: 'male' | 'female' | 'other' | null;
};

type ChatRoom = { id: string; user1_id: string; user2_id: string };

type ChatMessage = {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at?: string | null;
  local_status?: 'sending' | 'delivered' | 'read';
};

type UnreadMessage = { chat_id: string; sender_id: string };

function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function ChatScreen({
  route,
}: {
  route?: {
    params?: {
      chatId?: string;
      friendId?: string;
    };
  };
}) {
  const { user } = useAuth();
  const { isPremium, requirePremium } = useSubscription();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { unreadByFriend, refetch: refetchUnread } = useChatUnread();
  const [search, setSearch] = useState('');
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [openingChat, setOpeningChat] = useState(false);
  const [draft, setDraft] = useState('');
  const [optimisticMessages, setOptimisticMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const messagesListRef = useRef<FlatList>(null);
  const openedFromParamsRef = useRef(false);
  const initialChatId = route?.params?.chatId ?? null;
  const initialFriendId = route?.params?.friendId ?? null;

  const friendsQuery = useQuery({
    queryKey: ['chat-friends', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: friendships, error } = await supabase
        .from('friendships' as never)
        .select('*')
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`);
      if (error) throw error;
      const friendIds = (friendships ?? []).map((f: { user1_id: string; user2_id: string }) =>
        f.user1_id === user?.id ? f.user2_id : f.user1_id,
      );
      if (!friendIds.length) return [] as FriendProfile[];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles' as never)
        .select('id,nickname,username,avatar_url,gender')
        .in('id', friendIds);
      if (profilesError) throw profilesError;
      return (profiles ?? []) as FriendProfile[];
    },
  });

  const chatsQuery = useQuery({
    queryKey: ['chat-rooms', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chats' as never)
        .select('*')
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`);
      if (error) throw error;
      return (data ?? []) as ChatRoom[];
    },
  });

  const selectedChatId = activeChatId;

  const getOrCreateChat = useCallback(
    async (friendId: string) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      const [u1, u2] = pair(user.id, friendId);
      const existing = (chatsQuery.data ?? []).find(
        (chat) => chat.user1_id === u1 && chat.user2_id === u2,
      );
      if (existing) return existing.id;
      const { data, error } = await supabase
        .from('chats' as never)
        .upsert({ user1_id: u1, user2_id: u2 } as never, {
          onConflict: 'user1_id,user2_id',
        })
        .select('id')
        .single();
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ['chat-rooms', user.id] });
      return (data as { id: string }).id;
    },
    [chatsQuery.data, queryClient, user?.id],
  );

  const markConversationAsRead = useCallback(
    async (chatId: string) => {
      if (!user?.id) return;
      queryClient.setQueriesData<UnreadMessage[]>(
        { queryKey: ['chat-unread', user.id] },
        (old) => old?.filter((row) => row.chat_id !== chatId) ?? old,
      );
      const { error } = await supabase.rpc('mark_chat_read' as never, {
        p_chat_id: chatId,
      } as never);
      if (error) {
        console.warn('[chat] mark read error:', error);
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['chat-unread', user.id] });
      queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
      queryClient.invalidateQueries({ queryKey: ['chat-messages', chatId] });
      refetchUnread();
    },
    [queryClient, refetchUnread, user?.id],
  );

  const openConversation = useCallback(
    async (friendId: string) => {
      setSelectedFriendId(friendId);
      setOpeningChat(true);
      try {
        const chatId = await getOrCreateChat(friendId);
        setActiveChatId(chatId);
        await markConversationAsRead(chatId);
      } catch {
        setSelectedFriendId(null);
        setActiveChatId(null);
        Alert.alert('Erro', 'Não foi possível abrir a conversa.');
      } finally {
        setOpeningChat(false);
      }
    },
    [getOrCreateChat, markConversationAsRead],
  );

  useEffect(() => {
    if (openedFromParamsRef.current || !user?.id) return;

    if (initialFriendId) {
      openedFromParamsRef.current = true;
      void openConversation(initialFriendId);
      return;
    }

    if (!initialChatId) return;
    if (!chatsQuery.isSuccess) return;

    const chat = (chatsQuery.data ?? []).find((item) => item.id === initialChatId);
    if (!chat) {
      Alert.alert('Conversa', 'Não foi possível encontrar esta conversa.');
      openedFromParamsRef.current = true;
      return;
    }

    const friendId =
      chat.user1_id === user.id ? chat.user2_id : chat.user1_id;
    openedFromParamsRef.current = true;
    void openConversation(friendId);
  }, [
    chatsQuery.data,
    chatsQuery.isSuccess,
    initialChatId,
    initialFriendId,
    openConversation,
    user?.id,
  ]);

  const messagesQuery = useQuery({
    queryKey: ['chat-messages', selectedChatId],
    enabled: !!selectedChatId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages' as never)
        .select('*')
        .eq('chat_id', selectedChatId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as ChatMessage[];
    },
  });

  const messages = useMemo(() => {
    const fromDb = messagesQuery.data ?? [];
    const merged = [...fromDb];
    for (const localMsg of optimisticMessages) {
      if (!merged.some((msg) => msg.id === localMsg.id)) merged.push(localMsg);
    }
    return merged.sort(
      (a, b) => +new Date(a.created_at) - +new Date(b.created_at),
    );
  }, [messagesQuery.data, optimisticMessages]);

  const filteredFriends = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return friendsQuery.data ?? [];
    return (friendsQuery.data ?? []).filter((f) =>
      `${f.nickname ?? ''} ${f.username ?? ''}`.toLowerCase().includes(q),
    );
  }, [friendsQuery.data, search]);

  const selectedFriend = (friendsQuery.data ?? []).find(
    (f) => f.id === selectedFriendId,
  );

  useEffect(() => {
    if (!selectedChatId || !user?.id) return;

    const appendMessage = (row: ChatMessage) => {
      queryClient.setQueryData(
        ['chat-messages', selectedChatId],
        (old: ChatMessage[] | undefined) => {
          const current = old ?? [];
          if (current.some((msg) => msg.id === row.id)) return current;
          return [...current, row];
        },
      );
    };

    const channel = supabase
      .channel(`chat-${selectedChatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${selectedChatId}`,
        },
        (payload) => {
          const row = payload.new as ChatMessage;
          appendMessage(row);
          if (row.sender_id !== user.id) {
            void markConversationAsRead(selectedChatId);
          }
          refetchUnread();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${selectedChatId}`,
        },
        (payload) => {
          const row = payload.new as ChatMessage;
          queryClient.setQueryData(
            ['chat-messages', selectedChatId],
            (old: ChatMessage[] | undefined) =>
              (old ?? []).map((msg) => (msg.id === row.id ? { ...msg, ...row } : msg)),
          );
          refetchUnread();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [markConversationAsRead, queryClient, refetchUnread, selectedChatId, user?.id]);

  useEffect(() => {
    if (!selectedChatId || !user?.id) return;
    void markConversationAsRead(selectedChatId);
  }, [markConversationAsRead, selectedChatId, user?.id]);

  useEffect(() => {
    if (!selectedChatId || !user?.id) return;

    const upsertPresence = () =>
      supabase.from('chat_presence' as never).upsert(
        { user_id: user.id, active_chat_id: selectedChatId } as never,
        { onConflict: 'user_id' },
      );

    void upsertPresence();
    const interval = setInterval(() => void upsertPresence(), 20000);
    return () => {
      clearInterval(interval);
      void supabase.from('chat_presence' as never).upsert(
        { user_id: user.id, active_chat_id: null } as never,
        { onConflict: 'user_id' },
      );
    };
  }, [selectedChatId, user?.id]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => messagesListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length, selectedChatId]);

  const sendMessage = async () => {
    if (!user?.id || !selectedFriendId || !draft.trim() || sending) return;
    if (!requirePremium('enviar mensagens')) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);

    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      chat_id: selectedChatId ?? 'pending',
      sender_id: user.id,
      content: text,
      created_at: new Date().toISOString(),
      local_status: 'sending',
    };
    setOptimisticMessages((prev) => [...prev, optimistic]);

    try {
      const chatId = selectedChatId ?? (await getOrCreateChat(selectedFriendId));
      const { data, error } = await supabase
        .from('messages' as never)
        .insert({ chat_id: chatId, sender_id: user.id, content: text } as never)
        .select('*')
        .single();
      if (error) throw error;

      setOptimisticMessages((prev) => prev.filter((m) => m.id !== tempId));
      queryClient.setQueryData(
        ['chat-messages', chatId],
        (old: ChatMessage[] | undefined) => [
          ...(old ?? []),
          { ...(data as ChatMessage), local_status: 'delivered' },
        ],
      );

      const { data: presence } = await supabase
        .from('chat_presence' as never)
        .select('active_chat_id,updated_at')
        .eq('user_id', selectedFriendId)
        .maybeSingle();

      const presenceRow = presence as {
        active_chat_id?: string | null;
        updated_at?: string;
      } | null;

      const isActiveInChat =
        !!presenceRow?.active_chat_id &&
        presenceRow.active_chat_id === chatId &&
        Date.now() - new Date(presenceRow.updated_at ?? 0).getTime() < 45000;

      if (!isActiveInChat) {
        await createNotification({
          recipientId: selectedFriendId,
          type: 'message',
          title: 'Nova mensagem',
          body: text.length > 80 ? `${text.slice(0, 80)}...` : text,
          entityType: 'chat',
          entityId: chatId,
        });
      }
    } catch {
      setOptimisticMessages((prev) => prev.filter((m) => m.id !== tempId));
      Alert.alert('Erro', 'Falha ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  const loading = friendsQuery.isLoading || chatsQuery.isLoading;

  const renderFriend = ({ item: friend }: { item: FriendProfile }) => {
    const unread = unreadByFriend.get(friend.id) ?? 0;
    return (
      <TouchableOpacity
        onPress={() => void openConversation(friend.id)}
        className="flex-row items-center gap-3 p-4 border-b border-[rgba(13,40,24,0.15)]"
      >
        <UserAvatar
          avatarUrl={friend.avatar_url}
          gender={friend.gender}
          size={40}
        />
        <View className="flex-1 min-w-0">
          <Text className="text-primary font-medium" numberOfLines={1}>
            {friend.nickname || friend.username || 'Colecionador'}
          </Text>
          <Text className="text-secondary text-xs">
            @{friend.username || 'usuario'}
          </Text>
        </View>
        {unread > 0 && (
          <View className="min-w-[20px] h-5 rounded-full bg-[#A88B4A] items-center justify-center px-1.5">
            <Text className="text-[#F5F0E7] text-[10px] font-bold">
              {unread > 99 ? '99+' : unread}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderMessage = ({ item: message }: { item: ChatMessage }) => {
    const mine = message.sender_id === user?.id;
    const status =
      message.local_status ?? (message.read_at ? 'read' : 'delivered');
    const time = new Date(message.created_at).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View className={`mb-2 px-4 ${mine ? 'items-end' : 'items-start'}`}>
        <View
          className={`max-w-[78%] rounded-2xl px-3 py-2 ${
            mine
              ? 'bg-[#A88B4A] rounded-br-sm'
              : 'bg-[rgba(13,40,24,0.15)] rounded-bl-sm'
          }`}
        >
          <Text className={mine ? 'text-[#F5F0E7]' : 'text-primary'}>
            {message.content}
          </Text>
          <Text
            className={`text-[10px] mt-1 ${
              mine ? 'text-[#F5F0E7]/70' : 'text-secondary'
            }`}
          >
            {time}
            {mine &&
              ` · ${status === 'sending' ? 'enviando' : status === 'read' ? 'lida' : 'entregue'}`}
          </Text>
        </View>
      </View>
    );
  };

  const keyboardOffset = Platform.OS === 'ios' ? insets.top + 56 : 0;

  return (
    <ScreenLayout title="Mensagens" showBack showActions={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
        className="flex-1"
        style={{ backgroundColor: '#F5F0E7' }}
      >
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#A88B4A" />
          </View>
        ) : !selectedFriendId ? (
          <View className="flex-1">
            <View className="px-4 py-3 border-b border-[rgba(13,40,24,0.15)]">
              <Text className="text-secondary text-sm mb-3">
                Converse em tempo real com seus amigos.
              </Text>
              <View className="flex-row items-center bg-[#E8DCC4] border border-[rgba(13,40,24,0.15)] rounded-xl px-3">
                <Search size={16} color="#5C584E" />
                <TextInput
                  className="flex-1 text-primary py-3 pl-2"
                  placeholder="Buscar amigos"
                  placeholderTextColor="#8E8E93"
                  value={search}
                  onChangeText={setSearch}
                />
              </View>
            </View>
            {filteredFriends.length === 0 ? (
              <View className="flex-1 items-center justify-center px-6">
                <MessageSquare size={40} color="#4A4A4A" />
                <Text className="text-secondary text-center mt-4">
                  Nenhum amigo encontrado. Adicione amigos na Comunidade.
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredFriends}
                keyExtractor={(item) => item.id}
                renderItem={renderFriend}
              />
            )}
          </View>
        ) : (
          <View className="flex-1">
            <View className="flex-row items-center gap-3 px-4 py-3 border-b border-[rgba(13,40,24,0.15)]">
              <TouchableOpacity
                onPress={() => {
                  setSelectedFriendId(null);
                  setActiveChatId(null);
                  Keyboard.dismiss();
                }}
                className="p-1"
              >
                <ArrowLeft size={22} color="#A88B4A" />
              </TouchableOpacity>
              <UserAvatar
                avatarUrl={selectedFriend?.avatar_url}
                gender={selectedFriend?.gender}
                size={36}
              />
              <View className="flex-1">
                <Text className="text-primary font-medium">
                  {selectedFriend?.nickname ||
                    selectedFriend?.username ||
                    'Colecionador'}
                </Text>
                <Text className="text-secondary text-xs">
                  @{selectedFriend?.username || 'usuario'}
                </Text>
              </View>
            </View>

            {openingChat || messagesQuery.isLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color="#A88B4A" />
              </View>
            ) : (
              <FlatList
                ref={messagesListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                renderItem={renderMessage}
                contentContainerStyle={{ paddingVertical: 12, flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                onContentSizeChange={() =>
                  messagesListRef.current?.scrollToEnd({ animated: false })
                }
              />
            )}

            <View
              className="flex-row items-end gap-2 px-4 py-3 border-t border-[rgba(13,40,24,0.15)] bg-[#F5F0E7]"
              style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            >
              <TextInput
                className="flex-1 bg-[#E8DCC4] text-primary rounded-xl px-4 py-3 border border-[rgba(13,40,24,0.15)] max-h-28"
                placeholder={
                  isPremium ? 'Digite sua mensagem...' : 'Assine para enviar mensagens'
                }
                placeholderTextColor="#8E8E93"
                value={draft}
                onChangeText={setDraft}
                editable={isPremium}
                onFocus={() => {
                  if (!isPremium) requirePremium('enviar mensagens');
                }}
                multiline
              />
              <TouchableOpacity
                onPress={() => {
                  if (!isPremium) {
                    requirePremium('enviar mensagens');
                    return;
                  }
                  void sendMessage();
                }}
                disabled={isPremium && (!draft.trim() || sending)}
                className="w-11 h-11 rounded-full bg-[#A88B4A] items-center justify-center"
                style={{ opacity: isPremium && (!draft.trim() || sending) ? 0.5 : 1 }}
              >
                {sending ? (
                  <ActivityIndicator color="#F5F0E7" size="small" />
                ) : (
                  <Send size={18} color="#F5F0E7" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
}
