import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ChevronRight,
  FileText,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import {
  PERMISSION_ITEMS,
  PRIVACY_SECTIONS,
  SUPPORT_EMAIL,
  TERMS_SECTIONS,
  type LegalTopic,
} from '../lib/legalContent';
import { colors } from '../theme';
import { typography } from '../lib/typography';
import { getAuthErrorMessage } from '../lib/authErrors';

export function LegalScreen({
  route,
  navigation,
}: {
  route?: { params?: { topic?: LegalTopic } };
  navigation: any;
}) {
  const topic = route?.params?.topic ?? 'hub';
  const { isAuthenticated, deleteAccount } = useAuth();
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const open = (next: LegalTopic) => navigation.push('Legal', { topic: next });

  const handleDelete = () => {
    if (confirmText.trim().toUpperCase() !== 'EXCLUIR') {
      Alert.alert('Confirmação', 'Digite EXCLUIR para continuar.');
      return;
    }
    Alert.alert(
      'Excluir conta',
      'Esta ação apaga sua conta, coleção, mensagens e publicações associadas. Não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir definitivamente',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteAccount();
            } catch (error) {
              Alert.alert('Não foi possível excluir', getAuthErrorMessage(error));
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  if (topic === 'privacy' || topic === 'terms') {
    const title = topic === 'privacy' ? 'Privacidade' : 'Termos de uso';
    const sections = topic === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;
    return (
      <ScreenLayout title={title} showBack showActions={false}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
          {sections.map((section) => (
            <View key={section.title} style={{ marginBottom: 22 }}>
              <Text style={[typography.bodyMedium, { color: colors.primary, marginBottom: 8 }]}>
                {section.title}
              </Text>
              <Text style={[typography.body, { color: colors.text, lineHeight: 22 }]}>
                {section.body}
              </Text>
            </View>
          ))}
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Contato: {SUPPORT_EMAIL}
          </Text>
        </ScrollView>
      </ScreenLayout>
    );
  }

  if (topic === 'delete') {
    return (
      <ScreenLayout title="Excluir conta" showBack showActions={false}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
          <Text style={[typography.body, { color: colors.text, lineHeight: 22 }]}>
            A exclusão remove o acesso à conta e os dados pessoais associados, inclusive
            coleção, lista de desejos, mensagens e publicações da comunidade. A assinatura
            Premium, se houver, precisa ser cancelada na loja (Ajustes &gt; Assinaturas).
          </Text>
          {!isAuthenticated ? (
            <Text style={[typography.body, { color: colors.textMuted, marginTop: 16 }]}>
              Entre na sua conta para solicitar a exclusão.
            </Text>
          ) : (
            <>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 20 }]}>
                Digite EXCLUIR para confirmar
              </Text>
              <TextInput
                value={confirmText}
                onChangeText={setConfirmText}
                autoCapitalize="characters"
                placeholder="EXCLUIR"
                placeholderTextColor={colors.placeholder}
                style={{
                  marginTop: 8,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  backgroundColor: colors.ivory,
                  color: colors.text,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  marginBottom: 20,
                }}
              />
              <Button
                label="Excluir minha conta"
                variant="destructive"
                loading={deleting}
                onPress={handleDelete}
              />
            </>
          )}
        </ScrollView>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout title="Privacidade e dados" showBack showActions={false}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Text style={[typography.body, { color: colors.textMuted, marginBottom: 18, lineHeight: 20 }]}>
          Documentos e controles exigidos para o uso do Watch Master.
        </Text>

        <HubRow
          icon={<Shield size={18} color={colors.primary} />}
          title="Política de privacidade"
          onPress={() => open('privacy')}
        />
        <HubRow
          icon={<FileText size={18} color={colors.primary} />}
          title="Termos de uso"
          onPress={() => open('terms')}
        />
        <HubRow
          icon={<Trash2 size={18} color={colors.danger} />}
          title="Excluir conta"
          danger
          onPress={() => open('delete')}
        />

        <Text style={[typography.label, { color: colors.textMuted, marginTop: 28, marginBottom: 12 }]}>
          Permissões
        </Text>
        {PERMISSION_ITEMS.map((item) => (
          <View
            key={item.title}
            style={{
              borderWidth: 1,
              borderColor: colors.borderLight,
              backgroundColor: colors.ivoryLight,
              padding: 14,
              marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Smartphone size={16} color={colors.gold} />
              <Text style={[typography.bodyMedium, { color: colors.text }]}>{item.title}</Text>
            </View>
            <Text style={[typography.caption, { color: colors.textMuted, lineHeight: 18 }]}>
              {item.body}
            </Text>
          </View>
        ))}

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 12 }]}>
          Suporte: {SUPPORT_EMAIL}
        </Text>
      </ScrollView>
    </ScreenLayout>
  );
}

function HubRow({
  icon,
  title,
  onPress,
  danger,
}: {
  icon: React.ReactNode;
  title: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
      }}
    >
      {icon}
      <Text style={[typography.body, { color: danger ? colors.danger : colors.text, flex: 1 }]}>
        {title}
      </Text>
      <ChevronRight size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}
