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
  const { matches, user, deleteMatch, players } = useApp();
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

  const calculateMissingPlayers = (match: any) => {
    const team1Assigned = new Set([...(match.lineup.team1Starters || match.lineup.starters || []), ...(match.lineup.team1Substitutes || match.lineup.substitutes || [])]);
    const team2Assigned = new Set([...(match.lineup.team2Starters || []), ...(match.lineup.team2Substitutes || [])]);
    const allAssigned = new Set([...team1Assigned, ...team2Assigned]);
    return players.filter(p => !allAssigned.has(p.id)).length;
  };

  const handleViewMatch = (matchId: string) => {
    router.push({
      pathname: '/match-details',
      params: { id: matchId }
    });
  };

  const handleEditMatch = (e: any, matchId: string) => {
    e.stopPropagation?.();
    router.push({
      pathname: '/edit-match',
      params: { id: matchId }
    });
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

          {/** header add removed; using floating action button below */}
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
                  Jogos realizados: {matches.length}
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
                </View>
              </Card>

              {matches
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((match) => (
                  <TouchableOpacity 
                    key={match.id}
                    onPress={() => handleViewMatch(match.id)}
                    activeOpacity={0.7}
                  >
                    <Card style={{ marginBottom: 16 }}>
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
                            {format(parseISO(match.date), 'dd/MM/yyyy')}
                          </Text>
                        </View>

                        <View style={{ alignItems: 'center' }}>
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
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{
                                fontSize: 11,
                                color: Colors.textSecondary,
                              }}>
                                Presentes
                              </Text>
                              <Text style={{
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: Colors.text,
                              }}>
                                {(match.lineup.team1Starters?.length || match.lineup.starters?.length || 0) + (match.lineup.team1Substitutes?.length || match.lineup.substitutes?.length || 0) + (match.lineup.team2Starters?.length || 0) + (match.lineup.team2Substitutes?.length || 0)}
                              </Text>
                            </View>
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text style={{
                                fontSize: 11,
                                color: Colors.textSecondary,
                              }}>
                                Faltas
                              </Text>
                              <Text style={{
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: Colors.text,
                              }}>
                                {calculateMissingPlayers(match)}
                              </Text>
                            </View>
                          </View>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{
                                fontSize: 11,
                                color: Colors.textSecondary,
                              }}>
                                Amarelos 
                              </Text>
                              <Text style={{
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: Colors.text,
                              }}>
                                {match.lineup.yellowCards?.length || 0}
                              </Text>
                            </View>
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text style={{
                                fontSize: 11,
                                color: Colors.textSecondary,
                              }}>
                                Vermelhos 
                              </Text>
                              <Text style={{
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: Colors.text,
                              }}>
                                {match.lineup.redCards?.length || 0}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {user?.isAdmin && (
                          <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity
                              onPress={(e: any) => handleEditMatch(e, match.id)}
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
                              onPress={(e: any) => {
                                e.stopPropagation?.();
                                handleDeleteMatch(match.id, match.opponents);
                              }}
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
                  </TouchableOpacity>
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
                    title="Cadastrar súmula"
                    onPress={() => router.push('/add-match')}
                    style={{ marginTop: 16 }}
                  />
                )}
              </View>
            </Card>
          )}
        </ScrollView>

        {user?.isAdmin && (
          <TouchableOpacity
            onPress={() => router.push('/add-match')}
            style={{
              position: 'absolute',
              right: 20,
              bottom: 30,
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: Colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#000',
              shadowOpacity: 0.2,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 3 },
              elevation: 6,
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={28} color={Colors.background} />
          </TouchableOpacity>
        )}
      </View>
    </>
  );
}
