import React, { useState } from 'react';
import {
  Alert,
  Modal,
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
import { useSubscription } from '../hooks/useSubscription';
import {
  LEGAL_UPDATED_AT,
  PERMISSION_ITEMS,
  PRIVACY_SECTIONS,
  SUPPORT_EMAIL,
  TERMS_SECTIONS,
  type LegalTopic,
} from '../lib/legalContent';
import { openLegalDocument } from '../lib/openLegalDocument';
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
  const { hasPaidSubscription, premiumEnabled } = useSubscription();
  const [deleteOpen, setDeleteOpen] = useState(topic === 'delete');
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openDelete = () => {
    setConfirmText('');
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (confirmText.trim().toUpperCase() !== 'EXCLUIR') {
      Alert.alert('Confirmação', 'Digite EXCLUIR para continuar.');
      return;
    }

    setDeleting(true);
    const hadPremium = hasPaidSubscription;
    try {
      await deleteAccount();
      Alert.alert(
        'Conta excluída',
        hadPremium
          ? 'Sua conta do Watch Master foi excluída e você não está mais autenticado. A assinatura Premium não é cancelada automaticamente. Cancele a renovação nas configurações da Apple ou da Google Play.'
          : 'Sua conta do Watch Master foi excluída. Você não está mais autenticado.',
      );
    } catch (error) {
      Alert.alert('Não foi possível excluir', getAuthErrorMessage(error));
      setDeleting(false);
    }
  };

  if (topic === 'privacy' || topic === 'terms') {
    const title = topic === 'privacy' ? 'Política de privacidade' : 'Termos de uso';
    const sections = topic === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;
    return (
      <ScreenLayout title={title} showBack showActions={false}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
          <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 18 }]}>
            Watch Master · Atualizado em {LEGAL_UPDATED_AT}
          </Text>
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

  return (
    <ScreenLayout title="Privacidade" showBack showActions={false}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Text style={[typography.body, { color: colors.textMuted, marginBottom: 18, lineHeight: 20 }]}>
          Consulte as políticas do Watch Master ou exclua permanentemente sua conta.
        </Text>

        <HubRow
          icon={<Shield size={18} color={colors.primary} />}
          title="Política de privacidade"
          subtitle="Como tratamos seus dados"
          onPress={() => void openLegalDocument('privacy', navigation)}
        />
        <HubRow
          icon={<FileText size={18} color={colors.primary} />}
          title="Termos de uso"
          subtitle="Regras de uso do Watch Master"
          onPress={() => void openLegalDocument('terms', navigation)}
        />
        <HubRow
          icon={<Trash2 size={18} color={colors.danger} />}
          title="Excluir conta"
          subtitle="Remove permanentemente seus dados pessoais"
          danger
          onPress={openDelete}
        />

        {premiumEnabled ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 16, lineHeight: 18 }]}>
            Se você tiver Premium pela Apple ou Google, cancele a renovação também nas
            configurações da loja. Excluir a conta não cancela a cobrança.
          </Text>
        ) : null}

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

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: colors.overlay,
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: colors.ivoryLight,
              borderWidth: 1,
              borderColor: colors.borderLight,
              padding: 20,
            }}
          >
            <Text style={[typography.bodyMedium, { color: colors.primary, marginBottom: 8 }]}>
              Excluir conta permanentemente?
            </Text>
            {!isAuthenticated ? (
              <Text style={[typography.body, { color: colors.textMuted, lineHeight: 22 }]}>
                Entre na sua conta do Watch Master para solicitar a exclusão.
              </Text>
            ) : (
              <>
                <Text style={[typography.body, { color: colors.text, lineHeight: 22 }]}>
                  Esta ação apaga sua conta, coleção, mensagens e publicações associadas e não
                  pode ser desfeita. Digite EXCLUIR para confirmar.
                </Text>
                <TextInput
                  value={confirmText}
                  onChangeText={setConfirmText}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="EXCLUIR"
                  placeholderTextColor={colors.placeholder}
                  editable={!deleting}
                  style={{
                    marginTop: 16,
                    borderWidth: 1,
                    borderColor: colors.borderLight,
                    backgroundColor: colors.bg,
                    color: colors.text,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                  }}
                />
              </>
            )}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Cancelar"
                  variant="secondary"
                  disabled={deleting}
                  onPress={() => setDeleteOpen(false)}
                />
              </View>
              {isAuthenticated ? (
                <View style={{ flex: 1 }}>
                  <Button
                    label="Excluir"
                    variant="destructive"
                    loading={deleting}
                    disabled={confirmText.trim().toUpperCase() !== 'EXCLUIR'}
                    onPress={() => void handleDelete()}
                  />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

function HubRow({
  icon,
  title,
  subtitle,
  onPress,
  danger,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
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
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: danger ? colors.danger : colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}
