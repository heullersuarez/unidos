import React from 'react';
import { ScrollView, View, Text, Image, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { differenceInYears } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import { isoToBrDate, parseIsoDateOnlyAsLocalDate } from '@/utils/mask';
import Card from '@/components/ui/Card';
import { SkeletonRankingCard } from '@/components/Skeleton';

export default function RankingScreen() {
  const { ranking, matches, trophies, playerTrophies } = useApp();
  const params = useLocalSearchParams();
  const [expandedPlayerId, setExpandedPlayerId] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<'geral' | 'novos' | 'veteranos'>('geral');
  const [rankingType, setRankingType] = React.useState<'pontos' | 'artilharia' | 'craque'>('pontos');
  const [isLoading, setIsLoading] = React.useState(true);
  const scrollViewRef = React.useRef<ScrollView>(null);
  const playerItemRefs = React.useRef<{ [key: string]: View | null }>({});

  // Abrir automaticamente o accordion do jogador quando vier do feed
  React.useEffect(() => {
    if (params.playerId && typeof params.playerId === 'string') {
      setExpandedPlayerId(params.playerId);
      // Delay para garantir que o componente foi renderizado e fazer scroll
      setTimeout(() => {
        const playerId = params.playerId as string;
        const playerView = playerItemRefs.current[playerId];
        if (playerView && scrollViewRef.current) {
          playerView.measureLayout(
            scrollViewRef.current as any,
            (_x: number, y: number) => {
              scrollViewRef.current?.scrollTo({ y: y - 20, animated: true });
            },
            () => {}
          );
        }
      }, 300);
    }
  }, [params.playerId]);

  // Controlar loading
  React.useEffect(() => {
    if (ranking.length > 0) {
      setIsLoading(false);
    }
  }, [ranking]);

  const toggleExpanded = (playerId: string) => {
    setExpandedPlayerId(expandedPlayerId === playerId ? null : playerId);
  };

  // Resetar tipo de ranking ao mudar de tab
  React.useEffect(() => {
    setRankingType('pontos');
  }, [activeTab]);

  // Calcular total de jogos por categoria
  const getTotalMatchesByCategory = () => {
    if (activeTab === 'geral') {
      return matches.length;
    }
    return matches.filter(match => match.category === activeTab).length;
  };

  // Filtrar ranking por categoria
  const getFilteredRanking = () => {
    if (activeTab === 'geral') {
      return ranking;
    }
    
    // Filtrar por categoria
    const filtered = ranking.filter(entry => entry.player.category === activeTab);
    
    // Ordenar por artilharia se necessário
    if (rankingType === 'artilharia') {
      const sorted = [...filtered].sort((a, b) => b.goals - a.goals);
      
      // Recalcular posições para o ranking de artilharia
      let currentPosition = 1;
      let previousGoals = sorted[0]?.goals;
      
      return sorted.map((entry, index) => {
        if (entry.goals < previousGoals) {
          currentPosition = index + 1;
          previousGoals = entry.goals;
        }
        return {
          ...entry,
          position: currentPosition,
        };
      });
    }
    
    // Ordenar por craque do jogo se necessário
    if (rankingType === 'craque') {
      const sorted = [...filtered].sort((a, b) => b.manOfTheMatchCount - a.manOfTheMatchCount);
      
      // Recalcular posições para o ranking de craque
      let currentPosition = 1;
      let previousCount = sorted[0]?.manOfTheMatchCount;
      
      return sorted.map((entry, index) => {
        if (entry.manOfTheMatchCount < previousCount) {
          currentPosition = index + 1;
          previousCount = entry.manOfTheMatchCount;
        }
        return {
          ...entry,
          position: currentPosition,
        };
      });
    }
    
    // Recalcular posições para o ranking filtrado por pontos
    let currentPosition = 1;
    let previousPoints = filtered[0]?.points;
    
    return filtered.map((entry, index) => {
      if (entry.points < previousPoints) {
        currentPosition = index + 1;
        previousPoints = entry.points;
      }
      return {
        ...entry,
        position: currentPosition,
      };
    });
  };

  const filteredRanking = getFilteredRanking();

  const renderPlayerAvatar = (player: any, size: number = 60) => (
    <View style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: Colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: Colors.primary,
    }}>
      {player.profilePhoto ? (
        <Image
          source={{ uri: player.profilePhoto }}
          style={{
            width: size - 4,
            height: size - 4,
            borderRadius: (size - 4) / 2,
          }}
        />
      ) : (
        <Text style={{
          fontSize: size / 3,
          fontWeight: 'bold',
          color: Colors.primary,
        }}>
          {player.fullName.charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );

  const renderPlayerCard = (entry: any) => {
    const player = entry.player;
    
    // Calcular idade e formatar data
    const parsedBirthDate = parseIsoDateOnlyAsLocalDate(player.birthDate);
    const age = parsedBirthDate ? differenceInYears(new Date(), parsedBirthDate) : 0;
    const formattedBirthDate = isoToBrDate(player.birthDate) || '--/--/----';
    
    // Taças do jogador
    const playerTrophiesData = playerTrophies
      .filter(pt => pt.playerId === player.id)
      .map(pt => {
        const trophy = trophies.find(t => t.id === pt.trophyId);
        return trophy ? { ...trophy, quantity: pt.quantity } : null;
      })
      .filter((trophy): trophy is NonNullable<typeof trophy> => Boolean(trophy));

    return (
      <View style={{ marginTop: 12, marginBottom: 8 }}>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <LinearGradient
            colors={['#b8b8b8', '#d8d8d8', '#f0f0f0', '#d8d8d8', '#b8b8b8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, position: 'relative' }}
          >
            {/* Header: faixa com nome e número */}
            <View style={{ paddingVertical: 10, paddingHorizontal: 16, marginBottom: 10, position: 'relative', zIndex: 1 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#2a2a2a', letterSpacing: 0.5 }}>
                #{player.jerseyNumber ?? '—'}  {displayName(player)}
              </Text>
            </View>

            {/* Foto e informações lado a lado */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, position: 'relative', zIndex: 1 }}>
              {/* Foto do jogador */}
              <View style={{ alignItems: 'center' }}>
                <View style={{ width: 90, height: 105, overflow: 'hidden', backgroundColor: Colors.surface }}>
                  {player.profilePhoto ? (
                    <Image
                      source={{ uri: player.profilePhoto }}
                      style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                    />
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 32, fontWeight: '700', color: Colors.primary }}>
                        {player.fullName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
                
                {/* Faixa com valor em euros */}
                <View style={{ width: 90, backgroundColor: Colors.primary, paddingVertical: 5, alignItems: 'center', marginTop: 0, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }}>
                  <Text style={{ color: '#1a1a1a', fontWeight: '700', fontSize: 14, fontFamily: 'sans-serif' }}>
                    €{entry.points.toFixed(2).replace('.', ',')} mi.
                  </Text>
                </View>
              </View>

              {/* Informações do jogador */}
              <View style={{ flex: 1, marginLeft: 14 }}>
                {/* Escudo Unidos, nome Unidos, categoria */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Image source={require('../../assets/images/logo.png')} style={{ width: 28, height: 28, marginRight: 6, resizeMode: 'contain' }} />
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#2a2a2a' }}>UNIDOS</Text>
                    <Text style={{ fontSize: 11, color: '#2a2a2a', fontWeight: 'bold' }}>{player.category === 'novos' ? '+Novos' : 'Veteranos'}</Text>
                  </View>
                </View>

                {/* Nasc/Idade */}
                <View style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, color: '#4a4a4a' }}>Nasc/Idade</Text>
                  <Text style={{ fontSize: 13, color: '#2a2a2a', fontWeight: 'bold' }}>{formattedBirthDate} ({age} anos)</Text>
                </View>

                {/* Nacionalidade */}
                <View style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, color: '#4a4a4a' }}>Nacionalidade</Text>
                  <Text style={{ fontSize: 13, color: '#2a2a2a', fontWeight: 'bold' }}>🇧🇷 Brasil</Text>
                </View>

                {/* Posição em campo */}
                <View style={{ marginBottom: 30 }}>
                  <Text style={{ fontSize: 11, color: '#4a4a4a' }}>Posição</Text>
                  <Text style={{ fontSize: 13, color: '#2a2a2a', fontWeight: 'bold' }}>{player.position ?? '—'}</Text>
                </View>
              </View>
            </View>

            {/* Taças do jogador - ocupando toda a largura */}
            {playerTrophiesData.length > 0 && (
              <View style={{ 
                paddingHorizontal: 12,
                paddingBottom: 12,
                paddingTop: 12,
                position: 'relative',
                zIndex: 1,
              }}>
                <View style={{ 
                  flexDirection: 'row', 
                  flexWrap: 'wrap', 
                  gap: 8,
                  justifyContent: 'flex-start',
                }}>
                  {playerTrophiesData.slice(0, 8).map((trophy, index) => (
                    <View key={index} style={{
                      width: 40,
                      height: 32,
                      position: 'relative',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                    }}>
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        overflow: 'hidden',
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      }}>
                        <Image
                          source={{ uri: trophy.imageUrl }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      </View>
                      {/* Badge de quantidade */}
                      {trophy.quantity >= 1 && (
                        <View style={{
                          position: 'absolute',
                          top: -4,
                          right: 0,
                          backgroundColor: '#D4A574',
                          borderRadius: 10,
                          minWidth: 20,
                          height: 20,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 2,
                          borderColor: '#fff',
                        }}>
                          <Text style={{
                            fontSize: 9,
                            fontWeight: 'bold',
                            color: '#fff',
                          }}>
                            {trophy.quantity}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                  {playerTrophiesData.length > 8 && (
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: Colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: Colors.primary,
                    }}>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: Colors.background,
                      }}>
                        +{playerTrophiesData.length - 8}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </LinearGradient>
        </Card>
      </View>
    );
  };

  const renderPointsBreakdown = (entry: any) => {
    const { pointsBreakdown } = entry;
    return (
      <View style={{ 
        backgroundColor: Colors.surface, 
        borderRadius: 8, 
        padding: 12, 
        marginTop: 12,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
      }}>
        <View style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={{ color: Colors.text, fontSize: 13 }}>Presença ({entry.matches})</Text>
            <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
              +{pointsBreakdown.presence}
            </Text>
          </View>
          {pointsBreakdown.victories > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Vitória ({entry.wins})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.victories}
              </Text>
            </View>
          )}
          {pointsBreakdown.draws > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Empate ({entry.draws})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.draws}
              </Text>
            </View>
          )}
          {pointsBreakdown.goals > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Gol ({entry.goals})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.goals}
              </Text>
            </View>
          )}
          {pointsBreakdown.manOfTheMatch > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Craque do jogo ({entry.manOfTheMatchCount})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.manOfTheMatch}
              </Text>
            </View>
          )}
          {pointsBreakdown.monthlyPayment > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Mensalidade paga ({entry.monthlyPayments})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.monthlyPayment}
              </Text>
            </View>
          )}
          {pointsBreakdown.yellowCards < 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Cartão amarelo ({entry.yellowCards})</Text>
              <Text style={{ color: '#FF6B6B', fontWeight: 'bold', fontSize: 13 }}>
                {pointsBreakdown.yellowCards}
              </Text>
            </View>
          )}
          {pointsBreakdown.secondYellowCards < 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Expulsão por 2 amarelos ({entry.secondYellowCards})</Text>
              <Text style={{ color: '#FF0000', fontWeight: 'bold', fontSize: 13 }}>
                {pointsBreakdown.secondYellowCards}
              </Text>
            </View>
          )}
          {pointsBreakdown.redCards < 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Expulsão por vermelho direto ({entry.redCards})</Text>
              <Text style={{ color: '#FF0000', fontWeight: 'bold', fontSize: 13 }}>
                {pointsBreakdown.redCards}
              </Text>
            </View>
          )}
          {pointsBreakdown.trophies > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 0 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Taça ({entry.trophiesCount})</Text>
              <Text style={{ color: Colors.success, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.trophies}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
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
        }}>
          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            textAlign: 'center',
            marginBottom: 16,
          }}>
            Ranking
          </Text>

          {/* Tabs */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={() => setActiveTab('geral')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: activeTab === 'geral' ? Colors.primary : Colors.surface,
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: 'bold',
                color: activeTab === 'geral' ? Colors.background : Colors.text,
              }}>
                Geral
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('novos')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: activeTab === 'novos' ? Colors.primary : Colors.surface,
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: 'bold',
                color: activeTab === 'novos' ? Colors.background : Colors.text,
              }}>
                +Novos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('veteranos')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: activeTab === 'veteranos' ? Colors.primary : Colors.surface,
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: 'bold',
                color: activeTab === 'veteranos' ? Colors.background : Colors.text,
              }}>
                Veteranos
              </Text>
            </TouchableOpacity>
          </View>
          
          {/* Filtro de Pontos vs Artilharia vs Craque - apenas para categorias específicas */}
          {activeTab !== 'geral' && (
            <View style={{ 
              flexDirection: 'row', 
              gap: 8, 
              marginTop: 12,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: Colors.border,
            }}>
              <TouchableOpacity
                onPress={() => setRankingType('pontos')}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 6,
                  backgroundColor: rankingType === 'pontos' ? Colors.primary : 'transparent',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: rankingType === 'pontos' ? Colors.primary : Colors.border,
                }}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: rankingType === 'pontos' ? Colors.background : Colors.textSecondary,
                }}>
                  Pontos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setRankingType('artilharia')}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 6,
                  backgroundColor: rankingType === 'artilharia' ? Colors.primary : 'transparent',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: rankingType === 'artilharia' ? Colors.primary : Colors.border,
                }}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: rankingType === 'artilharia' ? Colors.background : Colors.textSecondary,
                }}>
                  Artilharia
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setRankingType('craque')}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 6,
                  backgroundColor: rankingType === 'craque' ? Colors.primary : 'transparent',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: rankingType === 'craque' ? Colors.primary : Colors.border,
                }}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: rankingType === 'craque' ? Colors.background : Colors.textSecondary,
                }}>
                  Craque
                </Text>
              </TouchableOpacity>
            </View>
          )}
          
          {/* Total de jogos - apenas para categorias específicas */}
          {activeTab !== 'geral' && (
            <View style={{ 
              marginTop: 12, 
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: Colors.border,
            }}>
              <Text style={{
                fontSize: 13,
                color: Colors.textSecondary,
                textAlign: 'center',
              }}>
                {getTotalMatchesByCategory()} {getTotalMatchesByCategory() === 1 ? 'jogo realizado' : 'jogos realizados'}
              </Text>
            </View>
          )}
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {isLoading ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 12 }}>
              <SkeletonRankingCard />
              <SkeletonRankingCard />
              <SkeletonRankingCard />
              <SkeletonRankingCard />
              <SkeletonRankingCard />
              <SkeletonRankingCard />
            </View>
          ) : (
            filteredRanking.length > 0 && (
            <Card style={{ marginHorizontal: 16, marginBottom: 16, marginTop: 16 }}>
              {filteredRanking.map((entry: any) => (
                <View 
                  key={entry.playerId}
                  ref={(ref) => { playerItemRefs.current[entry.playerId] = ref; }}
                >
                  <TouchableOpacity
                    onPress={() => toggleExpanded(entry.playerId)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}
                  >
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: Colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: Colors.primary,
                      }}>
                        {entry.position}
                      </Text>
                    </View>

                    {renderPlayerAvatar(entry.player, 50)}

                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: Colors.text,
                      }}>
                        {displayName(entry.player)}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                        <Text style={{
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: Colors.primary,
                        }}>
                          {rankingType === 'artilharia' ? entry.goals : rankingType === 'craque' ? entry.manOfTheMatchCount : entry.points}
                        </Text>
                        {rankingType === 'craque' ? (
                          <>
                            <Text style={{
                              fontSize: 11,
                              color: Colors.textSecondary,
                              marginLeft: 1,
                            }}>
                              x
                            </Text>
                            <Text style={{
                              fontSize: 11,
                              color: Colors.textSecondary,
                              marginLeft: 3,
                            }}>
                              craque
                            </Text>
                          </>
                        ) : (
                          <Text style={{
                            fontSize: 11,
                            color: Colors.textSecondary,
                            marginLeft: 3,
                          }}>
                            {rankingType === 'artilharia' 
                              ? (entry.goals === 1 ? 'gol' : 'gols')
                              : (entry.points === 1 ? 'pt' : 'pts')
                            }
                          </Text>
                        )}
                      </View>
                      <Text style={{
                        fontSize: 11,
                        color: Colors.textSecondary,
                        marginTop: 2,
                      }}>
                        {expandedPlayerId === entry.playerId ? '▼' : '▶'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {expandedPlayerId === entry.playerId && (
                    <>
                      {renderPointsBreakdown(entry)}
                      {renderPlayerCard(entry)}
                    </>
                  )}
                </View>
              ))}
            </Card>
          )
          )}

          {!isLoading && filteredRanking.length === 0 && (
            <Card style={{ margin: 16 }}>
              <Text style={{
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
                paddingVertical: 20,
              }}>
                Nenhum ranking disponível ainda
              </Text>
            </Card>
          )}
        </ScrollView>
      </View>
    </>
  );
}
