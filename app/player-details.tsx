import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, parseISO, differenceInYears } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';

export default function PlayerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, user } = useApp();

  const player = players.find(p => p.id === id);

  if (!player) {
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
              Jogador não encontrado
            </Text>
          </View>
        </View>
      </>
    );
  }

  const age = differenceInYears(new Date(), parseISO(player.birthDate));
  const formattedBirthDate = format(parseISO(player.birthDate), 'dd/MM/yyyy');

  const InfoItem = ({ icon, label, value }: { icon: string, label: string, value: string }) => (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
    }}>
      <Ionicons name={icon as any} size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 14,
          color: Colors.textSecondary,
          marginBottom: 2,
        }}>
          {label}
        </Text>
        <Text style={{
          fontSize: 16,
          color: Colors.text,
          fontWeight: '500',
        }}>
          {value}
        </Text>
      </View>
    </View>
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
              Detalhes do Jogador
            </Text>
          </View>

          {user?.isAdmin && (
            <TouchableOpacity 
              onPress={() => router.push(`/edit-player?id=${player.id}`)}
              style={{
                backgroundColor: Colors.primary,
                borderRadius: 20,
                width: 40,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="pencil" size={20} color={Colors.background} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Card style={{ marginBottom: 16 }}>
            <View style={{ alignItems: 'center', paddingVertical: 8 }}>
              <View style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: Colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
                borderWidth: 3,
                borderColor: Colors.primary,
              }}>
                {player.profilePhoto ? (
                  <Image
                    source={{ uri: player.profilePhoto }}
                    style={{
                      width: 94,
                      height: 94,
                      borderRadius: 47,
                    }}
                  />
                ) : (
                  <Text style={{
                    fontSize: 36,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {player.fullName.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 4,
                textAlign: 'center',
              }}>
                {player.fullName}
              </Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {player.position && (
                  <View style={{
                    backgroundColor: Colors.primary,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12,
                    marginRight: 8,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: Colors.background,
                    }}>
                      {player.position.toUpperCase()}
                    </Text>
                  </View>
                )}
                
                {player.isAdmin && (
                  <View style={{
                    backgroundColor: Colors.warning,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: Colors.background,
                    }}>
                      ADMINISTRADOR
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Informações Pessoais
            </Text>

            <InfoItem
              icon="card-outline"
              label="CPF"
              value={player.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
            />

            <InfoItem
              icon="calendar-outline"
              label="Data de Nascimento"
              value={`${formattedBirthDate} (${age} anos)`}
            />

            {player.phoneNumber && (
              <InfoItem
                icon="call-outline"
                label="Telefone"
                value={player.phoneNumber}
              />
            )}

            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
            }}>
              <Ionicons name="time-outline" size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginBottom: 2,
                }}>
                  Membro desde
                </Text>
                <Text style={{
                  fontSize: 16,
                  color: Colors.text,
                  fontWeight: '500',
                }}>
                  {format(parseISO(player.createdAt), 'dd/MM/yyyy')}
                </Text>
              </View>
            </View>
          </Card>

          {user?.isAdmin && (
            <Card>
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 16,
              }}>
                Informações Administrativas
              </Text>

              <InfoItem
                icon="key-outline"
                label="ID do Sistema"
                value={player.id}
              />

              <InfoItem
                icon="shield-outline"
                label="Tipo de Usuário"
                value={player.isAdmin ? 'Administrador' : 'Jogador'}
              />

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
              }}>
                <Ionicons name="refresh-outline" size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    color: Colors.textSecondary,
                    marginBottom: 2,
                  }}>
                    Última atualização
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: Colors.text,
                    fontWeight: '500',
                  }}>
                    {format(parseISO(player.updatedAt), 'dd/MM/yyyy HH:mm')}
                  </Text>
                </View>
              </View>
            </Card>
          )}
        </ScrollView>
      </View>
    </>
  );
}
