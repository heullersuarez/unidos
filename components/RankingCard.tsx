import React from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { RankingEntry } from '@/types';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';

interface RankingCardProps {
  ranking: RankingEntry[];
}

export default function RankingCard({ ranking }: RankingCardProps) {
  const router = useRouter();
  const getMedalColor = (position: number) => {
    if (position === 1) return '#FFD700'; // Ouro
    if (position === 2) return '#C0C0C0'; // Prata
    if (position === 3) return '#CD7F32'; // Bronze
    return Colors.border;
  };

  if (ranking.length === 0) {
    return (
      <Card>
        <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
          Nenhum ranking disponível
        </Text>
      </Card>
    );
  }

  return (
    <Card style={{ marginHorizontal: 16 }}>
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: Colors.text,
          textAlign: 'center',
        }}>
          Ranking geral
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 8 }}
      >
        {ranking.map((entry) => (
          <TouchableOpacity
            key={entry.playerId}
            onPress={() => router.push({
              pathname: '/(tabs)/ranking',
              params: { playerId: entry.playerId }
            })}
            style={{
              alignItems: 'center',
              marginHorizontal: 8,
              minWidth: 80,
            }}
          >
            <View style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: Colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 8,
              borderWidth: 2,
              borderColor: getMedalColor(entry.position),
            }}>
              {entry.player.profilePhoto ? (
                <Image
                  source={{ uri: entry.player.profilePhoto }}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                  }}
                />
              ) : (
                <Text style={{
                  fontSize: 20,
                  fontWeight: 'bold',
                  color: Colors.primary,
                }}>
                  {entry.player.fullName.charAt(0).toUpperCase()}
                </Text>
              )}
              
              <View style={{
                position: 'absolute',
                top: -6,
                right: -6,
                backgroundColor: Colors.primary,
                borderRadius: 12,
                minWidth: 24,
                height: 24,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: Colors.background,
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: 'bold',
                  color: Colors.background,
                }}>
                  {entry.position}
                </Text>
              </View>
            </View>

            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: Colors.text,
              textAlign: 'center',
              marginBottom: 4,
            }} numberOfLines={2}>
              {entry.player.fullName.split(' ')[0]}
            </Text>

            <Text style={{
              fontSize: 14,
              fontWeight: 'bold',
              color: Colors.primary,
              textAlign: 'center',
            }}>
              {entry.points}pts
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Card>
  );
}
