import React, { useState, useRef, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Dialog from '@/components/ui/Dialog';
import { displayName } from '@/helpers/player';
import { SkeletonPlayerCard } from '@/components/Skeleton';
import { AuthService } from '@/utils/auth';

export default function PlayersScreen() {
  const { players, user, deletePlayer } = useApp();
  const params = useLocalSearchParams<{ success?: string }>();
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [activeTab, setActiveTab] = useState<'novos' | 'veteranos'>('novos');
  const [searchQuery, setSearchQuery] = useState('');
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [passwordDialogVisible, setPasswordDialogVisible] = useState(false);
  const [passwordTargetPlayer, setPasswordTargetPlayer] = useState<{ id: string; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  useEffect(() => {
    if (params.success) {
      showSuccess(params.success);
    }
  }, [params.success]);

  React.useEffect(() => {
    if (players.length >= 0) {
      setIsLoading(false);
    }
  }, [players]);

  // Ordem personalizada de posições
  const positionOrder: Record<string, number> = {
    'Goleiro': 0,
    'Zagueiro': 1,
    'Lateral esquerdo': 2,
    'Lateral direito': 3,
    'Volante': 4,
    'Meio-campo': 5,
    'Atacante': 6 };

  // Filtrar jogadores por categoria
  const novosPlayers = players.filter(p => p.category === 'novos');
  const veteranosPlayers = players.filter(p => p.category === 'veteranos');

  // Pegar a lista baseada na tab ativa
  const filteredPlayers = activeTab === 'novos' ? novosPlayers : veteranosPlayers;

  // Aplicar filtro de pesquisa (nome, posição e número da camisa)
  const searchedPlayers = filteredPlayers.filter(player => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const nameMatch = displayName(player).toLowerCase().includes(query);
    const fullNameMatch = player.fullName.toLowerCase().includes(query);
    const positionMatch = player.position?.toLowerCase().includes(query);
    const queryDigits = query.replace(/\D+/g, '');
    const jerseyMatch = queryDigits
      ? String(player.jerseyNumber ?? '').includes(queryDigits)
      : false;
    const cpfMatch = queryDigits
      ? String(player.cpf ?? '').replace(/\D+/g, '').includes(queryDigits)
      : false;

    return nameMatch || fullNameMatch || positionMatch || jerseyMatch || cpfMatch;
  });

  // Ordenar jogadores por ordem alfabética (nome)
  const sortedPlayers = [...searchedPlayers].sort((a, b) => {
    return displayName(a).localeCompare(displayName(b));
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
      } });
  };

  const resetPasswordDialogState = () => {
    setPasswordDialogVisible(false);
    setPasswordTargetPlayer(null);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setPasswordError('');
    setPasswordLoading(false);
  };

  const openPasswordDialog = (player: any) => {
    setPasswordTargetPlayer({ id: player.id, name: displayName(player) });
    setPasswordDialogVisible(true);
    setPasswordError('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleAdminChangePassword = async () => {
    if (!passwordTargetPlayer || passwordLoading) return;

    if (newPassword.trim().length < 6) {
      setPasswordError('A nova senha deve ter no mínimo 6 caracteres');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('As senhas não coincidem');
      return;
    }

    setPasswordLoading(true);
    setPasswordError('');

    try {
      await AuthService.changePlayerPasswordAsAdmin(passwordTargetPlayer.id, newPassword);
      const changedPlayerName = passwordTargetPlayer.name;
      resetPasswordDialogState();
      setDialog({
        visible: true,
        title: 'Senha alterada',
        message: `Senha de ${changedPlayerName} atualizada. O jogador deverá trocar no próximo acesso.`,
        variant: 'success',
        single: true,
      });
    } catch (error: any) {
      setPasswordError(error?.message || 'Não foi possível alterar a senha');
      setPasswordLoading(false);
    }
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
      borderColor: Colors.primary }}>
      {player.profilePhoto ? (
        <Image
          source={{ uri: player.profilePhoto }}
          style={{
            width: size - 4,
            height: size - 4,
            borderRadius: (size - 4) / 2 }}
        />
      ) : (
        <Text style={{
          fontSize: size / 3,
          fontWeight: 'bold',
          color: Colors.primary }}>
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
            alignItems: 'center' }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              Acesso Negado
            </Text>
          </View>
          
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
            <Card>
              <Text style={{
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
                paddingVertical: 20 }}>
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
          justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              Gerenciar jogadores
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
          gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              setActiveTab('novos');
              setSearchQuery('');
            }}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: activeTab === 'novos' ? Colors.primary : Colors.background,
              alignItems: 'center' }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: activeTab === 'novos' ? Colors.background : Colors.text }}>
              +Novos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setActiveTab('veteranos');
              setSearchQuery('');
            }}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: activeTab === 'veteranos' ? Colors.primary : Colors.background,
              alignItems: 'center' }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: activeTab === 'veteranos' ? Colors.background : Colors.text }}>
              Veteranos
            </Text>
          </TouchableOpacity>
        </View>

        {/* Barra de Pesquisa */}
        <View style={{
          backgroundColor: Colors.surface,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 16 }}>
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Pesquisar por nome ou CPF"
            leftIcon="search-outline"
            rightIcon={searchQuery ? "close-circle" : undefined}
            onRightIconPress={() => setSearchQuery('')}
            style={{ textAlign: 'left' }}
          />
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
            <Dialog
              visible={passwordDialogVisible}
              title={passwordTargetPlayer ? `Alterar senha de ${passwordTargetPlayer.name}` : 'Alterar senha'}
              message="Defina a nova senha do jogador."
              variant="warning"
              confirmText={passwordLoading ? 'Salvando...' : 'Salvar senha'}
              cancelText="Cancelar"
              onConfirm={handleAdminChangePassword}
              onCancel={resetPasswordDialogState}
              content={
                <>
                  <Input
                    label="Nova senha"
                    value={newPassword}
                    onChangeText={(text) => {
                      setNewPassword(text);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Mínimo 6 caracteres"
                    secureTextEntry={!showNewPassword}
                    leftIcon="lock-closed-outline"
                    rightIcon={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                    onRightIconPress={() => setShowNewPassword(!showNewPassword)}
                    containerStyle={{ marginBottom: 8 }}
                  />
                  <Input
                    label="Confirmar nova senha"
                    value={confirmPassword}
                    onChangeText={(text) => {
                      setConfirmPassword(text);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Repita a senha"
                    secureTextEntry={!showConfirmPassword}
                    leftIcon="lock-closed-outline"
                    rightIcon={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                    onRightIconPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    containerStyle={{ marginBottom: 0 }}
                  />
                  {passwordError ? (
                    <Text style={{ color: Colors.error, fontSize: 12 }}>{passwordError}</Text>
                  ) : null}
                </>
              }
            />
          {isLoading ? (
            <View style={{ gap: 12 }}>
              <SkeletonPlayerCard />
              <SkeletonPlayerCard />
              <SkeletonPlayerCard />
              <SkeletonPlayerCard />
              <SkeletonPlayerCard />
            </View>
          ) : (
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              color: Colors.textSecondary,
              marginBottom: 16 }}>
              {searchQuery ? (
                <>
                  {sortedPlayers.length} {sortedPlayers.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
                  {sortedPlayers.length > 0 && ` de ${filteredPlayers.length}`}
                </>
              ) : (
                <>
                  {activeTab === 'novos' ? '+Novos' : 'Veteranos'}: {filteredPlayers.length} {filteredPlayers.length === 1 ? 'jogador' : 'jogadores'}
                </>
              )}
            </Text>

            {sortedPlayers.length === 0 ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <Ionicons name="people-outline" size={48} color={Colors.textSecondary} style={{ marginBottom: 16 }} />
                <Text style={{
                  fontSize: 16,
                  color: Colors.textSecondary,
                  textAlign: 'center' }}>
                  {searchQuery 
                    ? `Nenhum jogador encontrado para "${searchQuery}"`
                    : `Nenhum jogador na categoria ${activeTab === 'novos' ? '+Novos' : 'Veteranos'}`
                  }
                </Text>
                {!searchQuery && (
                  <Button
                    title="Cadastrar jogador"
                    onPress={() => router.push('/add-player')}
                    style={{ marginTop: 16 }}
                  />
                )}
              </View>
            ) : (
              sortedPlayers.map((player, index) => (
              <View
                key={player.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: index < sortedPlayers.length - 1 ? 1 : 0,
                  borderBottomColor: Colors.border }}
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
                        marginBottom: 2 }}>
                        {displayName(player)}
                      </Text>
                      {player.isAdmin && (
                        <View style={{
                          backgroundColor: Colors.primary,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 8,
                          marginLeft: 8 }}>
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '600',
                            color: Colors.background }}>
                            ADMIN
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={{
                      fontSize: 14,
                      color: Colors.textSecondary }}>
                      {(player.position || 'Posição não definida')}
                      {typeof player.jerseyNumber === 'number' ? ` • ${player.jerseyNumber}` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row' }}>
                  <TouchableOpacity
                    onPress={() => router.push(`/edit-player?id=${player.id}`)}
                    style={{
                      backgroundColor: Colors.primary,
                      borderRadius: 20,
                      width: 36,
                      height: 36,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 8 }}
                  >
                    <Ionicons name="pencil" size={18} color={Colors.background} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openPasswordDialog(player)}
                    style={{
                      backgroundColor: Colors.surface,
                      borderRadius: 20,
                      width: 36,
                      height: 36,
                      alignItems: 'center',
                      justifyContent: 'center' }}
                  >
                    <Ionicons name="lock-closed" size={18} color={Colors.primary} />
                  </TouchableOpacity>

                </View>
              </View>
              ))
            )}
          </Card>
          )}
        </ScrollView>

        {user?.isAdmin && (
          <TouchableOpacity
            onPress={() => router.push('/add-player')}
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
              elevation: 6 }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={28} color={Colors.background} />
          </TouchableOpacity>
        )}
      </View>

      {/* Success Toast */}
      <Dialog
        visible={!!successMessage}
        title="Sucesso"
        message={successMessage ?? ''}
        variant="success"
        singleButton
        onConfirm={() => setSuccessMessage(null)}
        onCancel={() => setSuccessMessage(null)}
      />
    </>
  );
}
