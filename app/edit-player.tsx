import React, { useState, useEffect, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { maskDateBR, brToIsoDate, isoToBrDate, validateDateBR, unmaskDigits } from '@/utils/mask';
import { Picker } from '@react-native-picker/picker';
import Dialog from '@/components/ui/Dialog';


export default function EditPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, players, updatePlayer } = useApp();
  const [loading, setLoading] = useState(false);
  
  const player = players.find(p => p.id === id);
  
  const [formData, setFormData] = useState({
    fullName: '',
    birthDate: '',
    category: '',
    jerseyNumber: '',
    position: '',
    phoneNumber: '',
    isAdmin: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [positionTouched, setPositionTouched] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [lockToast, setLockToast] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => { setSuccessMessage(null); onDone?.(); });
  };

  const showLockToast = () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setLockToast(true);
    toastTimer.current = setTimeout(() => setLockToast(false), 2400);
  };

  const checkJerseyNumberExists = (jerseyNum: number, category: string): boolean => {
    return players.some(
      (p) => p.id !== id && p.jerseyNumber === jerseyNum && p.category === category
    );
  };

  const applyPhoneMask = (digits: string): string => {
    const cleaned = digits.replace(/[^\d]/g, '');
    if (cleaned.length >= 11) {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
    } else if (cleaned.length >= 7) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (cleaned.length >= 3) {
      return cleaned.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    }
    return cleaned;
  };

  useEffect(() => {
    if (player) {
      setFormData({
        fullName: player.fullName,
        birthDate: isoToBrDate(player.birthDate),
        category: player.category || '',
        jerseyNumber: player.jerseyNumber?.toString() || '',
        position: player.position || '',
        phoneNumber: applyPhoneMask(player.phoneNumber || ''),
        isAdmin: player.isAdmin || false,
      });
    }
  }, [player]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Digite seu nome completo';
    }

    if (!formData.birthDate.trim()) {
      newErrors.birthDate = 'Digite a data de nascimento';
    } else {
      const val = formData.birthDate;
      if (!validateDateBR(val)) {
        newErrors.birthDate = 'Data deve estar no formato dd/mm/aaaa';
      }
    }

    if (!formData.category.trim()) {
      newErrors.category = 'Selecione a categoria';
    }

    if (!formData.jerseyNumber.trim()) {
      newErrors.jerseyNumber = 'Digite o número da camisa';
    } else {
      const jerseyNum = parseInt(formData.jerseyNumber);
      if (isNaN(jerseyNum) || jerseyNum < 1 || jerseyNum > 999) {
        newErrors.jerseyNumber = 'Número deve ser entre 1 e 999';
      } else if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
        newErrors.jerseyNumber = `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}`;
      }
    }

    if (!formData.position.trim()) {
      newErrors.position = 'Selecione a posição';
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
    if (!validateForm() || !player) return;

    setLoading(true);
    try {
      const birthIso = /^\d{4}-\d{2}-\d{2}$/.test(formData.birthDate)
        ? formData.birthDate
        : brToIsoDate(formData.birthDate);
      await updatePlayer(player.id, {
        fullName: formData.fullName.trim(),
        birthDate: birthIso,
        category: formData.category as 'novos' | 'veteranos',
        jerseyNumber: parseInt(formData.jerseyNumber),
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        isAdmin: formData.isAdmin,
      });

      router.replace({ pathname: '/player-details', params: { id, success: 'Dados do jogador atualizados com sucesso!' } });
    } catch (error: any) {
      const msg = error?.message === 'CPF_EXISTS'
        ? 'Já existe um jogador com este CPF'
        : 'Não foi possível atualizar os dados do jogador';
      setDialog({ visible: true, title: 'Erro', message: msg, variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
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
            Editar jogador
          </Text>
        </View>

        {/* Floating warning toast when trying to change category */}
        {lockToast && (
          <View
            style={{
              position: 'absolute',
              top: 60 + 12,
              left: 16,
              right: 16,
              backgroundColor: Colors.warning,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: Colors.warning,
              paddingVertical: 14,
              paddingHorizontal: 16,
              zIndex: 50,
              shadowColor: '#000',
              shadowOpacity: 0.2,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 3,
            }}
          >
            <Text style={{ color: Colors.background, fontWeight: '700', marginBottom: 4 }}>Aviso</Text>
            <Text style={{ color: Colors.background }}>
              {player?.id === user?.id 
                ? 'Você não pode alterar seu próprio tipo de usuário.'
                : 'Não é possível definir uma nova categoria.'}
            </Text>
          </View>
        )}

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
                  setErrors(prev => ({ ...prev, fullName: 'Digite seu nome completo' }));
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
                setErrors(prev => ({ ...prev, birthDate: 'Digite a data de nascimento' }));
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
                onPress={showLockToast}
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
                onPress={showLockToast}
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
                setErrors(prev => ({ ...prev, jerseyNumber: 'Digite o número da camisa' }));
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
                    setErrors(prev => ({ ...prev, position: 'Selecione a posição' }));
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
                onPress={() => {
                  if (player.id === user?.id) {
                    showLockToast();
                  } else {
                    setFormData(prev => ({ ...prev, isAdmin: false }));
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: !formData.isAdmin ? Colors.primary : Colors.border,
                  backgroundColor: !formData.isAdmin ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                  opacity: player.id === user?.id ? 0.6 : 1,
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
                onPress={() => {
                  if (player.id === user?.id) {
                    showLockToast();
                  } else {
                    setFormData(prev => ({ ...prev, isAdmin: true }));
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.isAdmin ? Colors.warning : Colors.border,
                  backgroundColor: formData.isAdmin ? `${Colors.warning}15` : Colors.surface,
                  alignItems: 'center',
                  opacity: player.id === user?.id ? 0.6 : 1,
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
            {player.id === user?.id && (
              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 4, marginLeft: 4 }}>
                Você não pode alterar seu próprio tipo de usuário
              </Text>
            )}
          </View>

          <Button
            title="Editar jogador"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 24 }}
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
