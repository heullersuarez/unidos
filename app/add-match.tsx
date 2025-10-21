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
    goalsFor: '',
    goalsAgainst: '',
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

  // Team assignment state
  const [team1, setTeam1] = useState<{ starters: string[]; subs: string[] }>({ starters: [], subs: [] });
  const [team2, setTeam2] = useState<{ starters: string[]; subs: string[] }>({ starters: [], subs: [] });
  // Four toggles: T1 Titular, T1 Reserva, T2 Titular, T2 Reserva
  const [t1StartersOpen, setT1StartersOpen] = useState(true);
  const [t1SubsOpen, setT1SubsOpen] = useState(false);
  const [t2StartersOpen, setT2StartersOpen] = useState(true);
  const [t2SubsOpen, setT2SubsOpen] = useState(false);

  const allAssigned = new Set([...team1.starters, ...team1.subs, ...team2.starters, ...team2.subs]);
  const relatedPlayers = players.filter(p => !allAssigned.has(p.id));

  const removeFromTeams = (playerId: string) => {
    setTeam1(prev => ({
      starters: prev.starters.filter(id => id !== playerId),
      subs: prev.subs.filter(id => id !== playerId),
    }));
    setTeam2(prev => ({
      starters: prev.starters.filter(id => id !== playerId),
      subs: prev.subs.filter(id => id !== playerId),
    }));
  };

  const assignTo = (team: 'team1' | 'team2', role: 'starters' | 'subs', playerId: string) => {
    // remove from all first
    removeFromTeams(playerId);
    if (team === 'team1') {
      setTeam1(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs,
      }));
    } else {
      setTeam2(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs,
      }));
    }
  };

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

    if (team1.starters.length === 0) {
      newErrors.lineup = 'Selecione pelo menos um titular do Time 1';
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
        lineup: {
          starters: team1.starters,
          substitutes: team1.subs,
          goalScorers: [],
          yellowCards: [],
          redCards: [],
        },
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

          {/* Seleção por equipe dentro de cada card do time (conforme solicitado) */}

          {/* Time 1 Titulares */}
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Time 1</Text>
          <Card style={{ marginBottom: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Titulares</Text>
            {errors.lineup ? (
              <Text style={{ fontSize: 12, color: Colors.error, marginBottom: 8 }}>{errors.lineup}</Text>
            ) : null}
            {team1.starters.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum titular</Text>
            ) : (
              team1.starters.map(id => {
                const p = players.find(pl => pl.id === id);
                if (!p) return null;
                return (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                    <Text style={{ color: Colors.text }}>{p.fullName}</Text>
                    <TouchableOpacity onPress={() => removeFromTeams(id)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Ionicons name="close" size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            {/* Toggle de seleção para Titulares do Time 1 */}
            <View style={{ height: 4, width: '100%', backgroundColor: Colors.textMuted, borderRadius: 2, marginTop: 12 }} />
            <TouchableOpacity
              onPress={() => setT1StartersOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>Selecionar titular</Text>
              <Ionicons name={t1StartersOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {t1StartersOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum jogador disponível</Text>
              ) : (
                relatedPlayers.map(player => (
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
                    <TouchableOpacity
                      onPress={() => assignTo('team1', 'starters', player.id)}
                      style={{ backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Titular</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )
            )}
          </Card>

          {/* Time 1 Reservas */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Reservas</Text>
            {team1.subs.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhuma reserva</Text>
            ) : (
              team1.subs.map(id => {
                const p = players.find(pl => pl.id === id);
                if (!p) return null;
                return (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                    <Text style={{ color: Colors.text }}>{p.fullName}</Text>
                    <TouchableOpacity onPress={() => removeFromTeams(id)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Ionicons name="close" size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            {/* Toggle de seleção para Reservas do Time 1 */}
            <View style={{ height: 4, width: '100%', backgroundColor: Colors.textMuted, borderRadius: 2, marginTop: 12 }} />
            <TouchableOpacity
              onPress={() => setT1SubsOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>Selecionar reserva</Text>
              <Ionicons name={t1SubsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {t1SubsOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum jogador disponível</Text>
              ) : (
                relatedPlayers.map(player => (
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
                    <TouchableOpacity
                      onPress={() => assignTo('team1', 'subs', player.id)}
                      style={{ backgroundColor: '#ffffff', borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Reserva</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )
            )}
          </Card>

          {/* Time 2 Titulares */}
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Time 2</Text>
          <Card style={{ marginBottom: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Titulares</Text>
            {team2.starters.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum titular</Text>
            ) : (
              team2.starters.map(id => {
                const p = players.find(pl => pl.id === id);
                if (!p) return null;
                return (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                    <Text style={{ color: Colors.text }}>{p.fullName}</Text>
                    <TouchableOpacity onPress={() => removeFromTeams(id)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Ionicons name="close" size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            {/* Toggle de seleção para Titulares do Time 2 */}
            <View style={{ height: 4, width: '100%', backgroundColor: Colors.textMuted, borderRadius: 2, marginTop: 12 }} />
            <TouchableOpacity
              onPress={() => setT2StartersOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>Selecionar titular</Text>
              <Ionicons name={t2StartersOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {t2StartersOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum jogador disponível</Text>
              ) : (
                relatedPlayers.map(player => (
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
                    <TouchableOpacity
                      onPress={() => assignTo('team2', 'starters', player.id)}
                      style={{ backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Titular</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )
            )}
          </Card>

          {/* Time 2 Reservas */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>Reservas</Text>
            {team2.subs.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhuma reserva</Text>
            ) : (
              team2.subs.map(id => {
                const p = players.find(pl => pl.id === id);
                if (!p) return null;
                return (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                    <Text style={{ color: Colors.text }}>{p.fullName}</Text>
                    <TouchableOpacity onPress={() => removeFromTeams(id)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Ionicons name="close" size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            {/* Toggle de seleção para Reservas do Time 2 */}
            <View style={{ height: 4, width: '100%', backgroundColor: Colors.textMuted, borderRadius: 2, marginTop: 12 }} />
            <TouchableOpacity
              onPress={() => setT2SubsOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>Selecionar reserva</Text>
              <Ionicons name={t2SubsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {t2SubsOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Nenhum jogador disponível</Text>
              ) : (
                relatedPlayers.map(player => (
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
                    <TouchableOpacity
                      onPress={() => assignTo('team2', 'subs', player.id)}
                      style={{ backgroundColor: '#ffffff', borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                    >
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>Reserva</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )
            )}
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
