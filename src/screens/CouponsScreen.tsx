import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MessageCircle, Tag } from 'lucide-react-native';
import { useCoupons } from '../hooks/useCoupons';
import { PartnerCouponCarousel } from '../components/PartnerCouponCarousel';
import { ScreenTitle } from '../components/ScreenTitle';
import { groupCouponsByPartner } from '../types/coupon';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';

export function CouponsScreen() {
  const { coupons, isLoading, trackCopy } = useCoupons();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const groups = useMemo(() => groupCouponsByPartner(coupons), [coupons]);

  const handleCopy = async (id: string, code: string) => {
    await Clipboard.setStringAsync(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    void trackCopy(id);
  };

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o link.');
    }
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View className="px-4 pt-2">
          <ScreenTitle className="mb-2">Cupons & Parceiros</ScreenTitle>
          <Text className="text-secondary text-sm mb-8">
            Aproveite descontos exclusivos da nossa rede de parceiros.
          </Text>
          <TouchableOpacity
            onPress={() => openLink('https://chat.whatsapp.com/afiliados')}
            className="flex-row items-center justify-center gap-2 py-3 rounded-xl border border-green-600/40 bg-green-950/20 mb-6"
          >
            <MessageCircle size={18} color="#22c55e" />
            <Text className="text-green-400 font-medium">Grupo de Afiliados</Text>
          </TouchableOpacity>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : groups.length === 0 ? (
            <View className="py-16 items-center">
              <Tag size={40} color="#4A4A4A" />
              <Text className="text-secondary text-center mt-4">
                Nenhum cupom disponível no momento.
              </Text>
            </View>
          ) : (
            groups.map((group) => (
              <PartnerCouponCarousel
                key={group.key}
                group={group}
                copiedId={copiedId}
                onCopy={handleCopy}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
