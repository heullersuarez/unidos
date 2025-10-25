import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { maskDateBR, brToIsoDate, validateDateBR, unmaskDigits } from '@/utils/mask';
import { Picker } from '@react-native-picker/picker';
import Dialog from '@/components/ui/Dialog';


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
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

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
      const val = formData.birthDate;
      if (!validateDateBR(val)) {
        newErrors.birthDate = 'Data deve estar no formato dd/mm/aaaa';
      }
    }

    if (!formData.position.trim()) {
      newErrors.position = 'Posição é obrigatória';
    }

    const phoneDigits = unmaskDigits(formData.phoneNumber);
    if (!phoneDigits) {
      newErrors.phoneNumber = 'Número de contato é obrigatório';
    } else if (phoneDigits.length !== 11) {
      newErrors.phoneNumber = 'Informe um número de celular válido (11 dígitos)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Normalize birthDate to ISO before saving
      const birthIso = /^\d{4}-\d{2}-\d{2}$/.test(formData.birthDate)
        ? formData.birthDate
        : brToIsoDate(formData.birthDate);

      await addPlayer({
        cpf: formData.cpf.replace(/[^\d]/g, ''),
        fullName: formData.fullName.trim(),
        birthDate: birthIso,
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        password: '123456',
        isAdmin: false,
      });

      setDialog({
        visible: true,
        title: 'Sucesso',
        message: 'Jogador cadastrado com sucesso!\n\nCredenciais:\nLogin: ' + formData.cpf + '\nSenha: 123456',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.back();
        },
      });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível cadastrar o jogador', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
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
    if (errors.phoneNumber && unmaskDigits(formatted).length === 11) {
      setErrors(prev => ({ ...prev, phoneNumber: '' }));
    }
  };

  // Track picker touch to show error if left empty after interaction
  const [positionTouched, setPositionTouched] = useState(false);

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
            Cadastrar jogador
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText={dialog.single ? 'OK' : 'Confirmar'}
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />
          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            marginBottom: 24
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
            onBlur={() => {
              if (!formData.cpf.trim()) {
                setErrors(prev => ({ ...prev, cpf: 'CPF é obrigatório' }));
              } else if (!AuthService.validateCPF(formData.cpf.replace(/[^\d]/g, ''))) {
                setErrors(prev => ({ ...prev, cpf: 'CPF inválido' }));
              }
            }}
          />

          <Input
            label="Nome completo *"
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
            onBlur={() => {
              if (!formData.fullName.trim()) {
                setErrors(prev => ({ ...prev, fullName: 'Nome completo é obrigatório' }));
              }
            }}
          />

          <Input
            label="Data de nascimento *"
            value={formData.birthDate}
            onChangeText={(text) => {
              const masked = maskDateBR(text);
              setFormData(prev => ({ ...prev, birthDate: masked }));
              if (errors.birthDate && masked.length === 10 && validateDateBR(masked)) {
                setErrors(prev => ({ ...prev, birthDate: '' }));
              }
            }}
            placeholder="dd/mm/aaaa"
            keyboardType="numeric"
            maxLength={10}
            leftIcon="calendar-outline"
            error={errors.birthDate}
            success={!errors.birthDate && formData.birthDate.length === 10 && validateDateBR(formData.birthDate)}
            onBlur={() => {
              if (!formData.birthDate.trim()) {
                setErrors(prev => ({ ...prev, birthDate: 'Data de nascimento é obrigatória' }));
              } else if (!validateDateBR(formData.birthDate)) {
                setErrors(prev => ({ ...prev, birthDate: 'Data deve estar no formato dd/mm/aaaa' }));
              }
            }}
          />

          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8,
            }}>
              Posição *
            </Text>
            <View style={{
              backgroundColor: Colors.surface,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: errors.position ? Colors.error : (formData.position ? Colors.success : Colors.border),
              overflow: 'hidden',
            }}>
              <Picker
                selectedValue={formData.position}
                onValueChange={(itemValue: string) => {
                  setFormData(prev => ({ ...prev, position: String(itemValue) }));
                  if (errors.position && String(itemValue).trim()) {
                    setErrors(prev => ({ ...prev, position: '' }));
                  }
                }}
                dropdownIconColor={Colors.text}
                style={{ color: Colors.text }}
                onBlur={() => {
                  setPositionTouched(true);
                  if (!formData.position.trim()) {
                    setErrors(prev => ({ ...prev, position: 'Posição é obrigatória' }));
                  }
                }}
              >
                <Picker.Item label="Selecione uma posição" value="" color={Colors.textSecondary} />
                <Picker.Item label="Goleiro" value="Goleiro" />
                <Picker.Item label="Zagueiro" value="Zagueiro" />
                <Picker.Item label="Lateral esquerdo" value="Lateral esquerdo" />
                <Picker.Item label="Lateral direito" value="Lateral direito" />
                <Picker.Item label="Volante" value="Volante" />
                <Picker.Item label="Meio-campo" value="Meio-campo" />
                <Picker.Item label="Atacante" value="Atacante" />
              </Picker>
            </View>
            {errors.position ? (
              <Text style={{ fontSize: 12, color: Colors.error, marginTop: 4, marginLeft: 4 }}>
                {errors.position}
              </Text>
            ) : null}
          </View>

          <Input
            label="Número de contato *"
            value={formData.phoneNumber}
            onChangeText={formatPhone}
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            maxLength={15}
            leftIcon="call-outline"
            error={errors.phoneNumber}
            success={!errors.phoneNumber && unmaskDigits(formData.phoneNumber).length === 11}
            onBlur={() => {
              const phoneDigits = unmaskDigits(formData.phoneNumber);
              if (!phoneDigits) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Número de contato é obrigatório' }));
              } else if (phoneDigits.length !== 11) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Informe um número de celular válido (11 dígitos)' }));
              }
            }}
          />

          <View style={{
            backgroundColor: Colors.surface,
            paddingHorizontal: 16,
            borderRadius: 12,
            marginTop: 16,
          }}>
            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
            </Text>
          </View>

          <Button
            title="Cadastrar jogador"
            onPress={handleSubmit}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
