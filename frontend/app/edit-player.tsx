import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, Image, Modal, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { AuthService } from '@/utils/auth';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { maskDateBR, brToIsoDate, isoToBrDate, validateDateBR, unmaskDigits } from '@/utils/mask';
import { fetchBrazilSeriesATeamsAndBTeams, BrazilianTeamOption } from '@/utils/brazilTeams';
import Dialog from '@/components/ui/Dialog';

const POSITION_OPTIONS = [
  'Goleiro',
  'Zagueiro',
  'Lateral esquerdo',
  'Lateral direito',
  'Volante',
  'Meio-campo',
  'Atacante',
];


export default function EditPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, players, updatePlayer } = useApp();
  const [loading, setLoading] = useState(false);
  
  const player = players.find(p => p.id === id);
  
  const [formData, setFormData] = useState({
    fullName: '',
    nickname: '',
    birthDate: '',
    admissionDate: '',
    category: '',
    jerseyNumber: '',
    position: '',
    phoneNumber: '',
    favoriteTeamName: '',
    favoriteTeamBadgeUrl: '',
    favoriteTeamLeague: '' as '' | 'serie_a' | 'serie_b',
    isAdmin: false,
    adminType: '' as '' | 'principal' | 'auxiliar' });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [teamsModalVisible, setTeamsModalVisible] = useState(false);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamsError, setTeamsError] = useState('');
  const [teamOptions, setTeamOptions] = useState<BrazilianTeamOption[]>([]);
  const [positionDialogVisible, setPositionDialogVisible] = useState(false);

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  useEffect(() => {
    let isMounted = true;

    const loadTeams = async () => {
      setTeamsLoading(true);
      setTeamsError('');
      try {
        const teams = await fetchBrazilSeriesATeamsAndBTeams();
        if (isMounted) setTeamOptions(teams);
      } catch (_error) {
        if (isMounted) {
          setTeamsError('Não foi possível carregar os times da Série A/B. Tente novamente.');
        }
      } finally {
        if (isMounted) setTeamsLoading(false);
      }
    };

    loadTeams();
    return () => {
      isMounted = false;
    };
  }, []);

  const checkJerseyNumberExists = (jerseyNum: number, category: string): boolean => {
    return players.some(
      (p) => p.id !== id && p.jerseyNumber === jerseyNum && p.category === category
    );
  };

  const categoryLabel = (category: string) => (category === 'novos' ? '+Novos' : 'Veteranos');

  const handleCategoryChange = (category: 'novos' | 'veteranos') => {
    setFormData(prev => ({ ...prev, category }));

    setErrors(prev => {
      const nextErrors: Record<string, string> = { ...prev, category: '' };
      if (!formData.jerseyNumber) {
        return nextErrors;
      }

      const jerseyNum = parseInt(formData.jerseyNumber, 10);
      if (Number.isNaN(jerseyNum)) {
        return nextErrors;
      }

      if (checkJerseyNumberExists(jerseyNum, category)) {
        nextErrors.jerseyNumber = `Número ${jerseyNum} já está em uso na categoria ${categoryLabel(category)}`;
      } else if (nextErrors.jerseyNumber) {
        nextErrors.jerseyNumber = '';
      }

      return nextErrors;
    });
  };

  const showLockWarning = () => {
    setDialog({
      visible: true,
      title: 'Ação não permitida',
      message: 'Você não pode alterar seu próprio tipo de usuário.',
      variant: 'warning',
      single: true,
      onConfirm: () => setDialog({ visible: false, title: '' }),
    });
  };

  const applyPhoneMask = (digits: string): string => {
    const cleaned = digits.replace(/[^\d]/g, '');
    if (cleaned.length >= 11) {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
    } else if (cleaned.length >= 7) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (cleaned.length >= 3) {
      return cleaned.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    }
    return cleaned;
  };

  useEffect(() => {
    if (player) {
      setFormData({
        fullName: player.fullName,
        nickname: player.nickname || '',
        birthDate: isoToBrDate(player.birthDate),
        admissionDate: isoToBrDate(player.admissionDate || player.createdAt),
        category: player.category || '',
        jerseyNumber: player.jerseyNumber?.toString() || '',
        position: player.position || '',
        phoneNumber: applyPhoneMask(player.phoneNumber || ''),
        favoriteTeamName: player.favoriteTeamName || '',
        favoriteTeamBadgeUrl: player.favoriteTeamBadgeUrl || '',
        favoriteTeamLeague: player.favoriteTeamLeague || '',
        isAdmin: player.isAdmin || false,
        adminType: player.isAdmin ? (player.adminType || 'auxiliar') : '' });
    }
  }, [player]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Digite seu nome completo';
    }

    if (formData.nickname && formData.nickname.trim().length > 30) {
      newErrors.nickname = 'Apelido muito longo (máx. 30 caracteres)';
    }

    if (!formData.birthDate.trim()) {
      newErrors.birthDate = 'Digite a data de nascimento';
    } else {
      const val = formData.birthDate;
      if (!validateDateBR(val)) {
        newErrors.birthDate = 'Data deve estar no formato dd/mm/aaaa';
      }
    }

    if (!formData.category.trim()) {
      newErrors.category = 'Selecione a categoria';
    }

    if (!formData.admissionDate.trim()) {
      newErrors.admissionDate = 'Digite a data de admissão';
    } else if (!validateDateBR(formData.admissionDate)) {
      newErrors.admissionDate = 'Data deve estar no formato dd/mm/aaaa';
    }

    if (!formData.jerseyNumber.trim()) {
      newErrors.jerseyNumber = 'Digite o número da camisa';
    } else {
      const jerseyNum = parseInt(formData.jerseyNumber);
      if (isNaN(jerseyNum) || jerseyNum < 1 || jerseyNum > 999) {
        newErrors.jerseyNumber = 'Número deve ser entre 1 e 999';
      } else if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
        newErrors.jerseyNumber = `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}`;
      }
    }

    if (!formData.position.trim()) {
      newErrors.position = 'Selecione a posição';
    }

    if (formData.isAdmin && !formData.adminType) {
      newErrors.adminType = 'Selecione o tipo de administrador';
    }

    const phoneDigits = unmaskDigits(formData.phoneNumber);
    if (!phoneDigits) {
      newErrors.phoneNumber = 'Digite o número de contato';
    } else if (phoneDigits.length !== 11) {
      newErrors.phoneNumber = 'Informe um número de celular válido (11 dígitos)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const savePlayer = async () => {
    if (!player) return;

    setLoading(true);
    try {
      const birthIso = /^\d{4}-\d{2}-\d{2}$/.test(formData.birthDate)
        ? formData.birthDate
        : brToIsoDate(formData.birthDate);
      const admissionIso = /^\d{4}-\d{2}-\d{2}$/.test(formData.admissionDate)
        ? formData.admissionDate
        : brToIsoDate(formData.admissionDate);
      await updatePlayer(player.id, {
        fullName: formData.fullName.trim(),
        nickname: formData.nickname.trim(),
        birthDate: birthIso,
        admissionDate: admissionIso,
        category: formData.category as 'novos' | 'veteranos',
        jerseyNumber: parseInt(formData.jerseyNumber),
        position: formData.position.trim() || undefined,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        favoriteTeamName: formData.favoriteTeamName || undefined,
        favoriteTeamBadgeUrl: formData.favoriteTeamBadgeUrl || undefined,
        favoriteTeamLeague: formData.favoriteTeamLeague || undefined,
        isAdmin: formData.isAdmin,
        adminType: formData.isAdmin && formData.adminType ? formData.adminType : undefined });

      router.replace({ pathname: '/player-details', params: { id, success: 'Dados do jogador atualizados com sucesso!' } });
    } catch (error: any) {
      const message = String(error?.message || '');
      const isDuplicate = message.toLowerCase().includes('registro duplicado');
      const isJerseyConflict = message.toLowerCase().includes('número da camisa');
      const msg = error?.message === 'CPF_EXISTS'
        ? 'Já existe um jogador com este CPF'
        : isJerseyConflict
          ? message
          : isDuplicate
          ? `Número ${formData.jerseyNumber} já está em uso na categoria ${categoryLabel(formData.category)}`
          : 'Não foi possível atualizar os dados do jogador';
      setDialog({ visible: true, title: 'Erro', message: msg, variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!validateForm() || !player) return;

    const categoryChanged = player.category !== formData.category;
    if (categoryChanged) {
      setDialog({
        visible: true,
        title: 'Confirmar troca de categoria',
        message: 'Ao salvar, o jogador será exibido no financeiro da nova categoria e qualquer pendência, inclusive do mês atual, continuará vinculada ao jogador na nova categoria.',
        variant: 'warning',
        onConfirm: async () => {
          setDialog({ visible: false, title: '' });
          await savePlayer();
        },
      });
      return;
    }

    await savePlayer();
  };

  const formatPhone = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    let formatted = cleaned;
    
    if (cleaned.length >= 11) {
      formatted = cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length >= 7) {
      formatted = cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (cleaned.length >= 3) {
      formatted = cleaned.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    }
    
    setFormData(prev => ({ ...prev, phoneNumber: formatted }));
  };

  const selectedTeam = formData.favoriteTeamName
    ? {
      name: formData.favoriteTeamName,
      badgeUrl: formData.favoriteTeamBadgeUrl,
      league: formData.favoriteTeamLeague,
    }
    : null;

  const handleSelectTeam = (team: BrazilianTeamOption) => {
    setFormData(prev => ({
      ...prev,
      favoriteTeamName: team.name,
      favoriteTeamBadgeUrl: team.badgeUrl,
      favoriteTeamLeague: team.league,
    }));
    setTeamsModalVisible(false);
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
        </View>
      </>
    );
  }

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
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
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
            Editar jogador
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText={dialog.single ? 'OK' : 'Confirmar'}
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          <Input
            label="Nome completo *"
            value={formData.fullName}
            onChangeText={(text) => {
              setFormData(prev => ({ ...prev, fullName: text }));
              if (errors.fullName && text.trim()) {
                setErrors(prev => ({ ...prev, fullName: '' }));
              }
            }}
            placeholder="Digite o nome completo"
            leftIcon="person-outline"
            error={errors.fullName}
            onBlur={() => {
              if (!formData.fullName.trim()) {
                  setErrors(prev => ({ ...prev, fullName: 'Digite seu nome completo' }));
              }
            }}
          />

          <Input
            label="Apelido"
            value={formData.nickname}
            onChangeText={(text) => {
              setFormData(prev => ({ ...prev, nickname: text }));
              if (errors.nickname && text.trim().length <= 30) {
                setErrors(prev => ({ ...prev, nickname: '' }));
              }
            }}
            placeholder="Digite o apelido "
            leftIcon="reader-outline"
            error={errors.nickname}
            onBlur={() => {
              if (formData.nickname && formData.nickname.trim().length > 30) {
                setErrors(prev => ({ ...prev, nickname: 'Apelido muito longo (máx. 30 caracteres)' }));
              }
            }}
          />

          <Input
            label="Data de nascimento *"
            value={formData.birthDate}
            onChangeText={(text) => {
              const masked = maskDateBR(text);
              setFormData(prev => ({ ...prev, birthDate: masked }));
              if (errors.birthDate && masked.length === 10 && validateDateBR(masked)) {
                setErrors(prev => ({ ...prev, birthDate: '' }));
              }
            }}
            placeholder="dd/mm/aaaa"
            keyboardType="numeric"
            maxLength={10}
            leftIcon="calendar-outline"
            error={errors.birthDate}
            onBlur={() => {
              if (!formData.birthDate.trim()) {
                setErrors(prev => ({ ...prev, birthDate: 'Digite a data de nascimento' }));
              } else if (!validateDateBR(formData.birthDate)) {
                setErrors(prev => ({ ...prev, birthDate: 'Data deve estar no formato dd/mm/aaaa' }));
              }
            }}
          />

          <Input
            label="Data de admissão *"
            value={formData.admissionDate}
            onChangeText={(text) => {
              const masked = maskDateBR(text);
              setFormData(prev => ({ ...prev, admissionDate: masked }));
              if (errors.admissionDate && masked.length === 10 && validateDateBR(masked)) {
                setErrors(prev => ({ ...prev, admissionDate: '' }));
              }
            }}
            placeholder="dd/mm/aaaa"
            keyboardType="numeric"
            maxLength={10}
            leftIcon="calendar-number-outline"
            error={errors.admissionDate}
            onBlur={() => {
              if (!formData.admissionDate.trim()) {
                setErrors(prev => ({ ...prev, admissionDate: 'Digite a data de admissão' }));
              } else if (!validateDateBR(formData.admissionDate)) {
                setErrors(prev => ({ ...prev, admissionDate: 'Data deve estar no formato dd/mm/aaaa' }));
              }
            }}
          />

          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8 }}>
              Categoria *
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={() => handleCategoryChange('novos')}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.category === 'novos' ? Colors.primary : Colors.border,
                  backgroundColor: formData.category === 'novos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.category === 'novos' ? Colors.primary : Colors.text }}>
                  +Novos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleCategoryChange('veteranos')}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.category === 'veteranos' ? Colors.primary : Colors.border,
                  backgroundColor: formData.category === 'veteranos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.category === 'veteranos' ? Colors.primary : Colors.text }}>
                  Veteranos
                </Text>
              </TouchableOpacity>
            </View>
            {errors.category ? (
              <Text style={{ fontSize: 12, color: Colors.error, marginTop: 4, marginLeft: 4 }}>
                {errors.category}
              </Text>
            ) : null}
          </View>

          <Input
            label="Número da camisa *"
            value={formData.jerseyNumber}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^\d]/g, '');
              if (cleaned === '' || (parseInt(cleaned) >= 1 && parseInt(cleaned) <= 999)) {
                setFormData(prev => ({ ...prev, jerseyNumber: cleaned }));
                
                // Validação em tempo real
                if (cleaned) {
                  const jerseyNum = parseInt(cleaned);
                  if (jerseyNum >= 1 && jerseyNum <= 999) {
                    if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
                      setErrors(prev => ({ 
                        ...prev, 
                        jerseyNumber: `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}` 
                      }));
                    } else {
                      setErrors(prev => ({ ...prev, jerseyNumber: '' }));
                    }
                  }
                }
              }
            }}
            placeholder="1 a 999"
            keyboardType="numeric"
            maxLength={3}
            leftIcon="shirt-outline"
            error={errors.jerseyNumber}
            onBlur={() => {
              if (!formData.jerseyNumber.trim()) {
                setErrors(prev => ({ ...prev, jerseyNumber: 'Digite o número da camisa' }));
              } else {
                const jerseyNum = parseInt(formData.jerseyNumber);
                if (isNaN(jerseyNum) || jerseyNum < 1 || jerseyNum > 999) {
                  setErrors(prev => ({ ...prev, jerseyNumber: 'Número deve ser entre 1 e 999' }));
                } else if (formData.category && checkJerseyNumberExists(jerseyNum, formData.category)) {
                  setErrors(prev => ({ 
                    ...prev, 
                    jerseyNumber: `Número ${jerseyNum} já está em uso na categoria ${formData.category === 'novos' ? '+Novos' : 'Veteranos'}` 
                  }));
                }
              }
            }}
          />

          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8 }}>
              Posição *
            </Text>
            <TouchableOpacity
              onPress={() => setPositionDialogVisible(true)}
              style={{
              backgroundColor: Colors.surface,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: errors.position ? Colors.error : Colors.border,
              paddingHorizontal: 12,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between' }}>
              <Text style={{ color: formData.position ? Colors.text : Colors.textSecondary, fontSize: 15 }}>
                {formData.position || 'Selecione uma posição'}
              </Text>
              <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
            {errors.position ? (
              <Text style={{ fontSize: 12, color: Colors.error, marginTop: 4, marginLeft: 4 }}>
                {errors.position}
              </Text>
            ) : null}
          </View>

          <Input
            label="Número de contato *"
            value={formData.phoneNumber}
            onChangeText={formatPhone}
            placeholder="Digite o número de contato"
            keyboardType="phone-pad"
            maxLength={15}
            leftIcon="call-outline"
            error={errors.phoneNumber}
            onBlur={() => {
              const phoneDigits = unmaskDigits(formData.phoneNumber);
              if (!phoneDigits) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Digite o número de contato' }));
              } else if (phoneDigits.length !== 11) {
                setErrors(prev => ({ ...prev, phoneNumber: 'Informe um número de celular válido (11 dígitos)' }));
              }
            }}
          />

          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8 }}>
              Time do coração
            </Text>
            <TouchableOpacity
              onPress={() => setTeamsModalVisible(true)}
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: Colors.border,
                padding: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                {selectedTeam?.badgeUrl ? (
                  <Image
                    source={{ uri: selectedTeam.badgeUrl }}
                    style={{ width: 28, height: 28, marginRight: 10 }}
                    resizeMode="contain"
                  />
                ) : null}
                <Text style={{ color: selectedTeam ? Colors.text : Colors.textSecondary, fontSize: 15, flex: 1 }}>
                  {selectedTeam ? selectedTeam.name : 'Selecionar time'}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
            {selectedTeam ? (
              <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                  {selectedTeam.league === 'serie_a' ? 'Serie A' : 'Serie B'}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8 }}>
              Tipo de usuário
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  if (player.id === user?.id) {
                    showLockWarning();
                  } else {
                    setFormData(prev => ({ ...prev, isAdmin: false, adminType: '' }));
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: !formData.isAdmin ? Colors.primary : Colors.border,
                  backgroundColor: !formData.isAdmin ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center',
                  opacity: player.id === user?.id ? 0.6 : 1 }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: !formData.isAdmin ? Colors.primary : Colors.text }}>
                  Jogador
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (player.id === user?.id) {
                    showLockWarning();
                  } else {
                    setFormData(prev => ({
                      ...prev,
                      isAdmin: true,
                      adminType: prev.adminType || 'auxiliar',
                    }));
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: formData.isAdmin ? Colors.warning : Colors.border,
                  backgroundColor: formData.isAdmin ? `${Colors.warning}15` : Colors.surface,
                  alignItems: 'center',
                  opacity: player.id === user?.id ? 0.6 : 1 }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: formData.isAdmin ? Colors.warning : Colors.text }}>
                  Administrador
                </Text>
              </TouchableOpacity>
            </View>
            {player.id === user?.id && (
              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 4, marginLeft: 4 }}>
                Você não pode alterar seu próprio tipo de usuário
              </Text>
            )}
          </View>

          {formData.isAdmin && (
            <View style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: Colors.text,
                marginBottom: 8 }}>
                Tipo de administrador *
              </Text>
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    setFormData(prev => ({ ...prev, adminType: 'principal' }));
                    if (errors.adminType) {
                      setErrors(prev => ({ ...prev, adminType: '' }));
                    }
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    borderWidth: 2,
                    borderColor: formData.adminType === 'principal' ? Colors.warning : Colors.border,
                    backgroundColor: formData.adminType === 'principal' ? `${Colors.warning}15` : Colors.surface,
                    alignItems: 'center' }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: formData.adminType === 'principal' ? Colors.warning : Colors.text }}>
                    Principal
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
                    Isento de mensalidade
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setFormData(prev => ({ ...prev, adminType: 'auxiliar' }));
                    if (errors.adminType) {
                      setErrors(prev => ({ ...prev, adminType: '' }));
                    }
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    borderWidth: 2,
                    borderColor: formData.adminType === 'auxiliar' ? Colors.primary : Colors.border,
                    backgroundColor: formData.adminType === 'auxiliar' ? `${Colors.primary}15` : Colors.surface,
                    alignItems: 'center' }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: formData.adminType === 'auxiliar' ? Colors.primary : Colors.text }}>
                    Auxiliar
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
                    Paga mensalidade normal
                  </Text>
                </TouchableOpacity>
              </View>
              {errors.adminType ? (
                <Text style={{ fontSize: 12, color: Colors.error, marginTop: 4, marginLeft: 4 }}>
                  {errors.adminType}
                </Text>
              ) : null}
            </View>
          )}

          <Button
            title="Editar jogador"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 24 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>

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

      <Dialog
        visible={positionDialogVisible}
        title="Selecione a posição"
        actions={[
          ...POSITION_OPTIONS.map((position) => ({
            label: position,
            variant: formData.position === position ? ('info' as const) : undefined,
            onPress: () => {
              setFormData(prev => ({ ...prev, position }));
              if (errors.position) {
                setErrors(prev => ({ ...prev, position: '' }));
              }
              setPositionDialogVisible(false);
            },
          })),
          {
            label: 'Cancelar',
            variant: 'warning' as const,
            onPress: () => setPositionDialogVisible(false),
          },
        ]}
      />

      <Modal
        visible={teamsModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTeamsModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' }}>
          <View style={{
            backgroundColor: Colors.surface,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: '75%',
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 24,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.text }}>Selecione o time</Text>
              <TouchableOpacity onPress={() => setTeamsModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {teamsLoading ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <ActivityIndicator color={Colors.primary} />
                <Text style={{ marginTop: 8, color: Colors.textSecondary }}>Carregando times...</Text>
              </View>
            ) : teamsError ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <Text style={{ color: Colors.error, textAlign: 'center' }}>{teamsError}</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={() => {
                    setFormData(prev => ({
                      ...prev,
                      favoriteTeamName: '',
                      favoriteTeamBadgeUrl: '',
                      favoriteTeamLeague: '',
                    }));
                    setTeamsModalVisible(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: Colors.border,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: Colors.text, fontSize: 15, fontWeight: '600' }}>Nenhum</Text>
                    <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>Sem time selecionado</Text>
                  </View>
                </TouchableOpacity>
                {teamOptions.map((team) => (
                  <TouchableOpacity
                    key={`${team.league}-${team.id}`}
                    onPress={() => handleSelectTeam(team)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}
                  >
                    <Image
                      source={{ uri: team.badgeUrl }}
                      style={{ width: 28, height: 28, marginRight: 12 }}
                      resizeMode="contain"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: Colors.text, fontSize: 15, fontWeight: '600' }}>{team.name}</Text>
                      <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
                        {team.league === 'serie_a' ? 'Serie A' : 'Serie B'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
