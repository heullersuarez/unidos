import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';

export default function MatchesScreen() {
  const { matches, user, deleteMatch } = useApp();
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  const handleDeleteMatch = (matchId: string, opponents: string) => {
    setDialog({
      visible: true,
      title: 'Excluir Súmula',
      message: `Tem certeza que deseja excluir a súmula contra ${opponents}?`,
      variant: 'destructive',
      onConfirm: async () => {
        setDialog({ visible: false, title: '' });
        setLoading(true);
        try {
          await deleteMatch(matchId);
          setDialog({ visible: true, title: 'Sucesso', message: 'Súmula excluída com sucesso', variant: 'success', single: true });
        } catch (error) {
          setDialog({ visible: true, title: 'Erro', message: 'Não foi possível excluir a súmula', variant: 'destructive', single: true });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const getResultColor = (result: string) => {
    switch (result) {
      case 'win': return Colors.success;
      case 'draw': return Colors.warning;
      case 'loss': return Colors.error;
      default: return Colors.textSecondary;
    }
  };

  const getResultText = (result: string) => {
    switch (result) {
      case 'win': return 'Vitória';
      case 'draw': return 'Empate';
      case 'loss': return 'Derrota';
      default: return result;
    }
  };

  const getResultIcon = (result: string) => {
    switch (result) {
      case 'win': return 'trophy';
      case 'draw': return 'remove-circle';
      case 'loss': return 'close-circle';
      default: return 'help-circle';
    }
  };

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
          justifyContent: 'space-between',
        }}>
          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Súmulas
          </Text>

          {user?.isAdmin && (
            <TouchableOpacity 
              onPress={() => router.push('/add-match')}
              style={{
                backgroundColor: Colors.primary,
                borderRadius: 20,
                width: 40,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="add" size={24} color={Colors.background} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText={dialog.single ? 'OK' : 'Excluir'}
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />
          {matches.length > 0 ? (
            <>
              <Card style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 16,
                  color: Colors.textSecondary,
                  marginBottom: 16,
                }}>
                  Total de jogos: {matches.length}
                </Text>

                <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: Colors.success,
                    }}>
                      {matches.filter(m => m.result === 'win').length}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textSecondary,
                    }}>
                      Vitórias
                    </Text>
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: Colors.warning,
                    }}>
                      {matches.filter(m => m.result === 'draw').length}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textSecondary,
                    }}>
                      Empates
                    </Text>
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: Colors.error,
                    }}>
                      {matches.filter(m => m.result === 'loss').length}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textSecondary,
                    }}>
                      Derrotas
                    </Text>
                  </View>
                </View>
              </Card>

              {matches
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((match) => (
                  <Card key={match.id} style={{ marginBottom: 16 }}>
                    <View style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 12,
                    }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: Colors.text,
                          marginBottom: 4,
                        }}>
                          Unidos FC vs {match.opponents}
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: Colors.textSecondary,
                        }}>
                          {format(parseISO(match.date), 'dd/MM/yyyy')}
                        </Text>
                      </View>

                      <View style={{ alignItems: 'center' }}>
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginBottom: 4,
                        }}>
                          <Ionicons
                            name={getResultIcon(match.result) as any}
                            size={16}
                            color={getResultColor(match.result)}
                            style={{ marginRight: 4 }}
                          />
                          <Text style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: getResultColor(match.result),
                          }}>
                            {getResultText(match.result)}
                          </Text>
                        </View>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: 'bold',
                          color: Colors.text,
                        }}>
                          {match.goalsFor} x {match.goalsAgainst}
                        </Text>
                      </View>
                    </View>

                    <View style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      paddingTop: 12,
                      borderTopWidth: 1,
                      borderTopColor: Colors.border,
                    }}>
                      <View>
                        <Text style={{
                          fontSize: 12,
                          color: Colors.textSecondary,
                          marginBottom: 2,
                        }}>
                          Titulares: {match.lineup.starters.length}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: Colors.textSecondary,
                        }}>
                          Reservas: {match.lineup.substitutes.length}
                        </Text>
                      </View>

                      <View>
                        <Text style={{
                          fontSize: 12,
                          color: Colors.textSecondary,
                          marginBottom: 2,
                        }}>
                          Cartões: {match.lineup.yellowCards.length + match.lineup.redCards.length}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: Colors.textSecondary,
                        }}>
                          Gols: {match.lineup.goalScorers.reduce((sum, gs) => sum + gs.goals, 0)}
                        </Text>
                      </View>

                      {user?.isAdmin && (
                        <View style={{ flexDirection: 'row' }}>
                          <TouchableOpacity
                            onPress={() => setDialog({ visible: true, title: 'Detalhes', message: 'Tela de detalhes da súmula em breve.', variant: 'info', single: true })}
                            style={{
                              backgroundColor: Colors.surface,
                              borderRadius: 16,
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 8,
                            }}
                          >
                            <Ionicons name="eye" size={16} color={Colors.primary} />
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => setDialog({ visible: true, title: 'Editar Súmula', message: 'Edição da súmula em breve.', variant: 'info', single: true })}
                            style={{
                              backgroundColor: Colors.surface,
                              borderRadius: 16,
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 8,
                            }}
                          >
                            <Ionicons name="pencil" size={16} color={Colors.warning} />
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => handleDeleteMatch(match.id, match.opponents)}
                            style={{
                              backgroundColor: Colors.surface,
                              borderRadius: 16,
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            disabled={loading}
                          >
                            <Ionicons name="trash" size={16} color={Colors.error} />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </Card>
                ))}
            </>
          ) : (
            <Card>
              <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                <Ionicons name="football-outline" size={48} color={Colors.textMuted} />
                <Text style={{
                  fontSize: 16,
                  color: Colors.textSecondary,
                  textAlign: 'center',
                  marginTop: 12,
                }}>
                  Nenhuma súmula registrada ainda
                </Text>
                {user?.isAdmin && (
                  <Button
                    title="Registrar Primeira Súmula"
                    onPress={() => router.push('/add-match')}
                    style={{ marginTop: 16 }}
                  />
                )}
              </View>
            </Card>
          )}

          {user?.isAdmin && matches.length > 0 && (
            <Button
              title="Registrar Nova Súmula"
              onPress={() => router.push('/add-match')}
              style={{ marginTop: 16 }}
            />
          )}
        </ScrollView>
      </View>
    </>
  );
}
