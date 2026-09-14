import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { createNotification } from '../lib/createNotification';
import { useSubscription } from './useSubscription';

export type FriendRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
};

type Friendship = {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
};

export type FriendState = 'not_friend' | 'sent' | 'received' | 'friends';

function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function useFriends() {
  const { user } = useAuth();
  const { requirePremium } = useSubscription();
  const queryClient = useQueryClient();

  const requestsQuery = useQuery({
    queryKey: ['friend-requests', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('friend_requests' as never)
        .select('*')
        .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as FriendRequest[];
    },
  });

  const friendshipsQuery = useQuery({
    queryKey: ['friendships', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('friendships' as never)
        .select('*')
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`);
      if (error) throw error;
      return (data ?? []) as Friendship[];
    },
  });

  const friendshipsSet = useMemo(() => {
    const set = new Set<string>();
    for (const friendship of friendshipsQuery.data ?? []) {
      const [a, b] = pair(friendship.user1_id, friendship.user2_id);
      set.add(`${a}:${b}`);
    }
    return set;
  }, [friendshipsQuery.data]);

  const requestMap = useMemo(() => {
    const map = new Map<string, FriendRequest>();
    for (const request of requestsQuery.data ?? []) {
      if (request.status !== 'pending') continue;
      const otherId =
        request.sender_id === user?.id ? request.receiver_id : request.sender_id;
      map.set(otherId, request);
    }
    return map;
  }, [requestsQuery.data, user?.id]);

  const getStateForUser = (targetUserId: string): FriendState => {
    if (!user?.id || targetUserId === user.id) return 'not_friend';
    const [a, b] = pair(user.id, targetUserId);
    if (friendshipsSet.has(`${a}:${b}`)) return 'friends';
    const req = requestMap.get(targetUserId);
    if (!req) return 'not_friend';
    return req.sender_id === user.id ? 'sent' : 'received';
  };

  const notify = async (
    recipientId: string,
    payload: {
      type: 'friend_request' | 'friend_accepted' | 'friend_rejected';
      title: string;
      body: string;
    },
  ) => {
    if (!user?.id) return;
    await createNotification({
      recipientId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      entityType: 'friend_request',
    });
  };

  const refetchAll = () => {
    queryClient.invalidateQueries({ queryKey: ['friend-requests', user?.id] });
    queryClient.invalidateQueries({ queryKey: ['friendships', user?.id] });
    queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
  };

  const sendRequest = useMutation({
    mutationFn: async (receiverId: string) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      if (!requirePremium('adicionar amigos')) throw new Error('PREMIUM_REQUIRED');
      const { error } = await supabase
        .from('friend_requests' as never)
        .insert({ sender_id: user.id, receiver_id: receiverId } as never);
      if (error) throw error;
      await notify(receiverId, {
        type: 'friend_request',
        title: 'Nova solicitação de amizade',
        body: 'Você recebeu uma nova solicitação de amizade.',
      });
    },
    onSuccess: refetchAll,
  });

  const acceptRequest = useMutation({
    mutationFn: async (request: FriendRequest) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      if (!requirePremium('aceitar amigos')) throw new Error('PREMIUM_REQUIRED');
      const { error } = await supabase
        .from('friend_requests' as never)
        .update({ status: 'accepted' } as never)
        .eq('id', request.id)
        .eq('receiver_id', user.id);
      if (error) throw error;

      const [u1, u2] = pair(request.sender_id, request.receiver_id);
      await supabase
        .from('friendships' as never)
        .upsert({ user1_id: u1, user2_id: u2 } as never, {
          onConflict: 'user1_id,user2_id',
        });
      await notify(request.sender_id, {
        type: 'friend_accepted',
        title: 'Solicitação aceita',
        body: 'Sua solicitação de amizade foi aceita.',
      });
    },
    onSuccess: refetchAll,
  });

  const rejectRequest = useMutation({
    mutationFn: async (request: FriendRequest) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      const { error } = await supabase
        .from('friend_requests' as never)
        .update({ status: 'rejected' } as never)
        .eq('id', request.id)
        .eq('receiver_id', user.id);
      if (error) throw error;
      await notify(request.sender_id, {
        type: 'friend_rejected',
        title: 'Solicitação recusada',
        body: 'Sua solicitação de amizade foi recusada.',
      });
    },
    onSuccess: refetchAll,
  });

  const cancelRequest = useMutation({
    mutationFn: async (request: FriendRequest) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      const { error } = await supabase
        .from('friend_requests' as never)
        .delete()
        .eq('id', request.id)
        .eq('sender_id', user.id);
      if (error) throw error;
    },
    onSuccess: refetchAll,
  });

  const receivedRequests = (requestsQuery.data ?? []).filter(
    (request) => request.receiver_id === user?.id && request.status === 'pending',
  );

  return {
    receivedRequests,
    isLoading: requestsQuery.isLoading || friendshipsQuery.isLoading,
    getStateForUser,
    requestMap,
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelRequest,
  };
}
