import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChevronRight, Watch, Calendar, AlertCircle, Plus } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { HeaderActionButtons } from '../components/HeaderActionButtons';
import { WatchImageBackground } from '../components/WatchImageBackground';
import { useWatches } from '../hooks/useWatches';
import { useUpcomingEvent } from '../hooks/useUpcomingEvent';
import { formatCurrency, formatEventDate, getCollectionTier } from '../lib/format';
import { WatchDetailModal } from '../components/WatchDetailModal';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';
import type { Watch as WatchType } from '../types/watch';
import { ScreenTitle } from '../components/ScreenTitle';
import { Card } from '../components/ui/Card';
import { Loader } from '../components/ui/Loader';
import { colors, radii } from '../theme';
import { typography } from '../lib/typography';

const WARRANTY_ALERT_KEY = 'home_warranty_alert_dismissed';

export function HomeScreen({ navigation }: { navigation: any }) {
  const { profile, user } = useAuth();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle({ backgroundColor: colors.bg });
  const { watches, isLoading } = useWatches();
  const { data: upcomingEvent, isLoading: eventLoading } = useUpcomingEvent();

  const displayName =
    profile?.name ?? profile?.nickname ?? user?.email?.split('@')[0] ?? 'Colecionador';

  const [showWarrantyAlert, setShowWarrantyAlert] = useState(false);
  const [selectedWatch, setSelectedWatch] = useState<WatchType | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const totalValue = watches.reduce((sum, w) => sum + (w.value_cents ?? 0), 0);
  const tier = getCollectionTier(watches.length);

  const favoriteWatches = useMemo(() => {
    return [...watches]
      .sort((a, b) => (b.value_cents ?? 0) - (a.value_cents ?? 0))
      .slice(0, 3);
  }, [watches]);

  const highlightWatch = favoriteWatches[0] ?? null;

  useEffect(() => {
    async function checkWarrantyAlert() {
      if (!highlightWatch) {
        setShowWarrantyAlert(false);
        return;
      }

      const dismissed = await AsyncStorage.getItem(WARRANTY_ALERT_KEY);
      setShowWarrantyAlert(dismissed !== 'true');
    }

    void checkWarrantyAlert();
  }, [highlightWatch?.id]);

  const dismissWarrantyAlert = async () => {
    setShowWarrantyAlert(false);
    await AsyncStorage.setItem(WARRANTY_ALERT_KEY, 'true');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View style={{ paddingHorizontal: 16, paddingBottom: 8, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Visão geral da sua operação</Text>
              <ScreenTitle>{displayName}</ScreenTitle>
            </View>
            <HeaderActionButtons />
          </View>

          <Card>
            <Text style={[typography.label, { color: colors.textMuted, marginBottom: 8 }]}>
              Valor da coleção
            </Text>
            {isLoading ? (
              <Loader label="" size={28} />
            ) : (
              <Text style={[typography.screenTitle, { color: colors.text, marginBottom: 16 }]}>
                {totalValue > 0 ? formatCurrency(totalValue) : 'R$ 0,00'}
              </Text>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.chip}>
                <Watch size={13} color={colors.gold} strokeWidth={1.6} />
                <Text style={[typography.caption, { color: colors.text }]}>
                  {watches.length} {watches.length === 1 ? 'peça' : 'peças'}
                </Text>
              </View>
              <View style={styles.chip}>
                <Text style={[typography.caption, { color: colors.primary }]}>{tier.label}</Text>
              </View>
            </View>
          </Card>
        </View>

        {showWarrantyAlert && highlightWatch ? (
          <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
            <View style={styles.alert}>
              <AlertCircle size={18} color={colors.gold} strokeWidth={1.6} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyMedium, { color: colors.text }]}>Atenção à garantia</Text>
                <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                  Acompanhe a garantia do {highlightWatch.brand} {highlightWatch.model}.
                </Text>
              </View>
              <TouchableOpacity onPress={dismissWarrantyAlert}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={[typography.sectionTitle, { color: colors.primary }]}>Seus favoritos</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CollectionTab')}>
            <Text style={[typography.caption, { color: colors.goldDark }]}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingRight: 20 }}
        >
          {isLoading ? (
            <View style={{ width: 160, height: 200, justifyContent: 'center' }}>
              <Loader label="" />
            </View>
          ) : (
            favoriteWatches.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={{ marginRight: 12, width: 160 }}
                onPress={() => {
                  setSelectedWatch(item);
                  setIsDetailOpen(true);
                }}
              >
                <View style={styles.favoriteCard}>
                  <WatchImageBackground
                    backgroundId={item.background_id}
                    useAiStudio={item.use_ai_studio}
                    style={StyleSheet.absoluteFill}
                  />
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.favoriteImage} resizeMode="contain" />
                  ) : null}
                  <View style={styles.favoriteMeta}>
                    <Text style={[typography.watchBrand, { color: colors.ivoryLight }]} numberOfLines={1}>
                      {item.brand}
                    </Text>
                    <Text style={[typography.caption, { color: colors.ivory }]} numberOfLines={1}>
                      {item.model}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}

          <TouchableOpacity
            style={styles.addCard}
            onPress={() => navigation.navigate('CollectionTab', { openAdd: true })}
          >
            <Plus size={18} color={colors.gold} strokeWidth={1.6} />
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 10 }]}>
              Adicionar peça
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={[typography.sectionTitle, { color: colors.primary }]}>Confraria</Text>
        </View>
        <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
          {eventLoading ? (
            <Card>
              <Loader label="" size={28} />
            </Card>
          ) : (
            <TouchableOpacity onPress={() => navigation.navigate('EventsTab')}>
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={styles.iconBox}>
                    <Calendar size={18} color={colors.gold} strokeWidth={1.6} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyMedium, { color: colors.text }]}>
                      {upcomingEvent ? upcomingEvent.title : 'Nenhum evento próximo'}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                      {upcomingEvent
                        ? `${formatEventDate(upcomingEvent.date)}${
                            upcomingEvent.location || upcomingEvent.description
                              ? ` · ${upcomingEvent.location || upcomingEvent.description}`
                              : ''
                          }`
                        : 'Confira a aba Confraria para novidades'}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.6} />
                </View>
              </Card>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <WatchDetailModal
        watch={selectedWatch}
        visible={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedWatch(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderDark,
    backgroundColor: 'rgba(168,139,74,0.08)',
    padding: 12,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginTop: 28,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  favoriteCard: {
    width: '100%',
    height: 200,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.primary,
  },
  favoriteImage: {
    width: '100%',
    height: '100%',
  },
  favoriteMeta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 10,
    backgroundColor: 'rgba(7,26,16,0.72)',
  },
  addCard: {
    width: 160,
    height: 200,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ivoryLight,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderColor: colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
});
