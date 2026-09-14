import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';

type ReportReason = 'spam' | 'conteudo_inadequado' | 'outro';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam' },
  { value: 'conteudo_inadequado', label: 'Conteúdo impróprio' },
  { value: 'outro', label: 'Outro' },
];

interface ReportUserModalProps {
  visible: boolean;
  reportedUserId: string | null;
  onClose: () => void;
}

export function ReportUserModal({
  visible,
  reportedUserId,
  onClose,
}: ReportUserModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setReason('spam');
    setDetails('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!user?.id || !reportedUserId) return;

    const reasonText =
      reason === 'spam'
        ? 'Spam'
        : reason === 'conteudo_inadequado'
          ? 'Conteúdo impróprio'
          : 'Outro';

    setSubmitting(true);
    try {
      const { error } = await supabase.from('reports' as never).insert({
        reporter_id: user.id,
        reported_id: reportedUserId,
        reason: `${reasonText}. ${details}`.trim(),
      } as never);

      if (error) throw error;
      Alert.alert('Sucesso', 'Denúncia enviada com sucesso.');
      handleClose();
    } catch {
      Alert.alert('Erro', 'Não foi possível enviar a denúncia.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View className="flex-1 bg-black/70 justify-center px-5">
        <View className="bg-[#E8DCC4] rounded-2xl border border-[rgba(13,40,24,0.15)] p-5">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-primary font-bold text-base flex-1 pr-3">
              Tem certeza que deseja denunciar este usuário?
            </Text>
            <TouchableOpacity onPress={handleClose} disabled={submitting}>
              <X size={20} color="#5C584E" />
            </TouchableOpacity>
          </View>

          <Text className="text-secondary text-xs mb-2">Motivo</Text>
          <View className="flex-row flex-wrap gap-2 mb-4">
            {REASONS.map((item) => (
              <TouchableOpacity
                key={item.value}
                onPress={() => setReason(item.value)}
                className={`px-3 py-2 rounded-full border ${
                  reason === item.value
                    ? 'border-[#A88B4A] bg-[#A88B4A]/10'
                    : 'border-[rgba(13,40,24,0.15)] bg-surface'
                }`}
              >
                <Text
                  className={
                    reason === item.value ? 'text-[#A88B4A]' : 'text-secondary'
                  }
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-5"
            placeholder="Detalhes (opcional)"
            placeholderTextColor="#8E8E93"
            value={details}
            onChangeText={setDetails}
            editable={!submitting}
          />

          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={handleClose}
              disabled={submitting}
              className="flex-1 py-3 rounded-xl border border-[rgba(13,40,24,0.15)] items-center"
            >
              <Text className="text-secondary font-medium">Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              className="flex-1 py-3 rounded-xl bg-red-900/50 border border-red-800 items-center"
            >
              {submitting ? (
                <ActivityIndicator color="#ef4444" />
              ) : (
                <Text className="text-red-400 font-bold">Confirmar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
