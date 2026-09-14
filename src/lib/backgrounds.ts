import type { ImageSourcePropType } from 'react-native';

export type BackgroundOption = {
  id: string;
  name: string;
  thumbnail: ImageSourcePropType | null;
  type: 'gradient' | 'image';
};

export const backgroundOptions: BackgroundOption[] = [
  { id: 'transparent', name: 'App', thumbnail: null, type: 'gradient' },
  {
    id: 'dark-blue',
    name: 'Azul Noite',
    thumbnail: require('../../assets/backgrounds/bg-dark-blue.png'),
    type: 'image',
  },
  {
    id: 'brushed-steel',
    name: 'Aço Escovado',
    thumbnail: require('../../assets/backgrounds/bg-brushed-steel.png'),
    type: 'image',
  },
  {
    id: 'luxury-gold',
    name: 'Ouro Luxo',
    thumbnail: require('../../assets/backgrounds/bg-luxury-gold.png'),
    type: 'image',
  },
  {
    id: 'dial-texture',
    name: 'Textura Dial',
    thumbnail: require('../../assets/backgrounds/bg-dial-texture.png'),
    type: 'image',
  },
  {
    id: 'rotor-art',
    name: 'Rotor Art',
    thumbnail: require('../../assets/backgrounds/bg-rotor-art.png'),
    type: 'image',
  },
];

export function getBackgroundById(id?: string | null): BackgroundOption {
  return backgroundOptions.find((bg) => bg.id === id) ?? backgroundOptions[0];
}

export function getAppGradientColors(): [string, string] {
  return ['#173D27', '#0D2818'];
}

export function shouldUseImageBackground(
  backgroundId?: string | null,
  useAiStudio?: boolean | null,
): boolean {
  if (!useAiStudio) return false;
  const bg = getBackgroundById(backgroundId);
  return bg.type === 'image' && !!bg.thumbnail;
}

/** @deprecated use WatchImageBackground */
export function getWatchBackgroundColors(
  backgroundId?: string | null,
  useAiStudio?: boolean | null,
): [string, string] {
  if (!useAiStudio) return ['#E8DCC4', '#F5F0E7'];
  return getAppGradientColors();
}
