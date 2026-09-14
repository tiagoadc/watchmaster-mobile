import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X } from 'lucide-react-native';
import type { AppEvent, EventRegistrationForm } from '../types/event';

interface EventRegistrationModalProps {
  event: AppEvent | null;
  visible: boolean;
  defaultName?: string;
  defaultEmail?: string;
  onClose: () => void;
  onSubmit: (form: EventRegistrationForm) => Promise<void>;
  isSubmitting?: boolean;
}

export function EventRegistrationModal({
  event,
  visible,
  defaultName = '',
  defaultEmail = '',
  onClose,
  onSubmit,
  isSubmitting = false,
}: EventRegistrationModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (visible) {
      setName(defaultName);
      setEmail(defaultEmail);
      setCpf('');
      setPhone('');
    }
  }, [visible, defaultName, defaultEmail]);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !cpf.trim() || !phone.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.trim(),
        phone: phone.trim(),
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'ALREADY_REGISTERED') {
        Alert.alert('Aviso', 'Você já está inscrito neste evento.');
        onClose();
        return;
      }
      Alert.alert(
        'Erro',
        'Não foi possível confirmar inscrição. Verifique os dados.',
      );
    }
  };

  const busy = isSubmitting;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/70"
      >
        <View className="bg-[#E8DCC4] rounded-t-3xl max-h-[90%] border-t border-[rgba(13,40,24,0.15)]">
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-[rgba(13,40,24,0.15)]">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-bold" style={{ color: '#A88B4A' }}>
                Inscrição em Evento
              </Text>
              {event && (
                <Text className="text-secondary text-xs mt-1" numberOfLines={2}>
                  {event.title}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={onClose} disabled={busy}>
              <X size={22} color="#5C584E" />
            </TouchableOpacity>
          </View>

          <ScrollView className="px-5 py-4" keyboardShouldPersistTaps="handled">
            <Text className="text-secondary text-xs mb-2">Nome completo</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-4"
              placeholder="Seu nome"
              placeholderTextColor="#8E8E93"
              value={name}
              onChangeText={setName}
              editable={!busy}
            />

            <Text className="text-secondary text-xs mb-2">E-mail</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-4"
              placeholder="seu@email.com"
              placeholderTextColor="#8E8E93"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!busy}
            />

            <Text className="text-secondary text-xs mb-2">CPF</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-4"
              placeholder="000.000.000-00"
              placeholderTextColor="#8E8E93"
              value={cpf}
              onChangeText={setCpf}
              keyboardType="numeric"
              editable={!busy}
            />

            <Text className="text-secondary text-xs mb-2">Telefone</Text>
            <TextInput
              className="bg-surface text-primary p-4 rounded-xl border border-[rgba(13,40,24,0.15)] mb-6"
              placeholder="(00) 00000-0000"
              placeholderTextColor="#8E8E93"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              editable={!busy}
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={busy}
              className="bg-[#A88B4A] p-4 rounded-xl items-center mb-8"
            >
              {busy ? (
                <ActivityIndicator color="#F5F0E7" />
              ) : (
                <Text className="text-[#F5F0E7] font-bold text-base">
                  Confirmar inscrição
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
