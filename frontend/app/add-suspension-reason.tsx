import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import Input from '@/components/ui/Input';

type SuspensionReason = 'permanente' | 'saida_sem_debitos' | 'saida_com_debitos' | 'machucado';

const reasonOptions: { value: SuspensionReason; label: string }[] = [
  { value: 'machucado', label: 'Machucado' },
  // "Outro" mantém compatibilidade com o enum atual da API.
  { value: 'saida_sem_debitos', label: 'Outro' },
];

export default function AddSuspensionReasonScreen() {
  const { category, playerId } = useLocalSearchParams<{ category: string; playerId: string }>();
  const { players, addSuspension } = useApp();
  const [selectedReason, setSelectedReason] = useState<SuspensionReason | null>(null);
  const [otherReasonText, setOtherReasonText] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  const player = players.find(p => p.id === playerId);

  const handleSave = async () => {
    if (!selectedReason) {
      setDialog({ visible: true, title: 'Erro', message: 'Selecione um motivo', variant: 'warning', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    if (selectedReason === 'saida_sem_debitos' && !otherReasonText.trim()) {
      setDialog({ visible: true, title: 'Erro', message: 'Descreva o motivo em "Outro"', variant: 'warning', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    setLoading(true);
    try {
      await addSuspension({
        playerId: playerId!,
        reason: selectedReason,
        reasonDetails: selectedReason === 'saida_sem_debitos' ? otherReasonText.trim() : undefined,
      });
      router.replace({
        pathname: '/suspensions',
        params: { success: 'Desligamento cadastrado com sucesso' },
      });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível cadastrar o desligamento', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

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
            Motivo do desligamento
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText="OK"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          <Card style={{ marginBottom: 16 }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
              marginBottom: 16,
            }}>
              <Ionicons name="person" size={24} color={Colors.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  {displayName(player)}
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                }}>
                  {player.position} • {player.jerseyNumber} • {category === 'novos' ? '+Novos' : 'Veteranos'}
                </Text>
              </View>
            </View>

            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 12,
            }}>
              Selecione o motivo
            </Text>

            {reasonOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => {
                  setSelectedReason(option.value);
                  if (option.value !== 'saida_sem_debitos') {
                    setOtherReasonText('');
                  }
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: selectedReason === option.value ? Colors.primary : Colors.border,
                  backgroundColor: selectedReason === option.value ? `${Colors.primary}15` : Colors.surface,
                  marginBottom: 8,
                }}
              >
                <View style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 2,
                  borderColor: selectedReason === option.value ? Colors.primary : Colors.border,
                  backgroundColor: selectedReason === option.value ? Colors.primary : Colors.surface,
                  marginRight: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {selectedReason === option.value && (
                    <Ionicons name="checkmark" size={14} color={Colors.background} />
                  )}
                </View>
                <Text style={{
                  fontSize: 16,
                  color: selectedReason === option.value ? Colors.primary : Colors.text,
                  fontWeight: selectedReason === option.value ? '600' : '400',
                }}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}

            {selectedReason === 'saida_sem_debitos' && (
              <Input
                label="Descreva o motivo *"
                placeholder="Digite o motivo do desligamento"
                value={otherReasonText}
                onChangeText={setOtherReasonText}
                leftIcon="create-outline"
              />
            )}
          </Card>

          <Button
            title="Concluir desligamento"
            onPress={handleSave}
            disabled={!selectedReason || loading}
            loading={loading}
          />
        </ScrollView>
      </View>
    </>
  );
}
