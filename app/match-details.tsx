import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { ApiClient } from '@/utils/api';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import Card from '@/components/ui/Card';
import { SkeletonMatchCard, Skeleton, SkeletonListItem } from '@/components/Skeleton';

// Ordem das posições conforme o select
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const sortPlayersByPosition = (players: any[], matchCategory?: string) => {
  return [...players].sort((a, b) => {
    const aForeign = matchCategory ? a.category !== matchCategory : false;
    const bForeign = matchCategory ? b.category !== matchCategory : false;
    if (aForeign !== bForeign) return aForeign ? 1 : -1;
    return a.fullName.localeCompare(b.fullName);
  });
};

function buildLineupFromMatchPlayers(mp: any[]) {
  return {
    team1Starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map(p => p.playerId),
    team1Substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map(p => p.playerId),
    team2Starters: mp.filter(p => p.team === 'team2' && p.role === 'starter').map(p => p.playerId),
    team2Substitutes: mp.filter(p => p.team === 'team2' && p.role === 'substitute').map(p => p.playerId),
    starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map(p => p.playerId),
    substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map(p => p.playerId),
    goalScorers: mp.filter(p => Number(p.goals) > 0).map(p => ({ playerId: p.playerId, goals: Number(p.goals) })),
    ownGoals: mp.filter(p => Number(p.ownGoals) > 0).map(p => ({ playerId: p.playerId, goals: Number(p.ownGoals) })),
    yellowCards: mp.filter(p => p.yellowCard).map(p => p.playerId),
    secondYellowCards: mp.filter(p => p.secondYellowCard).map(p => p.playerId),
    redCards: mp.filter(p => p.redCard).map(p => p.playerId),
  };
}

