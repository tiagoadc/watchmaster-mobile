import React, { useCallback, useEffect, useState } from 'react';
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
  Switch,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { X, Sparkles, Wand2 } from 'lucide-react-native';
import type { Watch, WatchFormData } from '../types/watch';
import { formatBRLInput, parseBRLToCents } from '../lib/format';
import { backgroundOptions, type BackgroundOption } from '../lib/backgrounds';
import { useImageProcessor } from '../hooks/useImageProcessor';
import { BackgroundSelector } from './BackgroundSelector';
import { WatchImageBackground } from './WatchImageBackground';

const BASE_BRANDS = [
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
];

interface AddWatchModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: WatchFormData) => Promise<unknown>;
  isSubmitting?: boolean;
  initialWatch?: Watch | null;
}

export function AddWatchModal({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  initialWatch = null,
}: AddWatchModalProps) {
  const { processImage, isProcessing } = useImageProcessor();

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [notes, setNotes] = useState('');
  const [priceIsPublic, setPriceIsPublic] = useState(true);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>();
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [useAiStudio, setUseAiStudio] = useState(true);
  const [selectedBackground, setSelectedBackground] = useState<BackgroundOption>(
    backgroundOptions[0],
  );
  const [showBrandList, setShowBrandList] = useState(false);

  useEffect(() => {
    if (!visible || !initialWatch) return;
    setBrand(initialWatch.brand);
    setModel(initialWatch.model);
    setYear(initialWatch.year?.toString() ?? '');
    setValueInput(
      initialWatch.value_cents != null ? formatBRLInput(initialWatch.value_cents) : '',
    );
    setNotes(initialWatch.notes ?? '');
    setPriceIsPublic(initialWatch.price_is_public ?? true);
    setImageUri(initialWatch.image_url);
    setProcessedImageUrl(null);
    setUseAiStudio(!!initialWatch.use_ai_studio);
    setSelectedBackground(
      backgroundOptions.find((option) => option.id === initialWatch.background_id) ??
        backgroundOptions[0],
    );
  }, [initialWatch, visible]);

  const resetForm = () => {
    setBrand('');
    setModel('');
    setYear('');
    setValueInput('');
    setNotes('');
    setPriceIsPublic(true);
    setImageUri(null);
    setImageMimeType(undefined);
    setProcessedImageUrl(null);
    setUseAiStudio(true);
    setSelectedBackground(backgroundOptions[0]);
    setShowBrandList(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const runBackgroundRemoval = useCallback(
    async (uri: string, mimeType: string) => {
      const processed = await processImage(uri, mimeType);
      if (processed) {
        setProcessedImageUrl(processed);
      } else {
        Alert.alert(
          'Processamento indisponível',
          'Não foi possível remover o fundo. A imagem original será usada.',
        );
      }
    },
    [processImage],
  );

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

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const mime = asset.mimeType ?? 'image/jpeg';

    setImageUri(asset.uri);
    setImageMimeType(mime);
    setProcessedImageUrl(null);

    if (useAiStudio) {
      await runBackgroundRemoval(asset.uri, mime);
    }
  };

  const handleAiToggle = async (enabled: boolean) => {
    setUseAiStudio(enabled);

    if (enabled && imageUri && !processedImageUrl && !isProcessing) {
      await runBackgroundRemoval(imageUri, imageMimeType ?? 'image/jpeg');
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageMimeType(undefined);
    setProcessedImageUrl(null);
  };

  const handleValueChange = (text: string) => {
    const cents = parseBRLToCents(text);
    setValueInput(cents != null ? formatBRLInput(cents) : '');
  };

  const handleSubmit = async () => {
    if (!brand.trim() || !model.trim()) {
      Alert.alert('Atenção', 'Informe marca e modelo.');
      return;
    }

    if (!imageUri) {
      Alert.alert('Atenção', 'Envie uma foto do relógio.');
      return;
    }

    try {
      await onSubmit({
        brand: brand.trim(),
        model: model.trim(),
        year: year ? parseInt(year, 10) : null,
        value_cents: parseBRLToCents(valueInput),
        notes: notes.trim(),
        imageUri,
        existingImageUrl: initialWatch?.image_url ?? undefined,
        imageMimeType,
        useAiStudio,
        processedImageUrl: useAiStudio && processedImageUrl ? processedImageUrl : undefined,
        selectedBackgroundId: useAiStudio ? selectedBackground.id : undefined,
        price_is_public: priceIsPublic,
      });
      resetForm();
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao adicionar relógio.';
      Alert.alert('Erro', message);
    }
  };

  const displayImageUri =
    useAiStudio && processedImageUrl ? processedImageUrl : imageUri;
  const busy = isSubmitting || isProcessing;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/70"
      >
        <View className="bg-[#E8DCC4] rounded-t-3xl max-h-[92%] border-t border-[rgba(13,40,24,0.15)]">
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-[rgba(13,40,24,0.15)]">
            <Text className="text-primary text-lg font-bold" style={{ color: '#A88B4A' }}>
              {initialWatch ? 'Editar Peça' : 'Adicionar Peça'}
            </Text>
            <TouchableOpacity onPress={handleClose} disabled={busy}>
              <X size={22} color="#5C584E" />
            </TouchableOpacity>
          </View>

          <ScrollView className="px-5 py-4" keyboardShouldPersistTaps="handled">
            <View className="flex-row items-center justify-between p-4 rounded-xl bg-[#F5F0E7] border border-[rgba(13,40,24,0.15)] mb-5">
              <View className="flex-row items-center gap-3 flex-1 pr-3">
                <View className="w-10 h-10 rounded-full bg-[#A88B4A]/15 items-center justify-center">
                  <Wand2 size={18} color="#A88B4A" />
                </View>
                <View className="flex-1">
                  <Text className="text-primary text-sm font-medium">
                    Estúdio Virtual IA
                  </Text>
                  <Text className="text-secondary text-[11px] mt-0.5">
                    Remove o fundo e aplica cenários profissionais
                  </Text>
                </View>
              </View>
              <Switch
                value={useAiStudio}
                onValueChange={handleAiToggle}
                disabled={isProcessing}
                trackColor={{ false: '#333', true: '#80672F' }}
                thumbColor={useAiStudio ? '#A88B4A' : '#888'}
                ios_backgroundColor="#333"
              />
            </View>

            <Text className="text-secondary text-xs mb-2 flex-row items-center">
              Fotografia
              {isProcessing ? (
                <Text className="text-[#A88B4A]"> · Processando IA...</Text>
              ) : null}
            </Text>

            <View className="aspect-square max-w-[280px] w-full self-center rounded-xl border-2 border-dashed border-[rgba(13,40,24,0.15)] mb-5 overflow-hidden">
              <WatchImageBackground
                backgroundId={selectedBackground.id}
                useAiStudio={useAiStudio && !!processedImageUrl}
                style={StyleSheet.absoluteFill}
              />

              {displayImageUri ? (
                <>
                  <Image
                    source={{ uri: displayImageUri }}
                    style={[
                      styles.previewImage,
                      useAiStudio && processedImageUrl ? styles.aiShadow : null,
                    ]}
                    resizeMode="contain"
                  />
                  {isProcessing && (
                    <View style={styles.processingOverlay}>
                      <ActivityIndicator size="large" color="#A88B4A" />
                    </View>
                  )}
                  <TouchableOpacity
                    onPress={removeImage}
                    disabled={isProcessing}
                    style={styles.removeButton}
                  >
                    <X size={16} color="#F5F5F5" />
                  </TouchableOpacity>
                  {useAiStudio && processedImageUrl && (
                    <View style={styles.aiBadge}>
                      <Sparkles size={12} color="#F5F0E7" />
                      <Text style={styles.aiBadgeText}>Estúdio IA</Text>
                    </View>
                  )}
                </>
              ) : (
                <TouchableOpacity
                  onPress={pickImage}
                  disabled={busy}
                  className="flex-1 items-center justify-center px-6"
                  style={{ minHeight: 280 }}
                >
                  <Text className="text-[#A88B4A] text-2xl mb-2">+</Text>
                  <Text className="text-primary text-sm font-medium text-center">
                    Toque para enviar foto
                  </Text>
                  <Text className="text-secondary text-xs text-center mt-1">
                    {useAiStudio
                      ? 'O fundo será removido automaticamente'
                      : 'A imagem original será mantida'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {useAiStudio && processedImageUrl && (
              <BackgroundSelector
                selectedId={selectedBackground.id}
                onSelect={setSelectedBackground}
              />
            )}

            <Text className="text-secondary text-xs mb-2">Marca</Text>
            <TouchableOpacity
              onPress={() => setShowBrandList((v) => !v)}
              className="bg-surface border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-2"
            >
              <Text className={brand ? 'text-primary' : 'text-secondary'}>
                {brand || 'Selecione ou digite abaixo'}
              </Text>
            </TouchableOpacity>
            {showBrandList && (
              <View className="flex-row flex-wrap gap-2 mb-3">
                {BASE_BRANDS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => {
                      setBrand(b);
                      setShowBrandList(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[rgba(13,40,24,0.15)] border border-[rgba(13,40,24,0.15)]"
                  >
                    <Text className="text-primary text-xs">{b}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-4"
              placeholder="Ou digite a marca"
              placeholderTextColor="#8E8E93"
              value={brand}
              onChangeText={setBrand}
              editable={!busy}
            />

            <Text className="text-secondary text-xs mb-2">Modelo</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-4"
              placeholder="Ex: Submariner Date"
              placeholderTextColor="#8E8E93"
              value={model}
              onChangeText={setModel}
              editable={!busy}
            />

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1">
                <Text className="text-secondary text-xs mb-2">Ano</Text>
                <TextInput
                  className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)]"
                  placeholder="2020"
                  placeholderTextColor="#8E8E93"
                  value={year}
                  onChangeText={setYear}
                  keyboardType="number-pad"
                  editable={!busy}
                />
              </View>
              <View className="flex-1">
                <Text className="text-secondary text-xs mb-2">Valor (R$)</Text>
                <TextInput
                  className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)]"
                  placeholder="0,00"
                  placeholderTextColor="#8E8E93"
                  value={valueInput}
                  onChangeText={handleValueChange}
                  keyboardType="numeric"
                  editable={!busy}
                />
              </View>
            </View>

            <View className="flex-row items-center justify-between p-4 rounded-xl bg-[#F5F0E7] border border-[rgba(13,40,24,0.15)] mb-4">
              <View className="flex-1 pr-4">
                <Text className="text-primary text-sm font-medium">
                  Mostrar valor no perfil público
                </Text>
                <Text className="text-secondary text-[11px] mt-0.5">
                  Desative para ocultar o preço na comunidade.
                </Text>
              </View>
              <Switch
                value={priceIsPublic}
                onValueChange={setPriceIsPublic}
                disabled={busy}
                trackColor={{ false: '#333', true: '#80672F' }}
                thumbColor={priceIsPublic ? '#A88B4A' : '#888'}
                ios_backgroundColor="#333"
              />
            </View>

            <Text className="text-secondary text-xs mb-2">Notas</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-6 min-h-[80px]"
              placeholder="Detalhes, histórico, garantia..."
              placeholderTextColor="#8E8E93"
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
              editable={!busy}
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={busy || !brand.trim() || !model.trim() || !imageUri}
              className="bg-[#A88B4A] p-4 rounded-xl items-center mb-8"
              style={{ opacity: busy || !imageUri ? 0.85 : 1 }}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#F5F0E7" />
              ) : (
                <Text className="text-[#F5F0E7] font-bold text-base">
                  Adicionar à coleção
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  previewImage: {
    width: '100%',
    height: '100%',
  },
  aiShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 8,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  aiBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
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
