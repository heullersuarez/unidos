import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function AddPlayerScreen() {
  const { user, addPlayer } = useApp();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    cpf: '',
    fullName: '',
    birthDate: '',
    position: '',
    phoneNumber: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.cpf.trim()) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (!AuthService.validateCPF(formData.cpf)) {
      newErrors.cpf = 'CPF inválido';
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Nome completo é obrigatório';
    }

    if (!formData.birthDate.trim()) {
      newErrors.birthDate = 'Data de nascimento é obrigatória';
    } else {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(formData.birthDate)) {
        newErrors.birthDate = 'Data deve estar no formato AAAA-MM-DD';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      await addPlayer({
        cpf: formData.cpf.replace(/[^\d]/g, ''),
        fullName: formData.fullName.trim(),
        birthDate: formData.birthDate,
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        password: '123456',
        isAdmin: false,
      });

      Alert.alert(
        'Sucesso',
        'Jogador cadastrado com sucesso!\n\nCredenciais:\nLogin: ' + formData.cpf + '\nSenha: 123456',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível cadastrar o jogador');
    } finally {
      setLoading(false);
    }
  };

  const formatCPF = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    const formatted = AuthService.formatCPF(cleaned);
    setFormData(prev => ({ ...prev, cpf: formatted }));
    
    if (errors.cpf && AuthService.validateCPF(cleaned)) {
      setErrors(prev => ({ ...prev, cpf: '' }));
    }
  };

  const formatPhone = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    let formatted = cleaned;
    
    if (cleaned.length >= 11) {
      formatted = cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length >= 7) {
      formatted = cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (cleaned.length >= 3) {
      formatted = cleaned.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    }
    
    setFormData(prev => ({ ...prev, phoneNumber: formatted }));
  };

  if (!user?.isAdmin) {
    return (
      <>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          <View style={{
            paddingTop: 60,
            paddingHorizontal: 16,
            paddingBottom: 16,
            backgroundColor: Colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              Acesso Negado
            </Text>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Cadastrar Jogador
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={{
            fontSize: 16,
            color: Colors.textSecondary,
            marginBottom: 24,
            textAlign: 'center',
          }}>
            Preencha os dados do novo jogador
          </Text>

          <Input
            label="CPF *"
            value={formData.cpf}
            onChangeText={formatCPF}
            placeholder="000.000.000-00"
            keyboardType="numeric"
            maxLength={14}
            leftIcon="card-outline"
            error={errors.cpf}
            success={!errors.cpf && formData.cpf.length > 0 && AuthService.validateCPF(formData.cpf.replace(/[^\d]/g, ''))}
          />

          <Input
            label="Nome Completo *"
            value={formData.fullName}
            onChangeText={(text) => {
              setFormData(prev => ({ ...prev, fullName: text }));
              if (errors.fullName && text.trim()) {
                setErrors(prev => ({ ...prev, fullName: '' }));
              }
            }}
            placeholder="Digite o nome completo"
            leftIcon="person-outline"
            error={errors.fullName}
            success={!errors.fullName && formData.fullName.trim().length > 0}
          />

          <Input
            label="Data de Nascimento *"
            value={formData.birthDate}
            onChangeText={(text) => {
              setFormData(prev => ({ ...prev, birthDate: text }));
              if (errors.birthDate && text.trim()) {
                setErrors(prev => ({ ...prev, birthDate: '' }));
              }
            }}
            placeholder="AAAA-MM-DD"
            keyboardType="numeric"
            leftIcon="calendar-outline"
            error={errors.birthDate}
            success={!errors.birthDate && formData.birthDate.length > 0}
          />

          <Input
            label="Posição"
            value={formData.position}
            onChangeText={(text) => setFormData(prev => ({ ...prev, position: text }))}
            placeholder="Ex: Atacante, Meio-campo, Defensor, Goleiro"
            leftIcon="football-outline"
            success={formData.position.trim().length > 0}
          />

          <Input
            label="Número de Contato"
            value={formData.phoneNumber}
            onChangeText={formatPhone}
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            maxLength={15}
            leftIcon="call-outline"
            success={formData.phoneNumber.trim().length > 0}
          />

          <View style={{
            backgroundColor: Colors.surface,
            padding: 16,
            borderRadius: 12,
            marginVertical: 16,
          }}>
            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
              O jogador receberá as seguintes credenciais:{'\n'}
              Login: CPF{'\n'}
              Senha inicial: 123456{'\n'}
              (Deve ser alterada no primeiro acesso)
            </Text>
          </View>

          <Button
            title="Cadastrar Jogador"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
