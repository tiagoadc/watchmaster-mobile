import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Crown, Newspaper, Plus } from 'lucide-react-native';
import { HeaderActionButtons } from '../components/HeaderActionButtons';
import { ScreenTitle } from '../components/ScreenTitle';
import { FeedPostCard } from '../components/FeedPostCard';
import { CreatePostModal } from '../components/CreatePostModal';
import { PostCommentsModal } from '../components/PostCommentsModal';
import { useFeed } from '../hooks/useFeed';
import { useWatches } from '../hooks/useWatches';
import { useSubscription } from '../hooks/useSubscription';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';

export function FeedScreen({ navigation }: { navigation: any }) {
  const {
    posts,
    isLoading,
    isRefreshing,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    error,
    createPost,
    isCreating,
    toggleLike,
    deletePost,
  } = useFeed();
  const { watches } = useWatches();
  const { isPremium, requirePremium } = useSubscription();
  const [createVisible, setCreateVisible] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const tabBarScrollProps = useTabBarOnScroll();
  const contentStyle = useScrollContentStyle({ extraBottom: 42 });

  const openComposer = () => {
    if (!requirePremium('publicar no Feed')) return;
    setCreateVisible(true);
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#A88B4A" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        {...tabBarScrollProps}
        contentContainerStyle={[contentStyle, { paddingHorizontal: 16 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void refetch()}
            tintColor="#A88B4A"
            colors={['#A88B4A']}
          />
        }
        ListHeaderComponent={
          <>
            <View className="flex-row items-center justify-between mb-5">
              <View>
                <ScreenTitle>Feed</ScreenTitle>
                <Text className="text-secondary text-xs mt-1">
                  Notícias e histórias da comunidade
                </Text>
              </View>
              <HeaderActionButtons />
            </View>
            {!isPremium ? (
              <TouchableOpacity
                onPress={() => requirePremium('participar do Feed')}
                className="flex-row items-center gap-3 bg-[#171717] border border-[#A88B4A]/25 rounded-2xl p-4 mb-4"
              >
                <View className="w-10 h-10 rounded-full bg-[#A88B4A]/15 items-center justify-center">
                  <Crown size={19} color="#A88B4A" />
                </View>
                <View className="flex-1">
                  <Text className="text-[#A88B4A] font-bold">Você está no modo leitura</Text>
                  <Text className="text-secondary text-xs mt-1">
                    Assine para publicar, curtir e comentar.
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}
          </>
        }
        ListEmptyComponent={
          error ? (
            <View className="items-center justify-center py-24 px-6">
              <Newspaper size={42} color="#80672F" />
              <Text className="text-primary font-semibold mt-4">Não foi possível carregar o Feed</Text>
              <Text className="text-secondary text-center text-sm mt-2">
                {error instanceof Error ? error.message : 'Tente novamente em instantes.'}
              </Text>
              <TouchableOpacity
                onPress={() => void refetch()}
                className="mt-5 px-5 py-2.5 border border-brand/20"
              >
                <Text className="text-brand text-sm font-semibold">Tentar de novo</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center justify-center py-24">
              <Newspaper size={42} color="#80672F" />
              <Text className="text-primary font-semibold mt-4">O Feed está começando</Text>
              <Text className="text-secondary text-center text-sm mt-2">
                As primeiras notícias e publicações aparecerão aqui.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <FeedPostCard
            post={item}
            onOpen={() => navigation.navigate('FeedPost', { postId: item.id, post: item })}
            onLike={() => {
              void toggleLike(item).catch((error) => {
                if (error instanceof Error && error.message === 'PREMIUM_REQUIRED') return;
                Alert.alert('Feed', 'Não foi possível atualizar a curtida.');
              });
            }}
            onComment={() => setCommentsPostId(item.id)}
            onDelete={() => {
              void deletePost(item.id).catch(() =>
                Alert.alert('Feed', 'Não foi possível excluir a publicação.'),
              );
            }}
          />
        )}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator color="#A88B4A" style={{ marginVertical: 18 }} />
          ) : undefined
        }
      />

      <TouchableOpacity
        onPress={openComposer}
        className="absolute right-5 bottom-28 w-14 h-14 rounded-full bg-[#A88B4A] items-center justify-center"
        style={{ elevation: 12 }}
        accessibilityLabel="Criar publicação"
      >
        <Plus size={25} color="#F5F0E7" />
      </TouchableOpacity>

      <CreatePostModal
        visible={createVisible}
        watches={watches}
        isSubmitting={isCreating}
        onClose={() => setCreateVisible(false)}
        onSubmit={async (input) => {
          await createPost(input);
        }}
      />
      <PostCommentsModal
        postId={commentsPostId}
        onClose={() => setCommentsPostId(null)}
        onChanged={() => void refetch()}
      />
    </View>
  );
}
