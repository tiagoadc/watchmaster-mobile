import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Plus, Search, X, Watch as WatchIcon, TrendingUp, Download } from 'lucide-react-native';
import { useWatches } from '../hooks/useWatches';
import { useAuth } from '../contexts/AuthContext';
import { WatchGrid } from '../components/WatchGrid';
import { AdBanner } from '../components/AdBanner';
import { ScreenTitle } from '../components/ScreenTitle';
import { AddWatchModal } from '../components/AddWatchModal';
import { WatchDetailModal } from '../components/WatchDetailModal';
import type { Watch } from '../types/watch';
import { formatCurrency } from '../lib/format';
import { buildCollectionPdfHtml, sharePdfFromHtml } from '../lib/exportPdf';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';
import { useWishlist } from '../hooks/useWishlist';
import { useSubscription } from '../hooks/useSubscription';

type SortKey = 'recent' | 'brand' | 'value_desc' | 'value_asc';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recentes' },
  { value: 'brand', label: 'Marca A-Z' },
  { value: 'value_desc', label: 'Maior valor' },
  { value: 'value_asc', label: 'Menor valor' },
];

export function MyCollectionScreen({ route, navigation }: { route: any; navigation: any }) {
  const { profile, user } = useAuth();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle();
  const {
    watches,
    isLoading,
    addWatch,
    updateWatch,
    deleteWatch,
    isAdding,
    isUpdating,
  } = useWatches();
  const { requirePremium } = useSubscription();
  const { items: wishlistItems } = useWishlist();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingWatch, setEditingWatch] = useState<Watch | null>(null);
  const [selectedWatch, setSelectedWatch] = useState<Watch | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const ownerName =
    profile?.nickname ??
    profile?.name ??
    user?.email?.split('@')[0] ??
    'Colecionador';

  useEffect(() => {
    if (route.params?.openAdd) {
      if (requirePremium('adicionar relógios')) setIsAddOpen(true);
      navigation.setParams({ openAdd: undefined });
    }
  }, [route.params?.openAdd, navigation, requirePremium]);

  const totalValue = watches.reduce((sum, w) => sum + (w.value_cents ?? 0), 0);
  const topBrand = useMemo(() => {
    if (!watches.length) return null;
    const count: Record<string, number> = {};
    watches.forEach((w) => {
      count[w.brand] = (count[w.brand] ?? 0) + 1;
    });
    return Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [watches]);

  const filteredWatches = useMemo(() => {
    const q = search.toLowerCase();
    let result = watches.filter(
      (w) =>
        !q ||
        w.brand.toLowerCase().includes(q) ||
        w.model.toLowerCase().includes(q) ||
        (w.notes ?? '').toLowerCase().includes(q),
    );

    switch (sortBy) {
      case 'brand':
        result = [...result].sort((a, b) => a.brand.localeCompare(b.brand));
        break;
      case 'value_desc':
        result = [...result].sort(
          (a, b) => (b.value_cents ?? 0) - (a.value_cents ?? 0),
        );
        break;
      case 'value_asc':
        result = [...result].sort(
          (a, b) => (a.value_cents ?? 0) - (b.value_cents ?? 0),
        );
        break;
      default:
        break;
    }

    return result;
  }, [watches, search, sortBy]);

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((o) => o.value === sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    setSortBy(next.value);
  };

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? 'Recentes';

  const handleExportPdf = async () => {
    if (!filteredWatches.length) {
      Alert.alert('Coleção vazia', 'Adicione relógios antes de exportar o PDF.');
      return;
    }

    setExporting(true);
    try {
      const html = buildCollectionPdfHtml(filteredWatches, ownerName, {
        totalValue,
        topBrand,
      }, wishlistItems);
      await sharePdfFromHtml(html, 'Minha_Colecao.pdf');
    } catch {
      Alert.alert('Erro', 'Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setExporting(false);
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
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1 pr-3">
              <ScreenTitle>Minha Coleção</ScreenTitle>
              <Text className="text-secondary text-sm mt-1">
                {watches.length} {watches.length === 1 ? 'peça' : 'peças'}
                {topBrand ? ` · ${topBrand} é a sua favorita` : ''}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              {watches.length > 0 && (
                <TouchableOpacity
                  onPress={handleExportPdf}
                  disabled={exporting}
                  className="border border-[rgba(13,40,24,0.15)] bg-[#E8DCC4] px-3 py-2.5 rounded-xl flex-row items-center"
                >
                  {exporting ? (
                    <ActivityIndicator size="small" color="#A88B4A" />
                  ) : (
                    <>
                      <Download size={16} color="#A88B4A" />
                      <Text className="text-[#A88B4A] font-semibold text-xs ml-1">
                        PDF
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => {
                  if (!requirePremium('adicionar relógios')) return;
                  setEditingWatch(null);
                  setIsAddOpen(true);
                }}
                className="bg-[#A88B4A] px-4 py-2.5 rounded-xl flex-row items-center"
              >
                <Plus size={18} color="#F5F0E7" />
                <Text className="text-[#F5F0E7] font-bold ml-1">Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {watches.length > 0 && (
            <View className="flex-row gap-2 mb-5">
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <View className="flex-row items-center gap-1 mb-1">
                  <WatchIcon size={12} color="#5C584E" />
                  <Text className="text-secondary text-xs">Peças</Text>
                </View>
                <Text className="text-primary text-lg font-bold">{watches.length}</Text>
              </View>
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <Text className="text-secondary text-xs mb-1">Valor total</Text>
                <Text className="text-[#A88B4A] text-sm font-bold" numberOfLines={1}>
                  {totalValue > 0 ? formatCurrency(totalValue) : '—'}
                </Text>
              </View>
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <View className="flex-row items-center gap-1 mb-1">
                  <TrendingUp size={12} color="#5C584E" />
                  <Text className="text-secondary text-xs">Top marca</Text>
                </View>
                <Text className="text-primary text-sm font-bold" numberOfLines={1}>
                  {topBrand ?? '—'}
                </Text>
              </View>
            </View>
          )}

          {watches.length > 0 && (
            <View className="flex-row gap-2 mb-5">
              <View className="flex-1 flex-row items-center bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl px-3">
                <Search size={16} color="#5C584E" />
                <TextInput
                  className="flex-1 text-primary py-3 pl-2"
                  placeholder="Buscar marca ou modelo..."
                  placeholderTextColor="#8E8E93"
                  value={search}
                  onChangeText={setSearch}
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <X size={16} color="#5C584E" />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity
                onPress={cycleSort}
                className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl px-3 justify-center"
              >
                <Text className="text-secondary text-xs">{currentSortLabel}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View className="mb-5">
            <AdBanner position="mobile_top" height={112} label="AD" />
          </View>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : (
            <WatchGrid
              watches={filteredWatches}
              isLoading={false}
              searchQuery={search}
              onWatchPress={(watch) => {
                setSelectedWatch(watch);
                setIsDetailOpen(true);
              }}
            />
          )}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 72,
          zIndex: 40,
        }}
      >
        <AdBanner position="mobile_footer" height={80} label="AD" />
      </View>

      <AddWatchModal
        visible={isAddOpen}
        initialWatch={editingWatch}
        onClose={() => {
          setIsAddOpen(false);
          setEditingWatch(null);
        }}
        onSubmit={(form) =>
          editingWatch
            ? updateWatch({ id: editingWatch.id, form })
            : addWatch(form)
        }
        isSubmitting={isAdding || isUpdating}
      />

      <WatchDetailModal
        watch={selectedWatch}
        visible={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedWatch(null);
        }}
        onDelete={deleteWatch}
        onEdit={(watch) => {
          if (!requirePremium('editar relógios')) return;
          setIsDetailOpen(false);
          setEditingWatch(watch);
          setIsAddOpen(true);
        }}
      />
    </View>
  );
}
