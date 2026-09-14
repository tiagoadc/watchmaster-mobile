import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { getAuthErrorMessage } from '../lib/authErrors';
import { typography } from '../lib/typography';
import type { OAuthProvider } from '../lib/oauthAuth';
import { AuthScaffold } from '../components/ui/AuthScaffold';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { colors } from '../theme';

const googleIcon = require('../../assets/google.png');
const appleIcon = require('../../assets/apple.png');

export function LoginScreen({ navigation }: { navigation: any }) {
  const { login, signInWithOAuth, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<OAuthProvider | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Atenção', 'Preencha e-mail e senha.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      Alert.alert('Erro ao entrar', getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    setOauthProvider(provider);
    try {
      await signInWithOAuth(provider);
    } catch (error) {
      const message = getAuthErrorMessage(error);
      if (message !== 'Login cancelado.') {
        Alert.alert('Erro ao entrar', message);
      }
    } finally {
      setOauthProvider(null);
    }
  };

  const busy = submitting || isLoading || oauthProvider !== null;

  return (
    <AuthScaffold>
      <Text style={[typography.screenTitle, { color: colors.primary }]}>
        Bem-vindo novamente
      </Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 8, marginBottom: 28 }]}>
        Acesse sua conta Watch Master
      </Text>

      <TextField
        label="E-mail"
        placeholder="Digite seu e-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!busy}
      />
      <TextField
        label="Senha"
        placeholder="Digite sua senha"
        value={password}
        onChangeText={setPassword}
        password
        editable={!busy}
      />

      <TouchableOpacity
        onPress={() => navigation.navigate('ForgotPassword')}
        disabled={busy}
        style={{ alignSelf: 'flex-end', marginTop: -8, marginBottom: 20 }}
      >
        <Text style={[typography.caption, { color: colors.primary }]}>Esqueci minha senha</Text>
      </TouchableOpacity>

      <Button
        label="Entrar"
        onPress={handleLogin}
        loading={busy && !oauthProvider}
        disabled={busy}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, gap: 6 }}>
        <ArrowRight size={14} color={colors.gold} strokeWidth={1.6} />
        <Text style={[typography.caption, { color: colors.gold }]}>WATCH MASTER</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 22 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.borderLight }} />
        <Text style={[typography.caption, { color: colors.textMuted }]}>ou continue com</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.borderLight }} />
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
        {(['google', 'apple'] as const).map((provider) => (
          <TouchableOpacity
            key={provider}
            onPress={() => handleOAuth(provider)}
            disabled={busy}
            style={{
              flex: 1,
              height: 46,
              borderWidth: 1,
              borderColor: colors.borderLight,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              backgroundColor: colors.ivoryLight,
            }}
          >
            {oauthProvider === provider ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <>
                <Image
                  source={provider === 'google' ? googleIcon : appleIcon}
                  style={{ width: 16, height: 16, resizeMode: 'contain' }}
                />
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  {provider === 'google' ? 'Google' : 'Apple'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        <Text style={[typography.body, { color: colors.textMuted }]}>Ainda não possui uma conta? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')} disabled={busy}>
          <Text style={[typography.bodyMedium, { color: colors.primary }]}>Criar conta</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 18 }}>
        <TouchableOpacity onPress={() => navigation.navigate('Legal', { topic: 'privacy' })}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Privacidade</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Legal', { topic: 'terms' })}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Termos</Text>
        </TouchableOpacity>
      </View>
    </AuthScaffold>
  );
}
