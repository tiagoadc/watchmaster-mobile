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
import { Calendar, MapPin, MessageCircle } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useEvents } from '../hooks/useEvents';
import { EventRegistrationModal } from '../components/EventRegistrationModal';
import { ScreenTitle } from '../components/ScreenTitle';
import type { AppEvent } from '../types/event';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';
import { useSubscription } from '../hooks/useSubscription';

const WHATSAPP_CONFRARIA = 'https://chat.whatsapp.com/confraria';

function formatEventDateTime(dateIso: string) {
  return new Date(dateIso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EventsScreen() {
  const { user, profile } = useAuth();
  const { requirePremium } = useSubscription();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle();
  const {
    events,
    isLoading,
    registeredEventIds,
    registerForEvent,
    isRegistering,
    refetchRegistrations,
  } = useEvents();

  const [selectedEvent, setSelectedEvent] = useState<AppEvent | null>(null);

  const defaultName = useMemo(
    () => profile?.name ?? profile?.nickname ?? '',
    [profile?.name, profile?.nickname],
  );

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o link.');
    }
  };

  const handleRegister = async (form: Parameters<typeof registerForEvent>[0]['form']) => {
    if (!selectedEvent) return;
    await registerForEvent({ eventId: selectedEvent.id, form });
    Alert.alert('Sucesso', 'Inscrição confirmada com sucesso!');
    setSelectedEvent(null);
    await refetchRegistrations();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View className="px-4 pt-2">
          <ScreenTitle className="mb-2">Confraria & Eventos</ScreenTitle>
          <Text className="text-secondary text-sm mb-6">
            Registre-se nos próximos encontros e eventos exclusivos para
            colecionadores.
          </Text>

          <View className="gap-3 mb-8">
            <TouchableOpacity
              onPress={() => openLink(WHATSAPP_CONFRARIA)}
              className="flex-row items-center justify-center gap-2 py-3 rounded-xl border border-green-600/40 bg-green-950/20"
            >
              <MessageCircle size={18} color="#22c55e" />
              <Text className="text-green-400 font-medium">
                Grupo VIP WhatsApp (Confraria)
              </Text>
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : events.length === 0 ? (
            <View className="py-16 items-center px-4">
              <Calendar size={40} color="#4A4A4A" />
              <Text className="text-secondary text-center mt-4">
                Nenhum evento agendado no momento.
              </Text>
            </View>
          ) : (
            events.map((event) => {
              const isRegistered = registeredEventIds.has(event.id);
              const locationText =
                event.location || event.description || 'Local a confirmar';

              return (
                <View
                  key={event.id}
                  className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-5 mb-4"
                >
                  <Text className="text-primary text-lg font-bold mb-3">
                    {event.title}
                  </Text>

                  <View className="flex-row items-center gap-2 mb-2">
                    <Calendar size={16} color="#A88B4A" />
                    <Text className="text-secondary text-sm flex-1">
                      {formatEventDateTime(event.date)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2 mb-5">
                    <MapPin size={16} color="#5C584E" />
                    <Text className="text-secondary text-sm flex-1">
                      {locationText}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      if (isRegistered) return;
                      if (requirePremium('se inscrever em eventos')) {
                        setSelectedEvent(event);
                      }
                    }}
                    disabled={isRegistered}
                    className={`py-3 rounded-xl items-center ${
                      isRegistered
                        ? 'bg-[rgba(13,40,24,0.15)] border border-[rgba(13,40,24,0.15)]'
                        : 'bg-[#A88B4A]'
                    }`}
                  >
                    <Text
                      className={`font-bold ${
                        isRegistered ? 'text-secondary' : 'text-[#F5F0E7]'
                      }`}
                    >
                      {isRegistered ? 'Inscrição confirmada' : 'Inscrever-se'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <EventRegistrationModal
        event={selectedEvent}
        visible={!!selectedEvent}
        defaultName={defaultName}
        defaultEmail={user?.email ?? ''}
        onClose={() => setSelectedEvent(null)}
        onSubmit={handleRegister}
        isSubmitting={isRegistering}
      />
    </View>
  );
}
