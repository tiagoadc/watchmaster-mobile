import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { getAuthErrorMessage } from '../lib/authErrors';
import { openLegalDocument } from '../lib/openLegalDocument';
import { fontFamilies, typography } from '../lib/typography';
import { brand, colors } from '../theme';

const headerBg = require('../../assets/brand/login-header.jpg');
const sheetBg = require('../../assets/brand/login-sheet.jpg');
const mark = require('../../assets/brand/mark.png');

export function LoginScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const busy = submitting || isLoading;
  const headerHeight = Math.max(268, Math.round(height * 0.34));

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ImageBackground source={headerBg} style={{ height: headerHeight }} resizeMode="cover">
        <LinearGradient
          colors={['rgba(7,26,16,0.28)', 'rgba(13,40,24,0.88)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.brandBlock, { paddingTop: insets.top + 18 }]}>
          <Image source={mark} style={styles.mark} />
          <Text style={styles.wordmark}>{brand.name}</Text>
          <View style={styles.estRow}>
            <View style={styles.goldRule} />
            <Text style={styles.est}>{brand.established}</Text>
            <View style={styles.goldRule} />
          </View>
          <Text style={styles.motto}>{brand.motto}</Text>
        </View>
      </ImageBackground>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
      >
        <ImageBackground
          source={sheetBg}
          style={styles.sheet}
          imageStyle={styles.sheetImage}
          resizeMode="cover"
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + 18 }]}
          >
            <Text style={styles.title}>Bem-vindo de volta!</Text>
            <Text style={styles.subtitle}>Acesse sua conta para continuar</Text>

            <LoginField
              icon={<Mail size={18} color={colors.primary} strokeWidth={1.7} />}
              placeholder="Digite seu e-mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!busy}
            />
            <LoginField
              icon={<Lock size={18} color={colors.primary} strokeWidth={1.7} />}
              placeholder="Digite sua senha"
              value={password}
              onChangeText={setPassword}
              password
              autoComplete="password"
              textContentType="password"
              editable={!busy}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              disabled={busy}
              style={styles.forgotWrap}
            >
              <Text style={styles.forgot}>Esqueceu sua senha?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleLogin}
              disabled={busy}
              activeOpacity={0.88}
            >
              <View style={styles.submit}>
                {busy ? (
                  <ActivityIndicator color="#F5F0E7" />
                ) : (
                  <Text style={styles.submitLabel}>Entrar</Text>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.signupRow}>
              <Text style={styles.signupCopy}>Ainda não possui uma conta? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')} disabled={busy}>
                <Text style={styles.signupLink}>Criar conta</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.legalRow}>
              <TouchableOpacity
                onPress={() => void openLegalDocument('privacy', navigation)}
                disabled={busy}
              >
                <Text style={styles.legalLink}>Política de privacidade</Text>
              </TouchableOpacity>
              <Text style={styles.legalDot}>·</Text>
              <TouchableOpacity
                onPress={() => void openLegalDocument('terms', navigation)}
                disabled={busy}
              >
                <Text style={styles.legalLink}>Termos de uso</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footerMark}>
              <View style={styles.footerRule} />
              <Image source={mark} style={styles.footerFox} />
              <View style={styles.footerRule} />
            </View>
          </ScrollView>
        </ImageBackground>
      </KeyboardAvoidingView>
    </View>
  );
}

function LoginField({
  icon,
  password,
  ...props
}: TextInputProps & { icon: React.ReactNode; password?: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.field}>
      {icon}
      <View style={styles.fieldDivider} />
      <TextInput
        {...props}
        placeholderTextColor={colors.placeholder}
        secureTextEntry={password ? !visible : props.secureTextEntry}
        style={styles.fieldInput}
      />
      {password ? (
        <TouchableOpacity onPress={() => setVisible((value) => !value)} hitSlop={10}>
          {visible ? (
            <EyeOff size={18} color={colors.textMuted} strokeWidth={1.7} />
          ) : (
            <Eye size={18} color={colors.textMuted} strokeWidth={1.7} />
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ivoryLight,
  },
  brandBlock: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  mark: {
    width: 72,
    height: 72,
    resizeMode: 'contain',
  },
  wordmark: {
    ...typography.brand,
    color: colors.gold,
    fontSize: 26,
    letterSpacing: 6,
    marginTop: 10,
  },
  estRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  goldRule: {
    width: 36,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gold,
  },
  est: {
    ...typography.caption,
    color: colors.ivory,
    letterSpacing: 3.2,
    textTransform: 'uppercase',
  },
  motto: {
    ...typography.caption,
    color: colors.ivory,
    letterSpacing: 2.6,
    textTransform: 'uppercase',
    marginTop: 10,
  },
  sheetWrap: {
    flex: 1,
    marginTop: -36,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.ivoryLight,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
  },
  sheetImage: {
    opacity: 0.22,
  },
  sheetContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
  },
  title: {
    fontFamily: fontFamilies.display.semibold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 0.2,
    color: colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 26,
  },
  field: {
    minHeight: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: 'rgba(13,40,24,0.14)',
    backgroundColor: '#FFFcf6',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  fieldDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    backgroundColor: 'rgba(13,40,24,0.16)',
  },
  fieldInput: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamilies.body.regular,
    fontSize: 14,
    paddingVertical: 14,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginBottom: 22,
    marginTop: 2,
  },
  forgot: {
    ...typography.bodyMedium,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  submit: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: '#0D2818',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitLabel: {
    fontFamily: fontFamilies.body.semibold,
    fontSize: 16,
    color: '#F5F0E7',
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 28,
  },
  signupCopy: {
    ...typography.body,
    color: colors.textMuted,
  },
  signupLink: {
    ...typography.bodyMedium,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 18,
  },
  legalLink: {
    ...typography.caption,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    ...typography.caption,
    color: colors.textMuted,
  },
  footerMark: {
    marginTop: 'auto',
    paddingTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  footerRule: {
    width: 52,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gold,
    opacity: 0.7,
  },
  footerFox: {
    width: 22,
    height: 22,
    resizeMode: 'contain',
    tintColor: colors.gold,
  },
});
