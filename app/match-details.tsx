import React from 'react';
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
    const aIndex = POSITION_ORDER.indexOf(a.position || '');
    const bIndex = POSITION_ORDER.indexOf(b.position || '');
    
    if (aIndex === -1 && bIndex === -1) return 0;
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    
    return aIndex - bIndex;
  });
};

export default function MatchDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { matches, players } = useApp();
  
  const match = matches.find(m => m.id === id);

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

  const team1Players = sortPlayersByPosition(
    players.filter(p => [...match.lineup.starters, ...match.lineup.substitutes].includes(p.id))
  );

  const assignedPlayerIds = new Set([...match.lineup.starters, ...match.lineup.substitutes]);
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
            Detalhes da Súmula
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
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Resultado</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                {match.result === 'win' ? 'Vitória' : match.result === 'draw' ? 'Empate' : 'Derrota'}
              </Text>
            </View>

            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Presentes</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                {match.lineup.starters.length + match.lineup.substitutes.length}
              </Text>
            </View>
          </Card>

          {/* Jogadores escalados */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.text, marginBottom: 12 }}>
              Jogadores Escalados
            </Text>

            {team1Players.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
            ) : (
              team1Players.map(player => {
                const isStarter = match.lineup.starters.includes(player.id);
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
                          {player.position || 'Sem posição'} • {isStarter ? 'Titular' : 'Reserva'}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {hasYellow && (
                          <View style={{
                            width: 20,
                            height: 28,
                            backgroundColor: Colors.warning,
                            borderRadius: 2,
                          }} />
                        )}
                        {hasRed && (
                          <View style={{
                            width: 20,
                            height: 28,
                            backgroundColor: Colors.error,
                            borderRadius: 2,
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
            )}
          </Card>

          {/* Jogadores que faltaram */}
          {missingPlayers.length > 0 && (
            <Card>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.error, marginBottom: 12 }}>
                Faltas
              </Text>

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
            </Card>
          )}
        </ScrollView>
      </View>
    </>
  );
}
