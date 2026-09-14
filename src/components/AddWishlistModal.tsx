import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { X, AlertTriangle } from 'lucide-react-native';

const BRAND_PRESETS = [
  'Rolex',
  'Omega',
  'Seiko',
  'Casio',
  'Tag Heuer',
  'Tudor',
  'Cartier',
  'Breitling',
  'IWC',
  'Panerai',
  'Jaeger-LeCoultre',
  'Audemars Piguet',
  'Patek Philippe',
  'A. Lange & Söhne',
];

interface AddWishlistModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    brand: string;
    model: string;
    reference?: string | null;
    imageUri: string;
    imageMimeType?: string;
    needsModeration: boolean;
  }) => Promise<unknown>;
  isSubmitting?: boolean;
}

export function AddWishlistModal({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
}: AddWishlistModalProps) {
  const [brandPreset, setBrandPreset] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [model, setModel] = useState('');
  const [reference, setReference] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>();
  const [showBrandList, setShowBrandList] = useState(false);

  const brand = useMemo(() => {
    if (brandPreset === 'custom') return customBrand.trim();
    return brandPreset;
  }, [brandPreset, customBrand]);

  const needsModeration = brandPreset === 'custom';

  const reset = () => {
    setBrandPreset('');
    setCustomBrand('');
    setModel('');
    setReference('');
    setImageUri(null);
    setImageMimeType(undefined);
    setShowBrandList(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Permita acesso à galeria para enviar fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageMimeType(result.assets[0].mimeType ?? 'image/jpeg');
    }
  };

  const handleSubmit = async () => {
    if (!brand || !model.trim() || !imageUri) {
      Alert.alert('Atenção', 'Preencha marca, modelo e envie uma foto.');
      return;
    }

    try {
      await onSubmit({
        brand,
        model: model.trim(),
        reference: reference.trim() || null,
        imageUri,
        imageMimeType,
        needsModeration,
      });
      reset();
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível adicionar à wishlist.';
      Alert.alert('Erro', message);
    }
  };

  const busy = isSubmitting;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/70"
      >
        <View className="bg-[#E8DCC4] rounded-t-3xl max-h-[92%] border-t border-[rgba(13,40,24,0.15)]">
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-[rgba(13,40,24,0.15)]">
            <Text className="text-lg font-bold" style={{ color: '#A88B4A' }}>
              Adicionar à Wishlist
            </Text>
            <TouchableOpacity onPress={handleClose} disabled={busy}>
              <X size={22} color="#5C584E" />
            </TouchableOpacity>
          </View>

          <ScrollView className="px-5 py-4" keyboardShouldPersistTaps="handled">
            <TouchableOpacity
              onPress={pickImage}
              disabled={busy}
              className="h-44 rounded-xl border border-dashed border-[rgba(13,40,24,0.15)] bg-surface items-center justify-center mb-5 overflow-hidden"
            >
              {imageUri ? (
                <Image source={{ uri: imageUri }} className="w-full h-full" resizeMode="contain" />
              ) : (
                <>
                  <Text className="text-[#A88B4A] text-2xl mb-1">+</Text>
                  <Text className="text-secondary text-sm">Toque para enviar foto</Text>
                </>
              )}
            </TouchableOpacity>

            <Text className="text-secondary text-xs mb-2">Marca *</Text>
            <TouchableOpacity
              onPress={() => setShowBrandList((v) => !v)}
              className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-2"
            >
              <Text className={brandPreset ? 'text-primary' : 'text-secondary'}>
                {brandPreset === 'custom'
                  ? 'Outra marca (moderação)'
                  : brandPreset || 'Selecione a marca'}
              </Text>
            </TouchableOpacity>

            {showBrandList && (
              <View className="flex-row flex-wrap gap-2 mb-3">
                {BRAND_PRESETS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => {
                      setBrandPreset(b);
                      setShowBrandList(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[rgba(13,40,24,0.15)] border border-[rgba(13,40,24,0.15)]"
                  >
                    <Text className="text-primary text-xs">{b}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => {
                    setBrandPreset('custom');
                    setShowBrandList(false);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[rgba(13,40,24,0.15)] border border-[#A88B4A]/40"
                >
                  <Text className="text-[#A88B4A] text-xs">Outra…</Text>
                </TouchableOpacity>
              </View>
            )}

            {brandPreset === 'custom' && (
              <>
                <TextInput
                  className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-3"
                  placeholder="Digite a marca"
                  placeholderTextColor="#8E8E93"
                  value={customBrand}
                  onChangeText={setCustomBrand}
                  editable={!busy}
                />
                <View className="flex-row items-start gap-2 mb-4 bg-[#80672F]/10 p-3 rounded-xl border border-[#A88B4A]/20">
                  <AlertTriangle size={16} color="#A88B4A" style={{ marginTop: 2 }} />
                  <Text className="text-secondary text-xs flex-1">
                    Como a marca não está no catálogo, este item será enviado para{' '}
                    <Text className="text-primary font-bold">moderação</Text> (status: pendente).
                  </Text>
                </View>
              </>
            )}

            <View className="flex-row gap-3 mb-6">
              <View className="flex-1">
                <Text className="text-secondary text-xs mb-2">Modelo *</Text>
                <TextInput
                  className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)]"
                  placeholder="Ex: Submariner"
                  placeholderTextColor="#8E8E93"
                  value={model}
                  onChangeText={setModel}
                  editable={!busy}
                />
              </View>
              <View className="flex-1">
                <Text className="text-secondary text-xs mb-2">Referência</Text>
                <TextInput
                  className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)]"
                  placeholder="126610LN"
                  placeholderTextColor="#8E8E93"
                  value={reference}
                  onChangeText={setReference}
                  editable={!busy}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={busy}
              className="bg-[#A88B4A] p-4 rounded-xl items-center mb-8"
            >
              {busy ? (
                <ActivityIndicator color="#F5F0E7" />
              ) : (
                <Text className="text-[#F5F0E7] font-bold text-base">
                  {needsModeration ? 'Enviar para moderação' : 'Adicionar à lista'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
