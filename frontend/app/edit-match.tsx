import React, { useState, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { ApiClient } from '@/utils/api';
import { format, parseISO } from 'date-fns';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
// color options for team selection
const colorMap: Record<string,string> = {
  green: Colors.success,
  orange: '#FF7A00',
  yellow: '#FFD400',
  blue: '#005bbb',
  red: Colors.error,
  white: '#FFFFFF',
  black: '#000000',
  pink: '#FFC0CB',
};
const COLOR_OPTIONS = ['green','orange','yellow','blue','red','white','black','pink'] as const;
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { maskDateBR, validateDateBR, brToIsoDate, unmaskDigits, isoToBrDate } from '@/helpers/mask';

// Ordem das posições conforme o select
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const sortPlayersByPosition = (players: any[], matchCategory?: string) => {
  return [...players].sort((a, b) => {
    const aForeign = matchCategory ? a.category !== matchCategory : false;
    const bForeign = matchCategory ? b.category !== matchCategory : false;
    if (aForeign !== bForeign) return aForeign ? 1 : -1;
    return displayName(a).localeCompare(displayName(b));
  });
};

export default function EditMatchScreen() {
  const { id } = useLocalSearchParams();
  const { matches, players, suspensions, updateMatch } = useApp();
  const [loading, setLoading] = useState(false);
  
  const match = matches.find(m => m.id === id);

  const [lineupLoaded, setLineupLoaded] = React.useState(false);

  const [formData, setFormData] = useState({
    date: match ? isoToBrDate(match.date) : format(new Date(), 'dd/MM/yyyy'),
    goalsFor: match?.goalsFor.toString() || '',
    goalsAgainst: match?.goalsAgainst.toString() || '',
    opponentName: (match as any)?.opponentName || '',
    observations: (match as any)?.observations || '',
  });

  const [isFriendly] = useState(Boolean((match as any)?.isFriendly));

  const [lineup, setLineup] = useState({
    starters: match?.lineup.starters || [],
    substitutes: match?.lineup.substitutes || [],
    goalScorers: match?.lineup.goalScorers || [],
    yellowCards: match?.lineup.yellowCards || [],
    ownGoals: (match?.lineup as any)?.ownGoals || [] as { playerId: string; goals: number }[],
    redCards: match?.lineup.redCards || [],
    blueCards: match?.lineup.blueCards || [],
    team1Starters: match?.lineup.team1Starters || match?.lineup.starters || [],
    team1Substitutes: match?.lineup.team1Substitutes || match?.lineup.substitutes || [],
    team2Starters: match?.lineup.team2Starters || [],
    team2Substitutes: match?.lineup.team2Substitutes || [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; content?: React.ReactNode; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; onCancel?: () => void; single?: boolean; confirmText?: string; cancelText?: string }>({ visible: false, title: '' });
  const [goalPrompt, setGoalPrompt] = useState<{ playerId?: string; value: string }>({ playerId: undefined, value: '0' });
  const [ManOfTheMatchId, setManOfTheMatchId] = useState<string | null>(match?.manOfTheMatchId || null);
  const [ManOfTheMatchDialog, setManOfTheMatchDialog] = useState<{ visible: boolean; playerId?: string; playerName?: string }>({ visible: false });
  // Função para abrir o diálogo de Man Of The Match
  const openManOfTheMatchDialog = (playerId: string, playerName: string) => {
    setManOfTheMatchDialog({ visible: true, playerId, playerName });
  };

  // Função para confirmar o Man Of The Match
  const confirmManOfTheMatch = () => {
    setManOfTheMatchId(ManOfTheMatchDialog.playerId!);
    setManOfTheMatchDialog({ visible: false });
    if (ManOfTheMatchId && ManOfTheMatchId !== ManOfTheMatchDialog.playerId) {
          setDialog({
            visible: true,
            title: 'Craque do jogo',
            message: `Craque do jogo transferido de ${displayName(players.find(p => p.id === ManOfTheMatchId)) || 'Jogador'} para ${ManOfTheMatchDialog.playerName}`,
            variant: 'info',
            single: true,
            onConfirm: () => setDialog({ visible: false, title: '' })
          });
    }
  };

  // Função para cancelar o diálogo de Man Of The Match
  const cancelManOfTheMatch = () => {
    setManOfTheMatchDialog({ visible: false });
  };

  // team color selection state
  const [showColorOptions, setShowColorOptions] = useState<null | 'team1' | 'team2'>(null);
  const initialTeam1Hex = (match as any)?.team1Color || colorMap.blue;
  const initialTeam2Hex = (match as any)?.team2Color || colorMap.orange;
  // try to find key for the stored hex (may be absent if custom); fallback to undefined
  const findKeyByHex = (hex?: string) => Object.entries(colorMap).find(([k,v]) => v.toLowerCase() === (hex || '').toLowerCase())?.[0];
  const [team1Key, setTeam1Key] = useState<string | undefined>(findKeyByHex(initialTeam1Hex));
  const [team2Key, setTeam2Key] = useState<string | undefined>(findKeyByHex(initialTeam2Hex));
  const [team1ColorHex, setTeam1ColorHex] = useState<string>(initialTeam1Hex);
  const [team2ColorHex, setTeam2ColorHex] = useState<string>(initialTeam2Hex);

  // Toggle states for sections
  // external player search to add players from the other category
  const [showExternalSearch, setShowExternalSearch] = useState(false);
  const [externalQuery, setExternalQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');

  const [relatedOpen, setRelatedOpen] = useState(true);
  const [team1Open, setTeam1Open] = useState(true);
  const [team2Open, setTeam2Open] = useState(true);
  const [observationsOpen, setObservationsOpen] = useState(true);
  const [faltasOpen, setFaltasOpen] = useState(true);

  const clearTeam2Selections = () => {
    const team2Ids = [...lineup.team2Starters, ...lineup.team2Substitutes];
    if (team2Ids.length === 0) return;

    setLineup(prev => ({
      ...prev,
      team2Starters: [],
      team2Substitutes: [],
      goalScorers: prev.goalScorers.filter((gs: { playerId: string; goals: number }) => !team2Ids.includes(gs.playerId)),
      yellowCards: prev.yellowCards.filter(id => !team2Ids.includes(id)),
      ownGoals: prev.ownGoals.filter((gs: { playerId: string; goals: number }) => !team2Ids.includes(gs.playerId)),
      redCards: prev.redCards.filter(id => !team2Ids.includes(id)),
      blueCards: prev.blueCards.filter(id => !team2Ids.includes(id)),
    }));

    if (ManOfTheMatchId && team2Ids.includes(ManOfTheMatchId)) {
      setManOfTheMatchId(null);
    }
  };

  // Fetch full match with matchPlayers from API
  React.useEffect(() => {
    if (!id || lineupLoaded) return;
    ApiClient.get<any>(`/matches/${id}`)
      .then(data => {
        const mp: any[] = data.matchPlayers || [];
        setLineup({
          starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map((p: any) => p.playerId),
          substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map((p: any) => p.playerId),
          goalScorers: mp.filter(p => Number(p.goals) > 0).map((p: any) => ({ playerId: p.playerId, goals: Number(p.goals) })),
          yellowCards: mp.filter(p => p.yellowCard).map((p: any) => p.playerId),
          ownGoals: mp.filter(p => Number(p.ownGoals) > 0).map((p: any) => ({ playerId: p.playerId, goals: Number(p.ownGoals) })),
          redCards: mp.filter(p => p.redCard).map((p: any) => p.playerId),
          blueCards: (data.blueCards || []).map((card: any) => card.playerId),
          team1Starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map((p: any) => p.playerId),
          team1Substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map((p: any) => p.playerId),
          team2Starters: mp.filter(p => p.team === 'team2' && p.role === 'starter').map((p: any) => p.playerId),
          team2Substitutes: mp.filter(p => p.team === 'team2' && p.role === 'substitute').map((p: any) => p.playerId),
        });
        setLineupLoaded(true);
      })
      .catch(() => {});
  }, [id]);

  const scrollRef = useRef<ScrollView>(null);
  const errorAnchors = useRef<Record<string, number>>({});
  const setAnchor = (key: string) => (e: any) => {
    errorAnchors.current[key] = e.nativeEvent.layout.y;
  };

  const scrollToFirstError = (errs: Record<string, string>) => {
    const order = ['date', 'goalsFor', 'goalsAgainst', 'lineup'];
    const key = order.find(k => !!errs[k]);
    if (key) {
      const y = errorAnchors.current[key];
      if (typeof y === 'number' && scrollRef.current?.scrollTo) {
        scrollRef.current.scrollTo({ y: Math.max(0, y - 80), animated: true });
      }
    }
  };

  if (!match) {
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
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>
              Súmula não encontrada
            </Text>
          </View>
        </View>
      </>
    );
  }

  const allAssigned = new Set([...lineup.team1Starters, ...lineup.team1Substitutes, ...lineup.team2Starters, ...lineup.team2Substitutes]);
  const suspendedIds = new Set(suspensions.map(s => s.playerId));

  const externalCandidates = searchedQuery.trim() === '' ? [] : players.filter(p =>
    match?.category && p.category !== match.category &&
    !allAssigned.has(p.id) &&
    !suspendedIds.has(p.id) &&
    (displayName(p).toLowerCase().includes(searchedQuery.toLowerCase()) || p.fullName.toLowerCase().includes(searchedQuery.toLowerCase()))
  );
  const relatedPlayers = players.filter(p => {
    const categoryOk = match?.category ? p.category === match.category : true;
    return categoryOk && !allAssigned.has(p.id) && !suspendedIds.has(p.id);
  });
  const team1Players = sortPlayersByPosition(players.filter(p => lineup.team1Starters.includes(p.id) || lineup.team1Substitutes.includes(p.id)), match.category);
  const team2Players = sortPlayersByPosition(players.filter(p => lineup.team2Starters.includes(p.id) || lineup.team2Substitutes.includes(p.id)), match.category);

  const handleDialogConfirm = () => {
    if (dialog.title === 'Gols marcados') {
      const n = Math.max(0, Math.min(99, parseInt(goalPrompt.value || '0', 10)));
      if (goalPrompt.playerId) {
        updateGoalScorer(goalPrompt.playerId, n);
      }
      setGoalPrompt({ playerId: undefined, value: '0' });
      setDialog({ visible: false, title: '' });
    } else if (dialog.title === 'Gols contra') {
      const n = Math.max(0, Math.min(99, parseInt(goalPrompt.value || '0', 10)));
      if (goalPrompt.playerId) {
        updateOwnGoalScorer(goalPrompt.playerId, n);
      }
      setGoalPrompt({ playerId: undefined, value: '0' });
      setDialog({ visible: false, title: '' });
    } else {
      dialog.onConfirm?.();
    }
  };

  const removeFromLineup = (playerId: string) => {
    setLineup(prev => ({
      ...prev,
      starters: prev.starters.filter(id => id !== playerId),
      substitutes: prev.substitutes.filter(id => id !== playerId),
      team1Starters: prev.team1Starters.filter(id => id !== playerId),
      team1Substitutes: prev.team1Substitutes.filter(id => id !== playerId),
      team2Starters: prev.team2Starters.filter(id => id !== playerId),
      team2Substitutes: prev.team2Substitutes.filter(id => id !== playerId),
    }));
  };

  const confirmRemoveFromLineup = (playerId: string) => {
    setDialog({
      visible: true,
      title: 'Remover jogador',
      message: 'Deseja remover este jogador?',
      variant: 'warning',
      onConfirm: () => {
        removeFromLineup(playerId);
        setDialog({ visible: false, title: '' });
      },
      onCancel: () => setDialog({ visible: false, title: '' }),
    });
  };

  const openGoalPrompt = (playerId: string, currentGoals: number) => {
    setGoalPrompt({ playerId, value: String(currentGoals) });
    setDialog({
      visible: true,
      title: 'Gols marcados',
      message: 'Informe a quantidade de gols deste jogador.',
      variant: 'info',
      confirmText: 'Salvar',
      cancelText: 'Cancelar',
      onCancel: () => setDialog({ visible: false, title: '' }),
    });
  };

  const openOwnGoalPrompt = (playerId: string, currentGoals: number) => {
    setGoalPrompt({ playerId, value: String(currentGoals) });
    setDialog({
      visible: true,
      title: 'Gols contra',
      message: 'Informe a quantidade de gols contra deste jogador.',
      variant: 'info',
      confirmText: 'Salvar',
      cancelText: 'Cancelar',
      onCancel: () => setDialog({ visible: false, title: '' }),
    });
  };

  const assignExternalTo = (team: 'team1' | 'team2', playerId: string) => {
    if (isFriendly && team === 'team2') return;
    removeFromLineup(playerId);
    const fieldName = team === 'team1' ? 'team1Starters' : 'team2Starters';
    setLineup(prev => ({
      ...prev,
      [fieldName]: [...(prev[fieldName] as string[]), playerId],
    }));
    setShowExternalSearch(false);
    setExternalQuery('');
    setSearchedQuery('');
  };

  const assignTo = (team: 'team1' | 'team2', role: 'starters' | 'substitutes', playerId: string) => {
    if (isFriendly && team === 'team2') return;
    // Impede relacionar jogador de outra categoria
    if (match?.category) {
      const player = players.find(p => p.id === playerId);
      if (player && player.category !== match.category) {
        return; // silently ignore to manter consistência
      }
    }
    removeFromLineup(playerId);
    const fieldName = `${team}${role === 'starters' ? 'Starters' : 'Substitutes'}` as keyof typeof lineup;
    setLineup(prev => ({
      ...prev,
      [fieldName]: [...(prev[fieldName] as string[]), playerId],
    }));
  };

  const toggleYellow = (playerId: string) => {
    setLineup(prev => {
      const hasY1 = prev.yellowCards.includes(playerId);
      if (hasY1) {
        return { ...prev, yellowCards: prev.yellowCards.filter(id => id !== playerId) };
      }
      return { ...prev, yellowCards: [...prev.yellowCards, playerId] };
    });
  };

  const toggleRed = (playerId: string) => {
    setLineup(prev => {
      const hasRed = prev.redCards.includes(playerId);
      if (hasRed) {
        return { ...prev, redCards: prev.redCards.filter(id => id !== playerId) };
      }
      return { ...prev, redCards: [...prev.redCards, playerId] };
    });
  };

  const toggleBlue = (playerId: string) => {
    setLineup(prev => prev.blueCards.includes(playerId)
      ? { ...prev, blueCards: prev.blueCards.filter(id => id !== playerId) }
      : { ...prev, blueCards: [...prev.blueCards, playerId] });
  };

  const updateGoalScorer = (playerId: string, goals: number) => {
    setLineup(prev => {
      const existingIndex = prev.goalScorers.findIndex(gs => gs.playerId === playerId);
      
      if (goals === 0) {
        return {
          ...prev,
          goalScorers: prev.goalScorers.filter(gs => gs.playerId !== playerId),
        };
      }

      if (existingIndex >= 0) {
        const updated = [...prev.goalScorers];
        updated[existingIndex] = { playerId, goals };
        return {
          ...prev,
          goalScorers: updated,
        };
      } else {
        return {
          ...prev,
          goalScorers: [...prev.goalScorers, { playerId, goals }],
        };
      }
    });
  };

  const updateOwnGoalScorer = (playerId: string, goals: number) => {
    setLineup(prev => {
      const existingIndex = prev.ownGoals.findIndex((gs: any) => gs.playerId === playerId);

      if (goals === 0) {
        return {
          ...prev,
      ownGoals: prev.ownGoals.filter((gs: any) => gs.playerId !== playerId),
        };
      }

      if (existingIndex >= 0) {
        const updated = [...prev.ownGoals];
        updated[existingIndex] = { playerId, goals };
        return {
          ...prev,
          ownGoals: updated,
        };
      } else {
        return {
          ...prev,
          ownGoals: [...prev.ownGoals, { playerId, goals }],
        };
      }
    });
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.date.trim()) {
        newErrors.date = 'Digite a data';
    } else if (!validateDateBR(formData.date)) {
      newErrors.date = 'Data deve estar no formato dd/mm/aaaa';
    }

    if (!formData.goalsFor.trim() || isNaN(Number(formData.goalsFor)) || Number(formData.goalsFor) < 0) {
      newErrors.goalsFor = 'Assinale os gols marcados';
    } 

    if (!formData.goalsAgainst.trim() || isNaN(Number(formData.goalsAgainst)) || Number(formData.goalsAgainst) < 0) {
      newErrors.goalsAgainst = 'Assinale os gols contra';
    }

    if ([...lineup.team1Starters, ...lineup.team1Substitutes].length < 8) {
      newErrors.lineup = 'Time 1 deve ter pelo menos 8 jogadores';
    }
    if (!isFriendly && [...lineup.team2Starters, ...lineup.team2Substitutes].length < 8) {
      newErrors.lineup = 'Time 2 deve ter pelo menos 8 jogadores';
    }

    if (isFriendly && !formData.opponentName.trim()) {
      newErrors.opponentName = 'Informe o nome do time adversário';
    }

    // Man Of The Match obrigatório: tratado via diálogo no submit

    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async () => {
    const currentErrors = validateForm();
    const hasErrors = Object.keys(currentErrors).length > 0;
    if (hasErrors) {
      scrollToFirstError(currentErrors);
      return;
    }

    const fallbackManOfTheMatchId = lineup.team1Starters[0] || lineup.team1Substitutes[0] || match?.manOfTheMatchId || null;
    const selectedManOfTheMatchId = ManOfTheMatchId || (isFriendly ? fallbackManOfTheMatchId : null);

    // Man Of The Match obrigatório apenas em súmula comum
    if (!selectedManOfTheMatchId) {
      setDialog({
        visible: true,
  title: 'Craque do jogo',
        message: 'Selecione o craque do jogo. Basta segurar no nome do jogador e confirmar',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' })
      });
      return;
    }

    // Conferência: gols marcados e gols contra devem bater com o placar
  const gf = Number(formData.goalsFor || '0');
  const ga = Number(formData.goalsAgainst || '0');
  const ownGoalsArr = (lineup.ownGoals as { playerId: string; goals: number }[]) || [];
    const sumGoalsTeam1For = lineup.goalScorers.reduce((acc, gs) => acc + ((lineup.team1Starters.includes(gs.playerId) || lineup.team1Substitutes.includes(gs.playerId)) ? gs.goals : 0), 0);
    const sumGoalsTeam2For = lineup.goalScorers.reduce((acc, gs) => acc + ((lineup.team2Starters.includes(gs.playerId) || lineup.team2Substitutes.includes(gs.playerId)) ? gs.goals : 0), 0);
  const ownForTeam1 = ownGoalsArr.reduce((acc: number, og: { playerId: string; goals: number }) => acc + ((lineup.team2Starters.includes(og.playerId) || lineup.team2Substitutes.includes(og.playerId)) ? og.goals : 0), 0);
  const ownForTeam2 = ownGoalsArr.reduce((acc: number, og: { playerId: string; goals: number }) => acc + ((lineup.team1Starters.includes(og.playerId) || lineup.team1Substitutes.includes(og.playerId)) ? og.goals : 0), 0);
    const sumGoalsTeam1 = sumGoalsTeam1For + ownForTeam1;
    const sumGoalsTeam2 = sumGoalsTeam2For + ownForTeam2;
    const mismatch = !isFriendly && ((gf !== sumGoalsTeam1) || (ga !== sumGoalsTeam2));
    if (mismatch) {
      setDialog({
        visible: true,
        title: 'Placar inconsistente',
        message: 'Gols assinalados incorretamente. Informe corretamente o placar e os jogadores que marcaram os gols.',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' })
      });
      return;
    }

    // validate colors
    if (!isFriendly && team1ColorHex && team2ColorHex && team1ColorHex.toLowerCase() === team2ColorHex.toLowerCase()) {
      setDialog({
        visible: true,
        title: 'Cores inválidas',
        message: 'Times não podem usar a mesma cor',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
      return;
    }

    setLoading(true);
    try {
      // Ajustar resultado conforme placar
      const result: 'win' | 'draw' | 'loss' = gf > ga ? 'win' : (gf === ga ? 'draw' : 'loss');
      await updateMatch(match.id, {
        date: brToIsoDate(formData.date),
        isFriendly,
        opponentName: isFriendly ? formData.opponentName.trim() : '',
        goalsFor: gf,
        goalsAgainst: ga,
        result,
        observations: formData.observations,
        team1Color: team1ColorHex,
        team2Color: team2ColorHex,
        manOfTheMatchId: selectedManOfTheMatchId as string,
        lineup: {
          starters: lineup.team1Starters,
          substitutes: lineup.team1Substitutes,
          goalScorers: lineup.goalScorers,
          yellowCards: lineup.yellowCards,
          ownGoals: lineup.ownGoals,
          redCards: lineup.redCards,
          blueCards: lineup.blueCards,
          team1Starters: lineup.team1Starters,
          team1Substitutes: lineup.team1Substitutes,
          team2Starters: isFriendly ? [] : lineup.team2Starters,
          team2Substitutes: isFriendly ? [] : lineup.team2Substitutes,
        },
      });

      setDialog({
        visible: true,
        title: 'Sucesso',
        message: 'Súmula atualizada com sucesso!',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.back();
        },
      });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível atualizar a súmula', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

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
          alignItems: 'center',
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>
            Editar súmula
          </Text>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            content={(dialog.title === 'Gols marcados' || dialog.title === 'Gols contra') ? (
              <Input
                label="Quantidade de gols"
                value={goalPrompt.value}
                onChangeText={(text) => {
                  const onlyDigits = unmaskDigits(text);
                  setGoalPrompt(prev => ({ ...prev, value: onlyDigits }));
                }}
                keyboardType="numeric"
                placeholder="0"
                maxLength={2}
              />
            ) : dialog.content}
            variant={dialog.variant}
            confirmText={dialog.confirmText ?? (dialog.single ? 'OK' : 'Confirmar')}
            cancelText={dialog.cancelText ?? 'Cancelar'}
            singleButton={dialog.single}
            onConfirm={handleDialogConfirm}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />
          <Dialog
            visible={ManOfTheMatchDialog.visible}
            title={ManOfTheMatchId && ManOfTheMatchId !== ManOfTheMatchDialog.playerId ? 'Transferir craque do jogo' : 'Craque do jogo'}
            message={ManOfTheMatchId && ManOfTheMatchId !== ManOfTheMatchDialog.playerId
              ? `Deseja transferir o craque do jogo de ${displayName(players.find(p => p.id === ManOfTheMatchId)) || 'Jogador'} para ${ManOfTheMatchDialog.playerName}?`
                : `Deseja definir ${ManOfTheMatchDialog.playerName} como craque do jogo?`}
            variant="info"
            confirmText="Confirmar"
            cancelText="Cancelar"
            singleButton={false}
            onConfirm={confirmManOfTheMatch}
            onCancel={cancelManOfTheMatch}
          />

          <Card style={{ marginBottom: 16 }}>
            {/* Categoria da súmula (somente leitura) */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 6,
              marginBottom: 12,
              justifyContent: 'space-between',
            }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary, marginRight: 12 }}>Categoria</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.text }}>
                {match?.category === 'novos' ? '+Novos' : match?.category === 'veteranos' ? 'Veteranos' : '—'}
              </Text>
            </View>

            {isFriendly && (
              <Input
                label="Nome do time adversário *"
                value={formData.opponentName}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, opponentName: text }));
                  if (errors.opponentName && text.trim()) {
                    setErrors(prev => ({ ...prev, opponentName: '' }));
                  }
                }}
                placeholder="Digite o nome do time adversário "
                leftIcon="people-outline"
                error={errors.opponentName}
              />
            )}

            <View onLayout={setAnchor('date')}>
              <Input
                label="Data *"
                value={formData.date}
                onChangeText={(text) => setFormData(prev => ({ ...prev, date: maskDateBR(text) }))}
                placeholder="dd/mm/aaaa"
                keyboardType="numeric"
                maxLength={10}
                leftIcon="calendar-outline"
                error={errors.date}
              />
            </View>

            <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.text, marginBottom: 8, marginTop: 12 }}>
              Placar final *
            </Text>

            {/* Placar compacto: [GF] x [GA] */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <View onLayout={setAnchor('goalsFor')}>
                <TextInput
                  value={formData.goalsFor}
                  onChangeText={(text) => {
                    const onlyDigits = unmaskDigits(text);
                    setFormData(prev => ({ ...prev, goalsFor: onlyDigits }));
                    if (errors.goalsFor && onlyDigits.trim().length > 0) {
                      setErrors(prev => ({ ...prev, goalsFor: '' }));
                    }
                  }}
                  placeholder="0"
                  keyboardType="numeric"
                  maxLength={2}
                  style={{
                    width: 56,
                    height: 44,
                    borderWidth: 1,
                    borderColor: errors.goalsFor ? Colors.error : Colors.border,
                    borderRadius: 10,
                    backgroundColor: Colors.surface,
                    textAlign: 'center',
                    fontSize: 20,
                    fontWeight: '700',
                    color: Colors.text,
                    paddingVertical: 6,
                  }}
                  placeholderTextColor={Colors.textMuted}
                />
              </View>

              <Text style={{ marginHorizontal: 8, fontSize: 18, fontWeight: '700', color: Colors.textSecondary }}>x</Text>

              <View onLayout={setAnchor('goalsAgainst')}>
                <TextInput
                  value={formData.goalsAgainst}
                  onChangeText={(text) => {
                    const onlyDigits = unmaskDigits(text);
                    setFormData(prev => ({ ...prev, goalsAgainst: onlyDigits }));
                    if (errors.goalsAgainst && onlyDigits.trim().length > 0) {
                      setErrors(prev => ({ ...prev, goalsAgainst: '' }));
                    }
                  }}
                  placeholder="0"
                  keyboardType="numeric"
                  maxLength={2}
                  style={{
                    width: 56,
                    height: 44,
                    borderWidth: 1,
                    borderColor: errors.goalsAgainst ? Colors.error : Colors.border,
                    borderRadius: 10,
                    backgroundColor: Colors.surface,
                    textAlign: 'center',
                    fontSize: 20,
                    fontWeight: '700',
                    color: Colors.text,
                    paddingVertical: 6,
                  }}
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {(errors.goalsFor || errors.goalsAgainst) && (
              <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 6 }}>
                <Text style={{ fontSize: 12, color: Colors.error }}>
                  {errors.goalsFor || errors.goalsAgainst}
                </Text>
              </View>
            )}
          </Card>
            {!isFriendly && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 16,
              }}>
                Cores dos times
              </Text>
              <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setShowColorOptions(showColorOptions === 'team1' ? null : 'team1')} style={{ alignItems: 'center' }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: team1ColorHex, borderWidth: 1, borderColor: Colors.border }} />
                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 4 }}>Time 1</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowColorOptions(showColorOptions === 'team2' ? null : 'team2')} style={{ alignItems: 'center' }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: team2ColorHex, borderWidth: 1, borderColor: Colors.border }} />
                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 4 }}>Time 2</Text>
                </TouchableOpacity>
              </View>
              {showColorOptions && (
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                  {COLOR_OPTIONS
                    .filter(c => {
                      if (showColorOptions === 'team1') return c !== team2Key;
                      return c !== team1Key;
                    })
                    .map(c => (
                      <TouchableOpacity key={c} onPress={() => {
                        if (showColorOptions === 'team1') {
                          setTeam1Key(c);
                          setTeam1ColorHex(colorMap[c]);
                        } else {
                          setTeam2Key(c);
                          setTeam2ColorHex(colorMap[c]);
                        }
                        setShowColorOptions(null);
                      }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colorMap[c], borderWidth: 1, borderColor: Colors.border }} />
                      </TouchableOpacity>
                    ))}
                </View>
              )}
            </Card>
            )}

            {/* Jogadores disponíveis */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setRelatedOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Relacionados</Text>
              <Ionicons name={relatedOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 6 }}>
              {isFriendly ? 'Adicione jogadores ao Time 1' : 'Selecione o time de cada jogador'}
            </Text>
            {relatedOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 12 }}>Todos jogadores selecionados</Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {sortPlayersByPosition(relatedPlayers).map(player => (
                    <View key={player.id} style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(player)}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{player.position || 'Sem posição'}</Text>
                      </View>
                      <View style={{ flexDirection: 'row' }}>
                        {isFriendly ? (
                          <TouchableOpacity
                            onPress={() => assignTo('team1', 'starters', player.id)}
                            style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6, backgroundColor: Colors.surface }}
                          >
                            <Ionicons name="person-add" size={18} color={Colors.primary} />
                          </TouchableOpacity>
                        ) : (
                          <>
                            <TouchableOpacity onPress={() => assignTo('team1', 'starters', player.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: team1ColorHex, borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                            <TouchableOpacity onPress={() => assignTo('team2', 'starters', player.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: team2ColorHex, borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                          </>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )
            )}
          </Card>

          {/* Card para adicionar jogador da categoria oposta */}
          {match?.category && (
            <Card style={{ marginBottom: 16 }}>
              <TouchableOpacity onPress={() => setShowExternalSearch(prev => !prev)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>{match.category === 'veteranos' ? 'Adicionar +novo' : 'Adicionar veterano'}</Text>
                <Ionicons name={showExternalSearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
              </TouchableOpacity>

              {showExternalSearch && (
                <View style={{ marginTop: 20 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={externalQuery}
                      onChangeText={setExternalQuery}
                      placeholder="Buscar jogador por nome"
                      style={{ flex: 1, height: 40, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 8, backgroundColor: Colors.surface, color: Colors.textSecondary }}
                      placeholderTextColor={Colors.textSecondary}
                    />
                    <TouchableOpacity onPress={() => setSearchedQuery(externalQuery.trim())} style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="search" size={18} color={Colors.background} />
                    </TouchableOpacity>
                  </View>

                  <View style={{ marginTop: 8 }}>
                    {searchedQuery.trim() === '' ? null : externalCandidates.length === 0 ? (
                      <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador encontrado</Text>
                    ) : (
                      externalCandidates.map(p => (
                        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                          <View>
                            <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(p)}</Text>
                            <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{p.position || 'Sem posição'}</Text>
                            <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{p.category === 'novos' ? '+Novos' : 'Veteranos'}</Text>
                          </View>
                          <View style={{ flexDirection: 'row' }}>
                            {isFriendly ? (
                              <TouchableOpacity
                                onPress={() => assignExternalTo('team1', p.id)}
                                style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6, backgroundColor: Colors.surface }}
                              >
                                <Ionicons name="person-add" size={18} color={Colors.primary} />
                              </TouchableOpacity>
                            ) : (
                              <>
                                <TouchableOpacity onPress={() => assignExternalTo('team1', p.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: team1ColorHex, borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                                <TouchableOpacity onPress={() => assignExternalTo('team2', p.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: team2ColorHex, borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                              </>
                            )}
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              )}
            </Card>
          )}

          {/* Time 1 */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam1Open(prev => !prev)}
              onLayout={setAnchor('lineup')}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time 1</Text>
              <Ionicons name={team1Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {team1Players.length} jogadores
            </Text>
            {errors.lineup && (
              <Text style={{ fontSize: 12, color: Colors.error, marginBottom: 8 }}>{errors.lineup}</Text>
            )}
            {team1Open && (
              team1Players.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
              ) : (
                team1Players.map(player => {
                  const hasYellow = lineup.yellowCards.includes(player.id);
                  const hasRed = lineup.redCards.includes(player.id);
                  const goals = lineup.goalScorers.find(gs => gs.playerId === player.id)?.goals ?? 0;
                  const isManOfTheMatch = ManOfTheMatchId === player.id;
                  return (
                    <View key={player.id} style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 6,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flex: 1 }}>
                        <TouchableOpacity
                          onLongPress={() => openManOfTheMatchDialog(player.id, displayName(player))}
                          delayLongPress={400}
                        >
                          <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                            {isManOfTheMatch && (
                              <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                            )}
                            <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                              {match?.category && player.category !== match.category && (
                                <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{player.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                </View>
                              )}
                              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(player)}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                          {player.position || 'Sem posição'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center' }}>
                        {/* Gol contra */}
                        {(() => {
                          const own = lineup.ownGoals.find((gs: any) => gs.playerId === player.id)?.goals ?? 0;
                          return (
                            <TouchableOpacity
                              onPress={() => updateOwnGoalScorer(player.id, own > 0 ? 0 : 1)}
                              onLongPress={() => openOwnGoalPrompt(player.id, own)}
                              delayLongPress={300}
                              style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}
                            >
                              <View style={{ position: 'relative' }}>
                                <Ionicons name="football" size={18} color={Colors.error} style={{ opacity: own > 0 ? 1 : 0.3 }} />
                                {own > 1 && (
                                  <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.error, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                    <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{own}</Text>
                                  </View>
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })()}
                        {/* Cartões amarelos (com rótulo EXPULSO centralizado acima) */}
                        <View style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                          <TouchableOpacity onPress={() => toggleYellow(player.id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3 }} />
                          </TouchableOpacity>
                        </View>
                        {/* Vermelho */}
                        <TouchableOpacity onPress={() => toggleRed(player.id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                          <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                        </TouchableOpacity>
                        {/* Gol marcado */}
                        <TouchableOpacity
                          onPress={() => updateGoalScorer(player.id, goals > 0 ? 0 : 1)}
                          onLongPress={() => openGoalPrompt(player.id, goals)}
                          delayLongPress={300}
                          style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <View style={{ position: 'relative' }}>
                            <Ionicons name="football" size={18} color={Colors.success} style={{ opacity: goals > 0 ? 1 : 0.3 }} />
                            {goals > 1 && (
                              <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.success, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{goals}</Text>
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                        {/* Remover */}
                        <TouchableOpacity onPress={() => confirmRemoveFromLineup(player.id)} style={{ marginLeft: 8 }}>
                          <Ionicons name="close" size={16} color={Colors.textSecondary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )
            )}
          </Card>

          {/* Time 2 */}
          {!isFriendly && (
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam2Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time 2</Text>
              <Ionicons name={team2Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {team2Players.length} jogadores
            </Text>
            {team2Open && (
              team2Players.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
              ) : (
                team2Players.map(player => {
                  const hasYellow = lineup.yellowCards.includes(player.id);
                  const hasRed = lineup.redCards.includes(player.id);
                  const goals = lineup.goalScorers.find(gs => gs.playerId === player.id)?.goals ?? 0;
                  const isManOfTheMatch = ManOfTheMatchId === player.id;
                  return (
                    <View key={player.id} style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 6,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flex: 1 }}>
                        <TouchableOpacity
                          onLongPress={() => openManOfTheMatchDialog(player.id, displayName(player))}
                          delayLongPress={400}
                        >
                          <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                            {isManOfTheMatch && (
                              <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                            )}
                            <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                              {match?.category && player.category !== match.category && (
                                <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{player.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                </View>
                              )}
                              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(player)}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                          {player.position || 'Sem posição'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center' }}>
                        {/* Gol contra */}
                        {(() => {
                          const own = lineup.ownGoals.find((gs: any) => gs.playerId === player.id)?.goals ?? 0;
                          return (
                            <TouchableOpacity
                              onPress={() => updateOwnGoalScorer(player.id, own > 0 ? 0 : 1)}
                              onLongPress={() => openOwnGoalPrompt(player.id, own)}
                              delayLongPress={300}
                              style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}
                            >
                              <View style={{ position: 'relative' }}>
                                <Ionicons name="football" size={18} color={Colors.error} style={{ opacity: own > 0 ? 1 : 0.3 }} />
                                {own > 1 && (
                                  <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.error, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                    <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{own}</Text>
                                  </View>
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })()}
                        {/* Cartões amarelos (com rótulo EXPULSO centralizado acima) */}
                        <View style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                          <TouchableOpacity onPress={() => toggleYellow(player.id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3 }} />
                          </TouchableOpacity>
                        </View>
                        {/* Vermelho */}
                        <TouchableOpacity onPress={() => toggleRed(player.id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                          <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                        </TouchableOpacity>
                        {/* Gol marcado */}
                        <TouchableOpacity
                          onPress={() => updateGoalScorer(player.id, goals > 0 ? 0 : 1)}
                          onLongPress={() => openGoalPrompt(player.id, goals)}
                          delayLongPress={300}
                          style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <View style={{ position: 'relative' }}>
                            <Ionicons name="football" size={18} color={Colors.success} style={{ opacity: goals > 0 ? 1 : 0.3 }} />
                            {goals > 1 && (
                              <View style={{ position: 'absolute', right: -8, top: -6, backgroundColor: Colors.success, minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                <Text style={{ color: Colors.background, fontSize: 10, fontWeight: '700' }}>{goals}</Text>
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                        {/* Remover */}
                        <TouchableOpacity onPress={() => confirmRemoveFromLineup(player.id)} style={{ marginLeft: 8 }}>
                          <Ionicons name="close" size={16} color={Colors.textSecondary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )
            )}
          </Card>
          )}

          {/* Observações (Accordion) */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setObservationsOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Observações</Text>
              <Ionicons name={observationsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {observationsOpen && (
              <View style={{ position: 'relative', marginTop: 8 }}>
                <Input
                  multiline
                  label={undefined}
                  value={formData.observations || ''}
                  onChangeText={text => {
                    if (text.length <= 500) {
                      setFormData(prev => ({ ...prev, observations: text }));
                    }
                  }}
                  placeholder="Relate observações do jogo (opcional)"
                  style={{ height: 140, maxHeight: 140, paddingTop: 10, paddingBottom: 40 }}
                  maxLength={500}
                  numberOfLines={6}
                  scrollEnabled
                  textAlignVertical="top"
                />
                <Text style={{ position: 'absolute', right: 8, bottom: -2, fontSize: 12, color: Colors.textSecondary }}>
                  {(formData.observations?.length || 0)}/500
                </Text>
              </View>
            )}
          </Card>

          {/* Faltas - Jogadores que faltaram */}
          <Card style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setFaltasOpen(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.warning }}>Faltas</Text>
              <Ionicons name={faltasOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
              {relatedPlayers.length} jogadores
            </Text>
            {faltasOpen && (
              relatedPlayers.length === 0 ? (
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 12 }}>Todos jogadores selecionados</Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {sortPlayersByPosition(relatedPlayers).map(player => (
                    <View key={player.id} style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(player)}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{player.position || 'Sem posição'}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )
            )}
          </Card>

          <Button
            title="Salvar alterações"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
