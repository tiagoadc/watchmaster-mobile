import * as WebBrowser from 'expo-web-browser';
import { legalDocumentUrl } from './legalContent';

type LegalNavigation = {
  navigate: (screen: string, params?: { topic: 'privacy' | 'terms' }) => void;
};

export async function openLegalDocument(
  topic: 'privacy' | 'terms',
  navigation: LegalNavigation,
) {
  const url = legalDocumentUrl(topic);
  if (url) {
    try {
      await WebBrowser.openBrowserAsync(url);
      return;
    } catch {
      // Sem página pública acessível: a tela nativa mostra o mesmo texto.
    }
  }
  navigation.navigate('Legal', { topic });
}
