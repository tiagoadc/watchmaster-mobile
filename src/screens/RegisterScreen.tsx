import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../integrations/supabase/client';
import { getAuthErrorMessage } from '../lib/authErrors';
import { typography } from '../lib/typography';
import { AuthScaffold } from '../components/ui/AuthScaffold';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { PasswordStrength, getPasswordScore } from '../components/ui/PasswordStrength';
import { colors } from '../theme';
import { openLegalDocument } from '../lib/openLegalDocument';

const GENDER_OPTIONS: { value: 'male' | 'female' | 'other'; label: string }[] = [
  { value: 'male', label: 'Homem' },
  { value: 'female', label: 'Mulher' },
  { value: 'other', label: 'Outro' },
];

export function RegisterScreen({ navigation }: { navigation: any }) {
  const { signup, isLoading } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('other');
  const [isPublic, setIsPublic] = useState(true);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCheckEmail, setShowCheckEmail] = useState(false);

  const busy = submitting || isLoading;

  const handleRegister = async () => {
    const normalizedUsername = username.trim().toLowerCase();

    if (!name.trim()) {
      Alert.alert('Atenção', 'Nome é obrigatório.');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Atenção', 'E-mail é obrigatório.');
      return;
    }
    if (!normalizedUsername) {
      Alert.alert('Atenção', 'Username é obrigatório.');
      return;
    }
    if (!/^[a-z0-9._]{3,20}$/.test(normalizedUsername)) {
      Alert.alert(
        'Username inválido',
        'Use 3–20 caracteres: letras minúsculas, números, ponto ou underscore.',
      );
      return;
    }
    if (getPasswordScore(password) < 4) {
      Alert.alert('Atenção', 'A senha precisa atender a todos os requisitos de segurança.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Atenção', 'As senhas não conferem.');
      return;
    }
    if (!acceptedLegal) {
      Alert.alert('Atenção', 'Aceite os Termos de uso e a Política de privacidade para criar a conta.');
      return;
    }

    setSubmitting(true);
    try {
      const { data: usernameExists, error: usernameError } = await supabase
        .from('profiles' as never)
        .select('id')
        .ilike('username', normalizedUsername)
        .limit(1);

      if (usernameError) throw usernameError;
      if ((usernameExists ?? []).length > 0) {
        Alert.alert('Username indisponível', 'Este username já está em uso.');
        return;
      }

      const { needsEmailConfirmation } = await signup(email.trim(), password, {
        name: name.trim(),
        nickname: name.trim(),
        username: normalizedUsername,
        gender,
        is_public: isPublic,
      });

      if (needsEmailConfirmation) {
        setShowCheckEmail(true);
      }
    } catch (error) {
      Alert.alert('Erro ao cadastrar', getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (showCheckEmail) {
    return (
      <AuthScaffold>
        <View style={{ alignItems: 'center', paddingTop: 24 }}>
          <ShieldCheck size={36} color={colors.gold} strokeWidth={1.4} />
          <Text style={[typography.screenTitle, { color: colors.primary, marginTop: 18, textAlign: 'center' }]}>
            Verifique seu e-mail
          </Text>
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center', marginTop: 10 }]}>
            Enviamos um link de confirmação para {email}. Depois de confirmar, volte e faça login.
          </Text>
          <Button label="Voltar para login" onPress={() => navigation.navigate('Login')} style={{ marginTop: 28, width: '100%' }} />
        </View>
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold>
      <Text style={[typography.screenTitle, { color: colors.primary }]}>Crie sua conta</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 8, marginBottom: 24 }]}>
        Faça parte da Watch Master
      </Text>

      <TextField label="Nome" placeholder="Seu nome" value={name} onChangeText={setName} autoCapitalize="words" editable={!busy} />
      <TextField
        label="Username"
        hint="3–20 caracteres · a-z, 0-9, . ou _"
        placeholder="joao.vintage"
        value={username}
        onChangeText={(text) => setUsername(text.toLowerCase())}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!busy}
      />
      <TextField
        label="E-mail"
        placeholder="colecionador@email.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!busy}
      />

      <Text style={[typography.label, { color: colors.textMuted, marginBottom: 8 }]}>Sexo</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        {GENDER_OPTIONS.map((option) => {
          const active = gender === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => setGender(option.value)}
              disabled={busy}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: active ? colors.gold : colors.borderLight,
                backgroundColor: active ? 'rgba(168,139,74,0.08)' : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={[typography.caption, { color: active ? colors.goldDark : colors.textMuted }]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        onPress={() => setIsPublic((value) => !value)}
        disabled={busy}
        style={{
          borderWidth: 1,
          borderColor: colors.borderLight,
          padding: 14,
          marginBottom: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[typography.bodyMedium, { color: colors.text }]}>Perfil público</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
            Outros colecionadores poderão ver seu perfil e coleção.
          </Text>
        </View>
        <Text style={[typography.caption, { color: isPublic ? colors.primary : colors.textMuted }]}>
          {isPublic ? 'ATIVO' : 'PRIVADO'}
        </Text>
      </TouchableOpacity>

      <TextField label="Senha" placeholder="Crie uma senha" value={password} onChangeText={setPassword} password editable={!busy} />
      <PasswordStrength value={password} />
      <TextField
        label="Confirmar senha"
        placeholder="Repita a senha"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        password
        editable={!busy}
      />

      <TouchableOpacity
        onPress={() => setAcceptedLegal((value) => !value)}
        disabled={busy}
        style={{
          borderWidth: 1,
          borderColor: acceptedLegal ? colors.gold : colors.borderLight,
          padding: 14,
          marginBottom: 16,
          flexDirection: 'row',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        <View
          style={{
            width: 18,
            height: 18,
            marginTop: 2,
            borderWidth: 1,
            borderColor: acceptedLegal ? colors.gold : colors.borderLight,
            backgroundColor: acceptedLegal ? colors.gold : 'transparent',
          }}
        />
        <Text style={[typography.caption, { color: colors.textMuted, flex: 1, lineHeight: 18 }]}>
          Li e aceito os{' '}
          <Text
            style={{ color: colors.primary }}
            onPress={() => void openLegalDocument('terms', navigation)}
          >
            Termos de uso
          </Text>
          {' '}e a{' '}
          <Text
            style={{ color: colors.primary }}
            onPress={() => void openLegalDocument('privacy', navigation)}
          >
            Política de privacidade
          </Text>
          .
        </Text>
      </TouchableOpacity>

      <Button label="Criar conta" onPress={handleRegister} loading={busy} disabled={busy} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
        <Text style={[typography.body, { color: colors.textMuted }]}>Já possui uma conta? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={busy}>
          <Text style={[typography.bodyMedium, { color: colors.primary }]}>Entrar</Text>
        </TouchableOpacity>
      </View>
    </AuthScaffold>
  );
}
