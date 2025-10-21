import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { maskDateBR, validateDateBR, brToIsoDate, unmaskDigits } from '@/helpers/mask';

export default function AddMatchScreen() {
  const { user, players, addMatch } = useApp();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    date: format(new Date(), 'dd/MM/yyyy'),
    opponents: '',
    result: 'win' as 'win' | 'draw' | 'loss',
    goalsFor: '0',
    goalsAgainst: '0',
  });

  const [lineup, setLineup] = useState({
    starters: [] as string[],
    substitutes: [] as string[],
    goalScorers: [] as { playerId: string; goals: number }[],
    yellowCards: [] as string[],
    redCards: [] as string[],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.date.trim()) {
      newErrors.date = 'Data é obrigatória';
    } else if (!validateDateBR(formData.date)) {
      newErrors.date = 'Data deve estar no formato dd/mm/aaaa';
    }

    if (!formData.opponents.trim()) {
      newErrors.opponents = 'Nome do adversário é obrigatório';
    }

    if (!formData.goalsFor.trim() || isNaN(Number(formData.goalsFor)) || Number(formData.goalsFor) < 0) {
      newErrors.goalsFor = 'Campo obrigatório';
    } 

    if (!formData.goalsAgainst.trim() || isNaN(Number(formData.goalsAgainst)) || Number(formData.goalsAgainst) < 0) {
      newErrors.goalsAgainst = 'Campo obrigatório';
    }

    if (lineup.starters.length === 0) {
      newErrors.lineup = 'Selecione pelo menos um titular';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      await addMatch({
        date: brToIsoDate(formData.date),
        opponents: formData.opponents.trim(),
        result: formData.result,
        goalsFor: Number(formData.goalsFor),
        goalsAgainst: Number(formData.goalsAgainst),
        lineup,
      });

      setDialog({
        visible: true,
        title: 'Sucesso',
        message: 'Súmula registrada com sucesso!',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.back();
        },
      });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível registrar a súmula', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const togglePlayerInLineup = (playerId: string, type: 'starters' | 'substitutes') => {
    setLineup(prev => {
      const currentList = prev[type];
      const otherType = type === 'starters' ? 'substitutes' : 'starters';
      const otherList = prev[otherType];

      if (currentList.includes(playerId)) {
        return {
          ...prev,
          [type]: currentList.filter(id => id !== playerId),
        };
      } else {
        return {
          ...prev,
          [type]: [...currentList, playerId],
          [otherType]: otherList.filter(id => id !== playerId),
        };
      }
    });
  };

  const togglePlayerCard = (playerId: string, cardType: 'yellowCards' | 'redCards') => {
    setLineup(prev => {
      const currentList = prev[cardType];
      const otherType = cardType === 'yellowCards' ? 'redCards' : 'yellowCards';
      const otherList = prev[otherType];

      if (currentList.includes(playerId)) {
        return {
          ...prev,
          [cardType]: currentList.filter(id => id !== playerId),
        };
      } else {
        return {
          ...prev,
          [cardType]: [...currentList, playerId],
          [otherType]: otherList.filter(id => id !== playerId),
        };
      }
    });
  };

  const updateGoalScorer = (playerId: string, goals: number) => {
    setLineup(prev => {
      const existingIndex = prev.goalScorers.findIndex(gs => gs.playerId === playerId);
      
      if (goals === 0) {
        return {
          ...prev,
          goalScorers: prev.goalScorers.filter(gs => gs.playerId !== playerId),
        };
      }

      if (existingIndex >= 0) {
        const updated = [...prev.goalScorers];
        updated[existingIndex] = { playerId, goals };
        return {
          ...prev,
          goalScorers: updated,
        };
      } else {
        return {
          ...prev,
          goalScorers: [...prev.goalScorers, { playerId, goals }],
        };
      }
    });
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
            Registrar súmula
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
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Informações do jogo
            </Text>

            <Input
              label="Data *"
              value={formData.date}
              onChangeText={(text) => setFormData(prev => ({ ...prev, date: maskDateBR(text) }))}
              placeholder="dd/mm/aaaa"
              keyboardType="numeric"
              maxLength={10}
              leftIcon="calendar-outline"
              error={errors.date}
              success={!errors.date && formData.date.length === 10 && validateDateBR(formData.date)}
              onBlur={() => {
                if (!formData.date.trim()) {
                  setErrors(prev => ({ ...prev, date: 'Data é obrigatória' }));
                } else if (!validateDateBR(formData.date)) {
                  setErrors(prev => ({ ...prev, date: 'Data deve estar no formato dd/mm/aaaa' }));
                }
              }}
            />

            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8,
            }}>
              Placar final *
            </Text>

            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Input
                label="Time 1"
                labelStyle={{ fontSize: 12 }}
                value={formData.goalsFor}
                onChangeText={(text) => {
                  const onlyDigits = unmaskDigits(text);
                  setFormData(prev => ({ ...prev, goalsFor: onlyDigits }));
                  if (errors.goalsFor && onlyDigits.trim().length > 0) {
                    setErrors(prev => ({ ...prev, goalsFor: '' }));
                  }
                }}
                placeholder="0"
                keyboardType="numeric"
                containerStyle={{ flex: 1 }}
                error={errors.goalsFor}
                success={!errors.goalsFor && formData.goalsFor.trim().length > 0}
                onBlur={() => {
                  if (!formData.goalsFor.trim()) {
                    setErrors(prev => ({ ...prev, goalsFor: 'Campo obrigatório' }));
                  }
                }}
              />

              <Input
                label="Time 2"
                labelStyle={{ fontSize: 12 }}
                value={formData.goalsAgainst}
                onChangeText={(text) => {
                  const onlyDigits = unmaskDigits(text);
                  setFormData(prev => ({ ...prev, goalsAgainst: onlyDigits }));
                  if (errors.goalsAgainst && onlyDigits.trim().length > 0) {
                    setErrors(prev => ({ ...prev, goalsAgainst: '' }));
                  }
                }}
                placeholder="0"
                keyboardType="numeric"
                containerStyle={{ flex: 1 }}
                error={errors.goalsAgainst}
                success={!errors.goalsAgainst && formData.goalsAgainst.trim().length > 0}
                onBlur={() => {
                  if (!formData.goalsAgainst.trim()) {
                    setErrors(prev => ({ ...prev, goalsAgainst: 'Campo obrigatório' }));
                  }
                }}
              />
            </View>
          </Card>

          

          <Button
            title="Registrar súmula"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
