import type { Watch } from '../types/watch';
import type { WishlistItem } from '../types/wishlist';

export function findWishlistItemByWatch(
  items: WishlistItem[],
  watch: Watch,
): WishlistItem | undefined {
  const bySource = items.find((item) => item.source_watch_id === watch.id);
  if (bySource) return bySource;

  const imageUrl = watch.image_url ?? '';
  return items.find(
    (item) =>
      item.brand.toLowerCase() === watch.brand.toLowerCase() &&
      item.model.toLowerCase() === watch.model.toLowerCase() &&
      item.image_url === imageUrl,
  );
}

export function isWatchInWishlist(items: WishlistItem[], watch: Watch): boolean {
  return findWishlistItemByWatch(items, watch) != null;
}
