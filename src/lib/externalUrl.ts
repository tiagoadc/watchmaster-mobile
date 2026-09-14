import { Alert, Linking } from 'react-native';

export function parseHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function hostnameFromUrl(url: string | null | undefined): string | null {
  const parsed = parseHttpUrl(url);
  if (!parsed) return null;
  try {
    return new URL(parsed).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export async function openExternalUrl(value: string | null | undefined) {
  const url = parseHttpUrl(value);
  if (!url) {
    Alert.alert('Fonte', 'Esta publicação não tem um link externo para abrir.');
    return;
  }

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert('Fonte', 'Não foi possível abrir este link.');
      return;
    }
    await Linking.openURL(url);
  } catch {
    Alert.alert('Fonte', 'Não foi possível abrir este link.');
  }
}
