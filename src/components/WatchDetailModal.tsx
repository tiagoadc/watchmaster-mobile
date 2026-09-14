import React from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { X, Trash2, Sparkles, Heart, Pencil } from 'lucide-react-native';
import type { Watch } from '../types/watch';
import { formatCurrency } from '../lib/format';
import { WatchImageBackground } from './WatchImageBackground';

interface WatchDetailModalProps {
  watch: Watch | null;
  visible: boolean;
  onClose: () => void;
  onDelete?: (id: string) => Promise<void>;
  onEdit?: (watch: Watch) => void;
  showPrice?: boolean;
  onAddToWishlist?: (watch: Watch) => Promise<void> | void;
  onRemoveFromWishlist?: (watch: Watch) => Promise<void> | void;
  isInWishlist?: boolean;
  addToWishlistLabel?: string;
  removeFromWishlistLabel?: string;
}

export function WatchDetailModal({
  watch,
  visible,
  onClose,
  onDelete,
  onEdit,
  showPrice = true,
  onAddToWishlist,
  onRemoveFromWishlist,
  isInWishlist = false,
  addToWishlistLabel = 'Adicionar à wishlist',
  removeFromWishlistLabel = 'Remover da wishlist',
}: WatchDetailModalProps) {
  if (!watch) return null;

  const handleDelete = () => {
    Alert.alert(
      'Remover peça',
      'Tem certeza que deseja remover esta peça da sua coleção?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            if (!onDelete) return;
            try {
              await onDelete(watch.id);
              onClose();
            } catch {
              Alert.alert('Erro', 'Não foi possível remover o relógio.');
            }
          },
        },
      ],
    );
  };

  const formattedValue =
    watch.value_cents != null && watch.value_cents > 0
      ? formatCurrency(watch.value_cents)
      : null;

  const handleRemoveFromWishlist = () => {
    Alert.alert(
      'Remover da wishlist',
      'Deseja remover esta peça da sua lista de desejos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            if (!onRemoveFromWishlist) return;
            try {
              await onRemoveFromWishlist(watch);
            } catch {
              Alert.alert('Erro', 'Não foi possível remover da wishlist.');
            }
          },
        },
      ],
    );
  };

  const showWishlistAction = onAddToWishlist || onRemoveFromWishlist;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-background">
        <View className="flex-row justify-end px-4 pt-12 pb-2">
          <TouchableOpacity onPress={onClose} className="p-2">
            <X size={24} color="#5C584E" />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 px-4" contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="aspect-square rounded-2xl overflow-hidden border border-[rgba(13,40,24,0.15)] mb-6">
            <WatchImageBackground
              backgroundId={watch.background_id}
              useAiStudio={watch.use_ai_studio}
              style={StyleSheet.absoluteFill}
            />
            {watch.image_url ? (
              <Image
                source={{ uri: watch.image_url }}
                className="w-full h-full"
                resizeMode="contain"
                style={watch.use_ai_studio ? styles.aiImage : undefined}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Text className="text-secondary">Sem imagem</Text>
              </View>
            )}
            {watch.use_ai_studio && (
              <View style={styles.aiBadge}>
                <Sparkles size={12} color="#F5F0E7" />
                <Text style={styles.aiBadgeText}>Estúdio IA</Text>
              </View>
            )}
          </View>

          <Text className="text-[#A88B4A] text-sm font-medium uppercase tracking-widest mb-1">
            {watch.brand}
          </Text>
          <Text className="text-primary text-3xl font-bold mb-6">{watch.model}</Text>

          {watch.year != null && (
            <View className="mb-4 pb-4 border-b border-[rgba(13,40,24,0.15)]">
              <Text className="text-secondary text-xs uppercase mb-1">Ano</Text>
              <Text className="text-primary text-base">{watch.year}</Text>
            </View>
          )}

          {showPrice && formattedValue && (
            <View className="mb-4 pb-4 border-b border-[rgba(13,40,24,0.15)]">
              <Text className="text-secondary text-xs uppercase mb-1">Valor</Text>
              <Text className="text-primary text-base">{formattedValue}</Text>
            </View>
          )}

          {watch.notes ? (
            <View className="mb-6">
              <Text className="text-secondary text-xs uppercase mb-2">Notas</Text>
              <Text className="text-primary leading-6">{watch.notes}</Text>
            </View>
          ) : null}

          {onEdit ? (
            <TouchableOpacity
              onPress={() => onEdit(watch)}
              className="flex-row items-center justify-center gap-2 py-4 rounded-xl border border-[#A88B4A]/40 bg-[#A88B4A]/10 mb-3"
            >
              <Pencil size={18} color="#A88B4A" />
              <Text className="text-[#A88B4A] font-medium">Editar relógio</Text>
            </TouchableOpacity>
          ) : null}

          {onDelete && (
            <TouchableOpacity
              onPress={handleDelete}
              className="flex-row items-center justify-center gap-2 py-4 rounded-xl border border-red-900/40 bg-red-950/20"
            >
              <Trash2 size={18} color="#ef4444" />
              <Text className="text-red-400 font-medium">Remover da Coleção</Text>
            </TouchableOpacity>
          )}

          {showWishlistAction && (
            <TouchableOpacity
              onPress={() =>
                isInWishlist
                  ? handleRemoveFromWishlist()
                  : onAddToWishlist?.(watch)
              }
              className={`flex-row items-center justify-center gap-2 py-4 rounded-xl mt-3 ${
                isInWishlist
                  ? 'border border-red-900/40 bg-red-950/20'
                  : 'border border-[#A88B4A]/40 bg-[#A88B4A]/10'
              }`}
            >
              {isInWishlist ? (
                <>
                  <Trash2 size={18} color="#ef4444" />
                  <Text className="text-red-400 font-medium">
                    {removeFromWishlistLabel}
                  </Text>
                </>
              ) : (
                <>
                  <Heart size={18} color="#A88B4A" />
                  <Text className="text-[#A88B4A] font-medium">
                    {addToWishlistLabel}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  aiImage: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
  },
  aiBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(212,175,55,0.92)',
  },
  aiBadgeText: {
    color: '#F5F0E7',
    fontSize: 10,
    fontWeight: '700',
  },
});
