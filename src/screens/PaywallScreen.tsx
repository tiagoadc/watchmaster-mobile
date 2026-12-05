import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Crown, RefreshCw, ShieldCheck, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSubscription } from '../hooks/useSubscription';
import { openLegalDocument } from '../lib/openLegalDocument';

const FEATURES = [
  'Cadastre e edite sua coleção',
  'Publique e interaja no Feed',
  'Envie mensagens e adicione amigos',
  'Edite seu perfil e participe de eventos',
  'Adicione relógios à sua lista de desejos',
];

export function PaywallScreen({
  navigation,
  route,
}: {
  navigation: any;
  route?: { params?: { feature?: string } };
}) {
  const insets = useSafeAreaInsets();
  const {
    isPremium,
    isTrial,
    expiresAt,
    offering,
    customerInfo,
    purchaseAnnual,
    restorePurchases,
  } = useSubscription();
  const [busyAction, setBusyAction] = useState<'purchase' | 'restore' | null>(null);

  const annualPackage = useMemo(
    () =>
      offering?.annual ??
      offering?.availablePackages.find((item) =>
        item.product.identifier.toLowerCase().includes('annual'),
      ) ??
      offering?.availablePackages[0] ??
      null,
    [offering],
  );

  const price = annualPackage?.product.priceString ?? 'Preço indisponível';
  const feature = route?.params?.feature;

  const run = async (
    action: 'purchase' | 'restore',
    callback: () => Promise<void>,
  ) => {
    setBusyAction(action);
    try {
      await callback();
      Alert.alert(
        'Assinatura atualizada',
        action === 'restore'
          ? 'Suas compras foram restauradas.'
          : 'Seu acesso Premium está ativo.',
        [{ text: 'Continuar', onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
      if (!/cancel/i.test(message)) Alert.alert('Assinatura', message);
    } finally {
      setBusyAction(null);
    }
  };

  const openLegal = (topic: 'terms' | 'privacy') => {
    void openLegalDocument(topic, navigation);
  };

  const manageSubscription = async () => {
    const url = customerInfo?.managementURL;
    if (!url) {
      Alert.alert('Gerenciar assinatura', 'A loja ainda não forneceu o link de gerenciamento.');
      return;
    }
    await Linking.openURL(url);
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        className="absolute right-5 z-10 w-10 h-10 rounded-full bg-[#E8DCC4] items-center justify-center"
        style={{ top: insets.top + 8 }}
        accessibilityLabel="Fechar assinatura"
      >
        <X size={20} color="#F5F5F5" />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 58,
          paddingBottom: Math.max(insets.bottom, 24) + 16,
        }}
      >
        <View className="items-center mb-7">
          <View className="w-16 h-16 rounded-full bg-[#A88B4A]/15 border border-[#A88B4A]/30 items-center justify-center mb-4">
            <Crown size={30} color="#A88B4A" />
          </View>
          <Text className="font-display-bold text-primary text-3xl text-center">
            Watch Master Premium
          </Text>
          <Text className="text-secondary text-center mt-3 leading-5">
            {feature
              ? `${feature} faz parte do acesso Premium.`
              : 'Todas as funcionalidades do aplicativo em um único plano anual.'}
          </Text>
        </View>

        <View className="bg-[#F5F0E7] border border-[rgba(13,40,24,0.15)] rounded-2xl p-5 mb-5">
          {FEATURES.map((item) => (
            <View key={item} className="flex-row items-center gap-3 mb-3">
              <View className="w-6 h-6 rounded-full bg-[#A88B4A]/15 items-center justify-center">
                <Check size={14} color="#A88B4A" />
              </View>
              <Text className="text-primary flex-1 text-sm">{item}</Text>
            </View>
          ))}
        </View>

        {isPremium ? (
          <View className="bg-emerald-950/30 border border-emerald-800/40 rounded-2xl p-5 mb-5">
            <Text className="text-emerald-400 font-bold text-base">
              {isTrial ? 'Teste gratuito ativo' : 'Assinatura ativa'}
            </Text>
            <Text className="text-secondary text-sm mt-2">
              {expiresAt
                ? `Acesso confirmado até ${new Date(expiresAt).toLocaleDateString('pt-BR')}.`
                : 'Seu acesso Premium está confirmado.'}
            </Text>
            <TouchableOpacity onPress={() => void manageSubscription()} className="mt-4">
              <Text className="text-[#A88B4A] font-semibold">Gerenciar na loja</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View className="items-center mb-5">
              <Text className="text-[#A88B4A] font-bold text-xl">{price} / ano</Text>
              <Text className="text-secondary text-xs text-center mt-2 leading-5">
                7 dias grátis para usuários elegíveis. Depois, renovação anual automática
                pelo preço exibido. O pagamento é cobrado na conta Apple. A assinatura
                renova-se salvo cancelamento com pelo menos 24 horas de antecedência
                do fim do período. Gerencie em Ajustes &gt; Assinatura.
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => void run('purchase', purchaseAnnual)}
              disabled={!annualPackage || busyAction !== null}
              className="bg-[#A88B4A] rounded-2xl py-4 items-center mb-3"
              style={{ opacity: !annualPackage || busyAction ? 0.6 : 1 }}
            >
              {busyAction === 'purchase' ? (
                <ActivityIndicator color="#F5F0E7" />
              ) : (
                <Text className="text-[#F5F0E7] font-bold text-base">
                  Iniciar 7 dias grátis
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          onPress={() => void run('restore', restorePurchases)}
          disabled={busyAction !== null}
          className="flex-row items-center justify-center gap-2 py-3"
        >
          {busyAction === 'restore' ? (
            <ActivityIndicator color="#A88B4A" />
          ) : (
            <>
              <RefreshCw size={16} color="#A88B4A" />
              <Text className="text-[#A88B4A] font-semibold">Restaurar compras</Text>
            </>
          )}
        </TouchableOpacity>

        <View className="flex-row items-center justify-center gap-2 mt-3">
          <ShieldCheck size={14} color="#8E8E93" />
          <Text className="text-secondary text-xs">Pagamento processado pela sua loja</Text>
        </View>

        <View className="flex-row justify-center gap-5 mt-5">
          <TouchableOpacity onPress={() => openLegal('terms')}>
            <Text className="text-secondary text-xs underline">Termos de Uso</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openLegal('privacy')}>
            <Text className="text-secondary text-xs underline">Privacidade</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
