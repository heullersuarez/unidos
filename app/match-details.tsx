import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';

// Ordem das posições conforme o select
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const sortPlayersByPosition = (players: any[]) => {
  return [...players].sort((a, b) => {
    return a.fullName.localeCompare(b.fullName);
  });
};

export default function MatchDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { matches, players } = useApp();
  
  const match = matches.find(m => m.id === id);

  // Toggle states for sections
  const [team1Open, setTeam1Open] = useState(true);
  const [team2Open, setTeam2Open] = useState(true);
  const [observationsOpen, setObservationsOpen] = useState(true);
  const [faltasOpen, setFaltasOpen] = useState(true);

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

  const team1All = [...(match.lineup.team1Starters || match.lineup.starters || []), ...(match.lineup.team1Substitutes || match.lineup.substitutes || [])];
  const team2All = [...(match.lineup.team2Starters || []), ...(match.lineup.team2Substitutes || [])];
  
  const team1Players = sortPlayersByPosition(players.filter(p => team1All.includes(p.id)));
  const team2Players = sortPlayersByPosition(players.filter(p => team2All.includes(p.id)));

  const assignedPlayerIds = new Set([...team1All, ...team2All]);
  const missingPlayers = sortPlayersByPosition(
    players.filter(p => !assignedPlayerIds.has(p.id))
  );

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
            Detalhes da súmula
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {/* Informações gerais */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 12,
            }}>
              {format(parseISO(match.date), 'dd/MM/yyyy')}
            </Text>

            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Placar</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>
                {match.goalsFor} x {match.goalsAgainst}
              </Text>
            </View>

            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Presentes</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                {team1All.length + team2All.length}
              </Text>
            </View>
          </Card>
          {/* Time 1 */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam1Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time 1</Text>
              <Ionicons name={team1Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {team1Players.length} jogadores
            </Text>

            {team1Open && (
              team1Players.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
              ) : (
                team1Players.map(player => {
                  const hasYellow = match.lineup.yellowCards.includes(player.id);
                  const hasRed = match.lineup.redCards.includes(player.id);
                  const goals = match.lineup.goalScorers.find(gs => gs.playerId === player.id)?.goals ?? 0;

                  return (
                    <View key={player.id} style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>
                            {player.fullName}
                          </Text>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            {player.position || 'Sem posição'}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {hasYellow && (
                            <View style={{
                              width: 14,
                              height: 18,
                              backgroundColor: Colors.warning,
                              borderRadius: 1,
                            }} />
                          )}
                          {hasRed && (
                            <View style={{
                              width: 14,
                              height: 18,
                              backgroundColor: Colors.error,
                              borderRadius: 1,
                            }} />
                          )}
                          {goals > 0 && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              {Array.from({ length: goals }).map((_, idx) => (
                                <Ionicons key={idx} name="football" size={16} color={Colors.success} />
                              ))}
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })
              )
            )}
          </Card>

          {/* Time 2 */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam2Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time 2</Text>
              <Ionicons name={team2Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {team2Players.length} jogadores
            </Text>

            {team2Open && (
              team2Players.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
              ) : (
                team2Players.map(player => {
                  const hasYellow = match.lineup.yellowCards.includes(player.id);
                  const hasRed = match.lineup.redCards.includes(player.id);
                  const goals = match.lineup.goalScorers.find(gs => gs.playerId === player.id)?.goals ?? 0;

                  return (
                    <View key={player.id} style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>
                            {player.fullName}
                          </Text>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            {player.position || 'Sem posição'}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {hasYellow && (
                            <View style={{
                              width: 14,
                              height: 18,
                              backgroundColor: Colors.warning,
                              borderRadius: 1,
                            }} />
                          )}
                          {hasRed && (
                            <View style={{
                              width: 14,
                              height: 18,
                              backgroundColor: Colors.error,
                              borderRadius: 1,
                            }} />
                          )}
                          {goals > 0 && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              {Array.from({ length: goals }).map((_, idx) => (
                                <Ionicons key={idx} name="football" size={16} color={Colors.success} />
                              ))}
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })
              )
            )}
          </Card>

          {/* Observações (abaixo do Time 2) */}
          {(match as any)?.observations && (
            <Card style={{ marginBottom: 16 }}>
              <TouchableOpacity
                onPress={() => setObservationsOpen(prev => !prev)}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
              >
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Observações</Text>
                <Ionicons name={observationsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
              {observationsOpen && (
                <Text style={{ fontSize: 14, color: Colors.text, lineHeight: 20, marginTop: 8 }}>
                  {(match as any).observations}
                </Text>
              )}
            </Card>
          )}

          {/* Faltas - Jogadores que faltaram */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setFaltasOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.warning }}>Faltas</Text>
              <Ionicons name={faltasOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {missingPlayers.length} jogadores
            </Text>

            {faltasOpen && (
              missingPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 12 }}>Todos jogadores presentes</Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {missingPlayers.map(player => (
                    <View key={player.id} style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>
                        {player.fullName}
                      </Text>
                      <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                        {player.position || 'Sem posição'}
                      </Text>
                    </View>
                  ))}
                </View>
              )
            )}
          </Card>
        </ScrollView>
      </View>
    </>
  );
}
