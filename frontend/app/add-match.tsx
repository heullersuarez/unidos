import React, { useState, useRef, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { maskDateBR, validateDateBR, brToIsoDate, unmaskDigits } from '@/helpers/mask';
import { displayName } from '@/helpers/player';

// Ordem das posições conforme o select
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const sortPlayersByPosition = (players: any[]) => {
  return [...players].sort((a, b) => {
    return displayName(a).localeCompare(displayName(b));
  });
};

// Sort team player ID list keeping own-category players first, foreign last (stable by insertion order)
const sortTeamIds = (ids: string[], allPlayers: any[], matchCategory: string) => {
  return [...ids].sort((a, b) => {
    const pa = allPlayers.find(p => p.id === a);
    const pb = allPlayers.find(p => p.id === b);
    const aForeign = pa && pa.category !== matchCategory ? 1 : 0;
    const bForeign = pb && pb.category !== matchCategory ? 1 : 0;
    return aForeign - bForeign;
  });
};

// map color names to actual values
const colorMap: Record<string,string> = {
  green: Colors.success,
  orange: '#FF7A00',
  yellow: '#FFD400',
  // use a darker blue instead of the light primary color
  blue: '#005bbb',
  red: Colors.error,
  white: '#FFFFFF',
  black: '#000000',
  pink: '#FFC0CB' };

const ERROR_SCROLL_ORDER = ['date', 'goalsFor', 'goalsAgainst', 'team1', 'team2'] as const;
const ERROR_SCROLL_OFFSETS: Record<string, number> = {
  date: 84,
  goalsFor: 52,
  goalsAgainst: 52,
  team1: 0,
  team2: 0 };

type PendingErrorScroll = {
  key: string;
  attempt: number;
};

export default function AddMatchScreen() {
  const [ManOfTheMatchId, setManOfTheMatchId] = useState<string | null>(null);
  const [ManOfTheMatchDialog, setManOfTheMatchDialog] = useState<{ visible: boolean; playerId?: string; playerName?: string }>({ visible: false });
  const openManOfTheMatchDialog = (playerId: string, playerName: string) => {
    setManOfTheMatchDialog({ visible: true, playerId, playerName });
  };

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

  const cancelManOfTheMatch = () => {
    setManOfTheMatchDialog({ visible: false });
  };
  const { user, players, suspensions, addMatch, settings } = useApp();
  const cardValues = settings.cardValues;
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    date: format(new Date(), 'dd/MM/yyyy'),
    opponents: '',
    result: 'win' as 'win' | 'draw' | 'loss',
    goalsFor: '',
    goalsAgainst: '',
    observations: '' });

  const [lineup, setLineup] = useState({
    starters: [] as string[],
    substitutes: [] as string[],
    goalScorers: [] as { playerId: string; goals: number }[],
    yellowCards: [] as string[],
    ownGoals: [] as { playerId: string; goals: number }[],
    redCards: [] as string[],
    blueCards: [] as string[] });

  // team color selection
  const COLOR_OPTIONS = ['green','orange','yellow','blue','red','white','black','pink'] as const;
  const [team1Color, setTeam1Color] = useState<string>('blue');
  const [team2Color, setTeam2Color] = useState<string>('orange');
  const [showColorOptions, setShowColorOptions] = useState<null | 'team1' | 'team2'>(null);

  // categoria da súmula
  const [category, setCategory] = useState<'' | 'novos' | 'veteranos'>('');
  const [isFriendly, setIsFriendly] = useState(false);
  const [opponentName, setOpponentName] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; content?: React.ReactNode; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; onCancel?: () => void; single?: boolean; confirmText?: string; cancelText?: string }>({ visible: false, title: '' });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  // external player search to add players from the other category
  const [showExternalSearch, setShowExternalSearch] = useState(false);
  const [externalQuery, setExternalQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');

  // Prompt state for goals input
  const [goalPrompt, setGoalPrompt] = useState<{ playerId?: string; value: string }>({ playerId: undefined, value: '0' });
  
  // Dialog confirm/cancel handlers which use latest state (avoid stale closures)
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

  const handleDialogCancel = () => {
    dialog.onCancel?.();
    setDialog({ visible: false, title: '' });
  };

  // Team assignment state
  const [team1, setTeam1] = useState<{ starters: string[]; subs: string[] }>({ starters: [], subs: [] });
  const [team2, setTeam2] = useState<{ starters: string[]; subs: string[] }>({ starters: [], subs: [] });

  const clearTeam2Selections = () => {
    const team2Ids = [...team2.starters, ...team2.subs];
    if (team2Ids.length === 0) return;

    setTeam2({ starters: [], subs: [] });
    setLineup(prev => ({
      ...prev,
      goalScorers: prev.goalScorers.filter(gs => !team2Ids.includes(gs.playerId)),
      yellowCards: prev.yellowCards.filter(id => !team2Ids.includes(id)),
      ownGoals: prev.ownGoals.filter(gs => !team2Ids.includes(gs.playerId)),
      redCards: prev.redCards.filter(id => !team2Ids.includes(id)),
      blueCards: prev.blueCards.filter(id => !team2Ids.includes(id)),
    }));

    if (ManOfTheMatchId && team2Ids.includes(ManOfTheMatchId)) {
      setManOfTheMatchId(null);
    }
  };

  // Accordions para seções
  const [relatedOpen, setRelatedOpen] = useState(true);
  const [team1Open, setTeam1Open] = useState(true);
  const [team2Open, setTeam2Open] = useState(true);
  const [observationsOpen, setObservationsOpen] = useState(true);
  const [faltasOpen, setFaltasOpen] = useState(true);

  // Floating message shown when validations fail (orange)
  const [floatMessage, setFloatMessage] = useState<{ visible: boolean; title: string; message: string }>({ visible: false, title: '', message: '' });
  const floatTimer = useRef<any>(null);

  // showFloat now takes a message and optional title (defaults to Aviso)
  const showFloat = (message: string, duration = 3000, title = 'Aviso') => {
    if (floatTimer.current) clearTimeout(floatTimer.current);
    setFloatMessage({ visible: true, title, message });
    floatTimer.current = setTimeout(() => setFloatMessage({ visible: false, title: '', message: '' }), duration);
  };

  // Scroll management to first red error
  const scrollRef = useRef<ScrollView>(null);
  const errorAnchors = useRef<Record<string, number>>({});
  const [pendingErrorScroll, setPendingErrorScroll] = useState<PendingErrorScroll | null>(null);
  const setAnchor = (key: string) => (e: any) => {
    errorAnchors.current[key] = e.nativeEvent.layout.y;
  };
  const getFirstErrorKey = (errs: Record<string, string>) => {
    return ERROR_SCROLL_ORDER.find(key => !!errs[key]) ?? null;
  };
  const getScrollTargetY = (key: string) => {
    const errorY = errorAnchors.current[`${key}Error`];
    const fieldY = errorAnchors.current[key];
    return typeof errorY === 'number'
      ? errorY
      : typeof fieldY === 'number'
        ? fieldY + (ERROR_SCROLL_OFFSETS[key] ?? 0)
        : undefined;
  };

  const scrollToErrorKey = (key: string) => {
    const y = getScrollTargetY(key);

    if (typeof y === 'number' && scrollRef.current?.scrollTo) {
      scrollRef.current.scrollTo({ y: Math.max(0, y - 80), animated: true });
      return true;
    }

    return false;
  };

  useEffect(() => {
    if (!pendingErrorScroll) return;

    const frame = requestAnimationFrame(() => {
      const didScroll = scrollToErrorKey(pendingErrorScroll.key);
      if (didScroll || pendingErrorScroll.attempt >= 4) {
        setPendingErrorScroll(null);
        return;
      }

      setPendingErrorScroll({
        key: pendingErrorScroll.key,
        attempt: pendingErrorScroll.attempt + 1 });
    });

    return () => cancelAnimationFrame(frame);
  }, [errors, pendingErrorScroll, team1Open, team2Open]);

  const allAssigned = new Set([...team1.starters, ...team1.subs, ...team2.starters, ...team2.subs]);
  const suspendedIds = new Set(suspensions.map(s => s.playerId));
  const relatedPlayers = players.filter(p =>
    (!!category ? p.category === category : true) &&
    !allAssigned.has(p.id) &&
    !lineup.blueCards.includes(p.id) &&
    !suspendedIds.has(p.id)
  );

  const externalCandidates = searchedQuery.trim() === '' ? [] : players.filter(p =>
    category && p.category !== category && // only opposite category
    !allAssigned.has(p.id) &&
    !lineup.blueCards.includes(p.id) &&
    !suspendedIds.has(p.id) &&
    (displayName(p).toLowerCase().includes(searchedQuery.toLowerCase()) || p.fullName.toLowerCase().includes(searchedQuery.toLowerCase()))
  );

  const removeFromTeams = (playerId: string) => {
    setTeam1(prev => ({
      starters: prev.starters.filter(id => id !== playerId),
      subs: prev.subs.filter(id => id !== playerId) }));
    setTeam2(prev => ({
      starters: prev.starters.filter(id => id !== playerId),
      subs: prev.subs.filter(id => id !== playerId) }));
  };

  // assign player to team ignoring category (used for external additions)
  const assignExternalTo = (team: 'team1' | 'team2', role: 'starters' | 'subs', playerId: string) => {
    if (isFriendly && team === 'team2') return;
    // remove from all first
    removeFromTeams(playerId);
    if (team === 'team1') {
      setTeam1(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs }));
    } else {
      setTeam2(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs }));
    }
    // hide search after adding
    setShowExternalSearch(false);
    setExternalQuery('');
    setSearchedQuery('');
  };

  const confirmRemoveFromTeams = (playerId: string) => {
    setDialog({
      visible: true,
      title: 'Remover jogador',
      message: 'Deseja remover este jogador do time?',
      variant: 'warning',
      onConfirm: () => {
        removeFromTeams(playerId);
        setDialog({ visible: false, title: '' });
      },
      onCancel: () => setDialog({ visible: false, title: '' }) });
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
      // onConfirm omitted intentionally; handled by wrapper to read latest goalPrompt
      onCancel: () => setDialog({ visible: false, title: '' }) });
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
      onCancel: () => setDialog({ visible: false, title: '' }) });
  };

  const assignTo = (team: 'team1' | 'team2', role: 'starters' | 'subs', playerId: string) => {
    if (isFriendly && team === 'team2') return;
    if (suspendedIds.has(playerId)) {
      showFloat('Jogador desligado/afastado não pode ser relacionado.');
      return;
    }
    if (!category) {
      showFloat('Selecione a categoria antes de relacionar jogadores.');
      return;
    }
    // Impede relacionar jogador de outra categoria
    const player = players.find(p => p.id === playerId);
    if (player && player.category !== category) {
      showFloat('Este jogador não pertence à categoria selecionada.');
      return;
    }
    // remove from all first
    removeFromTeams(playerId);
    if (team === 'team1') {
      setTeam1(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs }));
    } else {
      setTeam2(prev => ({
        starters: role === 'starters' ? [...prev.starters, playerId] : prev.starters,
        subs: role === 'subs' ? [...prev.subs, playerId] : prev.subs }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.date.trim()) {
        newErrors.date = 'Digite a data';
    } else if (!validateDateBR(formData.date)) {
      newErrors.date = 'Data deve estar no formato dd/mm/aaaa';
    }

    // Nome do adversário removido, não validar

    if (!formData.goalsFor.trim() || isNaN(Number(formData.goalsFor)) || Number(formData.goalsFor) < 0) {
      newErrors.goalsFor = 'Assinale os gols marcados';
    } 

    if (!formData.goalsAgainst.trim() || isNaN(Number(formData.goalsAgainst)) || Number(formData.goalsAgainst) < 0) {
      newErrors.goalsAgainst = 'Assinale os gols contra';
    }

    if ([...team1.starters, ...team1.subs].length < 8) {
      newErrors.team1 = 'Selecione pelo menos 8 jogadores';
    }
    if (!isFriendly && [...team2.starters, ...team2.subs].length < 8) {
      newErrors.team2 = 'Selecione pelo menos 8 jogadores';
    }

    if (isFriendly && !opponentName.trim()) {
      newErrors.opponentName = 'Informe o nome do time adversário';
    }

    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async () => {
    if (!category) {
      showFloat('Selecione a categoria da súmula.');
      return;
    }
    // color validation
    if (!isFriendly && team1Color === team2Color) {
      showFloat('Times não podem usar a mesma cor');
      return;
    }
    // First validate red errors and scroll
    const currentErrors = validateForm();
    const hasErrors = Object.keys(currentErrors).length > 0;
    if (hasErrors) {
      const firstErrorKey = getFirstErrorKey(currentErrors);
      if (firstErrorKey === 'team1') setTeam1Open(true);
      if (firstErrorKey === 'team2') setTeam2Open(true);
      if (firstErrorKey) {
        setPendingErrorScroll({ key: firstErrorKey, attempt: 0 });
      }
      return;
    }

    const fallbackManOfTheMatchId = team1.starters[0] || team1.subs[0] || null;
    const selectedManOfTheMatchId = ManOfTheMatchId || (isFriendly ? fallbackManOfTheMatchId : null);

  // Craque do jogo obrigatório apenas em súmula comum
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

    // Then check scoreboard vs scorers mismatch and show orange float if needed
  const sumGoalsTeam1For = lineup.goalScorers.reduce((acc, gs) => acc + (team1.starters.includes(gs.playerId) || team1.subs.includes(gs.playerId) ? gs.goals : 0), 0);
  const sumGoalsTeam2For = lineup.goalScorers.reduce((acc, gs) => acc + (team2.starters.includes(gs.playerId) || team2.subs.includes(gs.playerId) ? gs.goals : 0), 0);
  const ownForTeam1 = lineup.ownGoals.reduce((acc, og) => acc + (team2.starters.includes(og.playerId) || team2.subs.includes(og.playerId) ? og.goals : 0), 0);
  const ownForTeam2 = lineup.ownGoals.reduce((acc, og) => acc + (team1.starters.includes(og.playerId) || team1.subs.includes(og.playerId) ? og.goals : 0), 0);
  const sumGoalsTeam1 = sumGoalsTeam1For + ownForTeam1;
  const sumGoalsTeam2 = sumGoalsTeam2For + ownForTeam2;
    const gf = Number(formData.goalsFor || '0');
    const ga = Number(formData.goalsAgainst || '0');
    const mismatch = !isFriendly && ((gf !== sumGoalsTeam1) || (ga !== sumGoalsTeam2));
    if (mismatch) {
      showFloat('Gols assinalados incorretamente. Informe corretamente o placar e os jogadores que marcaram os gols.');
      return;
    }

    setLoading(true);
    try {
      await addMatch({
        date: brToIsoDate(formData.date),
        opponents: '', // campo obrigatório, mas removido do formulário
        isFriendly,
        opponentName: isFriendly ? opponentName.trim() : undefined,
        result: formData.result,
        goalsFor: Number(formData.goalsFor),
        goalsAgainst: Number(formData.goalsAgainst),
        category: category,
        manOfTheMatchId: selectedManOfTheMatchId as string,
          team1Color: colorMap[team1Color],
          team2Color: colorMap[team2Color],
        lineup: {
          starters: team1.starters,
          substitutes: team1.subs,
          goalScorers: lineup.goalScorers,
          yellowCards: lineup.yellowCards,
          ownGoals: lineup.ownGoals,
          redCards: lineup.redCards,
          blueCards: lineup.blueCards,
          team1Starters: team1.starters,
          team1Substitutes: team1.subs,
          team2Starters: isFriendly ? [] : team2.starters,
          team2Substitutes: isFriendly ? [] : team2.subs } });

      router.replace({ pathname: '/(tabs)/matches', params: { success: 'Súmula registrada com sucesso!' } });
    } catch (error) {
      setDialog({ visible: true, title: 'Erro', message: 'Não foi possível registrar a súmula', variant: 'destructive', single: true, onConfirm: () => setDialog({ visible: false, title: '' }) });
    } finally {
      setLoading(false);
    }
  };

  const togglePlayerInLineup = (playerId: string, type: 'starters' | 'substitutes') => {
    setLineup(prev => {
      const currentList = prev[type];
      const otherType = type === 'starters' ? 'substitutes' : 'starters';
      const otherList = prev[otherType];

      if (currentList.includes(playerId)) {
        return {
          ...prev,
          [type]: currentList.filter(id => id !== playerId) };
      } else {
        return {
          ...prev,
          [type]: [...currentList, playerId],
          [otherType]: otherList.filter(id => id !== playerId) };
      }
    });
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
          goalScorers: prev.goalScorers.filter(gs => gs.playerId !== playerId) };
      }

      if (existingIndex >= 0) {
        const updated = [...prev.goalScorers];
        updated[existingIndex] = { playerId, goals };
        return {
          ...prev,
          goalScorers: updated };
      } else {
        return {
          ...prev,
          goalScorers: [...prev.goalScorers, { playerId, goals }] };
      }
    });
  };

  const updateOwnGoalScorer = (playerId: string, goals: number) => {
    setLineup(prev => {
      const existingIndex = prev.ownGoals.findIndex(gs => gs.playerId === playerId);

      if (goals === 0) {
        return {
          ...prev,
          ownGoals: prev.ownGoals.filter(gs => gs.playerId !== playerId) };
      }

      if (existingIndex >= 0) {
        const updated = [...prev.ownGoals];
        updated[existingIndex] = { playerId, goals };
        return {
          ...prev,
          ownGoals: updated };
      } else {
        return {
          ...prev,
          ownGoals: [...prev.ownGoals, { playerId, goals }] };
      }
    });
  };

  if (!user?.isAdmin) {
    return (
      <>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          {floatMessage.visible && (
            <View style={{ position: 'absolute', left: 16, right: 16, top: 56, zIndex: 1000 }}>
              <View style={{ backgroundColor: Colors.warning, paddingHorizontal: 12, paddingVertical: 16, borderRadius: 10, borderWidth: 1, borderColor: Colors.border }}>
                <Text style={{ color: '#000000', fontWeight: '700' }}>{floatMessage.title}</Text>
                <Text style={{ color: '#000000', marginTop: 4 }}>{floatMessage.message}</Text>
              </View>
            </View>
          )}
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

  return (
    <>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {floatMessage.visible && (
          <View style={{ position: 'absolute', left: 16, right: 16, top: 56, zIndex: 1000 }}>
            <View style={{ backgroundColor: Colors.warning, paddingHorizontal: 12, paddingVertical: 16, borderRadius: 10, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ color: '#000000', fontWeight: '700' }}>{floatMessage.title}</Text>
              <Text style={{ color: '#000000', marginTop: 4 }}>{floatMessage.message}</Text>
            </View>
          </View>
        )}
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
            Registrar súmula
          </Text>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Categoria da súmula */}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 12 }}>
              Categoria
            </Text>
            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>
              Selecione a categoria antes de preencher os demais campos
            </Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  // Ao trocar a categoria, limpa seleções e craque
                  setCategory('novos');
                  setIsFriendly(false);
                  setOpponentName('');
                  setManOfTheMatchId(null);
                  setTeam1({ starters: [], subs: [] });
                  setTeam2({ starters: [], subs: [] });
                  setLineup({
                    starters: [],
                    substitutes: [],
                    goalScorers: [],
                    yellowCards: [],
                    ownGoals: [],
                    redCards: [],
                    blueCards: [] });
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: category === 'novos' ? Colors.primary : Colors.border,
                  backgroundColor: category === 'novos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: category === 'novos' ? Colors.primary : Colors.text }}>
                  +Novos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setCategory('veteranos');
                  setIsFriendly(false);
                  setOpponentName('');
                  setManOfTheMatchId(null);
                  setTeam1({ starters: [], subs: [] });
                  setTeam2({ starters: [], subs: [] });
                  setLineup({
                    starters: [],
                    substitutes: [],
                    goalScorers: [],
                    yellowCards: [],
                    ownGoals: [],
                    redCards: [],
                    blueCards: [] });
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: category === 'veteranos' ? Colors.primary : Colors.border,
                  backgroundColor: category === 'veteranos' ? `${Colors.primary}15` : Colors.surface,
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: category === 'veteranos' ? Colors.primary : Colors.text }}>
                  Veteranos
                </Text>
              </TouchableOpacity>
            </View>

            {category && (
              <>
                <TouchableOpacity
                  onPress={() => {
                    const next = !isFriendly;
                    setIsFriendly(next);
                    if (next) {
                      clearTeam2Selections();
                      setTeam2Open(false);
                    }
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}
                >
                  <Ionicons
                    name={isFriendly ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isFriendly ? Colors.primary : Colors.textSecondary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>Amistoso</Text>
                </TouchableOpacity>

                {isFriendly && (
                  <View style={{ marginTop: 12 }}>
                    <Input
                      label="Nome do time adversário *"
                      value={opponentName}
                      onChangeText={(text) => {
                        setOpponentName(text);
                        if (errors.opponentName && text.trim()) {
                          setErrors(prev => ({ ...prev, opponentName: '' }));
                        }
                      }}
                      placeholder="Digite o nome do time adversário "
                      leftIcon="people-outline"
                      error={errors.opponentName}
                    />
                  </View>
                )}
              </>
            )}
          </Card>

          

          {!category && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
                Escolha a categoria para continuar o preenchimento da súmula.
              </Text>
            </Card>
          )}

          {category && (
          <>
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
            onCancel={handleDialogCancel}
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
          {!isFriendly && (
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16 }}>
              Cores dos times
            </Text>
            <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => setShowColorOptions(showColorOptions === 'team1' ? null : 'team1')} style={{ alignItems: 'center' }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colorMap[team1Color], borderWidth: 1, borderColor: Colors.border }} />
                <Text style={{ fontSize: 12, color: Colors.text, marginTop: 4 }}>Time 1</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowColorOptions(showColorOptions === 'team2' ? null : 'team2')} style={{ alignItems: 'center' }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colorMap[team2Color], borderWidth: 1, borderColor: Colors.border }} />
                <Text style={{ fontSize: 12, color: Colors.text, marginTop: 4 }}>Time 2</Text>
              </TouchableOpacity>
            </View>
            {showColorOptions && (
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                {COLOR_OPTIONS
                  .filter(c => {
                    // only show options that are not currently selected by the other team
                    if (showColorOptions === 'team1') return c !== team2Color;
                    return c !== team1Color;
                  })
                  .map(c => (
                    <TouchableOpacity key={c} onPress={() => {
                      if (showColorOptions === 'team1') setTeam1Color(c);
                      else setTeam2Color(c);
                      setShowColorOptions(null);
                    }}>
                      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colorMap[c], borderWidth: 1, borderColor: Colors.border }} />
                    </TouchableOpacity>
                  ))}
              </View>
            )}
          </Card>
          )}
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 16 }}>
              Informações do jogo
            </Text>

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
              onBlur={() => {
                if (!formData.date.trim()) {
                    setErrors(prev => ({ ...prev, date: 'Digite a data' }));
                } else if (!validateDateBR(formData.date)) {
                  setErrors(prev => ({ ...prev, date: 'Data deve estar no formato dd/mm/aaaa' }));
                }
              }}
              />
            </View>

            {/* Nome do adversário removido conforme solicitado */}

            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
              marginBottom: 8 }}>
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
                  onBlur={() => {
                    if (!formData.goalsFor.trim()) {
                      setErrors(prev => ({ ...prev, goalsFor: 'Assinale os gols marcados' }));
                    }
                  }}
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
                    paddingVertical: 6 }}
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
                  onBlur={() => {
                    if (!formData.goalsAgainst.trim()) {
                      setErrors(prev => ({ ...prev, goalsAgainst: 'Assinale os gols contra' }));
                    }
                  }}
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
                    paddingVertical: 6 }}
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {/* Mensagens de erro dos campos do placar */}
            {(errors.goalsFor || errors.goalsAgainst) && (
              <View
                onLayout={(e) => {
                  setAnchor('goalsForError')(e);
                  setAnchor('goalsAgainstError')(e);
                }}
                style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 6 }}
              >
                <Text style={{ fontSize: 12, color: Colors.error }}>
                  {errors.goalsFor || errors.goalsAgainst}
                </Text>
              </View>
            )}
          </Card>

          {/* Seleção global (Relacionados) antes do Time 1 */}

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
                      borderBottomColor: Colors.border }}>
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
                            <TouchableOpacity
                              onPress={() => toggleBlue(player.id)}
                              style={{ width: 30, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}
                            >
                              <View style={{ width: 12, height: 16, backgroundColor: '#2196F3', borderRadius: 2, opacity: 0.3 }} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => assignTo('team1', 'starters', player.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colorMap[team1Color], borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                            <TouchableOpacity onPress={() => assignTo('team2', 'starters', player.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colorMap[team2Color], borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                          </>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )
            )}
          </Card>

          {/* Card para adicionar jogador da categoria oposta (abaixo do Relacionados) */}
          {category && (
            <Card style={{ marginBottom: 16 }}>
              <TouchableOpacity onPress={() => setShowExternalSearch(prev => !prev)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>{category === 'veteranos' ? 'Adicionar +novo' : 'Adicionar veterano'}</Text>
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
                    {searchedQuery.trim() === '' ? (
                      ''
                    ) : externalCandidates.length === 0 ? (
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
                                    onPress={() => assignExternalTo('team1', 'starters', p.id)}
                                    style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6, backgroundColor: Colors.surface }}
                                  >
                                    <Ionicons name="person-add" size={18} color={Colors.primary} />
                                  </TouchableOpacity>
                                ) : (
                                  <>
                                    <TouchableOpacity onPress={() => assignExternalTo('team1', 'starters', p.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colorMap[team1Color], borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
                                    <TouchableOpacity onPress={() => assignExternalTo('team2', 'starters', p.id)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colorMap[team2Color], borderWidth: 1, borderColor: Colors.border, marginHorizontal: 6 }} />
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

          {/* Time 1 - Jogadores (Accordion) */}
          <Card onLayout={setAnchor('team1')} style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam1Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time</Text>
                  {!isFriendly && <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colorMap[team1Color], borderWidth: 1, borderColor: Colors.border }} />}
                </View>
                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                  {[...team1.starters, ...team1.subs].length} jogadores
                </Text>
              </View>
              <Ionicons name={team1Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {team1Open && (
              <View>
                {errors.team1 ? (
                  <Text style={{ fontSize: 12, color: Colors.error, marginBottom: 8 }}>{errors.team1}</Text>
                ) : null}
                {([...team1.starters, ...team1.subs]).length === 0 ? (
                  <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
                ) : (
                  sortTeamIds([...team1.starters, ...team1.subs], players, category).map(id => {
                    const p = players.find(pl => pl.id === id);
                    if (!p) return null;
                    const hasYellow = lineup.yellowCards.includes(id);
                    const hasRed = lineup.redCards.includes(id);
                    const goals = lineup.goalScorers.find(gs => gs.playerId === id)?.goals ?? 0;
                    const isManOfTheMatch = ManOfTheMatchId === id;
                    return (
                      <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                        <View>
                          <TouchableOpacity
                            onLongPress={() => openManOfTheMatchDialog(id, displayName(p))}
                            delayLongPress={400}
                          >
                            <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                              {isManOfTheMatch && (
                                <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                              )}
                              <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                                {p.category !== category && (
                                  <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                    <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{p.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                  </View>
                                )}
                                <Text style={{ color: Colors.text }}>{displayName(p)}</Text>
                              </View>
                            </View>
                          </TouchableOpacity>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{p.position || 'Sem posição'}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center' }}>
                          {(() => {
                            const own = lineup.ownGoals.find(gs => gs.playerId === id)?.goals ?? 0;
                            return (
                              <TouchableOpacity
                                onPress={() => updateOwnGoalScorer(id, (own > 0 ? 0 : 1))}
                                onLongPress={() => openOwnGoalPrompt(id, own)}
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
                                  {/* Coroa removida do gol contra */}
                                </View>
                              </TouchableOpacity>
                            );
                          })()}
                          <View style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <TouchableOpacity onPress={() => toggleYellow(id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                              <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3 }} />
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity onPress={() => toggleRed(id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => updateGoalScorer(id, goals > 0 ? 0 : 1)}
                            onLongPress={() => openGoalPrompt(id, goals)}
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
                          <TouchableOpacity onPress={() => confirmRemoveFromTeams(id)} style={{ paddingHorizontal: 4, marginLeft: 8 }}>
                            <Ionicons name="close" size={16} color={Colors.textSecondary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}
          </Card>

          {/* Time 2 - Jogadores (Accordion) */}
          {!isFriendly && (
          <Card onLayout={setAnchor('team2')} style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setTeam2Open(prev => !prev)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}
            >
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>Time</Text>
                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colorMap[team2Color], borderWidth: 1, borderColor: Colors.border }} />
                </View>
                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                  {[...team2.starters, ...team2.subs].length} jogadores
                </Text>
              </View>
              <Ionicons name={team2Open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {team2Open && (
              <View>
                {errors.team2 ? (
                  <Text style={{ fontSize: 12, color: Colors.error, marginBottom: 8 }}>{errors.team2}</Text>
                ) : null}
                {([ ...team2.starters, ...team2.subs ]).length === 0 ? (
                  <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Nenhum jogador</Text>
                ) : (
                  sortTeamIds([...team2.starters, ...team2.subs], players, category).map(id => {
                    const p = players.find(pl => pl.id === id);
                    if (!p) return null;
                    const hasYellow = lineup.yellowCards.includes(id);
                    const hasRed = lineup.redCards.includes(id);
                    const goals = lineup.goalScorers.find(gs => gs.playerId === id)?.goals ?? 0;
                    const isManOfTheMatch = ManOfTheMatchId === id;
                    return (
                      <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                        <View>
                          <TouchableOpacity
                            onLongPress={() => openManOfTheMatchDialog(id, displayName(p))}
                            delayLongPress={400}
                          >
                            <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                              {isManOfTheMatch && (
                                <MaterialCommunityIcons name="crown-outline" size={28} color={Colors.warning} style={{ marginBottom: 2 }} />
                              )}
                              <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                                {p.category !== category && (
                                  <View style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 }}>
                                    <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{p.category === 'novos' ? '+Novos' : 'Veterano'}</Text>
                                  </View>
                                )}
                                <Text style={{ color: Colors.text }}>{displayName(p)}</Text>
                              </View>
                            </View>
                          </TouchableOpacity>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{p.position || 'Sem posição'}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center' }}>
                          {(() => {
                            const own = lineup.ownGoals.find(gs => gs.playerId === id)?.goals ?? 0;
                            return (
                              <TouchableOpacity
                                onPress={() => updateOwnGoalScorer(id, (own > 0 ? 0 : 1))}
                                onLongPress={() => openOwnGoalPrompt(id, own)}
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
                                  {/* Coroa removida do gol contra */}
                                </View>
                              </TouchableOpacity>
                            );
                          })()}
                          <View style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <TouchableOpacity onPress={() => toggleYellow(id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                              <View style={{ width: 12, height: 16, backgroundColor: Colors.warning, borderRadius: 2, opacity: hasYellow ? 1 : 0.3 }} />
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity onPress={() => toggleRed(id)} style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                            <View style={{ width: 12, height: 16, backgroundColor: Colors.error, borderRadius: 2, opacity: hasRed ? 1 : 0.3 }} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => updateGoalScorer(id, goals > 0 ? 0 : 1)}
                            onLongPress={() => openGoalPrompt(id, goals)}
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
                          <TouchableOpacity onPress={() => confirmRemoveFromTeams(id)} style={{ paddingHorizontal: 4, marginLeft: 8 }}>
                            <Ionicons name="close" size={16} color={Colors.textSecondary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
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

          {/* Cartão azul - jogadores que receberam o cartão */}
          {lineup.blueCards.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#2196F3', marginBottom: 4 }}>
                Cartão azul
              </Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, marginBottom: 12 }}>
                {lineup.blueCards.length} jogador{lineup.blueCards.length === 1 ? '' : 'es'}
              </Text>
              <View style={{ gap: 8 }}>
                {lineup.blueCards.map(playerId => {
                  const player = players.find(p => p.id === playerId);
                  if (!player) return null;
                  return (
                    <View key={playerId} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                      <View>
                        <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '500' }}>{displayName(player)}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{player.position || 'Sem posição'}</Text>
                      </View>
                      <TouchableOpacity onPress={() => toggleBlue(playerId)} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
                        <Ionicons name="close" size={18} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </Card>
          )}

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
                      justifyContent: 'space-between',
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border }}>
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
            title="Registrar súmula"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
          </>
          )}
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
    </>
  );
}
