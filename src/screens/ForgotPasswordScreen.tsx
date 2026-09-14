import React, { useState } from 'react';
import { Text, Alert, View } from 'react-native';
import { Shield } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { getAuthErrorMessage } from '../lib/authErrors';
import { typography } from '../lib/typography';
import { AuthScaffold } from '../components/ui/AuthScaffold';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { colors } from '../theme';

export function ForgotPasswordScreen({ navigation }: { navigation: any }) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert('Atenção', 'Informe seu e-mail.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setEmailSent(true);
    } catch (error) {
      Alert.alert('Erro', getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScaffold>
      {emailSent ? (
        <View style={{ alignItems: 'center', paddingTop: 12 }}>
          <Shield size={34} color={colors.gold} strokeWidth={1.4} />
          <Text style={[typography.screenTitle, { color: colors.primary, marginTop: 18, textAlign: 'center' }]}>
            Verifique seu e-mail
          </Text>
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center', marginTop: 10, marginBottom: 28 }]}>
            Se existir uma conta para {email}, enviamos as instruções de recuperação.
          </Text>
          <Button label="Voltar para login" onPress={() => navigation.navigate('Login')} style={{ width: '100%' }} />
        </View>
      ) : (
        <>
          <Text style={[typography.screenTitle, { color: colors.primary }]}>Recuperar acesso</Text>
          <Text style={[typography.body, { color: colors.textMuted, marginTop: 8, marginBottom: 28 }]}>
            Informe seu e-mail para receber as instruções de recuperação da sua conta.
          </Text>
          <TextField
            label="E-mail"
            placeholder="Seu e-mail cadastrado"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!submitting}
          />
          <Button label="Enviar instruções" onPress={handleReset} loading={submitting} disabled={submitting} />
          <Button
            label="Voltar ao login"
            variant="ghost"
            onPress={() => navigation.navigate('Login')}
            disabled={submitting}
            style={{ marginTop: 8 }}
          />
        </>
      )}
    </AuthScaffold>
  );
}
