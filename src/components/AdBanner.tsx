import React, { useMemo } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  Linking,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useBanners, type BannerPosition } from '../hooks/useBanners';

interface AdBannerProps {
  position: BannerPosition;
  height?: number;
  label?: 'AD' | 'Parceiro';
  fit?: 'cover' | 'contain';
  style?: StyleProp<ViewStyle>;
}

export function AdBanner({
  position,
  height = 112,
  label = 'Parceiro',
  fit,
  style,
}: AdBannerProps) {
  const { data, isLoading } = useBanners(position);

  const banner = useMemo(
    () => (data && data.length > 0 ? data[0] : null),
    [data],
  );

  if (isLoading || !banner?.image_url) return null;

  const resolvedFit =
    fit ??
    (position === 'mobile_top' ||
    position === 'mobile_footer' ||
    position === 'desktop_sidebar'
      ? 'cover'
      : 'contain');

  const openBanner = async () => {
    if (!banner.target_url) return;
    try {
      await Linking.openURL(banner.target_url);
    } catch {
      // ignore — banner still visible without link action
    }
  };

  const content = (
    <View
      style={[
        styles.container,
        { height, backgroundColor: '#F5F0E7' },
        style,
      ]}
    >
      <Image
        source={{ uri: banner.image_url }}
        style={[StyleSheet.absoluteFill, styles.blurBg]}
        blurRadius={18}
        resizeMode="cover"
      />

      <Image
        source={{ uri: banner.image_url }}
        accessibilityLabel={banner.title ?? 'Banner'}
        style={styles.mainImage}
        resizeMode={resolvedFit === 'cover' ? 'cover' : 'contain'}
      />

      <LinearGradient
        colors={[
          'rgba(0,0,0,0.35)',
          'rgba(0,0,0,0.05)',
          'rgba(0,0,0,0.35)',
        ]}
        style={StyleSheet.absoluteFill}
      />

      <Text style={styles.badge}>
        {label === 'AD' ? 'AD' : 'Parceiro Exclusivo'}
      </Text>
    </View>
  );

  if (banner.target_url) {
    return (
      <Pressable
        onPress={openBanner}
        accessibilityRole="link"
        accessibilityLabel={banner.title ?? 'Banner parceiro'}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(42,42,42,0.8)',
    overflow: 'hidden',
  },
  blurBg: {
    opacity: 0.35,
    transform: [{ scale: 1.1 }],
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 14,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
    color: '#666',
    fontWeight: '500',
  },
});
