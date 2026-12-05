import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Bot, ExternalLink, Heart, MessageCircle, Trash2, Watch } from 'lucide-react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { PostCommentsModal } from '../components/PostCommentsModal';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../contexts/AuthContext';
import { useFeed } from '../hooks/useFeed';
import { openExternalUrl, parseHttpUrl } from '../lib/externalUrl';
import { feedCardTitle } from '../lib/feedPreview';
import { formatRelativeTime } from '../lib/relativeTime';
import { colors } from '../theme';
import { typography } from '../lib/typography';
import type { FeedPost } from '../types/feed';

export function FeedPostDetailScreen({
  route,
  navigation,
}: {
  route: { params?: { post?: FeedPost; postId?: string } };
  navigation: { goBack: () => void };
}) {
  const { width } = useWindowDimensions();
  const { user, isAdmin } = useAuth();
  const { posts, toggleLike, deletePost, refetch } = useFeed();
  const [commentsOpen, setCommentsOpen] = useState(false);

  const post = useMemo(() => {
    const initial = route.params?.post;
    const id = route.params?.postId ?? initial?.id;
    return posts.find((item) => item.id === id) ?? initial ?? null;
  }, [posts, route.params]);

  if (!post) {
    return (
      <ScreenLayout title="Matéria" showBack showActions={false}>
        <View className="flex-1 items-center justify-center px-6">
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
            Esta publicação não está mais disponível.
          </Text>
        </View>
      </ScreenLayout>
    );
  }

  const editorial = post.kind === 'editorial';
  const canDelete = post.author_id === user?.id || isAdmin;
  const title = feedCardTitle(post);
  const sourceUrl = parseHttpUrl(post.source_url);
  const sourceLabel = post.source_name || post.source_url;

  const confirmDelete = () => {
    Alert.alert('Excluir publicação', 'Esta ação removerá a publicação do Feed.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deletePost(post.id)
            .then(() => navigation.goBack())
            .catch(() => Alert.alert('Feed', 'Não foi possível excluir a publicação.'));
        },
      },
    ]);
  };

  const onLike = () => {
    void toggleLike(post).catch((error) => {
      if (error instanceof Error && error.message === 'PREMIUM_REQUIRED') return;
      Alert.alert('Feed', 'Não foi possível atualizar a curtida.');
    });
  };

  return (
    <ScreenLayout title={editorial ? 'Matéria' : 'Publicação'} showBack showActions={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        {post.media.map((media) => (
          <Image
            key={media.id}
            source={{ uri: media.url }}
            style={{ width, height: 280 }}
            resizeMode="cover"
            accessibilityLabel={media.alt_text ?? title}
          />
        ))}

        <View className="px-5 pt-5">
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1 pr-3">
              {post.category ? (
                <Text style={[typography.label, { color: colors.goldDark, marginBottom: 8 }]}>
                  {post.category}
                </Text>
              ) : null}
              <Text style={[typography.screenTitle, { color: colors.primary, fontSize: 24, lineHeight: 30 }]}>
                {title}
              </Text>
            </View>
            {canDelete ? (
              <TouchableOpacity onPress={confirmDelete} className="p-2">
                <Trash2 size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View className="flex-row items-center mb-5">
            {editorial ? (
              <View className="w-10 h-10 rounded-full bg-[#A88B4A]/15 items-center justify-center">
                <Bot size={18} color={colors.gold} />
              </View>
            ) : (
              <UserAvatar
                avatarUrl={post.author?.avatar_url}
                gender={post.author?.gender}
                size={40}
              />
            )}
            <View className="ml-3 flex-1">
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {editorial
                  ? 'Watch Master Editorial'
                  : post.author?.nickname || post.author?.username || 'Colecionador'}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                {formatRelativeTime(post.published_at)}
                {editorial ? ' · Conteúdo editorial' : ''}
              </Text>
            </View>
          </View>

          {post.body ? (
            <Text style={[typography.body, { color: colors.text, fontSize: 16, lineHeight: 26 }]}>
              {post.body}
            </Text>
          ) : post.excerpt ? (
            <Text style={[typography.body, { color: colors.text, fontSize: 16, lineHeight: 26 }]}>
              {post.excerpt}
            </Text>
          ) : null}

          {post.watch_id ? (
            <View className="flex-row items-center gap-2 mt-5 px-3 py-2 rounded-lg bg-[rgba(13,40,24,0.08)] self-start">
              <Watch size={14} color={colors.gold} />
              <Text style={[typography.caption, { color: colors.gold }]}>Relógio compartilhado</Text>
            </View>
          ) : null}

          {editorial && (sourceUrl || sourceLabel) ? (
            sourceUrl ? (
              <TouchableOpacity
                onPress={() => void openExternalUrl(sourceUrl)}
                className="flex-row items-center gap-2 mt-6"
              >
                <ExternalLink size={14} color={colors.gold} />
                <Text style={[typography.caption, { color: colors.gold }]}>
                  Fonte: {post.source_name || 'publicação original'}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 24 }]}>
                Fonte: {sourceLabel}
              </Text>
            )
          ) : null}
        </View>

        <View
          className="flex-row px-3 mt-6 mx-5"
          style={{ borderTopWidth: 1, borderTopColor: colors.borderLight }}
        >
          <TouchableOpacity
            onPress={onLike}
            className="flex-row items-center gap-2 px-3 py-4"
            accessibilityLabel="Curtir publicação"
          >
            <Heart
              size={19}
              color={post.viewer_has_liked ? colors.gold : colors.textMuted}
              fill={post.viewer_has_liked ? colors.gold : 'transparent'}
            />
            <Text
              style={{
                color: post.viewer_has_liked ? colors.gold : colors.textMuted,
                fontSize: 14,
              }}
            >
              {post.like_count}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCommentsOpen(true)}
            className="flex-row items-center gap-2 px-3 py-4"
            accessibilityLabel="Comentar publicação"
          >
            <MessageCircle size={19} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>{post.comment_count}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <PostCommentsModal
        postId={commentsOpen ? post.id : null}
        onClose={() => setCommentsOpen(false)}
        onChanged={() => void refetch()}
      />
    </ScreenLayout>
  );
}
