import { supabase } from '../integrations/supabase/client';

export type AuthUrlResult = {
  type?: string;
  hasSession: boolean;
};

function getParamString(url: string): string {
  const hash = url.indexOf('#');
  if (hash !== -1) return url.slice(hash + 1);
  const query = url.indexOf('?');
  if (query !== -1) return url.slice(query + 1);
  return '';
}

export function parseAuthParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  getParamString(url)
    .split('&')
    .filter(Boolean)
    .forEach((part) => {
      const eq = part.indexOf('=');
      const key = decodeURIComponent(eq === -1 ? part : part.slice(0, eq));
      const value = decodeURIComponent(eq === -1 ? '' : part.slice(eq + 1));
      params[key] = value;
    });
  return params;
}

export function isPasswordRecoveryUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (lower.includes('update-password')) return true;
  const params = parseAuthParams(url);
  return params.type === 'recovery';
}

export function isAuthCallbackUrl(url: string): boolean {
  if (isPasswordRecoveryUrl(url)) return true;
  const params = parseAuthParams(url);
  return !!(params.access_token && params.refresh_token) || !!params.code;
}

export async function createSessionFromAuthUrl(url: string): Promise<AuthUrlResult> {
  const params = parseAuthParams(url);

  if (params.error_code || params.error) {
    throw new Error(
      params.error_description || params.error || 'Erro ao processar o link de autenticação.',
    );
  }

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return { type: params.type, hasSession: true };
  }

  const accessToken = params.access_token;
  const refreshToken = params.refresh_token;

  if (!accessToken || !refreshToken) {
    return { type: params.type, hasSession: false };
  }

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (error) throw error;

  return {
    type: params.type,
    hasSession: true,
  };
}
