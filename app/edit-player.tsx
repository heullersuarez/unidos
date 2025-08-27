import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function EditPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, players, updatePlayer } = useApp();
  const [loading, setLoading] = useState(false);
  
  const player = players.find(p => p.id === id);
  
  const [formData, setFormData] = useState({
    fullName: '',
    birthDate: '',
    position: '',
    phoneNumber: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (player) {
      setFormData({
        fullName: player.fullName,
        birthDate: player.birthDate,
        position: player.position || '',
        phoneNumber: player.phoneNumber || '',
      });
    }
  }, [player]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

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
    if (!validateForm() || !player) return;

    setLoading(true);
    try {
      await updatePlayer(player.id, {
        fullName: formData.fullName.trim(),
        birthDate: formData.birthDate,
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
      });

      Alert.alert(
        'Sucesso',
        'Dados do jogador atualizados com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar os dados do jogador');
    } finally {
      setLoading(false);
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

  if (!player) {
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
              Jogador não encontrado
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
            Editar Jogador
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
            marginBottom: 8,
            textAlign: 'center',
          }}>
            Editando: {player.fullName}
          </Text>

          <Text style={{
            fontSize: 14,
            color: Colors.textMuted,
            marginBottom: 24,
            textAlign: 'center',
          }}>
            CPF: {player.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')} (não pode ser alterado)
          </Text>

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

          <Button
            title="Salvar Alterações"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 24 }}
          />

          <Button
            title="Cancelar"
            onPress={() => router.back()}
            variant="outline"
            style={{ marginTop: 12 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
