import React from 'react';
import { ScrollView, View, Text, Image, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';

export default function RankingScreen() {
  const { ranking } = useApp();
  const [expandedPlayerId, setExpandedPlayerId] = React.useState<string | null>(null);

  const toggleExpanded = (playerId: string) => {
    setExpandedPlayerId(expandedPlayerId === playerId ? null : playerId);
  };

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
            <Text style={{ color: Colors.text, fontSize: 13 }}>Presença</Text>
            <Text style={{ color: Colors.primary, fontWeight: 'bold', fontSize: 13 }}>
              +{pointsBreakdown.presence}
            </Text>
          </View>
          {pointsBreakdown.victories > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Vitórias ({entry.wins})</Text>
              <Text style={{ color: Colors.primary, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.victories}
              </Text>
            </View>
          )}
          {pointsBreakdown.draws > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Empates ({entry.draws})</Text>
              <Text style={{ color: Colors.primary, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.draws}
              </Text>
            </View>
          )}
          {pointsBreakdown.goals > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Gols marcados ({entry.goals})</Text>
              <Text style={{ color: Colors.primary, fontWeight: 'bold', fontSize: 13 }}>
                +{pointsBreakdown.goals}
              </Text>
            </View>
          )}
          {pointsBreakdown.yellowCards < 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Cartões amarelos ({entry.yellowCards})</Text>
              <Text style={{ color: '#FF6B6B', fontWeight: 'bold', fontSize: 13 }}>
                {pointsBreakdown.yellowCards}
              </Text>
            </View>
          )}
          {pointsBreakdown.redCards < 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 0 }}>
              <Text style={{ color: Colors.text, fontSize: 13 }}>Cartões vermelhos ({entry.redCards})</Text>
              <Text style={{ color: '#FF0000', fontWeight: 'bold', fontSize: 13 }}>
                {pointsBreakdown.redCards}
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
          }}>
            Ranking geral
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {ranking.length > 0 && (
            <Card style={{ marginHorizontal: 16, marginBottom: 16, marginTop: 16 }}>
              {ranking.map((entry: any) => (
                <View key={entry.playerId}>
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

                    <View style={{ alignItems: 'center' }}>
                      <Text style={{
                        fontSize: 18,
                        fontWeight: 'bold',
                        color: Colors.primary,
                      }}>
                        {entry.points}
                      </Text>
                      <Text style={{
                        fontSize: 11,
                        color: Colors.textSecondary,
                        marginTop: 2,
                      }}>
                        {expandedPlayerId === entry.playerId ? '▼' : '▶'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {expandedPlayerId === entry.playerId && renderPointsBreakdown(entry)}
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
