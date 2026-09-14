import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  Heart,
  UserPlus,
  Flag,
  Check,
  X,
  Search,
  Users,
} from 'lucide-react-native';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { useFriends } from '../hooks/useFriends';
import { UserAvatar } from '../components/UserAvatar';
import { ReportUserModal } from '../components/ReportUserModal';
import { ScreenTitle } from '../components/ScreenTitle';
import type { PublicProfile } from '../types/profile';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';
import { useSubscription } from '../hooks/useSubscription';

export function CommunityScreen({ navigation }: { navigation: any }) {
  const { user } = useAuth();
  const { requirePremium } = useSubscription();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle();
  const [search, setSearch] = useState('');
  const [reportUserId, setReportUserId] = useState<string | null>(null);

  const {
    receivedRequests,
    getStateForUser,
    requestMap,
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    isLoading: friendsLoading,
  } = useFriends();

  const { data: profiles, isLoading } = useQuery({
    queryKey: ['public-profiles'],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles' as never)
        .select(
          'id, email, nickname, username, name, avatar_url, gender, is_public',
        )
        .eq('is_public' as never, true)
        .neq('id', user?.id ?? '');

      if (error) {
        const fallback = await supabase
          .from('profiles' as never)
          .select('id, nickname, username, avatar_url, is_public')
          .eq('is_public' as never, true)
          .neq('id', user?.id ?? '');
        if (fallback.error) throw fallback.error;
        return (fallback.data ?? []) as unknown as PublicProfile[];
      }

      return (data ?? []) as unknown as PublicProfile[];
    },
  });

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles ?? [];
    return (profiles ?? []).filter((profile) => {
      const label =
        profile.nickname ||
        profile.username ||
        profile.name ||
        profile.email ||
        '';
      return label.toLowerCase().includes(q);
    });
  }, [profiles, search]);

  const handleFriendAction = async (targetUserId: string) => {
    if (!user?.id) return;
    const state = getStateForUser(targetUserId);
    if (
      (state === 'not_friend' || state === 'received') &&
      !requirePremium(state === 'received' ? 'aceitar amigos' : 'adicionar amigos')
    ) {
      return;
    }

    try {
      if (state === 'not_friend') {
        await sendRequest.mutateAsync(targetUserId);
        Alert.alert('Sucesso', 'Solicitação de amizade enviada!');
        return;
      }

      const req = requestMap.get(targetUserId);
      if (!req) return;

      if (state === 'received') {
        await acceptRequest.mutateAsync(req);
        Alert.alert('Sucesso', 'Solicitação aceita.');
      } else if (state === 'sent') {
        await cancelRequest.mutateAsync(req);
        Alert.alert('Sucesso', 'Solicitação cancelada.');
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível concluir a ação de amizade.');
    }
  };

  const getFriendButtonLabel = (state: ReturnType<typeof getStateForUser>) => {
    if (state === 'sent') return 'Enviada';
    if (state === 'received') return 'Aceitar';
    return 'Adicionar';
  };

  const loading = isLoading || friendsLoading;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View className="px-4 pt-2">
          <ScreenTitle className="mb-2">Comunidade</ScreenTitle>
          <Text className="text-secondary text-sm mb-6">
            Descubra colecionadores e inspire-se com outras coleções.
          </Text>

          <View className="flex-row items-center bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl px-3 mb-6">
            <Search size={16} color="#5C584E" />
            <TextInput
              className="flex-1 text-primary py-3 pl-2"
              placeholder="Buscar por apelido, username ou email"
              placeholderTextColor="#8E8E93"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {receivedRequests.length > 0 && (
            <View className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-6">
              <Text className="text-primary font-bold mb-3">
                Solicitações recebidas
              </Text>
              {receivedRequests.map((request) => (
                <View
                  key={request.id}
                  className="flex-row items-center justify-between gap-2 border border-[rgba(13,40,24,0.15)] rounded-lg px-3 py-3 mb-2"
                >
                  <Text className="text-secondary text-sm flex-1">
                    Você recebeu uma solicitação de amizade.
                  </Text>
                  <View className="flex-row gap-2">
                    <TouchableOpacity
                      onPress={() => {
                        if (!requirePremium('aceitar amigos')) return;
                        void acceptRequest.mutateAsync(request);
                      }}
                      className="bg-[#A88B4A] px-3 py-2 rounded-lg flex-row items-center"
                    >
                      <Check size={14} color="#F5F0E7" />
                      <Text className="text-[#F5F0E7] text-xs font-bold ml-1">
                        Aceitar
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => void rejectRequest.mutateAsync(request)}
                      className="border border-[rgba(13,40,24,0.15)] px-3 py-2 rounded-lg flex-row items-center"
                    >
                      <X size={14} color="#5C584E" />
                      <Text className="text-secondary text-xs ml-1">Recusar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {loading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : filteredProfiles.length === 0 ? (
            <View className="py-16 items-center px-4">
              <Users size={40} color="#4A4A4A" />
              <Text className="text-secondary text-center mt-4">
                Nenhum perfil público encontrado no momento.
              </Text>
            </View>
          ) : (
            filteredProfiles.map((profile) => {
              const friendState = getStateForUser(profile.id);
              const displayName =
                profile.nickname ||
                profile.name ||
                profile.email?.split('@')[0] ||
                'Colecionador';

              return (
                <View
                  key={profile.id}
                  className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-4"
                >
                  <View className="flex-row items-center gap-3 mb-4">
                    <UserAvatar
                      avatarUrl={profile.avatar_url}
                      gender={profile.gender}
                      size={48}
                    />
                    <View className="flex-1">
                      <Text className="text-primary font-bold text-base" numberOfLines={1}>
                        {displayName}
                      </Text>
                      <Text className="text-secondary text-sm">
                        @{profile.username || 'usuario'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setReportUserId(profile.id)}
                      className="p-2"
                    >
                      <Flag size={18} color="#5C584E" />
                    </TouchableOpacity>
                  </View>

                  <View className="flex-row gap-2">
                    {friendState === 'friends' ? (
                      <View className="flex-1 h-10 rounded-lg border border-[rgba(13,40,24,0.15)] bg-[rgba(13,40,24,0.15)]/50 items-center justify-center">
                        <Text className="text-secondary text-xs">Amigos</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => void handleFriendAction(profile.id)}
                        className="flex-1 h-10 rounded-lg border border-[rgba(13,40,24,0.15)] flex-row items-center justify-center gap-1"
                      >
                        <UserPlus size={14} color="#A88B4A" />
                        <Text className="text-primary text-xs font-medium">
                          {getFriendButtonLabel(friendState)}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate('PublicProfile', { userId: profile.id })
                      }
                      className="flex-1 h-10 rounded-lg bg-[#A88B4A] flex-row items-center justify-center gap-1"
                    >
                      <Heart size={14} color="#F5F0E7" />
                      <Text className="text-[#F5F0E7] text-xs font-bold">Coleção</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <ReportUserModal
        visible={!!reportUserId}
        reportedUserId={reportUserId}
        onClose={() => setReportUserId(null)}
      />
    </View>
  );
}
