import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '../integrations/supabase/client';
import { createSessionFromAuthUrl } from './authDeepLink';

WebBrowser.maybeCompleteAuthSession();

export type OAuthProvider = 'google' | 'apple';

export function getOAuthRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'app-relogio',
    path: 'auth/callback',
  });
}

export async function signInWithOAuthProvider(provider: OAuthProvider): Promise<void> {
  const redirectTo = getOAuthRedirectUri();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data?.url) {
    throw new Error('Não foi possível iniciar o login social.');
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error('Login cancelado.');
  }

  if (result.type !== 'success' || !result.url) {
    throw new Error('Não foi possível concluir o login social.');
  }

  const sessionResult = await createSessionFromAuthUrl(result.url);
  if (!sessionResult.hasSession) {
    throw new Error('Não foi possível concluir o login social.');
  }
}
