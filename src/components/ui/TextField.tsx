import React, { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors, radii } from '../../theme';
import { typography } from '../../lib/typography';

type FieldState = 'default' | 'error' | 'success';

type TextFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  state?: FieldState;
  containerStyle?: StyleProp<ViewStyle>;
  password?: boolean;
  left?: React.ReactNode;
};

export function TextField({
  label,
  hint,
  error,
  state = 'default',
  containerStyle,
  password,
  left,
  editable = true,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const resolvedState: FieldState = error ? 'error' : state;
  const borderColor =
    resolvedState === 'error'
      ? colors.danger
      : resolvedState === 'success'
        ? colors.primary
        : focused
          ? colors.gold
          : colors.borderLight;

  return (
    <View style={[{ marginBottom: 16 }, containerStyle]}>
      <Text style={[typography.label, { color: colors.textMuted, marginBottom: 8 }]}>
        {label}
      </Text>
      <View
        style={{
          minHeight: 46,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor,
          backgroundColor: 'transparent',
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        {left}
        <TextInput
          {...props}
          editable={editable}
          secureTextEntry={password ? !visible : props.secureTextEntry}
          placeholderTextColor={colors.placeholder}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              color: colors.text,
              fontFamily: typography.body.fontFamily,
              fontSize: 14,
              paddingVertical: 12,
            },
            props.style,
          ]}
        />
        {password ? (
          <TouchableOpacity onPress={() => setVisible((value) => !value)} hitSlop={10}>
            {visible ? (
              <EyeOff size={18} color={colors.textMuted} strokeWidth={1.6} />
            ) : (
              <Eye size={18} color={colors.textMuted} strokeWidth={1.6} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: 6 }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6 }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
