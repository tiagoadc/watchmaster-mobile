import React from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { X, Trash2, Clock, Tag, Hourglass } from 'lucide-react-native';
import type { WishlistItem } from '../types/wishlist';

interface WishlistDetailModalProps {
  item: WishlistItem | null;
  visible: boolean;
  onClose: () => void;
  onDelete?: (id: string) => Promise<void>;
}

export function WishlistDetailModal({
  item,
  visible,
  onClose,
  onDelete,
}: WishlistDetailModalProps) {
  if (!item) return null;

  const status = item.submission_status ?? null;
  const showStatus = status === 'pending' || status === 'rejected';

  const handleDelete = () => {
    Alert.alert(
      'Remover item',
      'Remover este item da sua wishlist?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            if (!onDelete) return;
            try {
              await onDelete(item.id);
              onClose();
            } catch {
              Alert.alert('Erro', 'Não foi possível remover o item.');
            }
          },
        },
      ],
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-background">
        <View className="flex-row justify-end px-4 pt-12 pb-2">
          <TouchableOpacity onPress={onClose} className="p-2">
            <X size={24} color="#5C584E" />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 px-4" contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="aspect-square rounded-2xl overflow-hidden bg-surface border border-[rgba(13,40,24,0.15)] mb-6">
            <Image
              source={{ uri: item.image_url }}
              className="w-full h-full"
              resizeMode="contain"
            />
          </View>

          <Text className="text-[#A88B4A] text-sm font-medium uppercase tracking-widest mb-1">
            {item.brand}
          </Text>
          <Text className="text-primary text-3xl font-bold mb-6">{item.model}</Text>

          {item.reference ? (
            <View className="flex-row items-center gap-3 mb-4 pb-4 border-b border-[rgba(13,40,24,0.15)]">
              <Tag size={18} color="#A88B4A" />
              <View>
                <Text className="text-secondary text-xs uppercase mb-1">Referência</Text>
                <Text className="text-primary">{item.reference}</Text>
              </View>
            </View>
          ) : null}

          <View className="flex-row items-center gap-3 mb-4 pb-4 border-b border-[rgba(13,40,24,0.15)]">
            <Clock size={18} color="#A88B4A" />
            <View>
              <Text className="text-secondary text-xs uppercase mb-1">Adicionado em</Text>
              <Text className="text-primary">
                {new Date(item.created_at).toLocaleString('pt-BR')}
              </Text>
            </View>
          </View>

          {showStatus && (
            <View className="mb-6 p-4 rounded-xl bg-surface border border-[rgba(13,40,24,0.15)]">
              <View className="flex-row items-center gap-2 mb-2">
                <Hourglass size={16} color={status === 'rejected' ? '#ef4444' : '#A88B4A'} />
                <Text className="text-primary font-medium">
                  {status === 'pending' ? 'Pendente de moderação' : 'Rejeitado'}
                </Text>
              </View>
              {status === 'rejected' && item.rejection_reason ? (
                <Text className="text-secondary text-sm leading-5">
                  {item.rejection_reason}
                </Text>
              ) : null}
            </View>
          )}

          {onDelete && (
            <TouchableOpacity
              onPress={handleDelete}
              className="flex-row items-center justify-center gap-2 py-4 rounded-xl border border-red-900/40 bg-red-950/20"
            >
              <Trash2 size={18} color="#ef4444" />
              <Text className="text-red-400 font-medium">Remover da Wishlist</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
