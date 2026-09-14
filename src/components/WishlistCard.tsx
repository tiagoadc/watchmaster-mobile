import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Heart } from 'lucide-react-native';
import type { WishlistItem } from '../types/wishlist';

interface WishlistCardProps {
  item: WishlistItem;
  onPress: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  rejected: 'Rejeitado',
};

export function WishlistCard({ item, onPress }: WishlistCardProps) {
  const showStatus =
    item.submission_id &&
    item.submission_status &&
    item.submission_status !== 'approved';

  return (
    <TouchableOpacity
      onPress={onPress}
      className="aspect-square rounded-xl overflow-hidden bg-surface border border-[rgba(13,40,24,0.15)]"
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: item.image_url }}
        className="w-full h-full"
        resizeMode="cover"
      />

      <View className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 items-center justify-center">
        <Heart size={12} color="#A88B4A" fill="#A88B4A" />
      </View>

      {showStatus && (
        <View className="absolute bottom-2 left-2 bg-black/75 px-2 py-1 rounded-full">
          <Text className="text-primary text-[10px] font-medium">
            {STATUS_LABELS[item.submission_status!] ?? item.submission_status}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
