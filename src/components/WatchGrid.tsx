import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { Watch } from '../types/watch';
import { WatchCard } from './WatchCard';

interface WatchGridProps {
  watches: Watch[];
  isLoading: boolean;
  onWatchPress: (watch: Watch) => void;
  searchQuery?: string;
  showPrice?: boolean;
  respectPricePrivacy?: boolean;
}

export function WatchGrid({
  watches,
  isLoading,
  onWatchPress,
  searchQuery,
  showPrice = true,
  respectPricePrivacy = false,
}: WatchGridProps) {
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

  if (watches.length === 0) {
    return (
      <View className="py-16 px-6 items-center">
        <Text className="text-primary text-xl font-bold mb-2 text-center">
          {searchQuery ? 'Nenhum resultado' : 'Seu cofre está vazio'}
        </Text>
        <Text className="text-secondary text-sm text-center">
          {searchQuery
            ? `Nenhum relógio encontrado para "${searchQuery}".`
            : 'Adicione sua primeira peça para começar a organizar sua coleção.'}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={watches}
      keyExtractor={(item) => item.id}
      numColumns={columns}
      scrollEnabled={false}
      columnWrapperStyle={{ gap }}
      contentContainerStyle={{ gap }}
      renderItem={({ item }) => (
        <View style={{ width: itemWidth }}>
          <WatchCard
            watch={item}
            onPress={() => onWatchPress(item)}
            showPrice={showPrice}
            respectPricePrivacy={respectPricePrivacy}
          />
        </View>
      )}
    />
  );
}
