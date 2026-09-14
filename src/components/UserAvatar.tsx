import React from 'react';
import { Image, Text, View } from 'react-native';
import { getDefaultAvatarEmoji } from '../lib/userAvatar';
import { colors } from '../theme';

type UserAvatarProps = {
  avatarUrl?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  size?: number;
};

export function UserAvatar({ avatarUrl, gender, size = 48 }: UserAvatarProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: colors.ivory,
        borderWidth: 1,
        borderColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={{ width: size, height: size }} resizeMode="cover" />
      ) : (
        <Text style={{ fontSize: size * 0.42 }}>{getDefaultAvatarEmoji(gender)}</Text>
      )}
    </View>
  );
}
