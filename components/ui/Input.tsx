import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, TextInputProps, TextStyle, NativeSyntheticEvent, TextInputFocusEventData } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  success?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: object;
  labelStyle?: TextStyle;
}

export default function Input({
  label,
  error,
  success,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  labelStyle,
  style,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const valueStr = String((props as any).value ?? '');
  const hasValue = valueStr.trim().length > 0;
  // Não mostrar como inválido se success está definido (mesmo que seja false)
  const showInvalid = touched && !isFocused && hasValue && success === undefined && !error;

  const handleBlur = (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setIsFocused(false);
    setTouched(true);
    props.onBlur && props.onBlur(e);
  };

  const handleChangeText = (text: string) => {
    if (!touched) setTouched(true);
    props.onChangeText && props.onChangeText(text);
  };

  const getBorderColor = () => {
    if (error || showInvalid) return Colors.error;
    if (success) return Colors.success;
    if (isFocused) return Colors.primary;
    return Colors.border;
  };

  return (
    <View style={[{ marginBottom: 16 }, containerStyle]}>
      {label && (
        <Text
          style={{
            fontSize: 14,
            fontWeight: '500',
            color: Colors.text,
            marginBottom: 8,
            ...(labelStyle || {}),
          }}
        >
          {label}
        </Text>
      )}
      
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: getBorderColor(),
        paddingHorizontal: 16,
        minHeight: 48,
      }}>
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={20}
            color={isFocused ? Colors.primary : Colors.textSecondary}
            style={{ marginRight: 12 }}
          />
        )}
        
        <TextInput
          style={[{
            flex: 1,
            fontSize: 16,
            color: Colors.text,
            paddingVertical: 12,
          }, style]}
          placeholderTextColor={Colors.textMuted}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          onChangeText={handleChangeText}
          {...props}
        />
        
        {rightIcon && (
          <TouchableOpacity onPress={onRightIconPress}>
            <Ionicons
              name={rightIcon}
              size={20}
              color={isFocused ? Colors.primary : Colors.textSecondary}
              style={{ marginLeft: 12 }}
            />
          </TouchableOpacity>
        )}
        
        {success && !rightIcon && (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={Colors.success}
            style={{ marginLeft: 12 }}
          />
        )}
        
        {(error || showInvalid) && !rightIcon && (
          <Ionicons
            name="close-circle"
            size={20}
            color={Colors.error}
            style={{ marginLeft: 12 }}
          />
        )}
      </View>
      
      {error && (
        <Text style={{
          fontSize: 12,
          color: Colors.error,
          marginTop: 4,
          marginLeft: 4,
        }}>
          {error}
        </Text>
      )}
    </View>
  );
}
