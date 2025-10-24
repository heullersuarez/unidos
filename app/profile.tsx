import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import { format, parseISO, differenceInYears } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Dialog from '@/components/ui/Dialog';

export default function ProfileScreen() {
  const { user, players, ranking, updatePlayer } = useApp();
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [loading, setLoading] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean; actions?: Array<{ label: string; onPress: () => void; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info' }> }>({ visible: false, title: '' });

  const player = players.find(p => p.id === user?.id);
  const playerRanking = ranking.find(r => r.playerId === user?.id);

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      setDialog({ visible: true, title: 'Erro', message: 'Preencha todos os campos', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    if (passwords.new !== passwords.confirm) {
      setDialog({ visible: true, title: 'Erro', message: 'Nova senha e confirmação não coincidem', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    if (passwords.new.length < 6) {
      setDialog({ visible: true, title: 'Erro', message: 'Nova senha deve ter pelo menos 6 caracteres', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    if (!player || player.password !== passwords.current) {
      setDialog({ visible: true, title: 'Erro', message: 'Senha atual incorreta', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      return;
    }

    setLoading(true);
    try {
      const success = await AuthService.changePassword(player.id, passwords.new);
      if (success) {
        setDialog({ visible: true, title: 'Sucesso', message: 'Senha alterada com sucesso', variant: 'success', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
        setPasswords({ current: '', new: '', confirm: '' });
        setShowPasswordChange(false);
      } else {
        setDialog({ visible: true, title: 'Erro', message: 'Não foi possível alterar a senha', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      }
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Ocorreu um erro ao alterar a senha', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProfilePhoto = () => {
    console.log('🔥 FOTO CLICADA NO PERFIL - Abrindo opções de foto');
    setDialog({
      visible: true,
      title: 'Foto de Perfil',
      message: 'Escolha uma opção',
      actions: [
        { label: 'Câmera', onPress: () => { setDialog({ visible: false, title: '' }); openImagePicker('camera'); }, variant: 'info' },
        { label: 'Galeria', onPress: () => { setDialog({ visible: false, title: '' }); openImagePicker('library'); }, variant: 'default' },
      ],
      onConfirm: () => setDialog({ visible: false, title: '' }),
    });
  };

  const openImagePicker = async (source: 'camera' | 'library') => {
    try {
      setPhotoLoading(true);
      
      // Solicitar permissões
      const { status } = source === 'camera' 
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
        
      if (status !== 'granted') {
        setDialog({ visible: true, title: 'Permissão necessária', message: `Precisamos de permissão para acessar ${source === 'camera' ? 'a câmera' : 'a galeria'}`, variant: 'warning', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
        return;
      }

      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });

      if (!result.canceled && player) {
        await updatePlayer(player.id, {
          profilePhoto: result.assets[0].uri,
        });
        setDialog({ visible: true, title: 'Sucesso', message: 'Foto de perfil atualizada!', variant: 'success', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
      }
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível atualizar a foto de perfil', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setPhotoLoading(false);
    }
  };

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
              Perfil não encontrado
            </Text>
          </View>
        </View>
      </>
    );
  }

  const age = differenceInYears(new Date(), parseISO(player.birthDate));
  const formattedBirthDate = format(parseISO(player.birthDate), 'dd/MM/yyyy');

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
            Meu perfil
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
            confirmText="OK"
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
            actions={dialog.actions}
          />
          <Card style={{ marginBottom: 16 }}>
            <View style={{ alignItems: 'center', paddingVertical: 8 }}>
              <View style={{ alignItems: 'center', marginBottom: 12 }}>
                <View
                  style={{
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    backgroundColor: Colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 3,
                    borderColor: Colors.primary,
                    overflow: 'hidden',
                  }}
                >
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
                    <Text
                      style={{
                        fontSize: 36,
                        fontWeight: 'bold',
                        color: Colors.primary,
                      }}
                    >
                      {player.fullName.charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  onPress={handleSelectProfilePhoto}
                  disabled={photoLoading}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: Colors.surface,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    marginTop: 10,
                    opacity: photoLoading ? 0.7 : 1,
                  }}
                >
                  <Ionicons name="camera" size={18} color={Colors.text} style={{ marginRight: 6 }} />
                  <Text style={{ color: Colors.text, fontWeight: '600' }}>
                    {photoLoading ? 'Alterando foto...' : 'Alterar foto'}
                  </Text>
                </TouchableOpacity>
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

          {playerRanking && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 16,
                textAlign: 'center',
              }}>
                Estatísticas no ranking
              </Text>

              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
                marginBottom: 16,
              }}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {playerRanking.position}°
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: Colors.textSecondary,
                  }}>
                    Posição
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {playerRanking.points}
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: Colors.textSecondary,
                  }}>
                    Pontos
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {playerRanking.matches}
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: Colors.textSecondary,
                  }}>
                    Jogos
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: Colors.primary,
                  }}>
                    {playerRanking.goals}
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: Colors.textSecondary,
                  }}>
                    Gols
                  </Text>
                </View>
              </View>

              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
              }}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: Colors.success,
                  }}>
                    {playerRanking.wins}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: Colors.textSecondary,
                  }}>
                    Vitórias
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: Colors.warning,
                  }}>
                    {playerRanking.draws}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: Colors.textSecondary,
                  }}>
                    Empates
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: Colors.error,
                  }}>
                    {playerRanking.losses}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: Colors.textSecondary,
                  }}>
                    Derrotas
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: Colors.warning,
                  }}>
                    {playerRanking.yellowCards}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: Colors.textSecondary,
                  }}>
                    Amarelos
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: Colors.error,
                  }}>
                    {playerRanking.redCards}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: Colors.textSecondary,
                  }}>
                    Vermelhos
                  </Text>
                </View>
              </View>
            </Card>
          )}

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Informações pessoais
            </Text>

            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}>
              <Ionicons name="card-outline" size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginBottom: 2,
                }}>
                  CPF
                </Text>
                <Text style={{
                  fontSize: 16,
                  color: Colors.text,
                  fontWeight: '500',
                }}>
                  {player.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
                </Text>
              </View>
            </View>

            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginBottom: 2,
                }}>
                  Data de nascimento
                </Text>
                <Text style={{
                  fontSize: 16,
                  color: Colors.text,
                  fontWeight: '500',
                }}>
                  {formattedBirthDate} ({age} anos)
                </Text>
              </View>
            </View>

            {player.phoneNumber && (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}>
                <Ionicons name="call-outline" size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    color: Colors.textSecondary,
                    marginBottom: 2,
                  }}>
                    Telefone
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: Colors.text,
                    fontWeight: '500',
                  }}>
                    {player.phoneNumber}
                  </Text>
                </View>
              </View>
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

          <Card style={{ marginBottom: 16 }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
              }}>
                Alterar senha
              </Text>
              
              <TouchableOpacity
                onPress={() => setShowPasswordChange(!showPasswordChange)}
                style={{
                  backgroundColor: Colors.primary,
                  borderRadius: 16,
                  width: 32,
                  height: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons 
                  name={showPasswordChange ? "chevron-up" : "chevron-down"} 
                  size={16} 
                  color={Colors.background} 
                />
              </TouchableOpacity>
            </View>

            {showPasswordChange && (
              <>
                <Input
                  label="Senha atual"
                  value={passwords.current}
                  onChangeText={(text) => setPasswords(prev => ({ ...prev, current: text }))}
                  placeholder="Digite sua senha atual"
                  secureTextEntry
                  leftIcon="lock-closed-outline"
                  success={passwords.current.length > 0}
                />

                <Input
                  label="Nova senha"
                  value={passwords.new}
                  onChangeText={(text) => setPasswords(prev => ({ ...prev, new: text }))}
                  placeholder="Digite a nova senha"
                  secureTextEntry
                  leftIcon="key-outline"
                  success={passwords.new.length >= 6}
                />

                <Input
                  label="Confirmar nova senha"
                  value={passwords.confirm}
                  onChangeText={(text) => setPasswords(prev => ({ ...prev, confirm: text }))}
                  placeholder="Confirme a nova senha"
                  secureTextEntry
                  leftIcon="key-outline"
                  success={passwords.confirm.length > 0 && passwords.confirm === passwords.new}
                  error={passwords.confirm.length > 0 && passwords.confirm !== passwords.new ? 'Senhas não coincidem' : undefined}
                />

                <Button
                  title="Alterar Senha"
                  onPress={handleChangePassword}
                  loading={loading}
                  style={{ marginTop: 8 }}
                />
              </>
            )}
          </Card>
        </ScrollView>
      </View>
    </>
  );
}
