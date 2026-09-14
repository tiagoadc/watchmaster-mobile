import React, { useMemo, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { getAuthErrorMessage } from '../lib/authErrors';
import { typography } from '../lib/typography';
import { AuthScaffold } from '../components/ui/AuthScaffold';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { PasswordStrength, getPasswordScore } from '../components/ui/PasswordStrength';
import { Loader } from '../components/ui/Loader';
import { colors } from '../theme';

export function UpdatePasswordScreen({ navigation }: { navigation?: any }) {
  const {
    session,
    isLoading,
    updatePassword,
    clearPasswordRecovery,
    needsPasswordUpdate,
  } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const canUpdate = useMemo(() => !!session?.user, [session]);

  const goToLogin = async () => {
    if (needsPasswordUpdate) {
      await clearPasswordRecovery();
      return;
    }
    navigation?.navigate?.('Login');
  };

  const handleUpdate = async () => {
    if (!canUpdate) {
      Alert.alert(
        'Link inválido',
        'Este link expirou ou não é válido. Solicite um novo link de recuperação.',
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

    setSubmitting(true);
    try {
      await updatePassword(password);
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      Alert.alert('Erro', getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Loader />
      </View>
    );
  }

  return (
    <AuthScaffold>
      <Text style={[typography.screenTitle, { color: colors.primary }]}>Nova senha</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 8, marginBottom: 28 }]}>
        {canUpdate
          ? 'Defina uma nova senha para concluir a recuperação.'
          : 'Este link não é mais válido. Solicite um novo link de recuperação.'}
      </Text>

      {!canUpdate ? (
        <Button label="Voltar para login" onPress={goToLogin} />
      ) : (
        <>
          <TextField
            label="Nova senha"
            placeholder="Digite a nova senha"
            value={password}
            onChangeText={setPassword}
            password
            editable={!submitting}
          />
          <PasswordStrength value={password} />
          <TextField
            label="Confirmar nova senha"
            placeholder="Repita a nova senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            password
            editable={!submitting}
          />
          <Button label="Alterar senha" onPress={handleUpdate} loading={submitting} disabled={submitting} />
        </>
      )}
    </AuthScaffold>
  );
}
