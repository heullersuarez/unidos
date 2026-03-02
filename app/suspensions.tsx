import React, { useMemo, useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { format, parseISO } from 'date-fns';
import { displayName } from '@/helpers/player';
import { Skeleton, SkeletonListItem } from '@/components/Skeleton';

export default function SuspensionsScreen() {
  const { suspensions, players, user, deleteSuspension } = useApp();
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [activeTab, setActiveTab] = useState<'novos' | 'veteranos'>('novos');

  useEffect(() => {
    if (suspensions.length >= 0 && players.length >= 0) {
      setIsLoading(false);
    }
  }, [suspensions, players]);

  const getReasonLabel = (reason: string) => {
    const labels: Record<string, string> = {
      'permanente': 'Permanente',
      'saida_sem_debitos': 'Saída sem débitos',
      'saida_com_debitos': 'Saída com débitos',
      'machucado': 'Machucado',
    };
    return labels[reason] || reason;
  };

  const handleDeleteSuspension = (suspensionId: string, playerName: string) => {
    setDialog({
      visible: true,
      title: 'Remover Desligamento',
      message: `Tem certeza que deseja remover o desligamento de ${playerName}?`,
      variant: 'destructive',
      onConfirm: async () => {
        setDialog({ visible: false, title: '' });
        setLoading(true);
        try {
          await deleteSuspension(suspensionId);
          setDialog({ visible: true, title: 'Sucesso', message: 'Desligamento removido com sucesso', variant: 'success', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
        } catch (error) {
          setDialog({ visible: true, title: 'Erro', message: 'Não foi possível remover o desligamento', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
        } finally {
          setLoading(false);
        }
      },
    });
  };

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
        </View>
      </>
    );
  }

  const filteredSuspensions = useMemo(() => {
    return suspensions.filter(s => {
      const player = players.find(p => p.id === s.playerId);
      return player?.category === activeTab;
    });
  }, [suspensions, players, activeTab]);

  const sortedSuspensions = useMemo(() => {
    return [...filteredSuspensions].sort((a, b) => {
      const playerA = players.find(p => p.id === a.playerId);
      const playerB = players.find(p => p.id === b.playerId);
      return (playerA?.fullName || '').localeCompare(playerB?.fullName || '');
    });
  }, [filteredSuspensions, players]);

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
              Desligamentos
            </Text>
          </View>
          
          {/** header add removed; using floating action button below */}
        </View>

        {/* Tabs de Categoria */}
        <View style={{
          flexDirection: 'row',
          backgroundColor: Colors.surface,
          paddingHorizontal: 16,
          paddingBottom: 8,
          gap: 8,
        }}>
          <TouchableOpacity
            onPress={() => setActiveTab('novos')}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: activeTab === 'novos' ? Colors.primary : Colors.background,
              alignItems: 'center',
            }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: activeTab === 'novos' ? Colors.background : Colors.text,
            }}>
              +Novos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('veteranos')}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: activeTab === 'veteranos' ? Colors.primary : Colors.background,
              alignItems: 'center',
            }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: activeTab === 'veteranos' ? Colors.background : Colors.text,
            }}>
              Veteranos
            </Text>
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
            confirmText={dialog.single ? 'OK' : 'Remover'}
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          {isLoading ? (
            <Card>
              <Skeleton width={200} height={16} style={{ marginBottom: 16 }} />
              <View style={{ gap: 12 }}>
                {[...Array(5)].map((_, i) => (
                  <SkeletonListItem key={i} />
                ))}
              </View>
            </Card>
          ) : sortedSuspensions.length === 0 ? (
            <Card>
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <Ionicons name="people-outline" size={64} color={Colors.textSecondary} style={{ marginBottom: 16 }} />
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: Colors.text,
                  marginBottom: 8,
                  textAlign: 'center',
                }}>
                  Nenhum desligamento cadastrado
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                  textAlign: 'center',
                  marginBottom: 24,
                }}>
                  {activeTab === 'novos' ? '+Novos' : 'Veteranos'}
                </Text>
                {user?.isAdmin && (
                  <Button
                    title="Cadastrar desligamento"
                    onPress={() => router.push('/add-suspension-category')}
                  />
                )}
              </View>
            </Card>
          ) : (
            <Card>
              <Text style={{
                fontSize: 16,
                color: Colors.textSecondary,
                marginBottom: 16,
              }}>
                {activeTab === 'novos' ? '+Novos' : 'Veteranos'}: {sortedSuspensions.length} {sortedSuspensions.length === 1 ? 'desligamento' : 'desligamentos'}
              </Text>

              {sortedSuspensions.map((suspension, index) => {
                const player = players.find(p => p.id === suspension.playerId);
                if (!player) return null;

                const onReinstate = () => {
                  let message = '';
                  let confirmText = 'Reativar';
                  const nameToShow = displayName(player);
                  if (suspension.reason === 'machucado') {
                    message = `Confirmar retorno de ${nameToShow} após recuperação?`;
                  } else if (suspension.reason === 'saida_sem_debitos') {
                    message = `Deseja reativar ${nameToShow}?`;
                  } else if (suspension.reason === 'saida_com_debitos') {
                    message = `Confirmar retorno de ${nameToShow} após resolver a situação financeira?`;
                  } else {
                    message = `Deseja reativar ${nameToShow}?`;
                  }

                  setDialog({
                    visible: true,
                    title: 'Reativar jogador',
                    message,
                    variant: 'warning',
                    onConfirm: async () => {
                      setDialog({ visible: false, title: '' });
                      setLoading(true);
                      try {
                        await deleteSuspension(suspension.id);
                        setDialog({ visible: true, title: 'Sucesso', message: `${displayName(player)} foi reativado.`, variant: 'success', single: true });
                      } catch (error) {
                        setDialog({ visible: true, title: 'Erro', message: 'Não foi possível reativar o jogador', variant: 'destructive', single: true });
                      } finally {
                        setLoading(false);
                      }
                    },
                  });
                };

                return (
                  <View
                    key={suspension.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      borderBottomWidth: index < sortedSuspensions.length - 1 ? 1 : 0,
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
                        marginBottom: 2,
                      }}>
                        {getReasonLabel(suspension.reason)}
                      </Text>
                      {/* Valor de débito removido do cadastro; não exibir */}
                      <Text style={{
                        fontSize: 12,
                        color: Colors.textMuted,
                      }}>
                        {format(parseISO(suspension.createdAt), 'dd/MM/yyyy')}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row' }}>
                      {suspension.reason !== 'permanente' && (
                        <TouchableOpacity
                          onPress={onReinstate}
                          style={{
                            backgroundColor: Colors.surface,
                            borderRadius: 20,
                            width: 36,
                            height: 36,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 8,
                          }}
                          disabled={loading}
                        >
                          <Ionicons name="refresh" size={18} color={Colors.primary} />
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        onPress={() => handleDeleteSuspension(suspension.id, displayName(player))}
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
                    </View>
                  </View>
                );
              })}
            </Card>
          )}
        </ScrollView>

        {user?.isAdmin && (
          <TouchableOpacity
            onPress={() => router.push('/add-suspension-category')}
            style={{
              position: 'absolute',
              right: 24,
              bottom: 90,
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
    </>
  );
}
