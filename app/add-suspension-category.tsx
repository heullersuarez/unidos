
import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { displayName } from '@/helpers/player';


export default function AddSuspensionCategoryScreen() {
  const { players, suspensions } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<'novos' | 'veteranos'>('novos');
  const [searchQuery, setSearchQuery] = useState('');

  // Jogadores da categoria que ainda não estão afastados
  const availablePlayers = players.filter(player => {
    const matchesCategory = player.category === selectedCategory;
    const isNotSuspended = !suspensions.some(s => s.playerId === player.id);
    const q = searchQuery.toLowerCase().trim();
    const queryDigits = q.replace(/\D+/g, '');
    const nameToCheck = displayName(player).toLowerCase();
    const matchesSearch = 
      nameToCheck.includes(q) ||
      (player.position?.toLowerCase().includes(q) ?? false) ||
      (queryDigits ? String(player.jerseyNumber ?? '').includes(queryDigits) : false);
    return matchesCategory && isNotSuspended && matchesSearch;
  }).sort((a, b) => displayName(a).localeCompare(displayName(b)));

  const handleSelectPlayer = (playerId: string) => {
    router.push({
      pathname: '/add-suspension-reason',
      params: { category: selectedCategory, playerId },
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
            Adicionar desligamento
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
        >
          <Card>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Selecione a Categoria
            </Text>

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <TouchableOpacity
                onPress={() => setSelectedCategory('novos')}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: selectedCategory === 'novos' ? Colors.primary : Colors.border,
                  backgroundColor: selectedCategory === 'novos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: selectedCategory === 'novos' ? Colors.primary : Colors.text,
                }}>
                  +Novos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedCategory('veteranos')}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: selectedCategory === 'veteranos' ? Colors.primary : Colors.border,
                  backgroundColor: selectedCategory === 'veteranos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: selectedCategory === 'veteranos' ? Colors.primary : Colors.text,
                }}>
                  Veteranos
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              placeholder="Buscar por nome, posição ou camisa"
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon="search"
            />

            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              marginVertical: 12,
            }}>
              {selectedCategory === 'novos' ? '+Novos' : 'Veteranos'} - {availablePlayers.length} {availablePlayers.length === 1 ? 'jogador disponível' : 'jogadores disponíveis'}
            </Text>

            {availablePlayers.length === 0 ? (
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
            ) : (
              <>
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
              </>
            )}
          </Card>
        </ScrollView>
      </View>
    </>
  );
}
