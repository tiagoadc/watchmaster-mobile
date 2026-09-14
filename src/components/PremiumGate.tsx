import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Crown, LockKeyhole } from 'lucide-react-native';
import { useSubscription } from '../hooks/useSubscription';

export function PremiumGate({
  feature,
  children,
  compact = false,
}: {
  feature: string;
  children: React.ReactNode;
  compact?: boolean;
}) {
  const { isPremium, requirePremium } = useSubscription();
  if (isPremium) return <>{children}</>;

  return (
    <TouchableOpacity
      onPress={() => requirePremium(feature)}
      className={`bg-[#171717] border border-[#A88B4A]/25 rounded-2xl items-center ${
        compact ? 'flex-row justify-center gap-2 px-4 py-3' : 'p-5'
      }`}
    >
      {compact ? (
        <LockKeyhole size={16} color="#A88B4A" />
      ) : (
        <View className="w-10 h-10 rounded-full bg-[#A88B4A]/15 items-center justify-center mb-3">
          <Crown size={20} color="#A88B4A" />
        </View>
      )}
      <Text className="text-[#A88B4A] font-semibold text-center">
        Assine para {feature.toLowerCase()}
      </Text>
    </TouchableOpacity>
  );
}
