import React from 'react';
import { Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors } from '../../theme';
import { typography } from '../../lib/typography';

const RULES = [
  { id: 'length', label: 'Pelo menos 8 caracteres', test: (value: string) => value.length >= 8 },
  { id: 'upper', label: 'Uma letra maiúscula', test: (value: string) => /[A-Z]/.test(value) },
  { id: 'number', label: 'Um número', test: (value: string) => /\d/.test(value) },
  { id: 'special', label: 'Um caractere especial', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

export function getPasswordScore(value: string) {
  return RULES.filter((rule) => rule.test(value)).length;
}

export function PasswordStrength({ value }: { value: string }) {
  const score = getPasswordScore(value);
  const width = `${Math.max(8, (score / RULES.length) * 100)}%` as `${number}%`;

  return (
    <View style={{ marginTop: -4, marginBottom: 16 }}>
      <Text style={[typography.label, { color: colors.textMuted, marginBottom: 8 }]}>
        Força da senha
      </Text>
      <View
        style={{
          height: 2,
          backgroundColor: colors.borderLight,
          overflow: 'hidden',
          marginBottom: 12,
        }}
      >
        <View
          style={{
            width: value ? width : '0%',
            height: 2,
            backgroundColor: score >= 4 ? colors.primary : colors.gold,
          }}
        />
      </View>
      {RULES.map((rule) => {
        const ok = rule.test(value);
        return (
          <View key={rule.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Check size={14} color={ok ? colors.primary : colors.placeholder} strokeWidth={1.6} />
            <Text style={[typography.caption, { color: ok ? colors.primary : colors.textMuted }]}>
              {rule.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
