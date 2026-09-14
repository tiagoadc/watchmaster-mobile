import {
  Cinzel_400Regular,
  Cinzel_600SemiBold,
  Cinzel_700Bold,
  Cinzel_800ExtraBold,
  Cinzel_900Black,
} from '@expo-google-fonts/cinzel';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { Text, TextInput } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { fontFamilies } from '../lib/typography';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

let defaultsApplied = false;

function applyTextDefaults() {
  if (defaultsApplied) return;
  defaultsApplied = true;

  const defaultFont = { fontFamily: fontFamilies.body.regular };
  const RNText = Text as typeof Text & { defaultProps?: { style?: object } };
  const RNTextInput = TextInput as typeof TextInput & { defaultProps?: { style?: object } };

  RNText.defaultProps = RNText.defaultProps ?? {};
  RNText.defaultProps.style = defaultFont;

  RNTextInput.defaultProps = RNTextInput.defaultProps ?? {};
  RNTextInput.defaultProps.style = defaultFont;
}

const fontAssets = {
  Cinzel_400Regular,
  Cinzel_600SemiBold,
  Cinzel_700Bold,
  Cinzel_800ExtraBold,
  Cinzel_900Black,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

export function useAppFonts() {
  const [loaded, error] = useFonts(fontAssets);

  useEffect(() => {
    if (loaded) {
      applyTextDefaults();
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [loaded]);

  useEffect(() => {
    if (error) {
      console.warn('[fonts] failed to load custom fonts:', error);
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [error]);

  return { loaded: loaded || !!error, error };
}

export { fontAssets };
