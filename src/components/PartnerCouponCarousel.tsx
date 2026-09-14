import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  FlatList,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import {
  Tag,
  Copy,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
} from 'lucide-react-native';
import type { PartnerGroup } from '../types/coupon';

interface PartnerCouponCarouselProps {
  group: PartnerGroup;
  copiedId: string | null;
  onCopy: (id: string, code: string) => void;
}

export function PartnerCouponCarousel({
  group,
  copiedId,
  onCopy,
}: PartnerCouponCarouselProps) {
  const { width } = useWindowDimensions();
  const carouselWidth = width - 32;
  const listRef = useRef<FlatList>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const scrollTo = (index: number) => {
    listRef.current?.scrollToIndex({ index, animated: true });
    setSelectedIndex(index);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / carouselWidth);
    setSelectedIndex(index);
  };

  const renderSlide = ({ item }: { item: PartnerGroup['coupons'][0] }) => (
    <View style={{ width: carouselWidth }}>
      <View className="h-52 rounded-xl overflow-hidden bg-surface border border-[rgba(13,40,24,0.15)]">
        {item.banner_url ? (
          <ImageBackground
            source={{ uri: item.banner_url }}
            className="flex-1 justify-end"
            resizeMode="cover"
          >
            <SlideOverlay
              item={item}
              copiedId={copiedId}
              onCopy={onCopy}
            />
          </ImageBackground>
        ) : (
          <View className="flex-1 bg-[rgba(13,40,24,0.15)] items-center justify-center">
            <ImageIcon size={48} color="#4A4A4A" />
            <SlideOverlay
              item={item}
              copiedId={copiedId}
              onCopy={onCopy}
            />
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View className="mb-8">
      <View className="flex-row items-center gap-3 mb-3">
        <View className="h-px flex-1 bg-[rgba(13,40,24,0.15)]" />
        <View className="flex-row items-center gap-2 px-3 py-1 rounded-full bg-surface border border-[rgba(13,40,24,0.15)]">
          <Tag size={14} color="#A88B4A" />
          <Text className="text-primary text-sm font-semibold">{group.label}</Text>
          <Text className="text-secondary text-xs">
            {group.coupons.length} cupom{group.coupons.length > 1 ? 'ns' : ''}
          </Text>
        </View>
        <View className="h-px flex-1 bg-[rgba(13,40,24,0.15)]" />
      </View>

      <View className="relative">
        <FlatList
          ref={listRef}
          data={group.coupons}
          keyExtractor={(item) => item.id}
          renderItem={renderSlide}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onScrollToIndexFailed={() => {}}
        />

        {group.coupons.length > 1 && (
          <>
            <TouchableOpacity
              onPress={() => scrollTo(Math.max(0, selectedIndex - 1))}
              className="absolute left-2 top-1/2 -mt-5 w-9 h-9 rounded-full bg-black/60 items-center justify-center"
              disabled={selectedIndex === 0}
            >
              <ChevronLeft size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                scrollTo(Math.min(group.coupons.length - 1, selectedIndex + 1))
              }
              className="absolute right-2 top-1/2 -mt-5 w-9 h-9 rounded-full bg-black/60 items-center justify-center"
              disabled={selectedIndex === group.coupons.length - 1}
            >
              <ChevronRight size={20} color="#fff" />
            </TouchableOpacity>
          </>
        )}
      </View>

      {group.coupons.length > 1 && (
        <View className="flex-row justify-center gap-2 mt-3">
          {group.coupons.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => scrollTo(index)}
              className={`h-1.5 rounded-full ${
                index === selectedIndex
                  ? 'w-6 bg-[#A88B4A]'
                  : 'w-1.5 bg-[#4A4A4A]'
              }`}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function SlideOverlay({
  item,
  copiedId,
  onCopy,
}: {
  item: PartnerGroup['coupons'][0];
  copiedId: string | null;
  onCopy: (id: string, code: string) => void;
}) {
  const isCopied = copiedId === item.id;

  return (
    <View className="absolute bottom-0 left-0 right-0 bg-black/70 px-4 py-5 items-center">
      <Text className="text-white/70 text-sm mb-3">{item.partner_name}</Text>
      <TouchableOpacity
        onPress={() => onCopy(item.id, item.discount_code)}
        className="flex-row items-center gap-2 bg-white/10 border border-white/20 px-5 py-2.5 rounded-full"
      >
        <Text className="text-white font-bold text-lg tracking-widest">
          {item.discount_code}
        </Text>
        {isCopied ? (
          <CheckCircle2 size={16} color="#22c55e" />
        ) : (
          <Copy size={16} color="#ffffff99" />
        )}
      </TouchableOpacity>
      {isCopied && (
        <Text className="text-green-400 text-xs font-medium mt-2">Copiado!</Text>
      )}
    </View>
  );
}
