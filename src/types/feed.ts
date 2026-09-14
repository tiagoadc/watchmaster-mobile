export type FeedPostKind = 'editorial' | 'user';

export type FeedAuthor = {
  id: string;
  nickname: string | null;
  username: string | null;
  avatar_url: string | null;
  gender?: 'male' | 'female' | 'other' | null;
};

export type FeedMedia = {
  id: string;
  post_id: string;
  url: string;
  mime_type: string | null;
  sort_order: number;
  alt_text: string | null;
};

export type FeedPost = {
  id: string;
  kind: FeedPostKind;
  author_id: string | null;
  title: string | null;
  excerpt: string | null;
  body: string;
  watch_id: string | null;
  category: string | null;
  tags: string[];
  source_url: string | null;
  source_name: string | null;
  published_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  author: FeedAuthor | null;
  media: FeedMedia[];
  like_count: number;
  comment_count: number;
  viewer_has_liked: boolean;
};

export type CreateFeedPostInput = {
  body: string;
  imageAssets: { uri: string; mimeType?: string | null }[];
  watchId?: string | null;
};
