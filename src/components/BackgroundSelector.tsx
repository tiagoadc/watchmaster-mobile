import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Sparkles } from 'lucide-react-native';
import {
  backgroundOptions,
  getAppGradientColors,
  type BackgroundOption,
} from '../lib/backgrounds';

interface BackgroundSelectorProps {
  selectedId: string;
  onSelect: (option: BackgroundOption) => void;
}

export function BackgroundSelector({ selectedId, onSelect }: BackgroundSelectorProps) {
  const selected = backgroundOptions.find((o) => o.id === selectedId);

  return (
    <View className="mb-5">
      <View className="flex-row items-center gap-2 mb-3">
        <Sparkles size={16} color="#A88B4A" />
        <Text className="text-primary text-sm font-medium">Escolha o fundo</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
      >
        {backgroundOptions.map((option) => {
          const isSelected = selectedId === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              onPress={() => onSelect(option)}
              activeOpacity={0.85}
              style={[styles.thumb, isSelected && styles.thumbSelected]}
            >
              {option.type === 'gradient' ? (
                <LinearGradient
                  colors={getAppGradientColors()}
                  style={StyleSheet.absoluteFill}
                >
                  <View style={styles.appLabelWrap}>
                    <Text style={styles.appLabel}>App</Text>
                  </View>
                </LinearGradient>
              ) : (
                <Image source={option.thumbnail!} style={styles.thumbImage} resizeMode="cover" />
              )}
              {isSelected && (
                <View style={styles.checkOverlay}>
                  <Check size={18} color="#F5F0E7" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text className="text-secondary text-xs mt-2">{selected?.name ?? 'App'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(13,40,24,0.15)',
  },
  thumbSelected: {
    borderColor: '#A88B4A',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  appLabelWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appLabel: {
    fontSize: 10,
    color: '#5C584E',
    fontWeight: '600',
  },
  checkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(212,175,55,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
