import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
  ToastAndroid,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { UserAvatar } from '../components/UserAvatar';
import { WatchGrid } from '../components/WatchGrid';
import { WatchDetailModal } from '../components/WatchDetailModal';
import { ScreenLayout } from '../components/ScreenLayout';
import type { Watch } from '../types/watch';
import type { PublicProfile } from '../types/profile';
import { useWishlist } from '../hooks/useWishlist';
import { useSubscription } from '../hooks/useSubscription';

const SCHEMA_CACHE_MISSING_COLUMN = 'PGRST204';
const POSTGRES_UNDEFINED_COLUMN = '42703';
const isMissingColumnError = (code: string) =>
  code === SCHEMA_CACHE_MISSING_COLUMN || code === POSTGRES_UNDEFINED_COLUMN;

export function PublicProfileScreen({ route }: any) {
  const { requirePremium } = useSubscription();
  const userId = route.params?.userId as string;
  const [selectedWatch, setSelectedWatch] = useState<Watch | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const {
    addWatchToWishlist,
    removeWatchFromWishlist,
    isInWishlist,
  } = useWishlist();

  const profileQuery = useQuery({
    queryKey: ['public-profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles' as never)
        .select('id, nickname, username, name, avatar_url, gender, is_public')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        const code = 'code' in error ? String(error.code) : '';
        if (isMissingColumnError(code)) {
          const fallback = await supabase
            .from('profiles' as never)
            .select('id, nickname, username, avatar_url, is_public')
            .eq('id', userId)
            .maybeSingle();
          if (fallback.error) throw fallback.error;
          return fallback.data as PublicProfile | null;
        }
        throw error;
      }
      return data as PublicProfile | null;
    },
  });

  const watchesQuery = useQuery({
    queryKey: ['public-profile-watches', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('watches')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Watch[];
    },
  });

  const title = useMemo(() => {
    const profile = profileQuery.data;
    if (!profile) return 'Colecionador';
    return profile.nickname || profile.name || profile.username || 'Colecionador';
  }, [profileQuery.data]);

  const loading = profileQuery.isLoading || watchesQuery.isLoading;

  const showWishlistToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
      return;
    }
    Alert.alert('Wishlist', message);
  };

  const handleToggleWishlist = async (watch: Watch) => {
    try {
      if (isInWishlist(watch)) {
        await removeWatchFromWishlist(watch);
        showWishlistToast('Relógio removido da sua wishlist.');
        return;
      }

      if (!requirePremium('adicionar aos favoritos')) return;
      await addWatchToWishlist(watch);
      showWishlistToast('Relógio adicionado à sua wishlist.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível atualizar a wishlist.';
      Alert.alert('Erro', message);
    }
  };

  const selectedInWishlist = selectedWatch ? isInWishlist(selectedWatch) : false;

  return (
    <ScreenLayout title="Perfil do colecionador" showBack>
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#A88B4A" />
        </View>
      ) : !profileQuery.data || !profileQuery.data.is_public ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-secondary text-center">
            Este perfil não está público no momento.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="px-4 pt-6">
            <View className="flex-row items-center gap-4 mb-6">
              <UserAvatar
                avatarUrl={profileQuery.data.avatar_url}
                gender={profileQuery.data.gender}
                size={64}
              />
              <View className="flex-1">
                <Text className="text-primary text-2xl font-bold">{title}</Text>
                <Text className="text-secondary text-sm mt-1">
                  @{profileQuery.data.username || 'usuario'} ·{' '}
                  {watchesQuery.data?.length ?? 0} relógios
                </Text>
              </View>
            </View>

            <WatchGrid
              watches={watchesQuery.data ?? []}
              isLoading={false}
              respectPricePrivacy
              onWatchPress={(watch) => {
                setSelectedWatch(watch);
                setIsDetailOpen(true);
              }}
            />
          </View>
        </ScrollView>
      )}

      <WatchDetailModal
        watch={selectedWatch}
        visible={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedWatch(null);
        }}
        showPrice={selectedWatch?.price_is_public === true}
        isInWishlist={selectedInWishlist}
        onAddToWishlist={handleToggleWishlist}
        onRemoveFromWishlist={handleToggleWishlist}
        addToWishlistLabel="Salvar na minha wishlist"
        removeFromWishlistLabel="Remover da minha wishlist"
      />
    </ScreenLayout>
  );
}
