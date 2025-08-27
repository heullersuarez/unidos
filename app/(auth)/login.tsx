import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { AuthService } from '@/utils/auth';
import { useApp } from '@/contexts/AppContext';
import { DevTools } from '@/utils/devTools';

export default function LoginScreen() {
  const { forceReinitializeData, login } = useApp();
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ cpf?: string; password?: string }>({});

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
    console.log('🔐 Iniciando processo de login...');
    console.log('📝 CPF digitado:', cpf);
    console.log('🔑 Senha digitada:', password ? '***' : 'vazia');
    
    if (!validateForm()) {
      console.log('❌ Validação do formulário falhou');
      return;
    }

    setLoading(true);
    try {
      const cleanedCpf = cpf.replace(/[^\d]/g, '');
      console.log('🧹 CPF limpo:', cleanedCpf);
      
      // Usar o login do contexto da aplicação
      const success = await login(cleanedCpf, password);
      console.log('👤 Resultado do login:', success ? 'SUCESSO' : 'FALHA');
      
      if (success) {
        console.log('✅ Login bem-sucedido! O AuthWrapper deve redirecionar automaticamente.');
        // Não precisamos redirecionar manualmente, o AuthWrapper cuida disso
      } else {
        console.log('❌ Login falhou - CPF ou senha incorretos');
        Alert.alert('Erro', 'CPF ou senha incorretos');
      }
    } catch (error) {
      console.error('💥 Erro durante login:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao fazer login');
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

  const handleForceReinitialize = async () => {
    try {
      await DevTools.resetAllData();
      Alert.alert('Sucesso', 'Dados resetados e reinicializados com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Erro ao resetar dados');
    }
  };

  const handleShowStatus = async () => {
    try {
      await DevTools.showStorageStatus();
      Alert.alert('Status', 'Verifique o console para ver o status do storage');
    } catch (error) {
      Alert.alert('Erro', 'Erro ao mostrar status');
    }
  };

  const testCpfValidation = () => {
    const testCpf = '11120699681';
    const isValid = AuthService.validateCPF(testCpf);
    console.log('🧪 Teste de validação CPF:', testCpf);
    console.log('✅ CPF válido:', isValid);
    Alert.alert('Teste CPF', `CPF ${testCpf} é ${isValid ? 'válido' : 'inválido'}`);
  };

  const testLogin = async () => {
    try {
      await DevTools.testLogin();
      Alert.alert('Teste Login', 'Verifique o console para ver o resultado do teste');
    } catch (error) {
      Alert.alert('Erro', 'Erro ao testar login');
    }
  };

  return (
    <>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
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
          </View>

          <Button
            title="Entrar"
            onPress={handleLogin}
            loading={loading}
            style={{ marginBottom: 24 }}
          />

          {/* Botões temporários para desenvolvimento - REMOVER EM PRODUÇÃO */}
          <Button
            title="🔄 Reset Completo (DEV)"
            onPress={handleForceReinitialize}
            style={{ 
              marginBottom: 12,
              backgroundColor: Colors.warning || '#FF9500',
            }}
          />
          
          <Button
            title="📊 Status Storage (DEV)"
            onPress={handleShowStatus}
            style={{ 
              marginBottom: 12,
              backgroundColor: Colors.info || '#007AFF',
            }}
          />
          
          <Button
            title="🧪 Teste CPF (DEV)"
            onPress={testCpfValidation}
            style={{ 
              marginBottom: 12,
              backgroundColor: Colors.error || '#FF4444',
            }}
          />
          
          <Button
            title="🔐 Teste Login (DEV)"
            onPress={testLogin}
            style={{ 
              marginBottom: 16,
              backgroundColor: Colors.success || '#00C851',
            }}
          />

          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            textAlign: 'center',
            lineHeight: 20,
          }}>
            Novo jogador? Entre em contato com o administrador para criar sua conta.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
