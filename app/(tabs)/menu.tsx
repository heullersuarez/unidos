import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { DevTools } from '@/utils/devTools';

export default function MenuScreen() {
  const { user, logout, players } = useApp();
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [loading, setLoading] = useState(false);
  
  const player = players.find(p => p.id === user?.id);

  const handleLogout = () => {
    setDialog({
      visible: true,
      title: 'Sair',
      message: 'Tem certeza que deseja sair da sua conta?',
      variant: 'destructive',
      onConfirm: async () => {
        setDialog({ visible: false, title: '' });
        await logout();
        router.replace('/(auth)/login');
      },
    });
  };

  const handleResetData = () => {
    setDialog({
      visible: true,
      title: 'Resetar dados',
      message: 'Isso irá apagar todos os dados e recriar súmulas de exemplo atualizadas. Tem certeza?',
      variant: 'warning',
      onConfirm: async () => {
        setLoading(true);
        setDialog({ visible: false, title: '' });
        try {
          await DevTools.resetAllData();
          setDialog({
            visible: true,
            title: 'Sucesso',
            message: 'Dados resetados com sucesso! Faça login novamente.',
            variant: 'success',
            single: true,
            onConfirm: async () => {
              setDialog({ visible: false, title: '' });
              await logout();
              router.replace('/(auth)/login');
            },
          });
        } catch (error) {
          setDialog({
            visible: true,
            title: 'Erro',
            message: 'Não foi possível resetar os dados.',
            variant: 'destructive',
            single: true,
            onConfirm: () => setDialog({ visible: false, title: '' }),
          });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const menuItems = [
    {
      title: 'Meu perfil',
      icon: 'person-outline' as const,
      onPress: () => router.push('/profile'),
    },
    {
      title: 'Quiz',
      icon: 'help-circle-outline' as const,
      onPress: () => router.push('/quiz'),
    },
    {
      title: 'Regulamento',
      icon: 'document-text-outline' as const,
      onPress: () => router.push('/rules'),
    },
    {
      title: 'Biografia',
      icon: 'information-circle-outline' as const,
      onPress: () => router.push('/biography'),
    },
  ];

  const adminItems = user?.isAdmin ? [
    {
      title: 'Gerenciar jogadores',
      icon: 'people-outline' as const,
      onPress: () => router.push('/players'),
    },
    {
      title: 'Taças',
      icon: 'trophy-outline' as const,
      onPress: () => router.push('/trophies'),
    },
    {
      title: 'Desligamentos',
      icon: 'code-download-outline' as const,
      onPress: () => router.push('/suspensions'),
    },
    {
      title: 'Resetar dados (Dev)',
      icon: 'refresh-outline' as const,
      onPress: handleResetData,
    },
  ] : [];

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
            Menu
          </Text>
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
            confirmText={dialog.single ? 'OK' : 'Sair'}
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />
          <Card style={{ marginBottom: 16 }}>
            <View style={{ alignItems: 'center', paddingVertical: 8 }}>
              <View style={{ position: 'relative', marginBottom: 12 }}>
                <View style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: Colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 3,
                  borderColor: Colors.primary,
                  overflow: 'hidden',
                }}>
                  {player?.profilePhoto ? (
                    <Image
                      source={{ uri: player.profilePhoto }}
                      style={{
                        width: 74,
                        height: 74,
                        borderRadius: 37,
                      }}
                    />
                  ) : (
                    <Text style={{
                      fontSize: 28,
                      fontWeight: 'bold',
                      color: Colors.primary,
                    }}>
                      {user?.fullName.charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
              </View>
              
              <Text style={{
                fontSize: 20,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 4,
              }}>
                {user?.fullName}
              </Text>
              
              {user?.isAdmin && (
                <View style={{
                  backgroundColor: Colors.primary,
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
          </Card>

          <Card style={{ marginBottom: 16 }}>
            {[...menuItems, ...adminItems].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 16,
                  borderBottomWidth: index < menuItems.length + adminItems.length - 1 ? 1 : 0,
                  borderBottomColor: Colors.border,
                }}
                onPress={item.onPress}
              >
                <Ionicons
                  name={item.icon}
                  size={24}
                  color={Colors.primary}
                  style={{ marginRight: 16 }}
                />
                <Text style={{
                  flex: 1,
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                }}>
                  {item.title}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </Card>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: Colors.error,
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 12,
            }}
            onPress={handleLogout}
          >
            <Ionicons
              name="log-out-outline"
              size={24}
              color={Colors.text}
              style={{ marginRight: 8 }}
            />
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
            }}>
              Sair
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </>
  );
}
