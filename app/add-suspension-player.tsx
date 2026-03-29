import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { displayName } from '@/helpers/player';

export default function AddSuspensionPlayerScreen() {
  const { category } = useLocalSearchParams<{ category: 'novos' | 'veteranos' }>();
  const { players, suspensions } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  // Jogadores da categoria que ainda não estão afastados
  const availablePlayers = players.filter(player => {
    const matchesCategory = player.category === category;
    const isNotSuspended = !suspensions.some(s => s.playerId === player.id);
    const q = searchQuery.toLowerCase().trim();
    const queryDigits = q.replace(/\D+/g, '');
    const name = displayName(player).toLowerCase();
    const matchesSearch = 
      name.includes(q) ||
      (player.position?.toLowerCase().includes(q) ?? false) ||
      (queryDigits ? String(player.jerseyNumber ?? '').includes(queryDigits) : false);
    
    return matchesCategory && isNotSuspended && matchesSearch;
  }).sort((a, b) => displayName(a).localeCompare(displayName(b)));

  const handleSelectPlayer = (playerId: string) => {
    router.push({
      pathname: '/add-suspension-reason',
      params: { category, playerId },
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
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Selecionar Jogador
          </Text>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <Input
            placeholder="Buscar por nome, posição ou camisa"
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon="search"
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
        >
          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            marginBottom: 12,
          }}>
            {category === 'novos' ? '+Novos' : 'Veteranos'} - {availablePlayers.length} {availablePlayers.length === 1 ? 'jogador disponível' : 'jogadores disponíveis'}
          </Text>

          {availablePlayers.length === 0 ? (
            <Card>
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <Ionicons name="people-outline" size={48} color={Colors.textSecondary} style={{ marginBottom: 12 }} />
                <Text style={{
                  fontSize: 16,
                  color: Colors.textSecondary,
                  textAlign: 'center',
                }}>
                  {searchQuery
                    ? 'Nenhum jogador encontrado'
                    : 'Não há jogadores disponíveis nesta categoria'}
                </Text>
              </View>
            </Card>
          ) : (
            <Card>
              {availablePlayers.map((player, index) => (
                <TouchableOpacity
                  key={player.id}
                  onPress={() => handleSelectPlayer(player.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 16,
                    borderBottomWidth: index < availablePlayers.length - 1 ? 1 : 0,
                    borderBottomColor: Colors.border,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: Colors.text,
                      marginBottom: 4,
                    }}>
                      {displayName(player)}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: Colors.textSecondary,
                    }}>
                      {player.position} • {player.jerseyNumber}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </Card>
          )}
        </ScrollView>
      </View>
    </>
  );
}
