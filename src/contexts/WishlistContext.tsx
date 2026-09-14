import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { supabase } from '../integrations/supabase/client';
import type { Watch } from '../types/watch';
import type { WishlistItem } from '../types/wishlist';
import {
  findWishlistItemByWatch,
  isWatchInWishlist,
} from '../lib/wishlistMatch';
import { useSubscription } from '../hooks/useSubscription';

const STORAGE_KEY = 'chronovault_wishlist';

async function uploadWishlistImage(
  imageUri: string,
  userId: string,
  mimeType = 'image/jpeg',
) {
  const response = await fetch(imageUri);
  const arrayBuffer = await response.arrayBuffer();
  const ext = mimeType.split('/')[1] ?? 'jpg';
  const path = `${userId}/wishlist_${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('watch-images')
    .upload(path, arrayBuffer, { contentType: mimeType, upsert: false });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('watch-images').getPublicUrl(path);
  return data.publicUrl;
}

type WishlistContextValue = {
  items: WishlistItem[];
  isLoading: boolean;
  addWishlistItem: (params: {
    brand: string;
    model: string;
    reference?: string | null;
    imageUri?: string;
    image_url?: string;
    imageMimeType?: string;
    needsModeration: boolean;
    source_watch_id?: string | null;
  }) => Promise<WishlistItem>;
  deleteWishlistItem: (id: string) => Promise<void>;
  addWatchToWishlist: (watch: Watch) => Promise<WishlistItem>;
  removeWatchFromWishlist: (watch: Watch) => Promise<void>;
  isInWishlist: (watch: Watch) => boolean;
  findWishlistItem: (watch: Watch) => WishlistItem | undefined;
  refreshSubmissionStatuses: () => Promise<void>;
  hasPending: boolean;
  refetch: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { requirePremium } = useSubscription();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const userId = user?.id ?? null;

  const loadItems = useCallback(async () => {
    if (!userId) {
      setItems([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const migrationKey = `${STORAGE_KEY}_supabase_migrated_${userId}`;
      if (!(await AsyncStorage.getItem(migrationKey))) {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        const legacyItems = stored ? (JSON.parse(stored) as WishlistItem[]) : [];
        const ownLegacyItems = legacyItems.filter((item) => item.user_id === userId);

        for (const item of ownLegacyItems) {
          const { error } = await supabase
            .from('wishlist_items' as never)
            .insert({
              user_id: userId,
              brand: item.brand,
              model: item.model,
              reference: item.reference ?? null,
              image_url: item.image_url,
              source_watch_id: item.source_watch_id ?? null,
              submission_id: item.submission_id ?? null,
              submission_status: item.submission_status ?? null,
              rejection_reason: item.rejection_reason ?? null,
              legacy_local_id: item.id,
              created_at: item.created_at,
            } as never);
          if (error && error.code !== '23505') throw error;
        }

        await AsyncStorage.setItem(migrationKey, 'true');
      }

      const { data, error } = await supabase
        .from('wishlist_items' as never)
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setItems((data ?? []) as WishlistItem[]);
    } catch (error) {
      console.warn('[wishlist] load error:', error);
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const refreshSubmissionStatuses = useCallback(async () => {
    const ids = items.map((item) => item.submission_id).filter(Boolean) as string[];
    if (!userId || ids.length === 0) return;

    const { data, error } = await supabase
      .from('user_watch_submissions' as never)
      .select('id, status, rejection_reason')
      .in('id', ids)
      .eq('created_by', userId);

    if (error) return;

    const byId = new Map(
      (data ?? []).map((row: { id: string; status: string; rejection_reason: string | null }) => [
        row.id,
        {
          status: row.status as WishlistItem['submission_status'],
          rejection_reason: row.rejection_reason,
        },
      ]),
    );

    const next = items.map((item) => {
      if (!item.submission_id) return item;
      const status = byId.get(item.submission_id);
      if (!status) return item;
      return {
        ...item,
        submission_status: status.status ?? null,
        rejection_reason: status.rejection_reason ?? null,
      };
    });

    await Promise.all(
      next
        .filter((item) => item.submission_id)
        .map((item) =>
          supabase
            .from('wishlist_items' as never)
            .update({
              submission_status: item.submission_status ?? null,
              rejection_reason: item.rejection_reason ?? null,
            } as never)
            .eq('id', item.id),
        ),
    );
    setItems(next);
  }, [items, userId]);

  const hasPending = useMemo(
    () => items.some((item) => item.submission_status === 'pending'),
    [items],
  );

  useEffect(() => {
    if (hasPending) {
      void refreshSubmissionStatuses();
    }
  }, [hasPending, refreshSubmissionStatuses]);

  const addWishlistItem = useCallback(
    async (params: {
      brand: string;
      model: string;
      reference?: string | null;
      imageUri?: string;
      image_url?: string;
      imageMimeType?: string;
      needsModeration: boolean;
      source_watch_id?: string | null;
    }) => {
      if (!userId) throw new Error('Usuário não autenticado.');
      if (!requirePremium('adicionar aos favoritos')) {
        throw new Error('PREMIUM_REQUIRED');
      }

      const image_url =
        params.image_url ??
        (params.imageUri
          ? await uploadWishlistImage(
              params.imageUri,
              userId,
              params.imageMimeType,
            )
          : null);

      if (!image_url) {
        throw new Error('Não foi possível salvar a imagem na wishlist.');
      }

      let submission_id: string | null = null;
      let submission_status: WishlistItem['submission_status'] | null = null;

      if (params.needsModeration) {
        const { data, error } = await supabase
          .from('user_watch_submissions' as never)
          .insert({
            brand: params.brand,
            model: params.model,
            reference: params.reference ?? null,
            image_url,
            created_by: userId,
            status: 'pending',
          } as never)
          .select('id, status')
          .single();

        if (!error && data) {
          submission_id = (data as { id: string }).id;
          submission_status = (data as { status: WishlistItem['submission_status'] }).status;
        }
      }

      const { data, error } = await supabase
        .from('wishlist_items' as never)
        .insert({
          user_id: userId,
          brand: params.brand,
          model: params.model,
          reference: params.reference ?? null,
          image_url,
          submission_id,
          submission_status,
          rejection_reason: null,
          source_watch_id: params.source_watch_id ?? null,
        } as never)
        .select('*')
        .single();
      if (error || !data) throw error ?? new Error('Não foi possível salvar a wishlist.');

      const item = data as WishlistItem;
      setItems((previous) => [item, ...previous]);
      return item;
    },
    [requirePremium, userId],
  );

  const deleteWishlistItem = useCallback(
    async (id: string) => {
      const { error } = await supabase
        .from('wishlist_items' as never)
        .delete()
        .eq('id', id);
      if (error) throw error;
      setItems((previous) => previous.filter((item) => item.id !== id));
    },
    [],
  );

  const findWishlistItem = useCallback(
    (watch: Watch) => findWishlistItemByWatch(items, watch),
    [items],
  );

  const isInWishlist = useCallback(
    (watch: Watch) => isWatchInWishlist(items, watch),
    [items],
  );

  const addWatchToWishlist = useCallback(
    async (watch: Watch) => {
      const existing = findWishlistItemByWatch(items, watch);
      if (existing) return existing;

      return addWishlistItem({
        brand: watch.brand,
        model: watch.model,
        reference: null,
        image_url: watch.image_url ?? undefined,
        needsModeration: false,
        source_watch_id: watch.id,
      });
    },
    [addWishlistItem, items],
  );

  const removeWatchFromWishlist = useCallback(
    async (watch: Watch) => {
      const existing = findWishlistItemByWatch(items, watch);
      if (!existing) return;
      await deleteWishlistItem(existing.id);
    },
    [deleteWishlistItem, items],
  );

  const value = useMemo(
    () => ({
      items,
      isLoading,
      addWishlistItem,
      deleteWishlistItem,
      addWatchToWishlist,
      removeWatchFromWishlist,
      isInWishlist,
      findWishlistItem,
      refreshSubmissionStatuses,
      hasPending,
      refetch: loadItems,
    }),
    [
      items,
      isLoading,
      addWishlistItem,
      deleteWishlistItem,
      addWatchToWishlist,
      removeWatchFromWishlist,
      isInWishlist,
      findWishlistItem,
      refreshSubmissionStatuses,
      hasPending,
      loadItems,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlistContext() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlistContext must be used within WishlistProvider');
  }
  return context;
}
