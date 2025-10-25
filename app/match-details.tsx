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

  const team1StarterIds = new Set(match.lineup.team1Starters || match.lineup.starters);
  const team1SubstituteIds = new Set(match.lineup.team1Substitutes || match.lineup.substitutes);
  const team1Players = sortPlayersByPosition(
    players.filter(p => {
      const team1Starters = match.lineup.team1Starters || match.lineup.starters;
      const team1Subs = match.lineup.team1Substitutes || match.lineup.substitutes;
      return team1Starters.includes(p.id) || team1Subs.includes(p.id);
    })
  );
  const team1StartersOnly = team1Players.filter(p => team1StarterIds.has(p.id));
  const team1SubstitutesOnly = team1Players.filter(p => !team1StarterIds.has(p.id));

  const team2StarterIds = new Set(match.lineup.team2Starters || []);
  const team2Players = sortPlayersByPosition(
    players.filter(p => {
      const team2Starters = match.lineup.team2Starters || [];
      const team2Subs = match.lineup.team2Substitutes || [];
      return team2Starters.includes(p.id) || team2Subs.includes(p.id);
    })
  );
  const team2StartersOnly = team2Players.filter(p => team2StarterIds.has(p.id));
  const team2SubstitutesOnly = team2Players.filter(p => !team2StarterIds.has(p.id));

  const team1All = new Set([...(match.lineup.team1Starters || match.lineup.starters), ...(match.lineup.team1Substitutes || match.lineup.substitutes)]);
  const team2All = new Set(match.lineup.team2Starters || []);
  team2All.forEach(id => {
    if (match.lineup.team2Substitutes) team2All.add(id);
  });
  match.lineup.team2Substitutes?.forEach(id => team2All.add(id));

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
                {(match.lineup.team1Starters?.length || match.lineup.starters?.length || 0) + (match.lineup.team1Substitutes?.length || match.lineup.substitutes?.length || 0) + (match.lineup.team2Starters?.length || 0) + (match.lineup.team2Substitutes?.length || 0)}
              </Text>
            </View>
          </Card>

          {/* Time 1 - Titulares */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 4 }}>
              Time 1
            </Text>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {team1StartersOnly.length} jogadores
            </Text>

            {team1StartersOnly.length === 0 ? (
              <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
            ) : (
              team1StartersOnly.map(player => {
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
            )}
          </Card>

          {/* Time 1 - Reservas */}
          {team1SubstitutesOnly.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 4 }}>
                Time 1 - Reservas
              </Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
                {team1SubstitutesOnly.length} jogadores
              </Text>

              {team1SubstitutesOnly.map(player => {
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
              })}
            </Card>
          )}

          {/* Time 2 - Titulares */}
          {team2StartersOnly.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 4 }}>
                Time 2
              </Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
                {team2StartersOnly.length} jogadores
              </Text>

              {team2StartersOnly.map(player => {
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
              })}
            </Card>
          )}

          {/* Time 2 - Reservas */}
          {team2SubstitutesOnly.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 4 }}>
                Time 2 - Reservas
              </Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
                {team2SubstitutesOnly.length} jogadores
              </Text>

              {team2SubstitutesOnly.map(player => {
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
              })}
            </Card>
          )}

          {/* Faltas - Jogadores que faltaram */}
          {missingPlayers.length > 0 && (
            <Card>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.warning, marginBottom: 4 }}>
                Faltas
              </Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
                {missingPlayers.length} jogadores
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
