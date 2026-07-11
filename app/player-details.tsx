import React, { useState, useEffect, useMemo } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { differenceInYears } from 'date-fns';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import { isoToBrDate, parseIsoDateOnlyAsLocalDate, unmaskDigits } from '@/utils/mask';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import Input from '@/components/ui/Input';
import { AuthService } from '@/utils/auth';
import { SkeletonCircle, Skeleton } from '@/components/Skeleton';

export default function PlayerDetailsScreen() {
  const { id, success: successParam } = useLocalSearchParams<{ id: string; success?: string }>();
  const { players, user, deletePlayer } = useApp();
  const [isLoading, setIsLoading] = React.useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [dialog, setDialog] = useState<{ visible: boolean; type: 'confirm' | 'success' | 'error' }>({ visible: false, type: 'confirm' });
  const [pwDialog, setPwDialog] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);

  const openPwDialog = () => {
    setNewPassword(''); setConfirmPassword('');
    setShowNewPw(false); setShowConfirmPw(false);
    setPwError(''); setPwLoading(false);
    setPwDialog(true);
  };

  const handleChangePassword = async () => {
    if (!player || pwLoading) return;
    if (newPassword.trim().length < 6) { setPwError('A nova senha deve ter no mínimo 6 caracteres'); return; }
    if (newPassword !== confirmPassword) { setPwError('As senhas não coincidem'); return; }
    setPwLoading(true); setPwError('');
    try {
      await AuthService.changePlayerPasswordAsAdmin(player.id, newPassword);
      setPwDialog(false);
      setPwSuccess(true);
    } catch (e: any) {
      setPwError(e?.message || 'Não foi possível alterar a senha');
      setPwLoading(false);
    }
  };

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  useEffect(() => { if (successParam) showSuccess(successParam); }, [successParam]);

  const player = players.find(p => p.id === id);

  React.useEffect(() => {
    if (players.length > 0) {
      setIsLoading(false);
    }
  }, [players]);

  // Hooks must be called before any early return
  const formattedPhoneNumber = useMemo(() => {
    const rawPhone = player?.phoneNumber?.trim();
    if (!rawPhone) return '';
    const digits = unmaskDigits(rawPhone).slice(0, 11);
    if (digits.length === 11) return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    if (digits.length === 10) return digits.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    return rawPhone;
  }, [player?.phoneNumber]);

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
            alignItems: 'center' }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              Jogador não encontrado
            </Text>
          </View>
        </View>
        <Dialog
          visible={dialog.visible && dialog.type === 'success'}
          title="Sucesso"
          message="Jogador excluído com sucesso."
          variant="success"
          singleButton
          onConfirm={() => {
            setDialog({ visible: false, type: 'success' });
            if (router.canGoBack()) router.back();
            else router.replace('/players');
          }}
          onCancel={() => setDialog({ visible: false, type: 'success' })}
        />
        <Dialog
          visible={dialog.visible && dialog.type === 'error'}
          title="Erro"
          message="Não foi possível excluir o jogador."
          variant="destructive"
          singleButton
          onConfirm={() => setDialog({ visible: false, type: 'error' })}
          onCancel={() => setDialog({ visible: false, type: 'error' })}
        />
      </>
    );
  }

  const parsedBirthDate = parseIsoDateOnlyAsLocalDate(player.birthDate);
  const age = parsedBirthDate ? differenceInYears(new Date(), parsedBirthDate) : 0;
  const formattedBirthDate = isoToBrDate(player.birthDate) || '--/--/----';
  const formattedAdmissionDate = isoToBrDate(player.admissionDate) || '--/--/----';

  const InfoItem = ({ icon, label, value }: { icon: string, label: string, value: React.ReactNode }) => (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border }}>
      <Ionicons name={icon as any} size={20} color={Colors.primary} style={{ marginRight: 12, width: 24 }} />
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 14,
          color: Colors.textSecondary,
          marginBottom: 2 }}>
          {label}
        </Text>
        {typeof value === 'string' ? (
          <Text style={{
            fontSize: 16,
            color: Colors.text,
            fontWeight: '500' }}>
            {value}
          </Text>
        ) : value}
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
          justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              Detalhes do jogador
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
                justifyContent: 'center' }}
            >
              <Ionicons name="pencil" size={20} color={Colors.background} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <Card style={{ marginBottom: 16 }}>
              <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                <SkeletonCircle size={100} style={{ marginBottom: 16 }} />
                <Skeleton width={200} height={24} style={{ marginBottom: 8 }} />
                <Skeleton width={100} height={20} style={{ marginBottom: 16 }} />
              </View>
              <View style={{ gap: 12, marginTop: 16 }}>
                <Skeleton width="100%" height={60} />
                <Skeleton width="100%" height={60} />
                <Skeleton width="100%" height={60} />
                <Skeleton width="100%" height={60} />
                <Skeleton width="100%" height={60} />
              </View>
            </Card>
          ) : (
          <>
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
                borderColor: Colors.primary }}>
                {player.profilePhoto ? (
                  <Image
                    source={{ uri: player.profilePhoto }}
                    style={{
                      width: 94,
                      height: 94,
                      borderRadius: 47 }}
                  />
                ) : (
                  <Text style={{
                    fontSize: 36,
                    fontWeight: 'bold',
                    color: Colors.primary }}>
                    {displayName(player).charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 4,
                textAlign: 'center' }}>
                {displayName(player)}
              </Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {player.position && (
                  <View style={{
                    backgroundColor: Colors.primary,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12,
                    marginRight: 8 }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: Colors.background }}>
                      {player.position.toUpperCase()}
                    </Text>
                  </View>
                )}
                
                {player.isAdmin && (
                  <View style={{
                    backgroundColor: Colors.warning,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12 }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: Colors.background }}>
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
              marginBottom: 16 }}>
              Informações pessoais
            </Text>

            <InfoItem
              icon="card-outline"
              label="CPF"
              value={player.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
            />

            <InfoItem
              icon="person-outline"
              label="Nome completo"
              value={player.fullName}
            />

            {player.nickname && (
              <InfoItem
                icon="happy-outline"
                label="Apelido"
                value={player.nickname}
              />
            )}

            <InfoItem
              icon="calendar-outline"
              label="Data de nascimento"
              value={`${formattedBirthDate} (${age} anos)`}
            />

            <InfoItem
              icon="people-outline"
              label="Categoria"
              value={player.category === 'novos' ? '+Novos' : 'Veteranos'}
            />

            <InfoItem
              icon="body-outline"
              label="Posição"
              value={player.position ? player.position.toUpperCase() : 'Não informada'}
            />

            <InfoItem
              icon="shirt-outline"
              label="Número da camisa"
              value={player.jerseyNumber.toString()}
            />

            <InfoItem
              icon="calendar-clear-outline"
              label="Data de admissão"
              value={formattedAdmissionDate}
            />

            {player.phoneNumber && (
              <InfoItem
                icon="call-outline"
                label="Telefone"
                value={formattedPhoneNumber}
              />
            )}

            {player.favoriteTeamName && (
              <InfoItem
                icon="football-outline"
                label="Time favorito"
                value={
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {player.favoriteTeamBadgeUrl ? (
                      <Image
                        source={{ uri: player.favoriteTeamBadgeUrl }}
                        style={{ width: 20, height: 20, marginRight: 8 }}
                      />
                    ) : null}
                    <Text style={{
                      fontSize: 16,
                      color: Colors.text,
                      fontWeight: '500' }}>
                      {player.favoriteTeamName}
                    </Text>
                  </View>
                }
              />
            )}

            {player.isAdmin && player.adminType && (
              <InfoItem
                icon="shield-checkmark-outline"
                label="Tipo de administrador"
                value={player.adminType === 'principal' ? 'Principal' : 'Auxiliar'}
              />
            )}
          </Card>

          {user?.isAdmin && (
            <>
            <TouchableOpacity
              onPress={openPwDialog}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: Colors.primary,
                borderRadius: 8,
                paddingVertical: 14,
                marginBottom: 12,
              }}
            >
              <Ionicons name="lock-closed-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Alterar senha</Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={deleteLoading}
              onPress={() => setDialog({ visible: true, type: 'confirm' })}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FF3B30',
                borderRadius: 8,
                paddingVertical: 14,
                marginBottom: 16,
                opacity: deleteLoading ? 0.6 : 1,
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Excluir jogador</Text>
            </TouchableOpacity>
            </>
          )}
          </>
          )}
        </ScrollView>
      </View>
      <Dialog
        visible={pwDialog}
        title={`Alterar senha de ${player ? displayName(player) : ''}`}
        message="Defina a nova senha do jogador."
        variant="warning"
        confirmText={pwLoading ? 'Salvando...' : 'Salvar senha'}
        cancelText="Cancelar"
        onConfirm={handleChangePassword}
        onCancel={() => setPwDialog(false)}
        content={
          <>
            <Input
              label="Nova senha"
              value={newPassword}
              onChangeText={(t) => { setNewPassword(t); if (pwError) setPwError(''); }}
              placeholder="Mínimo 6 caracteres"
              secureTextEntry={!showNewPw}
              leftIcon="lock-closed-outline"
              rightIcon={showNewPw ? 'eye-off-outline' : 'eye-outline'}
              onRightIconPress={() => setShowNewPw(!showNewPw)}
              containerStyle={{ marginBottom: 8 }}
            />
            <Input
              label="Confirmar nova senha"
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); if (pwError) setPwError(''); }}
              placeholder="Repita a senha"
              secureTextEntry={!showConfirmPw}
              leftIcon="lock-closed-outline"
              rightIcon={showConfirmPw ? 'eye-off-outline' : 'eye-outline'}
              onRightIconPress={() => setShowConfirmPw(!showConfirmPw)}
              containerStyle={{ marginBottom: 0 }}
            />
            {pwError ? <Text style={{ color: Colors.error, fontSize: 12 }}>{pwError}</Text> : null}
          </>
        }
      />
      <Dialog
        visible={pwSuccess}
        title="Senha alterada"
        message={`Senha de ${player ? displayName(player) : 'jogador'} atualizada. O jogador deverá trocar no próximo acesso.`}
        variant="success"
        singleButton
        onConfirm={() => setPwSuccess(false)}
        onCancel={() => setPwSuccess(false)}
      />
      <Dialog
        visible={!!successMessage}
        title="Sucesso"
        message={successMessage ?? ''}
        variant="success"
        singleButton
        onConfirm={() => setSuccessMessage(null)}
        onCancel={() => setSuccessMessage(null)}
      />
      <Dialog
        visible={dialog.visible && dialog.type === 'confirm'}
        title="Excluir jogador"
        message={`Tem certeza que deseja excluir ${player ? displayName(player) : 'este jogador'}? Esta ação não pode ser desfeita.`}
        variant="destructive"
        confirmText="Excluir"
        cancelText="Cancelar"
        onCancel={() => setDialog({ visible: false, type: 'confirm' })}
        onConfirm={async () => {
          setDialog({ visible: false, type: 'confirm' });
          if (!player) return;
          setDeleteLoading(true);
          try {
            await deletePlayer(player.id);
            setDialog({ visible: true, type: 'success' });
          } catch {
            setDialog({ visible: true, type: 'error' });
          } finally {
            setDeleteLoading(false);
          }
        }}
      />
      <Dialog
        visible={dialog.visible && dialog.type === 'success'}
        title="Sucesso"
        message="Jogador excluído com sucesso."
        variant="success"
        singleButton
        onConfirm={() => {
          setDialog({ visible: false, type: 'success' });
          if (router.canGoBack()) router.back();
          else router.replace('/players');
        }}
        onCancel={() => setDialog({ visible: false, type: 'success' })}
      />
      <Dialog
        visible={dialog.visible && dialog.type === 'error'}
        title="Erro"
        message="Não foi possível excluir o jogador."
        variant="destructive"
        singleButton
        onConfirm={() => setDialog({ visible: false, type: 'error' })}
        onCancel={() => setDialog({ visible: false, type: 'error' })}
      />
    </>
  );
}
