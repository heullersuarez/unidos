import React, { useMemo, useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, Modal, Share } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import { format, parseISO, differenceInYears } from 'date-fns';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Dialog from '@/components/ui/Dialog';
import { Skeleton, SkeletonCircle } from '@/components/Skeleton';

export default function ProfileScreen() {
  const { user, players, ranking, updatePlayer, trophies, playerTrophies } = useApp();
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean; actions?: Array<{ label: string; onPress: () => void; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info' }> }>({ visible: false, title: '' });
  const [showCardModal, setShowCardModal] = useState(false);

  const player = players.find(p => p.id === user?.id);
  const playerRanking = ranking.find(r => r.playerId === user?.id);
  const isPlayerMissing = !player;
  // if no player record exists we still want to show basic info from the auth user
  const displayPlayer = player || {
    id: user?.id || '',
    cpf: user?.cpf || '',
    fullName: user?.fullName || '',
    birthDate: new Date().toISOString(),
    category: 'novos' as 'novos' | 'veteranos',
    jerseyNumber: 0,
    position: undefined,
    phoneNumber: undefined,
    profilePhoto: undefined,
    password: '',
    mustChangePassword: false,
    isAdmin: user?.isAdmin ?? false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  // Taças do jogador
  const playerTrophiesData = useMemo(() => {
    if (!user?.id) return [];
    return playerTrophies
      .filter(pt => pt.playerId === user.id)
      .map(pt => {
        const trophy = trophies.find(t => t.id === pt.trophyId);
        return trophy ? { ...trophy, quantity: pt.quantity } : null;
      })
      .filter((trophy): trophy is NonNullable<typeof trophy> => Boolean(trophy));
  }, [playerTrophies, trophies, user?.id]);

  useEffect(() => {
    if (players.length >= 0 && ranking.length >= 0) {
      setIsLoading(false);
    }
  }, [players, ranking]);

  // Password strength helpers (same policy as first-login change)
  const pwScore = useMemo(() => {
    const pw = passwords.new || '';
    const lengthOK = pw.length >= 8;
    const hasLower = /[a-z]/.test(pw);
    const hasUpper = /[A-Z]/.test(pw);
    const hasNumber = /\d/.test(pw);
    const hasSymbol = /[^\da-zA-Z]/.test(pw);
    const checks = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
    const valid = lengthOK && checks >= 3;
    let label = 'Muito fraca';
    let color = Colors.error;
    let width: string = '10%';
    const count = (lengthOK ? 1 : 0) + checks; // rough scale
    if (count >= 5) { label = 'Muito forte'; color = Colors.success; width = '100%'; }
    else if (count === 4) { label = 'Forte'; color = Colors.success; width = '80%'; }
    else if (count === 3) { label = 'Média'; color = Colors.warning; width = '60%'; }
    else if (count === 2) { label = 'Fraca'; color = '#ff8844'; width = '40%'; }
    else { label = 'Muito fraca'; color = Colors.error; width = '20%'; }
    return { lengthOK, hasLower, hasUpper, hasNumber, hasSymbol, valid, label, color, width };
  }, [passwords.new]);

  const confirmValid = passwords.confirm.length > 0 && passwords.new === passwords.confirm;
  const canSubmitPw = pwScore.valid && confirmValid && passwords.current.trim().length > 0 && !loading;

  const handleChangePassword = async () => {
    // Reset errors
    setPasswordErrors({ current: '', new: '', confirm: '' });

    if (!passwords.current || !passwords.new || !passwords.confirm) {
      if (!passwords.current) setPasswordErrors(prev => ({ ...prev, current: 'Senha atual é obrigatória' }));
      if (!passwords.new) setPasswordErrors(prev => ({ ...prev, new: 'Nova senha é obrigatória' }));
      if (!passwords.confirm) setPasswordErrors(prev => ({ ...prev, confirm: 'Confirmação é obrigatória' }));
      return;
    }

    if (passwords.new !== passwords.confirm) {
      setPasswordErrors(prev => ({ ...prev, confirm: 'As senhas não coincidem' }));
      return;
    }

    // Política de senha: 8+ e pelo menos 3 tipos (minúscula, maiúscula, número, símbolo)
    if (!pwScore.valid) {
      setPasswordErrors(prev => ({ ...prev, new: 'Senha fraca. Use 8+ caracteres e combine letras, números e símbolos' }));
      return;
    }

    if (!player || player.password !== passwords.current) {
      setPasswordErrors(prev => ({ ...prev, current: 'Senha atual incorreta' }));
      return;
    }

    setLoading(true);
    try {
      const success = await AuthService.changePassword(player.id, passwords.new);
      if (success) {
        setDialog({ visible: true, title: 'Sucesso', message: 'Senha alterada com sucesso', variant: 'success', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
        setPasswords({ current: '', new: '', confirm: '' });
        setPasswordErrors({ current: '', new: '', confirm: '' });
        setShowPasswordChange(false);
      } else {
        setPasswordErrors(prev => ({ ...prev, current: 'Não foi possível alterar a senha' }));
      }
    } catch (error) {
      setPasswordErrors(prev => ({ ...prev, current: 'Ocorreu um erro ao alterar a senha' }));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProfilePhoto = () => {
    const actions: Array<{ label: string; onPress: () => void; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info' }> = [
      { label: 'Câmera', onPress: () => { setDialog({ visible: false, title: '' }); openImagePicker('camera'); }, variant: 'info' },
      { label: 'Galeria', onPress: () => { setDialog({ visible: false, title: '' }); openImagePicker('library'); }, variant: 'default' },
    ];

    // Adiciona opção de remover foto se o jogador tiver foto
    if (player?.profilePhoto) {
      actions.push({ 
        label: 'Remover foto', 
        onPress: () => { setDialog({ visible: false, title: '' }); handleRemovePhoto(); }, 
        variant: 'destructive' 
      });
    }

    setDialog({
      visible: true,
      title: 'Foto de Perfil',
      message: 'Escolha uma opção',
      actions,
      onConfirm: () => setDialog({ visible: false, title: '' }),
    });
  };

  const handleRemovePhoto = async () => {
    if (!player) return;
    
    try {
      setPhotoLoading(true);
      await updatePlayer(player.id, {
        profilePhoto: undefined,
      });
      setDialog({ visible: true, title: 'Sucesso', message: 'Foto de perfil removida!', variant: 'success', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível remover a foto de perfil', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setPhotoLoading(false);
    }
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

  const handleShareCard = async () => {
    try {
      await Share.share({
        message: `⚽ ${displayName(player)}\n🏆 Posição: ${playerRanking?.position}°\n💰 Valor: €${playerRanking?.points.toFixed(2)} mi.\n⚡ Gols: ${playerRanking?.goals}\n\nUnidos FC`,
      });
    } catch (error) {
      // Erro ao compartilhar
    }
  };

  if (!user) {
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

  const age = differenceInYears(new Date(), parseISO(displayPlayer.birthDate));
  const formattedBirthDate = format(parseISO(displayPlayer.birthDate), 'dd/MM/yyyy');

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
          {isLoading ? (
            <View>
              <Card style={{ marginBottom: 16, padding: 16 }}>
                <Skeleton width={200} height={26} style={{ marginBottom: 12 }} />
                <View style={{ flexDirection: 'row' }}>
                  <View style={{ alignItems: 'center' }}>
                    <Skeleton width={120} height={140} />
                    <Skeleton width={120} height={30} style={{ marginTop: 0 }} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 18 }}>
                    <Skeleton width={120} height={32} style={{ marginBottom: 8 }} />
                    <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                    <Skeleton width="90%" height={16} style={{ marginBottom: 8 }} />
                    <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                    <Skeleton width="90%" height={16} style={{ marginBottom: 8 }} />
                    <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                    <Skeleton width="70%" height={16} />
                  </View>
                </View>
              </Card>
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                {[...Array(3)].map((_, i) => (
                  <Card key={i} style={{ flex: 1, padding: 16, alignItems: 'center' }}>
                    <Skeleton width={24} height={24} style={{ marginBottom: 8 }} />
                    <Skeleton width={60} height={14} />
                  </Card>
                ))}
              </View>
              {[...Array(2)].map((_, i) => (
                <Card key={i} style={{ marginBottom: 12, padding: 16 }}>
                  <Skeleton width={150} height={18} style={{ marginBottom: 12 }} />
                  <Skeleton width="100%" height={14} />
                </Card>
              ))}
            </View>
          ) : (
            <>
          {/* Card único com layout similar à imagem solicitada */}
          <TouchableOpacity activeOpacity={0.9} onPress={() => setShowCardModal(true)}>
            <Card style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
            <LinearGradient
              colors={['#b8b8b8', '#d8d8d8', '#f0f0f0', '#d8d8d8', '#b8b8b8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1, position: 'relative' }}
            >
              {/* Header: faixa com nome */}
              <View style={{ paddingVertical: 12, paddingHorizontal: 16, marginBottom: 12, position: 'relative', zIndex: 1 }}>
                <Text style={{ fontSize: 26, fontWeight: '800', color: '#2a2a2a', letterSpacing: 0.5 }}>
                  #{displayPlayer.jerseyNumber ?? '—'}  {displayName(displayPlayer)}
                </Text>
              </View>

            {/* Foto e informações lado a lado */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, position: 'relative', zIndex: 1 }}>
              {/* Foto: proporção aumentada, altura bem maior que largura */}
              <View style={{ alignItems: 'center' }}>
                <TouchableOpacity onPress={handleSelectProfilePhoto} disabled={photoLoading} activeOpacity={0.9}>
                  <View style={{ width: 120, height: 140, overflow: 'hidden', backgroundColor: Colors.surface }}>
                    {displayPlayer.profilePhoto ? (
                      <Image source={{ uri: displayPlayer.profilePhoto }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                    ) : (
                      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                        {/* Letra inicial centralizada */}
                        <Text style={{ fontSize: 36, fontWeight: '700', color: Colors.primary }}>
                          {displayName(displayPlayer).charAt(0).toUpperCase()}
                        </Text>
                        {/* Ícone da câmera mais para baixo */}
                        {!isPlayerMissing && (
                          <Ionicons
                            name="camera-outline"
                            size={24}
                            color={Colors.textSecondary}
                            style={{ position: 'absolute', bottom: 8, alignSelf: 'center', opacity: 0.9 }}
                          />
                        )}
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
                {/* Faixa com valor em euros */}
                <View style={{ width: 120, backgroundColor: Colors.primary, paddingVertical: 6, alignItems: 'center', marginTop: 0, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
                  <Text style={{ color: '#1a1a1a', fontWeight: '700', fontSize: 18, fontFamily: 'sans-serif' }}>
                    {playerRanking ? `€${playerRanking.points.toFixed(2).replace('.', ',')} mi.` : '€0,00 mi.'}
                  </Text>
                </View>
              </View>

              {/* Informações à direita da foto */}
              <View style={{ flex: 1, marginLeft: 18 }}>
                {/* Escudo Unidos, nome Unidos, categoria */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Image source={require('../assets/images/logo.png')} style={{ width: 32, height: 32, marginRight: 8, resizeMode: 'contain' }} />
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#2a2a2a' }}>UNIDOS</Text>
                    <Text style={{ fontSize: 13, color: '#2a2a2a', fontWeight: 'bold' }}>{displayPlayer.category === 'novos' ? '+Novos' : 'Veteranos'}</Text>
                  </View>
                </View>

                {/* Nasc/Idade, Nacionalidade, Posição, Altura */}
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Nasc/Idade</Text>
                  <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>{formattedBirthDate} ({age} anos)</Text>
                </View>
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Nacionalidade</Text>
                  <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>🇧🇷 Brasil</Text>
                </View>
                <View style={{ marginBottom: 30 }}>
                  <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Posição</Text>
                  <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>{displayPlayer.position ?? '—'}</Text>
                </View>
              </View>
            </View>

            {/* Taças do jogador - ocupando toda a largura */}
            {playerTrophiesData.length > 0 && (
              <View style={{ 
                paddingHorizontal: 12,
                paddingBottom: 16,
                position: 'relative',
                zIndex: 1,
              }}>
                <View style={{ 
                  flexDirection: 'row', 
                  flexWrap: 'wrap', 
                  gap: 8,
                  justifyContent: 'flex-start',
                }}>
                  {playerTrophiesData.slice(0, 8).map((trophy, index) => (
                    <View key={index} style={{
                      width: 40,
                      height: 32,
                      position: 'relative',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                    }}>
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        overflow: 'hidden',
                      }}>
                        <Image
                          source={{ uri: trophy.imageUrl }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      </View>
                      {/* Badge de quantidade */}
                      {trophy.quantity >= 1 && (
                        <View style={{
                          position: 'absolute',
                          top: -4,
                          right: 0,
                          backgroundColor: '#D4A574',
                          borderRadius: 10,
                          minWidth: 20,
                          height: 20,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 2,
                          borderColor: '#fff',
                        }}>
                          <Text style={{
                            fontSize: 9,
                            fontWeight: 'bold',
                            color: '#fff',
                          }}>
                            {trophy.quantity}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                  {playerTrophiesData.length > 8 && (
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: Colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: Colors.primary,
                    }}>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: Colors.background,
                      }}>
                        +{playerTrophiesData.length - 8}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
            </LinearGradient>
          </Card>
          </TouchableOpacity>

          {/* Modal para visualização do card em tela cheia */}
          <Modal
            visible={showCardModal}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setShowCardModal(false)}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.9)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
              {/* Botão fechar */}
              <TouchableOpacity
                onPress={() => setShowCardModal(false)}
                style={{ position: 'absolute', top: 60, right: 20, zIndex: 10 }}
              >
                <Ionicons name="close" size={32} color="#fff" />
              </TouchableOpacity>

              {/* Card ampliado */}
              <View style={{ width: '100%', maxWidth: 400 }}>
                <Card style={{ padding: 0, overflow: 'hidden' }}>
                  <LinearGradient
                    colors={['#b8b8b8', '#d8d8d8', '#f0f0f0', '#d8d8d8', '#b8b8b8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ position: 'relative' }}
                  >
                    {/* Header */}
                    <View style={{ paddingVertical: 12, paddingHorizontal: 16, marginBottom: 12, position: 'relative', zIndex: 1 }}>
                      <Text style={{ fontSize: 26, fontWeight: '800', color: '#2a2a2a', letterSpacing: 0.5 }}>
                      #{displayPlayer.jerseyNumber ?? '—'}  {displayName(displayPlayer)}
                      </Text>
                    </View>

                    {/* Conteúdo */}
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, position: 'relative', zIndex: 1, paddingBottom: 16 }}>
                      {/* Foto */}
                      <View style={{ alignItems: 'center' }}>
                        <View style={{ width: 120, height: 140, overflow: 'hidden', backgroundColor: Colors.surface }}>
                          {displayPlayer.profilePhoto ? (
                            <Image source={{ uri: displayPlayer.profilePhoto }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                          ) : (
                            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                              <Text style={{ fontSize: 36, fontWeight: '700', color: Colors.primary }}>{displayName(displayPlayer).charAt(0).toUpperCase()}</Text>
                            </View>
                          )}
                        </View>
                        {/* Faixa valor */}
                        <View style={{ width: 120, backgroundColor: Colors.primary, paddingVertical: 6, alignItems: 'center', borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
                          <Text style={{ color: '#1a1a1a', fontWeight: '700', fontSize: 18 }}>
                            {playerRanking ? `€${playerRanking.points.toFixed(2).replace('.', ',')} mi.` : '€0,00 mi.'}
                          </Text>
                        </View>
                      </View>

                      {/* Informações */}
                      <View style={{ flex: 1, marginLeft: 18 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                          <Image source={require('../assets/images/logo.png')} style={{ width: 32, height: 32, marginRight: 8, resizeMode: 'contain' }} />
                          <View>
                            <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#2a2a2a' }}>UNIDOS</Text>
                            <Text style={{ fontSize: 13, color: '#2a2a2a', fontWeight: 'bold' }}>{displayPlayer.category === 'novos' ? '+Novos' : 'Veteranos'}</Text>
                          </View>
                        </View>
                        <View style={{ marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Nasc/Idade</Text>
                          <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>{formattedBirthDate} ({age} anos)</Text>
                        </View>
                        <View style={{ marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Nacionalidade</Text>
                          <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>🇧🇷 Brasil</Text>
                        </View>
                        <View style={{ marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#4a4a4a' }}>Posição</Text>
                          <Text style={{ fontSize: 15, color: '#2a2a2a', fontWeight: 'bold' }}>{displayPlayer.position ?? '—'}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Taças do jogador - ocupando toda a largura */}
                    {playerTrophiesData.length > 0 && (
                      <View style={{ 
                        paddingHorizontal: 12,
                        paddingBottom: 16,
                        position: 'relative',
                        zIndex: 1,
                      }}>
                        <View style={{ 
                          flexDirection: 'row', 
                          flexWrap: 'wrap', 
                          gap: 8,
                          justifyContent: 'flex-start',
                        }}>
                          {playerTrophiesData.slice(0, 8).map((trophy, index) => (
                            <View key={index} style={{
                              width: 40,
                              height: 32,
                              position: 'relative',
                              alignItems: 'flex-start',
                              justifyContent: 'center',
                            }}>
                              <View style={{
                                width: 32,
                                height: 32,
                                borderRadius: 16,
                                overflow: 'hidden',
                                borderWidth: 2,
                                borderColor: Colors.primary,
                                backgroundColor: Colors.background,
                              }}>
                                <Image
                                  source={{ uri: trophy.imageUrl }}
                                  style={{ width: '100%', height: '100%' }}
                                  resizeMode="cover"
                                />
                              </View>
                              {/* Badge de quantidade */}
                              {trophy.quantity >= 1 && (
                                <View style={{
                                  position: 'absolute',
                                  top: -4,
                                  right: 0,
                                  backgroundColor: '#D4A574',
                                  borderRadius: 10,
                                  minWidth: 20,
                                  height: 20,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderWidth: 2,
                                  borderColor: '#fff',
                                }}>
                                  <Text style={{
                                    fontSize: 9,
                                    fontWeight: 'bold',
                                    color: '#fff',
                                  }}>
                                    {trophy.quantity}
                                  </Text>
                                </View>
                              )}
                            </View>
                          ))}
                          {playerTrophiesData.length > 8 && (
                            <View style={{
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              backgroundColor: Colors.primary,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 2,
                              borderColor: Colors.primary,
                            }}>
                              <Text style={{
                                fontSize: 12,
                                fontWeight: 'bold',
                                color: Colors.background,
                              }}>
                                +{playerTrophiesData.length - 8}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                  </LinearGradient>
                </Card>
              </View>

              {/* Botão compartilhar */}
              <TouchableOpacity
                onPress={handleShareCard}
                style={{
                  marginTop: 24,
                  backgroundColor: Colors.primary,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Ionicons name="share-social" size={20} color="#1a1a1a" />
                <Text style={{ color: '#1a1a1a', fontSize: 16, fontWeight: 'bold' }}>Compartilhar</Text>
              </TouchableOpacity>
            </View>
          </Modal>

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
                  {displayPlayer.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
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

            {displayPlayer.phoneNumber && (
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
                    {displayPlayer.phoneNumber}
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
                  {format(parseISO(displayPlayer.createdAt), 'dd/MM/yyyy')}
                </Text>
              </View>
            </View>
          </Card>

          {!isPlayerMissing && (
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
                    onChangeText={(text) => {
                      setPasswords(prev => ({ ...prev, current: text }));
                      if (passwordErrors.current) setPasswordErrors(prev => ({ ...prev, current: '' }));
                    }}
                    placeholder="Digite sua senha atual"
                    secureTextEntry
                    leftIcon="lock-closed-outline"
                    error={passwordErrors.current}
                  />
    
                  <Input
                    label="Nova senha"
                    value={passwords.new}
                    onChangeText={(text) => {
                      setPasswords(prev => ({ ...prev, new: text }));
                      if (passwordErrors.new) setPasswordErrors(prev => ({ ...prev, new: '' }));
                    }}
                    placeholder="Mínimo 8 caracteres"
                    secureTextEntry={!showNewPw}
                    leftIcon="key-outline"
                    rightIcon={showNewPw ? 'eye-off-outline' : 'eye-outline'}
                    onRightIconPress={() => setShowNewPw(!showNewPw)}
                    error={passwordErrors.new}
                  />
    
                  {/* Medidor de força */}
                  <View style={{ marginTop: -8, marginBottom: 12 }}>
                    <View style={{ height: 8, backgroundColor: Colors.border, borderRadius: 8, overflow: 'hidden' }}>
                      <View style={{ height: 8, width: pwScore.width as any, backgroundColor: pwScore.color }} />
                    </View>
                    <Text style={{ marginTop: 6, color: Colors.textSecondary, fontSize: 12 }}>Força: {pwScore.label}</Text>
                    <View style={{ marginTop: 8 }}>
                      <Text style={{ color: pwScore.lengthOK ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• 8+ caracteres</Text>
                      <Text style={{ color: pwScore.hasLower ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Letras minúsculas</Text>
                      <Text style={{ color: pwScore.hasUpper ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Letras maiúsculas</Text>
                      <Text style={{ color: pwScore.hasNumber ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Números</Text>
                      <Text style={{ color: pwScore.hasSymbol ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Símbolos</Text>
                    </View>
                  </View>
    
                  <Input
                    label="Confirmar nova senha"
                    value={passwords.confirm}
                    onChangeText={(text) => {
                      setPasswords(prev => ({ ...prev, confirm: text }));
                      if (passwordErrors.confirm) setPasswordErrors(prev => ({ ...prev, confirm: '' }));
                    }}
                    placeholder="Confirme a nova senha"
                    secureTextEntry={!showConfirmPw}
                    leftIcon="key-outline"
                    rightIcon={showConfirmPw ? 'eye-off-outline' : 'eye-outline'}
                    onRightIconPress={() => setShowConfirmPw(!showConfirmPw)}
                    error={passwordErrors.confirm}
                  />
    
                  <Button
                    title="Alterar Senha"
                    onPress={handleChangePassword}
                    loading={loading}
                    disabled={!canSubmitPw}
                    style={{ marginTop: 8 }}
                  />
                </>
              )}
            </Card>
          )}
          </>
          )}
        </ScrollView>
      </View>
    </>
  );
}
