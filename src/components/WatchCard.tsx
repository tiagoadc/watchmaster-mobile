import React from 'react';
import { Image, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import type { Watch } from '../types/watch';
import { formatCurrency } from '../lib/format';
import { typography } from '../lib/typography';
import { WatchImageBackground } from './WatchImageBackground';
import { colors } from '../theme';

interface WatchCardProps {
  watch: Watch;
  onPress: () => void;
  showPrice?: boolean;
  respectPricePrivacy?: boolean;
}

export function WatchCard({ watch, onPress, showPrice = true, respectPricePrivacy = false }: WatchCardProps) {
  const formattedValue =
    watch.value_cents != null && watch.value_cents > 0
      ? formatCurrency(watch.value_cents)
      : null;

  return (
    <TouchableOpacity onPress={onPress} style={styles.card} activeOpacity={0.88}>
      <WatchImageBackground
        backgroundId={watch.background_id}
        useAiStudio={watch.use_ai_studio}
        style={StyleSheet.absoluteFill}
      />

      {watch.image_url ? (
        <Image
          source={{ uri: watch.image_url }}
          style={styles.image}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.empty}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Sem imagem</Text>
        </View>
      )}

      <View style={styles.meta}>
        <Text style={[typography.watchBrand, { color: colors.ivoryLight }]} numberOfLines={1}>
          {watch.brand}
        </Text>
        <Text style={[typography.caption, { color: colors.ivory }]} numberOfLines={1}>
          {watch.model}
        </Text>
        {showPrice && formattedValue && (!respectPricePrivacy || watch.price_is_public === true) ? (
          <Text style={[typography.price, { color: colors.gold, marginTop: 4 }]}>
            {formattedValue}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    aspectRatio: 1,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.primary,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ivory,
  },
  meta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: 'rgba(7,26,16,0.78)',
  },
});
