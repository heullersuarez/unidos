import React, { useState, useRef, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { displayName } from '@/helpers/player';
import { SkeletonMatchCard, Skeleton } from '@/components/Skeleton';

export default function MatchesScreen() {
  const { matches, user, deleteMatch, players } = useApp();
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [recentFilter, setRecentFilter] = useState<'all' | 'novos' | 'veteranos'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [overviewOpen, setOverviewOpen] = useState(true);
  const params = useLocalSearchParams<{ success?: string }>();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => setSuccessMessage(null));
  };

  useEffect(() => { if (params.success) showSuccess(params.success); }, [params.success]);

  React.useEffect(() => {
    if (matches.length >= 0) {
      setIsLoading(false);
    }
  }, [matches]);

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

  // Removed faltas (missing players) metric from the list as requested

  const handleViewMatch = (matchId: string) => {
    router.push({
      pathname: '/match-details',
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

          {isLoading ? (
            <View style={{ gap: 16 }}>
              <Card style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Skeleton width="60%" height={16} />
                    <Skeleton width="40%" height={14} />
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Skeleton width="60%" height={16} />
                    <Skeleton width="40%" height={14} />
                  </View>
                </View>
              </Card>
              <SkeletonMatchCard />
              <SkeletonMatchCard />
              <SkeletonMatchCard />
              <SkeletonMatchCard />
            </View>
          ) : matches.length > 0 ? (
            <>
              {/* Cabeçalho da visão geral (accordion) */}
              <TouchableOpacity
                onPress={() => setOverviewOpen(prev => !prev)}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, marginBottom: overviewOpen ? 8 : 12 }}
                activeOpacity={0.7}
              >
                <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: 'bold' }}>
                  Visão geral
                </Text>
                <Ionicons name={overviewOpen ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
              </TouchableOpacity>

              {/* Estatísticas por categoria - cards lado a lado (conteúdo do accordion) */}
              {overviewOpen && (
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                {['novos', 'veteranos'].map((category) => {
                  const categoryMatches = matches.filter(m => m.category === category);
                  if (categoryMatches.length === 0) return null;

                  const totalGames = categoryMatches.length;
                  const totalYellowCards = categoryMatches.reduce((sum, m) => sum + (m.lineup.yellowCards?.length || 0), 0);
                  const totalSecondYellowCards = categoryMatches.reduce((sum, m) => sum + ((m.lineup.secondYellowCards as string[] | undefined)?.length || 0), 0);
                  const totalRedCards = categoryMatches.reduce((sum, m) => {
                    const directReds = (m.lineup.redCards || []).filter(id => !((m.lineup.secondYellowCards as string[] | undefined) || []).includes(id));
                    return sum + directReds.length;
                  }, 0);
                  const totalGoals = categoryMatches.reduce((sum, m) => sum + m.goalsFor, 0);

                  // Calcular craque(s) do jogo mais frequente(s)
                  const manOfTheMatchCount: Record<string, number> = {};
                  categoryMatches.forEach(m => {
                    if (m.manOfTheMatchId) {
                      manOfTheMatchCount[m.manOfTheMatchId] = (manOfTheMatchCount[m.manOfTheMatchId] || 0) + 1;
                    }
                  });
                  const maxCount = Math.max(0, ...Object.values(manOfTheMatchCount));
                  const topPlayers = maxCount > 0 
                    ? Object.entries(manOfTheMatchCount)
                        .filter(([_, count]) => count === maxCount)
                        .map(([playerId]) => {
                          const p = players.find(p => p.id === playerId);
                          return p ? displayName(p) : '—';
                        })
                    : [];

                  // Calcular artilheiro(s) - quem mais marcou gols
                  const goalScorersCount: Record<string, number> = {};
                  categoryMatches.forEach(m => {
                    m.lineup.goalScorers?.forEach(gs => {
                      goalScorersCount[gs.playerId] = (goalScorersCount[gs.playerId] || 0) + gs.goals;
                    });
                  });
                  const maxGoals = Math.max(0, ...Object.values(goalScorersCount));
                  const topScorers = maxGoals > 0
                    ? Object.entries(goalScorersCount)
                        .filter(([_, goals]) => goals === maxGoals)
                        .map(([playerId]) => {
                          const p = players.find(p => p.id === playerId);
                          return p ? displayName(p) : '—';
                        })
                    : [];

                  return (
                    <Card key={category} style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: 'bold',
                        color: Colors.text,
                        marginBottom: 12,
                      }}>
                        {category === 'novos' ? '+Novos' : 'Veteranos'}
                      </Text>

                      <View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Jogos</Text>
                          <Text style={{ fontSize: 12, fontWeight: 'bold', color: Colors.text }}>{totalGames}</Text>
                        </View>

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Gols</Text>
                          <Text style={{ fontSize: 12, fontWeight: 'bold', color: Colors.text }}>{totalGoals}</Text>
                        </View>

                        {/* Cartões com ícones visuais */}
                        <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border }}>
                          <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 20, fontWeight: 'bold', textAlign: 'center' }}>Cartões</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                            {/* Amarelos */}
                            <View style={{ paddingRight: 16, alignItems: 'center', justifyContent: 'center' }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={{ width: 10, height: 14, backgroundColor: Colors.warning, borderRadius: 2 }} />
                                <Text style={{ marginLeft: 4, fontSize: 13, fontWeight: '800', color: Colors.text }}>
                                  {totalYellowCards}
                                </Text>
                              </View>
                            </View>

                            {/* Expulsões */}
                            <View style={{ position: 'relative' }}>
                              <View style={{ position: 'absolute', top: -16, left: 0, right: 0, alignItems: 'center' }}>
                                <Text style={{ fontSize: 10, color: Colors.textSecondary }}>Expulsões</Text>
                              </View>
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                {/* 2 amarelos */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 12 }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ width: 10, height: 14, backgroundColor: Colors.warning, borderRadius: 2, marginRight: 2 }} />
                                    <View style={{ width: 10, height: 14, backgroundColor: Colors.warning, borderRadius: 2 }} />
                                  </View>
                                  <Text style={{ marginLeft: 4, fontSize: 13, fontWeight: '800', color: Colors.text }}>
                                    {totalSecondYellowCards}
                                  </Text>
                                </View>
                                {/* Vermelho direto */}
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <View style={{ width: 10, height: 14, backgroundColor: Colors.error, borderRadius: 2 }} />
                                  <Text style={{ marginLeft: 4, fontSize: 13, fontWeight: '800', color: Colors.text }}>
                                    {totalRedCards}
                                  </Text>
                                </View>
                              </View>
                            </View>
                          </View>

                          {/* Craque e Artilheiro embaixo dos cartões, empilhados */}
                          <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border }}>
                            {/* Craque */}
                            <View style={{ alignItems: 'center', marginBottom: 12 }}>
                              <MaterialCommunityIcons name="crown-outline" size={20} color={Colors.warning} style={{ marginBottom: 4 }} />
                              <Text style={{ fontSize: 10, color: Colors.textSecondary, marginBottom: 4, fontWeight: 'bold' }}>
                                Craque {topPlayers.length > 1 ? '(s)' : ''}
                              </Text>
                              <Text style={{ fontSize: 10, color: Colors.textSecondary, marginBottom: 4 }}>
                                {maxCount} {maxCount === 1 ? 'vez' : 'vezes'}
                              </Text>
                              <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.text, textAlign: 'center' }} numberOfLines={2} ellipsizeMode="tail">
                                {topPlayers.length > 0 ? topPlayers.join(', ') : '—'}
                              </Text>
                            </View>

                            {/* Artilheiro */}
                            <View style={{ alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border }}>
                              <Ionicons name="football" size={20} color={Colors.success} style={{ marginBottom: 4 }} />
                              <Text style={{ fontSize: 10, color: Colors.textSecondary, marginBottom: 4, fontWeight: 'bold' }}>
                                Artilharia
                              </Text>
                              <Text style={{ fontSize: 10, color: Colors.textSecondary, marginBottom: 4 }}>
                                {maxGoals} {maxGoals === 1 ? 'gol' : 'gols'}
                              </Text>
                              <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.text, textAlign: 'center' }} numberOfLines={2} ellipsizeMode="tail">
                                {topScorers.length > 0 ? topScorers.join(', ') : '—'}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
              )}

              {/* Seção das últimas súmulas */}
              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8, fontWeight: 'bold' }}>
                Recentes
              </Text>

              {/* Filtros: Todas, +Novos, Veteranos */}
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                {(['all', 'novos', 'veteranos'] as const).map((key) => {
                  const active = recentFilter === key;
                  const label = key === 'all' ? 'Todas' : key === 'novos' ? '+Novos' : 'Veteranos';
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => { setRecentFilter(key); setCurrentPage(1); }}
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        backgroundColor: active ? Colors.primary : Colors.background,
                        borderWidth: active ? 0 : 1,
                        borderColor: Colors.border,
                      }}
                    >
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? Colors.background : Colors.text,
                      }}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {(() => {
                const filteredMatches = matches
                  .filter((m) => (recentFilter === 'all' ? true : m.category === recentFilter))
                  .sort((a, b) => {
                    const dateComparison = new Date(b.date).getTime() - new Date(a.date).getTime();
                    if (dateComparison !== 0) return dateComparison;
                    if (a.category === 'veteranos' && b.category === 'novos') return -1;
                    if (a.category === 'novos' && b.category === 'veteranos') return 1;
                    return 0;
                  });
                const totalPages = Math.ceil(filteredMatches.length / PAGE_SIZE);
                const pageMatches = filteredMatches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
                return (
                  <>
                  {pageMatches.map((match) => (
                  <TouchableOpacity 
                    key={match.id}
                    onPress={() => handleViewMatch(match.id)}
                    activeOpacity={0.7}
                  >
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
                            {(match.category === 'novos' ? '+Novos' : match.category === 'veteranos' ? 'Veteranos' : '—')}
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
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: (match as any).team1Color || Colors.primary, marginRight: 8 }} />
                              <Text style={{ fontSize: 24, fontWeight: '800', color: Colors.text, letterSpacing: 0.5 }}>{match.goalsFor}</Text>
                            </View>
                            <Text style={{ fontSize: 20, color: Colors.text, marginHorizontal: 6 }}>x</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
                              <Text style={{ fontSize: 24, fontWeight: '800', color: Colors.text, letterSpacing: 0.5 }}>{match.goalsAgainst}</Text>
                              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: (match as any).team2Color || Colors.secondary, marginLeft: 8 }} />
                            </View>
                          </View>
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
                                      {(match.lineup.redCards || []).filter(id => !((match.lineup.secondYellowCards || []).includes(id))).length}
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
                  </TouchableOpacity>
                ))}
                  {totalPages > 1 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 8, marginBottom: 8 }}>
                      <TouchableOpacity
                        onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        style={{
                          width: 36, height: 36, borderRadius: 18,
                          backgroundColor: currentPage === 1 ? Colors.surface : Colors.primary,
                          alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="chevron-back" size={18} color={currentPage === 1 ? Colors.textSecondary : Colors.background} />
                      </TouchableOpacity>
                      <Text style={{ color: Colors.text, fontSize: 13, fontWeight: '600' }}>
                        {currentPage} / {totalPages}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        style={{
                          width: 36, height: 36, borderRadius: 18,
                          backgroundColor: currentPage === totalPages ? Colors.surface : Colors.primary,
                          alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="chevron-forward" size={18} color={currentPage === totalPages ? Colors.textSecondary : Colors.background} />
                      </TouchableOpacity>
                    </View>
                  )}
                  </>
                );
              })()}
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

      {successMessage && (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 32,
            left: 16,
            right: 16,
            backgroundColor: '#22c55e',
            borderRadius: 12,
            paddingVertical: 14,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: successOpacity,
          }}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{successMessage}</Text>
        </Animated.View>
      )}
    </>
  );
}
