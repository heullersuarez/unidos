import React, { useState, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { maskDateBR, validateDateBR, brToIsoDate, unmaskDigits, isoToBrDate } from '@/helpers/mask';

// Ordem das posições conforme o select
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const sortPlayersByPosition = (players: any[]) => {
  return [...players].sort((a, b) => {
    const aIndex = POSITION_ORDER.indexOf(a.position || '');
    const bIndex = POSITION_ORDER.indexOf(b.position || '');
    
    if (aIndex === -1 && bIndex === -1) return 0;
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    
    return aIndex - bIndex;
  });
};

export default function EditMatchScreen() {
  const { id } = useLocalSearchParams();
  const { matches, players, updateMatch } = useApp();
  const [loading, setLoading] = useState(false);
  
  const match = matches.find(m => m.id === id);

  const [formData, setFormData] = useState({
    date: match ? isoToBrDate(match.date) : format(new Date(), 'dd/MM/yyyy'),
    goalsFor: match?.goalsFor.toString() || '',
    goalsAgainst: match?.goalsAgainst.toString() || '',
  });

  const [lineup, setLineup] = useState({
    starters: match?.lineup.starters || [],
    substitutes: match?.lineup.substitutes || [],
    goalScorers: match?.lineup.goalScorers || [],
    yellowCards: match?.lineup.yellowCards || [],
    redCards: match?.lineup.redCards || [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; content?: React.ReactNode; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; onCancel?: () => void; single?: boolean; confirmText?: string; cancelText?: string }>({ visible: false, title: '' });
  const [goalPrompt, setGoalPrompt] = useState<{ playerId?: string; value: string }>({ playerId: undefined, value: '0' });

  const scrollRef = useRef<ScrollView>(null);
  const errorAnchors = useRef<Record<string, number>>({});
  const setAnchor = (key: string) => (e: any) => {
    errorAnchors.current[key] = e.nativeEvent.layout.y;
  };

  if (!match) {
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
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>
              Súmula não encontrada
            </Text>
          </View>
        </View>
      </>
    );
  }

  const allAssigned = new Set([...lineup.starters, ...lineup.substitutes]);
  const relatedPlayers = players.filter(p => !allAssigned.has(p.id));
  const assignedPlayers = players.filter(p => allAssigned.has(p.id));

  const handleDialogConfirm = () => {
    if (dialog.title === 'Gols marcados') {
      const n = Math.max(0, Math.min(99, parseInt(goalPrompt.value || '0', 10)));
      if (goalPrompt.playerId) {
        updateGoalScorer(goalPrompt.playerId, n);
      }
      setGoalPrompt({ playerId: undefined, value: '0' });
      setDialog({ visible: false, title: '' });
    } else {
      dialog.onConfirm?.();
    }
  };

  const removeFromLineup = (playerId: string) => {
    setLineup(prev => ({
      ...prev,
      starters: prev.starters.filter(id => id !== playerId),
      substitutes: prev.substitutes.filter(id => id !== playerId),
    }));
  };

  const confirmRemoveFromLineup = (playerId: string) => {
    setDialog({
      visible: true,
      title: 'Remover jogador',
      message: 'Deseja remover este jogador?',
      variant: 'warning',
      onConfirm: () => {
        removeFromLineup(playerId);
        setDialog({ visible: false, title: '' });
      },
      onCancel: () => setDialog({ visible: false, title: '' }),
    });
  };

  const openGoalPrompt = (playerId: string, currentGoals: number) => {
    setGoalPrompt({ playerId, value: String(currentGoals) });
    setDialog({
      visible: true,
      title: 'Gols marcados',
      message: 'Informe a quantidade de gols deste jogador.',
      variant: 'info',
      confirmText: 'Salvar',
      cancelText: 'Cancelar',
      onCancel: () => setDialog({ visible: false, title: '' }),
    });
  };

  const assignTo = (role: 'starters' | 'substitutes', playerId: string) => {
    removeFromLineup(playerId);
    setLineup(prev => ({
      ...prev,
      [role]: [...prev[role], playerId],
    }));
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

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.date.trim()) {
      newErrors.date = 'Data é obrigatória';
    } else if (!validateDateBR(formData.date)) {
      newErrors.date = 'Data deve estar no formato dd/mm/aaaa';
    }

    if (!formData.goalsFor.trim() || isNaN(Number(formData.goalsFor)) || Number(formData.goalsFor) < 0) {
      newErrors.goalsFor = 'Campo obrigatório';
    } 

    if (!formData.goalsAgainst.trim() || isNaN(Number(formData.goalsAgainst)) || Number(formData.goalsAgainst) < 0) {
      newErrors.goalsAgainst = 'Campo obrigatório';
    }

    if ([...lineup.starters, ...lineup.substitutes].length < 11) {
      newErrors.lineup = 'Selecione pelo menos 11 jogadores';
    }

    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async () => {
    const currentErrors = validateForm();
    const hasErrors = Object.keys(currentErrors).length > 0;
    if (hasErrors) {
      return;
    }

    setLoading(true);
    try {
      await updateMatch(match.id, {
        date: brToIsoDate(formData.date),
        goalsFor: Number(formData.goalsFor),
        goalsAgainst: Number(formData.goalsAgainst),
        lineup: {
          starters: lineup.starters,
          substitutes: lineup.substitutes,
          goalScorers: lineup.goalScorers,
          yellowCards: lineup.yellowCards,
          redCards: lineup.redCards,
        },
      });

      setDialog({
        visible: true,
        title: 'Sucesso',
        message: 'Súmula atualizada com sucesso!',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.back();
        },
      });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível atualizar a súmula', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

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
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>
            Editar Súmula
          </Text>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            content={dialog.title === 'Gols marcados' ? (
              <Input
                label="Quantidade de gols"
                value={goalPrompt.value}
                onChangeText={(text) => {
                  const onlyDigits = unmaskDigits(text);
                  setGoalPrompt(prev => ({ ...prev, value: onlyDigits }));
                }}
                keyboardType="numeric"
                placeholder="0"
                maxLength={2}
              />
            ) : dialog.content}
            variant={dialog.variant}
            confirmText={dialog.confirmText ?? (dialog.single ? 'OK' : 'Confirmar')}
            cancelText={dialog.cancelText ?? 'Cancelar'}
            singleButton={dialog.single}
            onConfirm={handleDialogConfirm}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 16 }}>
              Informações do jogo
            </Text>

            <View onLayout={setAnchor('date')}>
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
              />
            </View>

            <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.text, marginBottom: 8, marginTop: 12 }}>
              Placar final *
            </Text>

            <View style={{ flexDirection: 'row', gap: 16 }}>
              <View style={{ flex: 1 }} onLayout={setAnchor('goalsFor')}>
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
                  error={errors.goalsFor}
                  success={!errors.goalsFor && formData.goalsFor.trim().length > 0}
                />
              </View>

              <View style={{ flex: 1 }} onLayout={setAnchor('goalsAgainst')}>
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
                  error={errors.goalsAgainst}
                  success={!errors.goalsAgainst && formData.goalsAgainst.trim().length > 0}
                />
              </View>
            </View>
          </Card>

          {/* Jogadores disponíveis */}
          {relatedPlayers.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 12 }}>
                Adicionar Jogadores
              </Text>
              {relatedPlayers.map(player => (
                <View key={player.id} style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: Colors.border,
                }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{player.fullName}</Text>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{player.position || 'Sem posição'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <TouchableOpacity
                      onPress={() => assignTo('starters', player.id)}
                      style={{ backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, marginHorizontal: 4 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Titular</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => assignTo('substitutes', player.id)}
                      style={{ backgroundColor: '#ffffff', borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, marginHorizontal: 4 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Reserva</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </Card>
          )}

          {/* Jogadores escalados */}
          {assignedPlayers.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 12 }}>
                Jogadores Escalados ({assignedPlayers.length})
              </Text>
              {errors.lineup && (
                <Text style={{ fontSize: 12, color: Colors.error, marginBottom: 8 }}>{errors.lineup}</Text>
              )}
              {sortPlayersByPosition(assignedPlayers).map(player => {
                const isStarter = lineup.starters.includes(player.id);
                const hasYellow = lineup.yellowCards.includes(player.id);
                const hasRed = lineup.redCards.includes(player.id);
                const goals = lineup.goalScorers.find(gs => gs.playerId === player.id)?.goals ?? 0;

                return (
                  <View key={player.id} style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: Colors.border,
                  }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{player.fullName}</Text>
                      <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                        {player.position || 'Sem posição'} • {isStarter ? 'Titular' : 'Reserva'}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity onPress={() => togglePlayerCard(player.id, 'yellowCards')} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                        <Ionicons name="square" size={18} color={Colors.warning} style={{ opacity: hasYellow ? 1 : 0.3 }} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => togglePlayerCard(player.id, 'redCards')} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                        <Ionicons name="square" size={18} color={Colors.error} style={{ opacity: hasRed ? 1 : 0.3 }} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateGoalScorer(player.id, goals > 0 ? 0 : 1)}
                        onLongPress={() => openGoalPrompt(player.id, goals)}
                        delayLongPress={300}
                        style={{ paddingHorizontal: 8, paddingVertical: 4 }}
                      >
                        <View style={{ position: 'relative' }}>
                          <Ionicons name="football" size={18} color={Colors.success} style={{ opacity: goals > 0 ? 1 : 0.3 }} />
                          {goals > 0 && (
                            <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.success, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                              <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{goals}</Text>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => confirmRemoveFromLineup(player.id)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                        <Ionicons name="close" size={16} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </Card>
          )}

          <Button
            title="Salvar alterações"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
