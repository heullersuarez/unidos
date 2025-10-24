import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';

export default function PlayersScreen() {
  const { players, user, deletePlayer } = useApp();
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  // Ordem personalizada de posições
  const positionOrder: Record<string, number> = {
    'Goleiro': 0,
    'Zagueiro': 1,
    'Lateral esquerdo': 2,
    'Lateral direito': 3,
    'Volante': 4,
    'Meio-campo': 5,
    'Atacante': 6,
  };

  // Ordenar jogadores por posição
  const sortedPlayers = [...players].sort((a, b) => {
    const posA = positionOrder[a.position || ''] ?? 99;
    const posB = positionOrder[b.position || ''] ?? 99;
    
    if (posA !== posB) {
      return posA - posB;
    }
    // Se tiverem a mesma posição, ordena por nome
    return a.fullName.localeCompare(b.fullName);
  });

  const handleDeletePlayer = (playerId: string, playerName: string) => {
    setDialog({
      visible: true,
      title: 'Excluir Jogador',
      message: `Tem certeza que deseja excluir ${playerName}?`,
      variant: 'destructive',
      onConfirm: async () => {
        setDialog({ visible: false, title: '' });
        setLoading(true);
        try {
          await deletePlayer(playerId);
          setDialog({ visible: true, title: 'Sucesso', message: 'Jogador excluído com sucesso', variant: 'success', single: true });
        } catch (error) {
          setDialog({ visible: true, title: 'Erro', message: 'Não foi possível excluir o jogador', variant: 'destructive', single: true });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const renderPlayerAvatar = (player: any, size: number = 50) => (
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

  if (!user?.isAdmin) {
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
              Acesso Negado
            </Text>
          </View>
          
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
            <Card>
              <Text style={{
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
                paddingVertical: 20,
              }}>
                Apenas administradores podem acessar esta funcionalidade
              </Text>
            </Card>
          </View>
        </View>
      </>
    );
  }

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
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              Gerenciar jogadores
            </Text>
          </View>
          
          <TouchableOpacity 
            onPress={() => router.push('/add-player')}
            style={{
              backgroundColor: Colors.primary,
              borderRadius: 20,
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="add" size={24} color={Colors.background} />
          </TouchableOpacity>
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
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              color: Colors.textSecondary,
              marginBottom: 16,
            }}>
              Total de jogadores: {players.length}
            </Text>

            {sortedPlayers.map((player, index) => (
              <View
                key={player.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: index < sortedPlayers.length - 1 ? 1 : 0,
                  borderBottomColor: Colors.border,
                }}
              >
                <TouchableOpacity
                  onPress={() => router.push(`/player-details?id=${player.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                  activeOpacity={0.7}
                >
                  {renderPlayerAvatar(player)}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: Colors.text,
                        marginBottom: 2,
                      }}>
                        {player.fullName}
                      </Text>
                      {player.isAdmin && (
                        <View style={{
                          backgroundColor: Colors.primary,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 8,
                          marginLeft: 8,
                        }}>
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '600',
                            color: Colors.background,
                          }}>
                            ADMIN
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={{
                      fontSize: 14,
                      color: Colors.textSecondary,
                    }}>
                      {player.position || 'Posição não definida'} • CPF: {player.cpf}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row' }}>
                  <TouchableOpacity
                    onPress={() => router.push(`/edit-player?id=${player.id}`)}
                    style={{
                      backgroundColor: Colors.surface,
                      borderRadius: 20,
                      width: 36,
                      height: 36,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 8,
                    }}
                  >
                    <Ionicons name="pencil" size={18} color={Colors.warning} />
                  </TouchableOpacity>

                  {!player.isAdmin && (
                    <TouchableOpacity
                      onPress={() => handleDeletePlayer(player.id, player.fullName)}
                      style={{
                        backgroundColor: Colors.surface,
                        borderRadius: 20,
                        width: 36,
                        height: 36,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      disabled={loading}
                    >
                      <Ionicons name="trash" size={18} color={Colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </Card>
        </ScrollView>
      </View>
    </>
  );
}
