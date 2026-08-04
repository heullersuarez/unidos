import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import { displayName } from '@/helpers/player';
import Dialog from '@/components/ui/Dialog';

type Category = 'novos' | 'veteranos';

export default function AssignTrophyScreen() {
  const { trophyId } = useLocalSearchParams<{ trophyId: string }>();
  const { user, players, trophies, playerTrophies, updatePlayerTrophyQuantity } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<Category>('novos');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [initialQuantities, setInitialQuantities] = useState<Record<string, number>>({});
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [quantityInput, setQuantityInput] = useState('1');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!user?.isAdmin || !trophyId) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 18, color: Colors.text }}>Acesso negado</Text>
      </View>
    );
  }

  const trophy = trophies.find(t => t.id === trophyId);
  if (!trophy) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 18, color: Colors.text }}>Taça não encontrada</Text>
      </View>
    );
  }

  useEffect(() => {
    const nextQuantities: Record<string, number> = {};

    playerTrophies
      .filter(pt => pt.trophyId === trophyId && pt.quantity > 0)
      .forEach(pt => {
        nextQuantities[pt.playerId] = pt.quantity;
      });

    setQuantities(nextQuantities);
    setInitialQuantities(nextQuantities);
  }, [playerTrophies, trophyId]);

  // Função para obter a quantidade de taças de um jogador
  const getPlayerTrophyQuantity = (playerId: string): number => {
    return quantities[playerId] || 0;
  };

  const hasChanges = useMemo(() => {
    const allPlayerIds = new Set([...Object.keys(initialQuantities), ...Object.keys(quantities)]);
    for (const playerId of allPlayerIds) {
      if ((initialQuantities[playerId] || 0) !== (quantities[playerId] || 0)) {
        return true;
      }
    }
    return false;
  }, [initialQuantities, quantities]);

  const filteredPlayers = players
    .filter(p => p.category === selectedCategory)
    .sort((a, b) => {
      // Primeiro ordenar por quantidade de taças (decrescente)
      const quantityA = getPlayerTrophyQuantity(a.id);
      const quantityB = getPlayerTrophyQuantity(b.id);
      
      if (quantityB !== quantityA) {
        return quantityB - quantityA;
      }
      
      // Se a quantidade for igual, ordenar alfabeticamente pelo nome
      return a.fullName.localeCompare(b.fullName);
    });

  const togglePlayer = (playerId: string) => {
    const currentQuantity = getPlayerTrophyQuantity(playerId);

    if (currentQuantity > 0) {
      setQuantities(prev => ({ ...prev, [playerId]: 0 }));
    } else {
      setQuantities(prev => ({ ...prev, [playerId]: 1 }));
    }
  };

  const handleLongPress = (playerId: string) => {
    const currentQuantity = getPlayerTrophyQuantity(playerId);
    setSelectedPlayerId(playerId);
    setQuantityInput(currentQuantity.toString());
    setShowQuantityDialog(true);
  };

  const handleQuantityUpdate = async () => {
    if (!selectedPlayerId) return;

    const quantity = parseInt(quantityInput) || 0;
    if (quantity < 0) {
      setErrorMessage('A quantidade não pode ser negativa.');
      return;
    }

    setQuantities(prev => ({ ...prev, [selectedPlayerId]: quantity }));
    setShowQuantityDialog(false);
    setSelectedPlayerId(null);
    setQuantityInput('1');
  };

  const handleSaveChanges = async () => {
    if (!hasChanges) {
      setInfoMessage('Nenhuma alteração para salvar.');
      return;
    }

    setIsSaving(true);

    try {
      const allPlayerIds = new Set([...Object.keys(initialQuantities), ...Object.keys(quantities)]);
      const changedPlayerIds = Array.from(allPlayerIds).filter(
        playerId => (initialQuantities[playerId] || 0) !== (quantities[playerId] || 0)
      );

      for (const playerId of changedPlayerIds) {
        await updatePlayerTrophyQuantity(playerId, trophyId, quantities[playerId] || 0);
      }

      setInitialQuantities({ ...quantities });
      router.replace({
        pathname: '/trophies',
        params: { success: 'Alterações salvas com sucesso!' },
      });
    } catch (error) {
      setErrorMessage('Não foi possível salvar as alterações.');
    } finally {
      setIsSaving(false);
    }
  };





  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        {/* Header */}
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Associar taça
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        >
          {/* Trophy Info */}
          <Card style={{ padding: 16, marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: Colors.surface,
                marginRight: 16,
                overflow: 'hidden',
              }}>
                <Image
                  source={{ uri: trophy.imageUrl }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </View>
              
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  {trophy.name}
                </Text>
                
                {trophy.hasPoints && (
                  <View style={{
                    backgroundColor: Colors.primary,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 12,
                    alignSelf: 'flex-start',
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: Colors.background,
                    }}>
                      +{trophy.points} pontos
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Card>

          {/* Category Tabs */}
          <View style={{
            flexDirection: 'row',
            backgroundColor: Colors.surface,
            borderRadius: 12,
            padding: 4,
            marginBottom: 16,
          }}>
            <TouchableOpacity
              onPress={() => setSelectedCategory('novos')}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 8,
                backgroundColor: selectedCategory === 'novos' ? Colors.primary : 'transparent',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedCategory === 'novos' ? Colors.background : Colors.text,
                textAlign: 'center',
              }}>
                +Novos
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setSelectedCategory('veteranos')}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 8,
                backgroundColor: selectedCategory === 'veteranos' ? Colors.primary : 'transparent',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedCategory === 'veteranos' ? Colors.background : Colors.text,
                textAlign: 'center',
              }}>
                Veteranos
              </Text>
            </TouchableOpacity>
          </View>

          {/* Players list */}
          <View style={{ gap: 8, marginBottom: 24 }}>
            {filteredPlayers.map((player) => {
              const isSelected = getPlayerTrophyQuantity(player.id) > 0;
              const currentTrophyQuantity = getPlayerTrophyQuantity(player.id);
              const displayQuantity = currentTrophyQuantity > 0 ? currentTrophyQuantity : 0;
              
              return (
                <TouchableOpacity
                  key={player.id}
                  onPress={() => togglePlayer(player.id)}
                  onLongPress={() => handleLongPress(player.id)}
                  delayLongPress={500}
                >
                  <Card style={{
                    padding: 16,
                    borderWidth: isSelected ? 2 : 0,
                    borderColor: isSelected ? Colors.primary : 'transparent',
                    backgroundColor: isSelected ? `${Colors.primary}15` : Colors.surface,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{
                        width: 60,
                        height: 50,
                        marginRight: 16,
                        position: 'relative',
                        alignItems: 'flex-start',
                        justifyContent: 'center',
                      }}>
                        <View style={{
                          width: 50,
                          height: 50,
                          borderRadius: 25,
                          backgroundColor: Colors.background,
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}>
                          {player.profilePhoto ? (
                            <Image
                              source={{ uri: player.profilePhoto }}
                              style={{ width: '100%', height: '100%' }}
                              resizeMode="cover"
                            />
                          ) : (
                            <Text style={{
                              fontSize: 18,
                              fontWeight: 'bold',
                              color: Colors.primary,
                            }}>
                              {player.fullName.charAt(0).toUpperCase()}
                            </Text>
                          )}
                        </View>
                        
                        {/* Badge de quantidade de taças */}
                        {displayQuantity > 0 && (
                          <View style={{
                            position: 'absolute',
                            top: -2,
                            right: 8,
                            backgroundColor: Colors.primary,
                            borderRadius: 10,
                            minWidth: 20,
                            height: 20,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: 2,
                            borderColor: Colors.background,
                          }}>
                            <Text style={{
                              fontSize: 10,
                              fontWeight: 'bold',
                              color: Colors.background,
                            }}>
                              {displayQuantity}
                            </Text>
                          </View>
                        )}
                      </View>
                      
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: Colors.text,
                          marginBottom: 2,
                        }}>
                          {displayName(player)}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: Colors.textMuted,
                        }}>
                          #{player.jerseyNumber} • {player.position || 'Sem posição'}
                        </Text>
                      </View>

                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: isSelected ? Colors.primary : Colors.border,
                        backgroundColor: isSelected ? Colors.primary : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {isSelected && (
                          <Ionicons name="checkmark" size={16} color={Colors.background} />
                        )}
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={handleSaveChanges}
            disabled={isSaving || !hasChanges}
            style={{
              backgroundColor: isSaving || !hasChanges ? Colors.border : Colors.primary,
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <Text style={{
              color: Colors.background,
              fontSize: 16,
              fontWeight: '700',
            }}>
              {isSaving ? 'Salvando...' : 'Salvar alterações'}
            </Text>
          </TouchableOpacity>

          {/* Diálogo de quantidade */}
          <Dialog
            visible={showQuantityDialog}
            title="Quantidade de taças"
            message="Digite a quantidade de taças para este jogador:"
            confirmText="Confirmar"
            cancelText="Cancelar"
            onConfirm={handleQuantityUpdate}
            onCancel={() => setShowQuantityDialog(false)}
            content={
              <View style={{ marginVertical: 16 }}>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 4,
                    padding: 12,
                    fontSize: 16,
                    color: Colors.text,
                    backgroundColor: Colors.background,
                    textAlign: 'center',
                  }}
                  value={quantityInput}
                  onChangeText={setQuantityInput}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  autoFocus
                  selectTextOnFocus
                />
              </View>
            }
          />

          <Dialog
            visible={!!errorMessage}
            title="Erro"
            message={errorMessage ?? ''}
            variant="destructive"
            singleButton
            onConfirm={() => setErrorMessage(null)}
            onCancel={() => setErrorMessage(null)}
          />

          <Dialog
            visible={!!infoMessage}
            title="Sem alterações"
            message={infoMessage ?? ''}
            variant="info"
            singleButton
            onConfirm={() => setInfoMessage(null)}
            onCancel={() => setInfoMessage(null)}
          />
        </ScrollView>
      </View>
    </>
  );
}
