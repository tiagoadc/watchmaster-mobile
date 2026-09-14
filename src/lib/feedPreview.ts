import type { FeedPost } from '../types/feed';

function stripMarkup(value: string) {
  return value
    .replace(/[#*_>`~\[]/g, '')
    .replace(/\]\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function feedPreviewText(post: FeedPost, maxLength = 140) {
  const raw = stripMarkup(post.excerpt || post.body || '');
  if (!raw) return '';
  if (raw.length <= maxLength) return raw;
  return `${raw.slice(0, maxLength).trimEnd()}…`;
}

export function feedCardTitle(post: FeedPost) {
  const title = post.title?.trim();
  if (title) return title;
  return feedPreviewText(post, 72) || 'Publicação';
}

export function feedCoverUrl(post: FeedPost) {
  return post.media[0]?.url ?? null;
}
