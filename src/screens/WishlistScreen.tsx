import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  Plus,
  Heart,
  Search,
  X,
  Clock3,
  CheckCircle2,
  MessageCircle,
  Download,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useWishlist } from '../hooks/useWishlist';
import { useSubscription } from '../hooks/useSubscription';
import { buildWishlistPdfHtml, sharePdfFromHtml } from '../lib/exportPdf';
import { WishlistGrid } from '../components/WishlistGrid';
import { AdBanner } from '../components/AdBanner';
import { ScreenTitle } from '../components/ScreenTitle';
import { AddWishlistModal } from '../components/AddWishlistModal';
import { WishlistDetailModal } from '../components/WishlistDetailModal';
import type { WishlistItem } from '../types/wishlist';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';

type SortKey = 'recent' | 'brand' | 'model';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recentes' },
  { value: 'brand', label: 'Marca A-Z' },
  { value: 'model', label: 'Modelo A-Z' },
];

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/wishlist';

export function WishlistScreen() {
  const { requirePremium } = useSubscription();
  const { profile, user } = useAuth();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle();
  const { items, isLoading, addWishlistItem, deleteWishlistItem } = useWishlist();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selected, setSelected] = useState<WishlistItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const ownerName =
    profile?.nickname ??
    profile?.name ??
    user?.email?.split('@')[0] ??
    'Colecionador';

  const topBrand = useMemo(() => {
    if (!items.length) return null;
    const count: Record<string, number> = {};
    items.forEach((item) => {
      count[item.brand] = (count[item.brand] ?? 0) + 1;
    });
    return Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [items]);

  const pendingCount = useMemo(
    () => items.filter((item) => item.submission_status === 'pending').length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = items.filter((item) => {
      if (!query) return true;
      return (
        item.brand.toLowerCase().includes(query) ||
        item.model.toLowerCase().includes(query) ||
        (item.reference ?? '').toLowerCase().includes(query)
      );
    });

    switch (sortBy) {
      case 'brand':
        result = [...result].sort((a, b) => a.brand.localeCompare(b.brand));
        break;
      case 'model':
        result = [...result].sort((a, b) => a.model.localeCompare(b.model));
        break;
      default:
        break;
    }

    return result;
  }, [items, search, sortBy]);

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((o) => o.value === sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    setSortBy(next.value);
  };

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? 'Recentes';

  const handleAdd = async (data: Parameters<typeof addWishlistItem>[0]) => {
    setSubmitting(true);
    try {
      await addWishlistItem(data);
      Alert.alert(
        'Sucesso',
        data.needsModeration
          ? 'Enviado para moderação (pendente).'
          : 'Adicionado à wishlist.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openWhatsApp = async () => {
    try {
      await Linking.openURL(WHATSAPP_GROUP_URL);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    }
  };

  const handleExportPdf = async () => {
    if (!filteredItems.length) {
      Alert.alert('Lista vazia', 'Adicione itens antes de exportar o PDF.');
      return;
    }

    setExporting(true);
    try {
      const html = buildWishlistPdfHtml(filteredItems, ownerName, {
        pendingCount,
        topBrand,
      });
      await sharePdfFromHtml(html, 'Minha_Wishlist.pdf');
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
              <ScreenTitle>Lista de Desejos</ScreenTitle>
              <Text className="text-secondary text-sm mt-1">
                {items.length}{' '}
                {items.length === 1 ? 'peça desejada' : 'peças desejadas'}
                {topBrand ? ` · ${topBrand} é a marca mais buscada` : ''}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              {items.length > 0 && (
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
                  if (requirePremium('adicionar aos favoritos')) setIsAddOpen(true);
                }}
                className="bg-[#A88B4A] px-4 py-2.5 rounded-xl flex-row items-center"
              >
                <Plus size={18} color="#F5F0E7" />
                <Text className="text-[#F5F0E7] font-bold ml-1">Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {items.length > 0 && (
            <View className="flex-row gap-2 mb-5">
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <View className="flex-row items-center gap-1 mb-1">
                  <Heart size={12} color="#5C584E" />
                  <Text className="text-secondary text-xs">Na lista</Text>
                </View>
                <Text className="text-primary text-lg font-bold">{items.length}</Text>
              </View>
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <View className="flex-row items-center gap-1 mb-1">
                  <Clock3 size={12} color="#5C584E" />
                  <Text className="text-secondary text-xs">Pendentes</Text>
                </View>
                <Text className="text-[#A88B4A] text-sm font-bold">{pendingCount}</Text>
              </View>
              <View className="flex-1 bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-3">
                <View className="flex-row items-center gap-1 mb-1">
                  <CheckCircle2 size={12} color="#5C584E" />
                  <Text className="text-secondary text-xs">Top marca</Text>
                </View>
                <Text className="text-primary text-sm font-bold" numberOfLines={1}>
                  {topBrand ?? '—'}
                </Text>
              </View>
            </View>
          )}

          {items.length > 0 && (
            <View className="flex-row gap-2 mb-5">
              <View className="flex-1 flex-row items-center bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl px-3">
                <Search size={16} color="#5C584E" />
                <TextInput
                  className="flex-1 text-primary py-3 pl-2"
                  placeholder="Buscar marca, modelo ou ref..."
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

          <TouchableOpacity
            onPress={openWhatsApp}
            className="flex-row items-center justify-center gap-2 mb-5 py-3 rounded-xl border border-green-600/40 bg-green-950/20"
          >
            <MessageCircle size={18} color="#22c55e" />
            <Text className="text-green-400 font-medium">Entrar no Grupo WhatsApp</Text>
          </TouchableOpacity>

          <WishlistGrid
            items={filteredItems}
            isLoading={isLoading}
            totalCount={items.length}
            searchQuery={search}
            onItemPress={(item) => {
              setSelected(item);
              setIsDetailOpen(true);
            }}
            emptyBanner={
              items.length === 0 ? (
                <View className="w-full mt-8">
                  <AdBanner position="in_grid" height={160} label="AD" />
                </View>
              ) : null
            }
          />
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

      <AddWishlistModal
        visible={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAdd}
        isSubmitting={submitting}
      />

      <WishlistDetailModal
        item={selected}
        visible={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelected(null);
        }}
        onDelete={deleteWishlistItem}
      />
    </View>
  );
}
