import React from 'react';
import { ScrollView, View, Text, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '@/contexts/AppContext';
import { getTopThreePlayers, getRemainingPlayers } from '@/utils/ranking';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';

export default function RankingScreen() {
  const { ranking } = useApp();
  const topThree = getTopThreePlayers(ranking);
  const remainingPlayers = getRemainingPlayers(ranking);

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

  const getPodiumColor = (position: number) => {
    switch (position) {
      case 1: return '#FFD700';
      case 2: return '#C0C0C0';
      case 3: return '#CD7F32';
      default: return Colors.border;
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
        }}>
          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            textAlign: 'center',
          }}>
            Ranking geral
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {topThree.length > 0 && (
            <Card style={{ margin: 16 }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingVertical: 20,
              }}>
                {topThree[1] && (
                  <View style={{ alignItems: 'center', marginHorizontal: 10 }}>
                    <View style={{
                      backgroundColor: getPodiumColor(2),
                      borderRadius: 20,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      marginBottom: 8,
                    }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: Colors.background,
                      }}>
                        2°
                      </Text>
                    </View>
                    {renderPlayerAvatar(topThree[1].player, 70)}
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: Colors.text,
                      textAlign: 'center',
                      marginTop: 8,
                      marginBottom: 4,
                    }} numberOfLines={2}>
                      {topThree[1].player.fullName}
                    </Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: Colors.primary,
                    }}>
                      {topThree[1].points}pts
                    </Text>
                  </View>
                )}

                {topThree[0] && (
                  <View style={{ alignItems: 'center', marginHorizontal: 10 }}>
                    <View style={{
                      backgroundColor: getPodiumColor(1),
                      borderRadius: 20,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      marginBottom: 8,
                    }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: Colors.background,
                      }}>
                        1°
                      </Text>
                    </View>
                    {renderPlayerAvatar(topThree[0].player, 90)}
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: Colors.text,
                      textAlign: 'center',
                      marginTop: 8,
                      marginBottom: 4,
                    }} numberOfLines={2}>
                      {topThree[0].player.fullName}
                    </Text>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: 'bold',
                      color: Colors.primary,
                    }}>
                      {topThree[0].points}pts
                    </Text>
                  </View>
                )}

                {topThree[2] && (
                  <View style={{ alignItems: 'center', marginHorizontal: 10 }}>
                    <View style={{
                      backgroundColor: getPodiumColor(3),
                      borderRadius: 20,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      marginBottom: 8,
                    }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: Colors.background,
                      }}>
                        3°
                      </Text>
                    </View>
                    {renderPlayerAvatar(topThree[2].player, 70)}
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: Colors.text,
                      textAlign: 'center',
                      marginTop: 8,
                      marginBottom: 4,
                    }} numberOfLines={2}>
                      {topThree[2].player.fullName}
                    </Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: Colors.primary,
                    }}>
                      {topThree[2].points}pts
                    </Text>
                  </View>
                )}
              </View>
            </Card>
          )}

          {remainingPlayers.length > 0 && (
            <Card style={{ marginHorizontal: 16, marginBottom: 16 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 16,
              }}>
                Demais Posições
              </Text>

              {remainingPlayers.map((entry) => (
                <View
                  key={entry.playerId}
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
                      marginBottom: 2,
                    }}>
                      {entry.player.fullName}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: Colors.textSecondary,
                    }}>
                      {entry.matches} jogos • {entry.goals} gols
                    </Text>
                  </View>

                  <Text style={{
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {entry.points}
                  </Text>
                </View>
              ))}
            </Card>
          )}

          {ranking.length === 0 && (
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
