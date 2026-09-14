import React from 'react';
import {
  View,
  ImageBackground,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getAppGradientColors,
  getBackgroundById,
  shouldUseImageBackground,
} from '../lib/backgrounds';

interface WatchImageBackgroundProps {
  backgroundId?: string | null;
  useAiStudio?: boolean | null;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function WatchImageBackground({
  backgroundId,
  useAiStudio,
  style,
  children,
}: WatchImageBackgroundProps) {
  const bg = getBackgroundById(backgroundId);
  const showImage = shouldUseImageBackground(backgroundId, useAiStudio);

  if (showImage && bg.thumbnail) {
    return (
      <ImageBackground
        source={bg.thumbnail}
        style={style}
        resizeMode="cover"
        imageStyle={styles.zoomedImage}
      >
        {children}
      </ImageBackground>
    );
  }

  const colors = useAiStudio
    ? getAppGradientColors()
    : (['#E8DCC4', '#F5F0E7'] as [string, string]);

  return (
    <View style={style}>
      <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  zoomedImage: {
    transform: [{ scale: 1.5 }],
  },
});
