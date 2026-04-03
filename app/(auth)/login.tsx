import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, Image, TextInput } from 'react-native';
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
  const cpfInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  const validateForm = () => {
    const newErrors: { cpf?: string; password?: string } = {};

    if (!cpf.trim()) {
      newErrors.cpf = 'Digite seu CPF';
    } else if (!AuthService.validateCPF(cpf)) {
      newErrors.cpf = 'CPF inválido';
    }

    if (!password.trim()) {
      newErrors.password = 'Digite sua senha';
    } else if (password.trim().length < 6) {
      newErrors.password = 'Senha incorreta';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const cleanedCpf = cpf.replace(/[^\d]/g, '');
      
      const result = await login(cleanedCpf, password);
      
      if (!result.success) {
        const backendError = (result.error || '').toLowerCase();

        if (backendError.includes('cpf não encontrado') || backendError.includes('cpf nao encontrado')) {
          setErrors({ cpf: 'CPF não encontrado', password: undefined });
          cpfInputRef.current?.focus();
        } else if (backendError.includes('senha incorreta')) {
          setErrors({ cpf: undefined, password: 'Senha incorreta' });
          passwordInputRef.current?.focus();
        } else {
          setErrors({ cpf: 'CPF ou senha incorretos', password: undefined });
          cpfInputRef.current?.focus();
        }
      }
    } catch (error) {
      setErrors({ cpf: 'Ocorreu um erro ao fazer login', password: '' });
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
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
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
            paddingHorizontal: 24,
            paddingVertical: 24,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <View style={{ marginBottom: 48 }}>
                <Image
                  source={require('@/assets/images/logo.png')}
                  style={{
                    width: 80,
                    height: 80,
                    alignSelf: 'center',
                    marginBottom: 12,
                  }}
                  resizeMode="contain"
                />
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
                  ref={cpfInputRef}
                  label="CPF"
                  value={cpf}
                  onChangeText={formatCPF}
                  placeholder="Digite seu CPF"
                  keyboardType="numeric"
                  maxLength={14}
                  leftIcon="person-outline"
                  error={errors.cpf}
                />

                <Input
                  ref={passwordInputRef}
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
                />
              </View>

              <Button
                title="Entrar"
                onPress={handleLogin}
                loading={loading}
                style={{ marginBottom: 12 }}
              />
            </View>

            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
              <Text style={{ fontWeight: '700' }}>Não possui uma conta ou esqueceu sua senha?</Text>{'\n'}
              Entre em contato com o administrador.
            </Text>
          </View>
        </ScrollView>
      </View>
    </>
  );
}
