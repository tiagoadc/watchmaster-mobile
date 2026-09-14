import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Heart } from 'lucide-react-native';
import type { WishlistItem } from '../types/wishlist';
import { WishlistCard } from './WishlistCard';

interface WishlistGridProps {
  items: WishlistItem[];
  isLoading: boolean;
  onItemPress: (item: WishlistItem) => void;
  searchQuery?: string;
  totalCount?: number;
  emptyBanner?: React.ReactNode;
}

export function WishlistGrid({
  items,
  isLoading,
  onItemPress,
  searchQuery,
  totalCount = 0,
  emptyBanner,
}: WishlistGridProps) {
  const { width } = useWindowDimensions();
  const gap = 8;
  const columns = 3;
  const itemWidth = (width - 32 - gap * (columns - 1)) / columns;

  if (isLoading) {
    return (
      <View className="py-16 items-center">
        <ActivityIndicator size="large" color="#A88B4A" />
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View className="py-16 px-6 items-center">
        <View className="w-20 h-20 rounded-full bg-surface border border-[rgba(13,40,24,0.15)] items-center justify-center mb-5">
          <Heart size={36} color="#4A4A4A" />
        </View>
        <Text className="text-primary text-xl font-bold mb-2 text-center">
          {totalCount === 0 ? 'Sua lista de desejos está vazia' : 'Nenhuma peça encontrada'}
        </Text>
        <Text className="text-secondary text-sm text-center">
          {totalCount === 0
            ? 'Adicione peças que você sonha em possuir à sua lista de desejos.'
            : 'Tente ajustar sua busca para encontrar os modelos desejados.'}
        </Text>
        {totalCount === 0 && emptyBanner}
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      numColumns={columns}
      scrollEnabled={false}
      columnWrapperStyle={{ gap }}
      contentContainerStyle={{ gap }}
      renderItem={({ item }) => (
        <View style={{ width: itemWidth }}>
          <WishlistCard item={item} onPress={() => onItemPress(item)} />
        </View>
      )}
    />
  );
}
