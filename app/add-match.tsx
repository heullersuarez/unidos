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

export default function AddMatchScreen() {
  const { user, players, addMatch } = useApp();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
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
    }

    if (!formData.opponents.trim()) {
      newErrors.opponents = 'Nome do adversário é obrigatório';
    }

    if (isNaN(Number(formData.goalsFor)) || Number(formData.goalsFor) < 0) {
      newErrors.goalsFor = 'Gols a favor deve ser um número válido';
    }

    if (isNaN(Number(formData.goalsAgainst)) || Number(formData.goalsAgainst) < 0) {
      newErrors.goalsAgainst = 'Gols contra deve ser um número válido';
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
        date: formData.date,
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
            Registrar Súmula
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
              Informações do Jogo
            </Text>

            <Input
              label="Data do Jogo"
              value={formData.date}
              onChangeText={(text) => setFormData(prev => ({ ...prev, date: text }))}
              placeholder="AAAA-MM-DD"
              keyboardType="numeric"
              leftIcon="calendar-outline"
              error={errors.date}
            />

            <Input
              label="Adversário"
              value={formData.opponents}
              onChangeText={(text) => setFormData(prev => ({ ...prev, opponents: text }))}
              placeholder="Nome do time adversário"
              leftIcon="shield-outline"
              error={errors.opponents}
            />

            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8,
            }}>
              Resultado
            </Text>

            <View style={{ flexDirection: 'row', marginBottom: 16 }}>
              {(['win', 'draw', 'loss'] as const).map((result) => (
                <TouchableOpacity
                  key={result}
                  onPress={() => setFormData(prev => ({ ...prev, result }))}
                  style={{
                    flex: 1,
                    backgroundColor: formData.result === result ? Colors.primary : Colors.surface,
                    paddingVertical: 12,
                    borderRadius: 8,
                    marginHorizontal: 4,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    color: formData.result === result ? Colors.background : Colors.text,
                    fontWeight: '600',
                  }}>
                    {result === 'win' ? 'Vitória' : result === 'draw' ? 'Empate' : 'Derrota'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Input
                label="Gols a Favor"
                value={formData.goalsFor}
                onChangeText={(text) => setFormData(prev => ({ ...prev, goalsFor: text }))}
                placeholder="0"
                keyboardType="numeric"
                containerStyle={{ flex: 1 }}
                error={errors.goalsFor}
              />

              <Input
                label="Gols Contra"
                value={formData.goalsAgainst}
                onChangeText={(text) => setFormData(prev => ({ ...prev, goalsAgainst: text }))}
                placeholder="0"
                keyboardType="numeric"
                containerStyle={{ flex: 1 }}
                error={errors.goalsAgainst}
              />
            </View>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Escalação
            </Text>

            {errors.lineup && (
              <Text style={{
                fontSize: 12,
                color: Colors.error,
                marginBottom: 8,
              }}>
                {errors.lineup}
              </Text>
            )}

            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              marginBottom: 12,
            }}>
              Titulares ({lineup.starters.length}) | Reservas ({lineup.substitutes.length})
            </Text>

            {players.map((player) => {
              const isStarter = lineup.starters.includes(player.id);
              const isSubstitute = lineup.substitutes.includes(player.id);
              const hasYellowCard = lineup.yellowCards.includes(player.id);
              const hasRedCard = lineup.redCards.includes(player.id);
              const goalScorer = lineup.goalScorers.find(gs => gs.playerId === player.id);

              return (
                <View
                  key={player.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: Colors.border,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '500',
                      color: Colors.text,
                    }}>
                      {player.fullName}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textSecondary,
                    }}>
                      {player.position || 'Sem posição'}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <TouchableOpacity
                      onPress={() => togglePlayerInLineup(player.id, 'starters')}
                      style={{
                        backgroundColor: isStarter ? Colors.success : Colors.surface,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 4,
                      }}
                    >
                      <Text style={{
                        fontSize: 10,
                        fontWeight: '600',
                        color: isStarter ? Colors.background : Colors.textSecondary,
                      }}>
                        T
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => togglePlayerInLineup(player.id, 'substitutes')}
                      style={{
                        backgroundColor: isSubstitute ? Colors.info : Colors.surface,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 4,
                      }}
                    >
                      <Text style={{
                        fontSize: 10,
                        fontWeight: '600',
                        color: isSubstitute ? Colors.background : Colors.textSecondary,
                      }}>
                        R
                      </Text>
                    </TouchableOpacity>

                    {(isStarter || isSubstitute) && (
                      <>
                        <TouchableOpacity
                          onPress={() => togglePlayerCard(player.id, 'yellowCards')}
                          style={{
                            backgroundColor: hasYellowCard ? Colors.warning : Colors.surface,
                            paddingHorizontal: 6,
                            paddingVertical: 4,
                            borderRadius: 4,
                          }}
                        >
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '600',
                            color: hasYellowCard ? Colors.background : Colors.textSecondary,
                          }}>
                            A
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => togglePlayerCard(player.id, 'redCards')}
                          style={{
                            backgroundColor: hasRedCard ? Colors.error : Colors.surface,
                            paddingHorizontal: 6,
                            paddingVertical: 4,
                            borderRadius: 4,
                          }}
                        >
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '600',
                            color: hasRedCard ? Colors.background : Colors.textSecondary,
                          }}>
                            V
                          </Text>
                        </TouchableOpacity>

                        <View style={{ width: 40 }}>
                          <Input
                            value={goalScorer?.goals.toString() || '0'}
                            onChangeText={(text) => updateGoalScorer(player.id, Number(text) || 0)}
                            placeholder="0"
                            keyboardType="numeric"
                            style={{ fontSize: 12, textAlign: 'center' }}
                            containerStyle={{ marginBottom: 0 }}
                          />
                        </View>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </Card>

          <Button
            title="Registrar Súmula"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
