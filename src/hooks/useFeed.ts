import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { hostnameFromUrl, parseHttpUrl } from '../lib/externalUrl';
import { useSubscription } from './useSubscription';
import type { CreateFeedPostInput, FeedAuthor, FeedMedia, FeedPost } from '../types/feed';

const PAGE_SIZE = 12;

type RawMedia = {
  id: string;
  post_id: string;
  url?: string | null;
  public_url?: string | null;
  mime_type?: string | null;
  media_type?: string | null;
  sort_order?: number | null;
  alt_text?: string | null;
};

type RawPost = {
  id: string;
  kind: FeedPost['kind'];
  author_id: string | null;
  title: string | null;
  excerpt: string | null;
  body: string | null;
  body_markdown?: string | null;
  watch_id: string | null;
  category: string | null;
  tags?: string[] | null;
  source_url: string | null;
  source_name?: string | null;
  source_citations?: unknown;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  status?: string | null;
  media?: RawMedia[] | FeedMedia[];
  post_media?: RawMedia[];
  post_likes?: { user_id: string }[];
  post_comments?: { id: string }[];
};

function firstCitationUrl(citations: unknown): string | null {
  if (!Array.isArray(citations)) return null;
  for (const item of citations) {
    if (typeof item === 'string') {
      const url = parseHttpUrl(item);
      if (url) return url;
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const url = parseHttpUrl(
      (typeof record.url === 'string' && record.url) ||
        (typeof record.source_url === 'string' && record.source_url) ||
        (typeof record.canonical_url === 'string' && record.canonical_url) ||
        null,
    );
    if (url) return url;
  }
  return null;
}

function resolveSource(row: RawPost): { source_url: string | null; source_name: string | null } {
  const sourceUrl = parseHttpUrl(row.source_url) ?? firstCitationUrl(row.source_citations);
  const attribution =
    row.source_name?.trim() ||
    (!parseHttpUrl(row.source_url) ? row.source_url?.trim() : '') ||
    '';
  return {
    source_url: sourceUrl,
    source_name: attribution || hostnameFromUrl(sourceUrl),
  };
}

function normalizeMedia(row: RawMedia): FeedMedia {
  return {
    id: row.id,
    post_id: row.post_id,
    url: row.url || row.public_url || '',
    mime_type: row.mime_type || row.media_type || null,
    sort_order: row.sort_order ?? 0,
    alt_text: row.alt_text ?? null,
  };
}

const MISSING_COLUMN_CODES = new Set(['PGRST204', '42703']);

export async function fetchProfilesByIds(ids: string[]): Promise<Map<string, FeedAuthor>> {
  const unique = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, FeedAuthor>();
  if (!unique.length) return map;

  const selectWith = async (columns: string) =>
    supabase.from('profiles' as never).select(columns).in('id', unique);

  let { data, error } = await selectWith('id,nickname,username,avatar_url,gender');
  if (error && MISSING_COLUMN_CODES.has(String(error.code))) {
    ({ data, error } = await selectWith('id,nickname,username,avatar_url'));
  }
  if (error) return map;

  for (const row of data ?? []) {
    const profile = row as FeedAuthor;
    if (profile?.id) map.set(profile.id, profile);
  }
  return map;
}

async function fetchPostsPage(from: number) {
  const nested = await supabase
    .from('posts' as never)
    .select('*,post_media(*),post_likes(user_id),post_comments(id)')
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (!nested.error) return nested;

  const plain = await supabase
    .from('posts' as never)
    .select('*')
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (!plain.error) return plain;

  return supabase
    .from('posts' as never)
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
}

function normalizePost(
  row: RawPost,
  authors: Map<string, FeedAuthor>,
  userId?: string,
): FeedPost {
  const likes = row.post_likes ?? [];
  const mediaRows = row.media ?? row.post_media ?? [];
  return {
    id: row.id,
    kind: row.kind,
    author_id: row.author_id,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body || row.body_markdown || '',
    watch_id: row.watch_id,
    category: row.category,
    tags: row.tags ?? [],
    ...resolveSource(row),
    published_at: row.published_at || row.created_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at,
    author: row.author_id ? authors.get(row.author_id) ?? null : null,
    media: mediaRows
      .map((item) => normalizeMedia(item as RawMedia))
      .filter((item) => item.url)
      .sort((a, b) => a.sort_order - b.sort_order),
    like_count: likes.length,
    comment_count: row.post_comments?.length ?? 0,
    viewer_has_liked: !!userId && likes.some((like) => like.user_id === userId),
  };
}

async function uploadPostImage(
  postId: string,
  userId: string,
  asset: { uri: string; mimeType?: string | null },
  index: number,
) {
  const response = await fetch(asset.uri);
  const arrayBuffer = await response.arrayBuffer();
  const mimeType = asset.mimeType ?? 'image/jpeg';
  const extension = mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${userId}/${postId}/${index}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage
    .from('post-images')
    .upload(path, arrayBuffer, { contentType: mimeType, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from('post-images').getPublicUrl(path);
  return { url: data.publicUrl, mimeType };
}

export function useFeed() {
  const { user } = useAuth();
  const { requirePremium } = useSubscription();
  const queryClient = useQueryClient();

  const feedQuery = useInfiniteQuery({
    queryKey: ['feed', user?.id],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const { data, error } = await fetchPostsPage(from);
      if (error) throw error;

      const now = Date.now();
      const rows = ((data ?? []) as unknown as RawPost[]).filter((row) => {
        if (!row.published_at) return true;
        const published = new Date(row.published_at).getTime();
        return Number.isNaN(published) || published <= now;
      });
      const authors = await fetchProfilesByIds(
        rows.map((row) => row.author_id).filter((id): id is string => !!id),
      );
      return rows.map((row) => normalizePost(row, authors, user?.id));
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length : undefined,
  });

  const createPost = useMutation({
    mutationFn: async (input: CreateFeedPostInput) => {
      if (!user?.id) throw new Error('Usuário não autenticado.');
      if (!requirePremium('publicar no Feed')) throw new Error('PREMIUM_REQUIRED');
      const body = input.body.trim();
      if (!body && !input.watchId && input.imageAssets.length === 0) {
        throw new Error('Adicione um texto, imagem ou relógio.');
      }

      const { data, error } = await supabase
        .from('posts' as never)
        .insert({
          kind: 'user',
          status: 'published',
          author_id: user.id,
          body,
          watch_id: input.watchId ?? null,
          published_at: new Date().toISOString(),
        } as never)
        .select('id')
        .single();
      if (error || !data) throw error ?? new Error('Não foi possível criar a publicação.');
      const postId = (data as { id: string }).id;

      try {
        const uploads = await Promise.all(
          input.imageAssets.slice(0, 4).map((asset, index) =>
            uploadPostImage(postId, user.id, asset, index),
          ),
        );
        if (uploads.length) {
          const { error: mediaError } = await supabase
            .from('post_media' as never)
            .insert(
              uploads.map((upload, index) => ({
                post_id: postId,
                public_url: upload.url,
                media_type: 'image',
                sort_order: index,
              })) as never,
            );
          if (mediaError) throw mediaError;
        }
        return postId;
      } catch (uploadError) {
        await supabase.from('posts' as never).delete().eq('id', postId);
        throw uploadError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const toggleLike = useMutation({
    mutationFn: async (post: FeedPost) => {
      if (!user?.id) throw new Error('Usuário não autenticado.');
      if (!requirePremium('curtir publicações')) throw new Error('PREMIUM_REQUIRED');
      if (post.viewer_has_liked) {
        const { error } = await supabase
          .from('post_likes' as never)
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('post_likes' as never)
          .insert({ post_id: post.id, user_id: user.id } as never);
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feed'] }),
  });

  const deletePost = useMutation({
    mutationFn: async (postId: string) => {
      if (!user?.id) throw new Error('Usuário não autenticado.');
      const { error } = await supabase
        .from('posts' as never)
        .update({ deleted_at: new Date().toISOString() } as never)
        .eq('id', postId)
        .eq('author_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feed'] }),
  });

  return {
    posts: feedQuery.data?.pages.flat() ?? [],
    isLoading: feedQuery.isLoading,
    isRefreshing: feedQuery.isRefetching,
    error: feedQuery.error,
    refetch: feedQuery.refetch,
    fetchNextPage: feedQuery.fetchNextPage,
    hasNextPage: feedQuery.hasNextPage,
    isFetchingNextPage: feedQuery.isFetchingNextPage,
    createPost: createPost.mutateAsync,
    isCreating: createPost.isPending,
    toggleLike: toggleLike.mutateAsync,
    deletePost: deletePost.mutateAsync,
  };
}
