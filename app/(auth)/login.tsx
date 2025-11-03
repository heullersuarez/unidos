import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { AuthService } from '@/utils/auth';
import { useApp } from '@/contexts/AppContext';
import Dialog from '@/components/ui/Dialog';

export default function LoginScreen() {
  const { login } = useApp();
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ cpf?: string; password?: string }>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  const validateForm = () => {
    const newErrors: { cpf?: string; password?: string } = {};

    if (!cpf.trim()) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (!AuthService.validateCPF(cpf)) {
      newErrors.cpf = 'CPF inválido';
    }

    if (!password.trim()) {
      newErrors.password = 'Senha é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const cleanedCpf = cpf.replace(/[^\d]/g, '');
      
      const success = await login(cleanedCpf, password);
      
      if (!success) {
        setDialog({ visible: true, title: 'Erro', message: 'CPF ou senha incorretos', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      }
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Ocorreu um erro ao fazer login', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const formatCPF = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    const formatted = AuthService.formatCPF(cleaned);
    setCpf(formatted);
    
    if (errors.cpf && AuthService.validateCPF(cleaned)) {
      setErrors(prev => ({ ...prev, cpf: undefined }));
    }
  };

  return (
    <>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Keep Dialog outside ScrollView to avoid layout shifts when it opens */}
        <Dialog
          visible={dialog.visible}
          title={dialog.title}
          message={dialog.message}
          variant={dialog.variant}
          confirmText="OK"
          cancelText="Cancelar"
          singleButton={dialog.single}
          onConfirm={dialog.onConfirm}
          onCancel={() => setDialog({ visible: false, title: '' })}
        />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ marginBottom: 48 }}>
            <Text style={{
              fontSize: 32,
              fontWeight: 'bold',
              color: Colors.text,
              textAlign: 'center',
              marginBottom: 8,
            }}>
              Unidos FC
            </Text>
            <Text style={{
              fontSize: 16,
              color: Colors.textSecondary,
              textAlign: 'center',
            }}>
              Faça login para continuar
            </Text>
          </View>

          <View style={{ marginBottom: 32 }}>
            <Input
              label="CPF"
              value={cpf}
              onChangeText={formatCPF}
              placeholder="000.000.000-00"
              keyboardType="numeric"
              maxLength={14}
              leftIcon="person-outline"
              error={errors.cpf}
              success={!errors.cpf && cpf.length > 0 && AuthService.validateCPF(cpf.replace(/[^\d]/g, ''))}
            />

            <Input
              label="Senha"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password && text.trim()) {
                  setErrors(prev => ({ ...prev, password: undefined }));
                }
              }}
              placeholder="Digite sua senha"
              secureTextEntry={!showPassword}
              leftIcon="lock-closed-outline"
              rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
              onRightIconPress={() => setShowPassword(!showPassword)}
              error={errors.password}
              success={!errors.password && password.length > 0}
            />

            <Pressable onPress={() => router.push('/(auth)/recover-password')} style={{ alignSelf: 'flex-end', marginTop: 6 }}>
              <Text style={{ color: Colors.primary, fontSize: 14 }}>Recuperar senha</Text>
            </Pressable>
          </View>

          <Button
            title="Entrar"
            onPress={handleLogin}
            loading={loading}
            style={{ marginBottom: 24 }}
          />

          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            textAlign: 'center',
            lineHeight: 20,
          }}>
            <Text style={{ fontWeight: '700' }}>Novo jogador?</Text>{' '}
            Entre em contato com o administrador para criar sua conta.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
