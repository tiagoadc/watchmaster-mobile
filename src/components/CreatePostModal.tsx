import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, ImagePlus, Watch, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CreateFeedPostInput } from '../types/feed';
import type { Watch as WatchType } from '../types/watch';

type SelectedAsset = { uri: string; mimeType?: string | null };

export function CreatePostModal({
  visible,
  watches,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  watches: WatchType[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateFeedPostInput) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [body, setBody] = useState('');
  const [assets, setAssets] = useState<SelectedAsset[]>([]);
  const [watchId, setWatchId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setBody('');
      setAssets([]);
      setWatchId(null);
    }
  }, [visible]);

  const pickImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Permita o acesso à galeria para publicar fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, 4 - assets.length),
      quality: 0.85,
    });
    if (!result.canceled) {
      setAssets((current) =>
        [
          ...current,
          ...result.assets.map((asset) => ({
            uri: asset.uri,
            mimeType: asset.mimeType,
          })),
        ].slice(0, 4),
      );
    }
  };

  const submit = async () => {
    try {
      await onSubmit({ body, imageAssets: assets, watchId });
      onClose();
    } catch (error) {
      if (error instanceof Error && error.message === 'PREMIUM_REQUIRED') return;
      Alert.alert(
        'Publicação',
        error instanceof Error ? error.message : 'Não foi possível publicar.',
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: Math.max(insets.top, 12), paddingBottom: insets.bottom }}
      >
        <View className="flex-row items-center justify-between px-4 pb-3 border-b border-[#242424]">
          <TouchableOpacity onPress={onClose} className="p-2" disabled={isSubmitting}>
            <X size={22} color="#F5F5F5" />
          </TouchableOpacity>
          <Text className="text-primary font-bold text-base">Nova publicação</Text>
          <TouchableOpacity
            onPress={() => void submit()}
            disabled={isSubmitting || (!body.trim() && !assets.length && !watchId)}
            className="bg-[#A88B4A] rounded-full px-4 py-2"
            style={{
              opacity:
                isSubmitting || (!body.trim() && !assets.length && !watchId) ? 0.5 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#F5F0E7" />
            ) : (
              <Text className="text-[#F5F0E7] font-bold text-xs">Publicar</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Compartilhe uma história, opinião ou novidade..."
            placeholderTextColor="#777"
            multiline
            maxLength={4000}
            autoFocus
            className="text-primary text-base leading-6 min-h-[130px] align-top"
          />
          <Text className="text-secondary text-[10px] text-right mb-4">
            {body.length}/4000
          </Text>

          {assets.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              <View className="flex-row gap-3">
                {assets.map((asset, index) => (
                  <View key={`${asset.uri}-${index}`} className="relative">
                    <Image
                      source={{ uri: asset.uri }}
                      className="w-28 h-28 rounded-xl"
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      onPress={() =>
                        setAssets((current) => current.filter((_, itemIndex) => itemIndex !== index))
                      }
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-black items-center justify-center"
                    >
                      <X size={14} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}

          <TouchableOpacity
            onPress={() => void pickImages()}
            disabled={assets.length >= 4}
            className="flex-row items-center gap-3 bg-[#171717] border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-6"
          >
            <ImagePlus size={20} color="#A88B4A" />
            <View className="flex-1">
              <Text className="text-primary font-semibold">Adicionar imagens</Text>
              <Text className="text-secondary text-xs mt-1">Até 4 imagens por publicação</Text>
            </View>
            <Camera size={18} color="#777" />
          </TouchableOpacity>

          {watches.length ? (
            <>
              <Text className="text-secondary text-xs font-bold uppercase tracking-wider mb-3">
                Compartilhar um relógio
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-3">
                  {watches.map((watch) => {
                    const selected = watchId === watch.id;
                    return (
                      <TouchableOpacity
                        key={watch.id}
                        onPress={() => setWatchId(selected ? null : watch.id)}
                        className={`w-32 rounded-xl border overflow-hidden ${
                          selected ? 'border-[#A88B4A]' : 'border-[rgba(13,40,24,0.15)]'
                        }`}
                      >
                        {watch.image_url ? (
                          <Image
                            source={{ uri: watch.image_url }}
                            className="w-full h-24"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="w-full h-24 bg-[#1F1F1F] items-center justify-center">
                            <Watch size={24} color="#666" />
                          </View>
                        )}
                        <View className="p-2">
                          <Text className="text-primary text-xs font-semibold" numberOfLines={1}>
                            {watch.brand}
                          </Text>
                          <Text className="text-secondary text-[10px]" numberOfLines={1}>
                            {watch.model}
                          </Text>
                        </View>
                        {selected ? (
                          <View className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#A88B4A] items-center justify-center">
                            <Check size={14} color="#F5F0E7" />
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}
