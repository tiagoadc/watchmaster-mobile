import React from 'react';
import {
  Alert,
  Image,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { ChevronRight, Heart, MessageCircle, Trash2 } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { formatRelativeTime } from '../lib/relativeTime';
import { feedCardTitle, feedCoverUrl, feedPreviewText } from '../lib/feedPreview';
import { colors, radii, shadows } from '../theme';
import { typography } from '../lib/typography';
import type { FeedPost } from '../types/feed';

export function FeedPostCard({
  post,
  onOpen,
  onLike,
  onComment,
  onDelete,
}: {
  post: FeedPost;
  onOpen: () => void;
  onLike: () => void;
  onComment: () => void;
  onDelete: () => void;
}) {
  const { width } = useWindowDimensions();
  const { user, isAdmin } = useAuth();
  const editorial = post.kind === 'editorial';
  const canDelete = post.author_id === user?.id || isAdmin;
  const cover = feedCoverUrl(post);
  const preview = feedPreviewText(post);
  const title = feedCardTitle(post);
  const imageWidth = width - 32;

  const confirmDelete = () => {
    Alert.alert('Excluir publicação', 'Esta ação removerá a publicação do Feed.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <TouchableOpacity
      onPress={onOpen}
      activeOpacity={0.92}
      style={[
        {
          backgroundColor: colors.ivoryLight,
          borderWidth: 1,
          borderColor: colors.borderLight,
          borderRadius: radii.lg,
          overflow: 'hidden',
          marginBottom: 16,
        },
        shadows.card,
      ]}
      accessibilityRole="button"
      accessibilityLabel={editorial ? 'Abrir matéria' : 'Abrir publicação'}
    >
      {cover ? (
        <Image
          source={{ uri: cover }}
          style={{ width: imageWidth, height: 188 }}
          resizeMode="cover"
          accessibilityLabel={post.media[0]?.alt_text ?? title}
        />
      ) : null}

      <View className="px-4 pt-3 pb-2">
        <View className="flex-row items-center justify-between mb-2">
          <Text
            style={[typography.label, { color: colors.goldDark }]}
            numberOfLines={1}
          >
            {(post.category || (editorial ? 'Editorial' : 'Comunidade')).toUpperCase()}
            {'  ·  '}
            {formatRelativeTime(post.published_at)}
          </Text>
          {canDelete ? (
            <TouchableOpacity onPress={confirmDelete} hitSlop={12} className="p-1">
              <Trash2 size={15} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <Text
          style={[typography.cardTitle, { color: colors.primary, marginBottom: 8 }]}
          numberOfLines={2}
        >
          {title}
        </Text>

        {preview ? (
          <Text
            style={[typography.body, { color: colors.textMuted }]}
            numberOfLines={3}
          >
            {preview}
          </Text>
        ) : null}

        <View className="flex-row items-center mt-3">
          <Text style={[typography.bodyMedium, { color: colors.gold, fontSize: 12 }]}>
            {editorial ? 'Ler matéria' : 'Ver publicação'}
          </Text>
          <ChevronRight size={14} color={colors.gold} />
        </View>
      </View>

      <View
        className="flex-row px-2"
        style={{ borderTopWidth: 1, borderTopColor: colors.borderLight }}
      >
        <TouchableOpacity
          onPress={onLike}
          className="flex-row items-center gap-2 px-3 py-3"
          accessibilityLabel="Curtir publicação"
        >
          <Heart
            size={17}
            color={post.viewer_has_liked ? colors.gold : colors.textMuted}
            fill={post.viewer_has_liked ? colors.gold : 'transparent'}
          />
          <Text
            style={{
              color: post.viewer_has_liked ? colors.gold : colors.textMuted,
              fontSize: 13,
            }}
          >
            {post.like_count}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onComment}
          className="flex-row items-center gap-2 px-3 py-3"
          accessibilityLabel="Comentar publicação"
        >
          <MessageCircle size={17} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>{post.comment_count}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