export default function MatchDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { matches, players, user } = useApp();
  const [isLoading, setIsLoading] = React.useState(true);
  const [fullMatch, setFullMatch] = React.useState<any>(null);
  
  const match = fullMatch ?? matches.find(m => m.id === id);

  // Toggle states for sections
  const [team1Open, setTeam1Open] = useState(true);
  const [team2Open, setTeam2Open] = useState(true);
  const [observationsOpen, setObservationsOpen] = useState(true);
  const [faltasOpen, setFaltasOpen] = useState(true);

  React.useEffect(() => {
    if (!id) return;
    ApiClient.get<any>(`/matches/${id}`)
      .then(data => {
        const mp: any[] = data.matchPlayers || [];
        setFullMatch({
          ...data,
          goalsFor: Number(data.goalsFor),
          goalsAgainst: Number(data.goalsAgainst),
          lineup: buildLineupFromMatchPlayers(mp),
        });
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [id]);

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
  
  const team1Players = sortPlayersByPosition(players.filter(p => team1All.includes(p.id)), match.category);
  const team2Players = sortPlayersByPosition(players.filter(p => team2All.includes(p.id)), match.category);

  const assignedPlayerIds = new Set([...team1All, ...team2All]);
  const missingPlayers = sortPlayersByPosition(
    players.filter(p => (match.category ? p.category === match.category : true) && !assignedPlayerIds.has(p.id))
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
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text, flex: 1 }}>
            Detalhes da súmula
          </Text>
          {user?.isAdmin && (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/edit-match', params: { id: id as string } })}
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 16,
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="pencil" size={18} color={Colors.warning} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <View style={{ gap: 16 }}>
              <SkeletonMatchCard />
              <Card style={{ padding: 16, gap: 12 }}>
                <Skeleton width={150} height={16} />
                <SkeletonListItem />
                <SkeletonListItem />
                <SkeletonListItem />
              </Card>
              <Card style={{ padding: 16, gap: 12 }}>
                <Skeleton width={150} height={16} />
                <SkeletonListItem />
                <SkeletonListItem />
                <SkeletonListItem />
              </Card>
            </View>
          ) : (
          <>
          {/* Informações gerais */}
          <Card style={{ marginBottom: 16 }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}>
              <View>
                <Text style={{
                  fontSize: 18,
                  fontWeight: 'bold',
                  color: Colors.text,
                  marginBottom: 2,
                }}>
                  {match.category === 'novos' ? '+Novos' : match.category === 'veteranos' ? 'Veteranos' : '—'}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: Colors.textSecondary,
                }}>
                  {format(parseISO(match.date), 'dd/MM/yyyy')}
                </Text>
              </View>

              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 2 }}>Placar final</Text>
                <Text style={{ fontSize: 24, fontWeight: '800', color: Colors.text, letterSpacing: 0.5 }}>
                  {match.goalsFor} x {match.goalsAgainst}
                </Text>
              </View>
            </View>

            <View style={{
              flexDirection: 'column',
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: Colors.border,
            }}>
              {/* Cartões e Craque do jogo lado a lado */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                {/* Seção Cartões à esquerda */}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 20, fontWeight: 'bold' }}>Cartões</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' }}>
                    {/* Amarelos com ícone : valor */}
                    <View style={{ paddingRight: 24, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2 }} />
                        <Text style={{ marginLeft: 6, fontSize: 15, fontWeight: '800', color: Colors.text }}>
                          {match.lineup.yellowCards?.length || 0}
                        </Text>
                      </View>
                    </View>

                    {/* Expulsões sem bordas/linhas, com ícones : valor */}
                    <View style={{ position: 'relative' }}>
                      {/* Cabeçalho posicionado sem afetar o alinhamento vertical dos ícones */}
                      <View style={{ position: 'absolute', top: -18, left: 0, right: 0, alignItems: 'center' }}>
                        <Text style={{ fontSize: 10, color: Colors.textSecondary }}>Expulsões</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {/* 2 amarelos */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 16 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, marginRight: 3 }} />
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2 }} />
                          </View>
                          <Text style={{ marginLeft: 6, fontSize: 15, fontWeight: '800', color: Colors.text }}>
                            {(match.lineup.secondYellowCards?.length || 0)}
                          </Text>
                        </View>
                        {/* Vermelho direto */}
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2 }} />
                          <Text style={{ marginLeft: 6, fontSize: 15, fontWeight: '800', color: Colors.text }}>
                            {(match.lineup.redCards || []).filter((id: string) => !((match.lineup.secondYellowCards || []).includes(id))).length}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Craque do jogo à direita */}
                <View style={{ alignItems: 'center', paddingLeft: 16 }}>
                  <MaterialCommunityIcons name="crown-outline" size={24} color={Colors.warning} style={{ marginBottom: 4 }} />
                  <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 4 }}>Craque do jogo</Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text, textAlign: 'center' }}>
                    {match.manOfTheMatchId ? displayName(players.find(p => p.id === match.manOfTheMatchId)) || '—' : '—'}
                  </Text>
                </View>
              </View>
            </View>
          </Card>
          {/* Time 1 */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam1Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginRight: 8 }}>Time</Text>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: (match as any).team1Color || Colors.primary, marginLeft: 8 }} />
              </View>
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
                  const hasSecondYellow = (match.lineup.secondYellowCards || []).includes(player.id);
                  const hasRed = match.lineup.redCards.includes(player.id);
                  const goals = match.lineup.goalScorers.find((gs: any) => gs.playerId === player.id)?.goals ?? 0;
                  const own = (match.lineup.ownGoals || []).find((og: any) => og.playerId === player.id)?.goals ?? 0;
                  const isManOfTheMatch = (match as any).manOfTheMatchId === player.id;

                  return (
                    <View key={player.id} style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                            {isManOfTheMatch && (
                              <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                            )}
                            <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                              {match.category && player.category !== match.category && (
                                <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{player.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                </View>
                              )}
                              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>
                                {displayName(player)}
                              </Text>
                            </View>
                          </View>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            {player.position || 'Sem posição'}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-end', paddingBottom: 4 }}>
                          {/* Gols contra */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ position: 'relative' }}>
                              <Ionicons name="football" size={18} color={Colors.error} style={{ opacity: own > 0 ? 1 : 0.3 }} />
                              {own > 1 && (
                                <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.error, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                  <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{own}</Text>
                                </View>
                              )}
                            </View>
                          </View>

                          {/* Amarelos (1º e 2º) com área fixa */}
                          <View style={{ marginRight: 4 }}>
                            <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'flex-end', minWidth: 72, height: 26 }}>
                              {(hasYellow && hasSecondYellow) && (
                                <Text style={{ position: 'absolute', top: -12, color: Colors.error, fontSize: 10, fontWeight: '700' }}>EXPULSO</Text>
                              )}
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3, marginHorizontal: 4 }} />
                                <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasSecondYellow ? 1 : 0.3, marginHorizontal: 4 }} />
                              </View>
                            </View>
                          </View>

                          {/* Vermelho */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                          </View>

                          {/* Gols marcados */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ position: 'relative' }}>
                              <Ionicons name="football" size={18} color={Colors.success} style={{ opacity: goals > 0 ? 1 : 0.3 }} />
                              {goals > 1 && (
                                <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.success, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                  <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{goals}</Text>
                                </View>
                              )}
                            </View>
                          </View>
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
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginRight: 8 }}>Time</Text>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: (match as any).team2Color || Colors.secondary, marginLeft: 8 }} />
              </View>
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
                  const hasSecondYellow = (match.lineup.secondYellowCards || []).includes(player.id);
                  const hasRed = match.lineup.redCards.includes(player.id);
                  const goals = match.lineup.goalScorers.find((gs: any) => gs.playerId === player.id)?.goals ?? 0;
                  const own = (match.lineup.ownGoals || []).find((og: any) => og.playerId === player.id)?.goals ?? 0;
                  const isManOfTheMatch = (match as any).manOfTheMatchId === player.id;

                  return (
                    <View key={player.id} style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                            {isManOfTheMatch && (
                              <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                            )}
                            <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                              {match.category && player.category !== match.category && (
                                <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{player.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                </View>
                              )}
                              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>
                                {displayName(player)}
                              </Text>
                            </View>
                          </View>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            {player.position || 'Sem posição'}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-end', paddingBottom: 4 }}>
                          {/* Gols contra */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ position: 'relative' }}>
                              <Ionicons name="football" size={18} color={Colors.error} style={{ opacity: own > 0 ? 1 : 0.3 }} />
                              {own > 1 && (
                                <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.error, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                  <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{own}</Text>
                                </View>
                              )}
                            </View>
                          </View>

                          {/* Amarelos (1º e 2º) com área fixa */}
                          <View style={{ marginRight: 4 }}>
                            <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'flex-end', minWidth: 72, height: 26 }}>
                              {(hasYellow && hasSecondYellow) && (
                                <Text style={{ position: 'absolute', top: -12, color: Colors.error, fontSize: 10, fontWeight: '700' }}>EXPULSO</Text>
                              )}
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3, marginHorizontal: 4 }} />
                                <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasSecondYellow ? 1 : 0.3, marginHorizontal: 4 }} />
                              </View>
                            </View>
                          </View>

                          {/* Vermelho */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                          </View>

                          {/* Gols marcados */}
                          <View style={{ paddingHorizontal: 4 }}>
                            <View style={{ position: 'relative' }}>
                              <Ionicons name="football" size={18} color={Colors.success} style={{ opacity: goals > 0 ? 1 : 0.3 }} />
                              {goals > 1 && (
                                <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.success, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                  <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{goals}</Text>
                                </View>
                              )}
                            </View>
                          </View>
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
                        {displayName(player)}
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
          </>
          )}
        </ScrollView>
      </View>
    </>
  );
}
