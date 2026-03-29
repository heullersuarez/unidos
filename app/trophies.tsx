import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { Skeleton, SkeletonCircle } from '@/components/Skeleton';

export default function TrophiesScreen() {
  const { user, trophies, deleteTrophy } = useApp();
  const [selectedTrophy, setSelectedTrophy] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (trophies.length >= 0) {
      setIsLoading(false);
    }
  }, [trophies]);

  if (!user?.isAdmin) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 18, color: Colors.text }}>Acesso negado</Text>
      </View>
    );
  }

  const handleDeleteTrophy = (trophyId: string) => {
    setSelectedTrophy(trophyId);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (selectedTrophy) {
      try {
        await deleteTrophy(selectedTrophy);
        setShowDeleteDialog(false);
        setSelectedTrophy(null);
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível excluir a taça.');
      }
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
            Taças
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <View style={{ gap: 12 }}>
              {[...Array(4)].map((_, i) => (
                <Card key={i} style={{ padding: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <SkeletonCircle size={60} style={{ marginRight: 16 }} />
                    <View style={{ flex: 1 }}>
                      <Skeleton width={150} height={16} style={{ marginBottom: 8 }} />
                      <Skeleton width={80} height={20} />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Skeleton width={36} height={36} style={{ borderRadius: 20 }} />
                      <Skeleton width={36} height={36} style={{ borderRadius: 20 }} />
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          ) : trophies.length === 0 ? (
            <Card style={{ padding: 24, alignItems: 'center' }}>
              <Ionicons name="trophy-outline" size={48} color={Colors.textMuted} style={{ marginBottom: 16 }} />
              <Text style={{ fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: 8 }}>
                Nenhuma taça cadastrada
              </Text>
              <Text style={{ fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginBottom: 16 }}>
                Adicione taças para reconhecer conquistas dos jogadores
              </Text>
              <TouchableOpacity
                style={{
                  backgroundColor: Colors.primary,
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  borderRadius: 8,
                }}
                onPress={() => router.push('/add-trophy')}
              >
                <Text style={{ color: Colors.background, fontWeight: '600' }}>
                  Adicionar taça
                </Text>
              </TouchableOpacity>
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              {trophies.map((trophy) => (
                <TouchableOpacity
                  key={trophy.id}
                  onPress={() => router.push({ pathname: '/assign-trophy', params: { trophyId: trophy.id } })}
                >
                  <Card style={{ padding: 16 }}>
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
                        fontSize: 16,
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

                    <View style={{ flexDirection: 'row' }}>
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/edit-trophy', params: { trophyId: trophy.id } })}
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
                      
                      <TouchableOpacity
                        onPress={() => handleDeleteTrophy(trophy.id)}
                        style={{
                          backgroundColor: Colors.surface,
                          borderRadius: 20,
                          width: 36,
                          height: 36,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="trash" size={18} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Dialog
            visible={showDeleteDialog}
            title="Excluir taça"
            message="Tem certeza que deseja excluir esta taça? Esta ação não pode ser desfeita e removerá a taça de todos os jogadores."
            variant="destructive"
            confirmText="Excluir"
            cancelText="Cancelar"
            onConfirm={confirmDelete}
            onCancel={() => {
              setShowDeleteDialog(false);
              setSelectedTrophy(null);
            }}
          />
        </ScrollView>

        {/* Botão flutuante para adicionar taça */}
        <TouchableOpacity
          onPress={() => router.push('/add-trophy')}
          style={{
            position: 'absolute',
            bottom: 90,
            right: 24,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: Colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
          }}
        >
          <Ionicons name="add" size={28} color={Colors.background} />
        </TouchableOpacity>
      </View>
    </>
  );
}
