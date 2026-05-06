import React, { useState, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import type { CreatePlayerInput } from '@/types';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { maskDateBR, brToIsoDate, validateDateBR, unmaskDigits } from '@/utils/mask';
import { Picker } from '@react-native-picker/picker';
import Dialog from '@/components/ui/Dialog';


export default function AddPlayerScreen() {
  const { user, addPlayer, players } = useApp();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    cpf: '',
    fullName: '',
    nickname: '',
    birthDate: '',
    category: '',
    jerseyNumber: '',
    position: '',
    phoneNumber: '',
    isAdmin: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1600),
      Animated.timing(successOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => { setSuccessMessage(null); onDone?.(); });
  };

  const checkJerseyNumberExists = (jerseyNum: number, category: string): boolean => {
    return players.some(
      (player) => player.jerseyNumber === jerseyNum && player.category === category
    );
  };

  const checkCpfExists = (cpf: string): boolean => {
    const digits = cpf.replace(/[^\d]/g, '');
    if (!digits) return false;
    return players.some((p) => p.cpf === digits);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.cpf.trim()) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (!AuthService.validateCPF(formData.cpf)) {
      newErrors.cpf = 'CPF inválido';
    } else if (checkCpfExists(formData.cpf)) {
      newErrors.cpf = 'Já existe um jogador com este CPF';
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Nome completo é obrigatório';
    }
    // apelido opcional: limite de 30 caracteres
    if (formData.nickname && formData.nickname.trim().length > 30) {
      newErrors.nickname = 'Apelido muito longo (máx. 30 caracteres)';
    }

    if (!formData.birthDate.trim()) {
      newErrors.birthDate = 'Data de nascimento é obrigatória';
    } else {
      const val = formData.birthDate;
      if (!validateDateBR(val)) {
        newErrors.birthDate = 'Data deve estar no formato dd/mm/aaaa';
      }
    }

    if (!formData.category.trim()) {
      newErrors.category = 'Categoria é obrigatória';
    }

    if (!formData.jerseyNumber.trim()) {
      newErrors.jerseyNumber = 'Número da camisa é obrigatório';
    } else {
      const jerseyNum = parseInt(formData.jerseyNumber);
      if (isNaN(jerseyNum) || jerseyNum < 1 || jerseyNum > 999) {
        newErrors.jerseyNumber = 'Número deve ser entre 1 e 999';
      } else if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
        newErrors.jerseyNumber = `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}`;
      }
    }

    if (!formData.position.trim()) {
      newErrors.position = 'Posição é obrigatória';
    }

    const phoneDigits = unmaskDigits(formData.phoneNumber);
    if (!phoneDigits) {
      newErrors.phoneNumber = 'Digite o número de contato';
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

      const playerPayload: CreatePlayerInput = {
        cpf: formData.cpf.replace(/[^\d]/g, ''),
        fullName: formData.fullName.trim(),
        nickname: formData.nickname.trim() || undefined,
        birthDate: birthIso,
        category: formData.category as 'novos' | 'veteranos',
        jerseyNumber: parseInt(formData.jerseyNumber),
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        password: '123456',
        isAdmin: formData.isAdmin,
      };

      await addPlayer(playerPayload);

      router.replace({ pathname: '/players', params: { success: 'Jogador cadastrado com sucesso!' } });
    } catch (error: any) {
      const msg = error?.message === 'CPF_EXISTS'
        ? 'Já existe um jogador com este CPF'
        : 'Não foi possível cadastrar o jogador';
      if (error?.message === 'CPF_EXISTS') {
        setErrors(prev => ({ ...prev, cpf: 'Já existe um jogador com este CPF' }));
      }
      setDialog({ visible: true, title: 'Erro', message: msg, variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const formatCPF = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    const formatted = AuthService.formatCPF(cleaned);
    setFormData(prev => ({ ...prev, cpf: formatted }));
    
    // validação em tempo real de CPF válido e não duplicado
    if (cleaned.length === 11) {
      if (!AuthService.validateCPF(cleaned)) {
        setErrors(prev => ({ ...prev, cpf: 'CPF inválido' }));
      } else if (checkCpfExists(cleaned)) {
        setErrors(prev => ({ ...prev, cpf: 'Já existe um jogador com este CPF' }));
      } else if (errors.cpf) {
        setErrors(prev => ({ ...prev, cpf: '' }));
      }
    } else if (errors.cpf) {
      // não limpar se ainda não atingiu tamanho
      // mantém mensagem atual até blur/submit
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
            placeholder="Digite o CPF"
            keyboardType="numeric"
            maxLength={14}
            leftIcon="card-outline"
            error={errors.cpf}
            onBlur={() => {
              if (!formData.cpf.trim()) {
                setErrors(prev => ({ ...prev, cpf: 'CPF é obrigatório' }));
              } else if (!AuthService.validateCPF(formData.cpf.replace(/[^\d]/g, ''))) {
                setErrors(prev => ({ ...prev, cpf: 'CPF inválido' }));
              } else if (checkCpfExists(formData.cpf)) {
                setErrors(prev => ({ ...prev, cpf: 'Já existe um jogador com este CPF' }));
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
            onBlur={() => {
              if (!formData.fullName.trim()) {
                setErrors(prev => ({ ...prev, fullName: 'Nome completo é obrigatório' }));
              }
            }}
          />
          <Input
            label="Apelido"
            value={formData.nickname}
            onChangeText={(text) => {
              setFormData(prev => ({ ...prev, nickname: text }));
              if (errors.nickname && text.trim().length <= 30) {
                setErrors(prev => ({ ...prev, nickname: '' }));
              }
            }}
            placeholder="Digite o apelido (opcional)"
            leftIcon="reader-outline"
            error={errors.nickname}
            onBlur={() => {
              if (formData.nickname && formData.nickname.trim().length > 30) {
                setErrors(prev => ({ ...prev, nickname: 'Apelido muito longo (máx. 30 caracteres)' }));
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
              Categoria *
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setFormData(prev => ({ ...prev, category: 'novos' }));
                  if (errors.category) {
                    setErrors(prev => ({ ...prev, category: '' }));
                  }
                  if (formData.jerseyNumber) {
                    const jerseyNum = parseInt(formData.jerseyNumber);
                    if (jerseyNum >= 1 && jerseyNum <= 999 && checkJerseyNumberExists(jerseyNum, 'novos')) {
                      setErrors(prev => ({ ...prev, jerseyNumber: `Número ${jerseyNum} já está em uso na categoria +Novos` }));
                    } else {
                      setErrors(prev => ({ ...prev, jerseyNumber: '' }));
                    }
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.category === 'novos' ? Colors.primary : Colors.border,
                  backgroundColor: formData.category === 'novos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.category === 'novos' ? Colors.primary : Colors.text,
                }}>
                  +Novos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setFormData(prev => ({ ...prev, category: 'veteranos' }));
                  if (errors.category) {
                    setErrors(prev => ({ ...prev, category: '' }));
                  }
                  if (formData.jerseyNumber) {
                    const jerseyNum = parseInt(formData.jerseyNumber);
                    if (jerseyNum >= 1 && jerseyNum <= 999 && checkJerseyNumberExists(jerseyNum, 'veteranos')) {
                      setErrors(prev => ({ ...prev, jerseyNumber: `Número ${jerseyNum} já está em uso na categoria Veteranos` }));
                    } else {
                      setErrors(prev => ({ ...prev, jerseyNumber: '' }));
                    }
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.category === 'veteranos' ? Colors.primary : Colors.border,
                  backgroundColor: formData.category === 'veteranos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.category === 'veteranos' ? Colors.primary : Colors.text,
                }}>
                  Veteranos
                </Text>
              </TouchableOpacity>
            </View>
            {errors.category ? (
              <Text style={{ fontSize: 12, color: Colors.error, marginTop: 4, marginLeft: 4 }}>
                {errors.category}
              </Text>
            ) : null}
          </View>

          <Input
            label="Número da camisa *"
            value={formData.jerseyNumber}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^\d]/g, '');
              if (cleaned === '' || (parseInt(cleaned) >= 1 && parseInt(cleaned) <= 999)) {
                setFormData(prev => ({ ...prev, jerseyNumber: cleaned }));
                
                // Validação em tempo real
                if (cleaned) {
                  const jerseyNum = parseInt(cleaned);
                  if (jerseyNum >= 1 && jerseyNum <= 999) {
                    if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
                      setErrors(prev => ({ 
                        ...prev, 
                        jerseyNumber: `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}` 
                      }));
                    } else {
                      setErrors(prev => ({ ...prev, jerseyNumber: '' }));
                    }
                  }
                }
              }
            }}
            placeholder="1 a 999"
            keyboardType="numeric"
            maxLength={3}
            leftIcon="shirt-outline"
            error={errors.jerseyNumber}
            onBlur={() => {
              if (!formData.jerseyNumber.trim()) {
                setErrors(prev => ({ ...prev, jerseyNumber: 'Número da camisa é obrigatório' }));
              } else {
                const jerseyNum = parseInt(formData.jerseyNumber);
                if (isNaN(jerseyNum) || jerseyNum < 1 || jerseyNum > 999) {
                  setErrors(prev => ({ ...prev, jerseyNumber: 'Número deve ser entre 1 e 999' }));
                } else if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
                  setErrors(prev => ({ 
                    ...prev, 
                    jerseyNumber: `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}` 
                  }));
                }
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
              borderColor: errors.position ? Colors.error : Colors.border,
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
                <Picker.Item label="Selecione uma posição" value="" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Goleiro" value="Goleiro" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Zagueiro" value="Zagueiro" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Lateral esquerdo" value="Lateral esquerdo" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Lateral direito" value="Lateral direito" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Volante" value="Volante" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Meio-campo" value="Meio-campo" color={Platform.OS === 'android' ? '#000' : undefined} />
                <Picker.Item label="Atacante" value="Atacante" color={Platform.OS === 'android' ? '#000' : undefined} />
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
            placeholder="Digite o número de contato"
            keyboardType="phone-pad"
            maxLength={15}
            leftIcon="call-outline"
            error={errors.phoneNumber}
            onBlur={() => {
              const phoneDigits = unmaskDigits(formData.phoneNumber);
              if (!phoneDigits) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Digite o número de contato' }));
              } else if (phoneDigits.length !== 11) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Informe um número de celular válido (11 dígitos)' }));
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
              Tipo de usuário
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={() => setFormData(prev => ({ ...prev, isAdmin: false }))}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: !formData.isAdmin ? Colors.primary : Colors.border,
                  backgroundColor: !formData.isAdmin ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: !formData.isAdmin ? Colors.primary : Colors.text,
                }}>
                  Jogador
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setFormData(prev => ({ ...prev, isAdmin: true }))}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.isAdmin ? Colors.warning : Colors.border,
                  backgroundColor: formData.isAdmin ? `${Colors.warning}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.isAdmin ? Colors.warning : Colors.text,
                }}>
                  Administrador
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Button
            title="Cadastrar jogador"
            onPress={handleSubmit}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Toast */}
      {successMessage && (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 32,
            left: 16,
            right: 16,
            backgroundColor: '#22c55e',
            borderRadius: 12,
            paddingVertical: 14,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: successOpacity,
          }}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{successMessage}</Text>
        </Animated.View>
      )}
    </>
  );
}
