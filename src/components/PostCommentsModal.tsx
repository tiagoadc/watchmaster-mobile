import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Send, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../hooks/useSubscription';
import { fetchProfilesByIds } from '../hooks/useFeed';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../lib/relativeTime';

type Comment = {
  id: string;
  body: string;
  created_at: string;
  author_id: string;
  author: {
    id: string;
    nickname: string | null;
    username: string | null;
    avatar_url: string | null;
    gender?: 'male' | 'female' | 'other' | null;
  } | null;
};

export function PostCommentsModal({
  postId,
  onClose,
  onChanged,
}: {
  postId: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isPremium, requirePremium } = useSubscription();
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const load = async () => {
    if (!postId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('post_comments' as never)
      .select('id,body,created_at,author_id')
      .eq('post_id', postId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true });
    if (error) {
      Alert.alert('Comentários', 'Não foi possível carregar os comentários.');
    } else {
      const rows = (data ?? []) as unknown as Omit<Comment, 'author'>[];
      const authors = await fetchProfilesByIds(rows.map((row) => row.author_id));
      setComments(
        rows.map((row) => ({
          ...row,
          author: authors.get(row.author_id) ?? null,
        })),
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    if (postId) void load();
  }, [postId]);

  const send = async () => {
    if (!postId || !user?.id || !draft.trim()) return;
    if (!requirePremium('comentar publicações')) return;
    setSending(true);
    const { error } = await supabase.from('post_comments' as never).insert({
      post_id: postId,
      author_id: user.id,
      body: draft.trim(),
    } as never);
    setSending(false);
    if (error) {
      Alert.alert('Comentários', 'Não foi possível enviar o comentário.');
      return;
    }
    setDraft('');
    await load();
    onChanged();
  };

  return (
    <Modal visible={!!postId} animationType="slide" presentationStyle="pageSheet">
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: Math.max(insets.top, 12), paddingBottom: insets.bottom }}
      >
        <View className="flex-row items-center justify-between px-4 pb-3 border-b border-[#242424]">
          <Text className="text-primary font-bold text-base">Comentários</Text>
          <TouchableOpacity onPress={onClose} className="p-2">
            <X size={21} color="#F5F5F5" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#A88B4A" />
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, flexGrow: 1 }}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center">
                <Text className="text-secondary">Seja o primeiro a comentar.</Text>
              </View>
            }
            renderItem={({ item }) => (
              <View className="flex-row gap-3 mb-5">
                <UserAvatar
                  avatarUrl={item.author?.avatar_url}
                  gender={item.author?.gender}
                  size={34}
                />
                <View className="flex-1">
                  <Text className="text-primary font-semibold text-sm">
                    {item.author?.nickname || item.author?.username || 'Colecionador'}
                  </Text>
                  <Text className="text-primary text-sm leading-5 mt-1">{item.body}</Text>
                  <Text className="text-secondary text-[10px] mt-1">
                    {formatRelativeTime(item.created_at)}
                  </Text>
                </View>
              </View>
            )}
          />
        )}

        <View className="flex-row items-end gap-2 px-4 py-3 border-t border-[#242424]">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onFocus={() => {
              if (!isPremium) requirePremium('comentar publicações');
            }}
            editable={isPremium}
            placeholder={isPremium ? 'Escreva um comentário...' : 'Assine para comentar'}
            placeholderTextColor="#777"
            multiline
            maxLength={1000}
            className="flex-1 bg-[#E8DCC4] text-primary rounded-xl px-4 py-3 max-h-24"
          />
          <TouchableOpacity
            onPress={() => void send()}
            disabled={!draft.trim() || sending || !isPremium}
            className="w-11 h-11 rounded-full bg-[#A88B4A] items-center justify-center"
            style={{ opacity: !draft.trim() || sending || !isPremium ? 0.5 : 1 }}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#F5F0E7" />
            ) : (
              <Send size={17} color="#F5F0E7" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
