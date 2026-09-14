import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { brand, colors } from '../../theme';
import { typography } from '../../lib/typography';

export function Loader({
  label = 'CARREGANDO...',
  size = 36,
}: {
  label?: string;
  size?: number;
}) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1600, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation]);

  const handStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 24 }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: colors.borderDark,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={[
            {
              width: size,
              height: size,
              position: 'absolute',
              alignItems: 'center',
            },
            handStyle,
          ]}
        >
          <View
            style={{
              width: 1.5,
              height: size / 2 - 5,
              backgroundColor: colors.gold,
              borderRadius: 1,
              marginTop: 5,
            }}
          />
        </Animated.View>
      </View>
      {label ? (
        <>
          <Text style={[typography.caption, { color: colors.primary, letterSpacing: 3, marginTop: 14 }]}>
            {brand.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted, letterSpacing: 2, marginTop: 4 }]}>
            {label}
          </Text>
        </>
      ) : null}
    </View>
  );
}
