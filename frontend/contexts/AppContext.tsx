import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser, CreatePlayerInput, Player, Match, FinancialTransaction, MonthlyPayment, RankingEntry, Suspension, Trophy, PlayerTrophy } from '@/types';
import { ApiClient, ApiError, BASE_URL } from '@/utils/api';
import { AuthService } from '@/utils/auth';
import Dialog from '@/components/ui/Dialog';

const SPONSORS_CACHE_KEY = '@unidos_app:sponsors_cache';

export interface SponsorsData {
  master: string | null;
  diamante: string | null;
  platina: string | null;
  ouro: string | null;
  prata: string | null;
  bronze: string | null;
}
import { calculatePlayerRanking, RankingPointsConfig } from '@/utils/ranking';
import { getYear, parseISO } from 'date-fns';

export interface Settings {
  monthlyFeeAmount: number;
  cardValues: { yellow: number; red: number; blue: number };
  rankingPoints: RankingPointsConfig;
}

const DEFAULT_SETTINGS: Settings = {
  monthlyFeeAmount: 30,
  cardValues: { yellow: 2, red: 10, blue: 20 },
  rankingPoints: {
    presence: 3,
    victory: 3,
    draw: 1,
    goal: 1,
    manOfTheMatch: 5,
    monthlyPayment: 5,
    quiz: 0,
    yellowCard: -1,
    redCard: -2,
    ownGoal: -1,
  },
};

function normalizeApiDateOnly(value: unknown): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
    return trimmed;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  return '';
}

// ─── API response transformers ────────────────────────────────────────────────

function apiMatchToMatch(apiMatch: any): Match {
  const mp: any[] = apiMatch.matchPlayers || [];
  return {
    id: apiMatch.id,
    date: apiMatch.date,
    opponents: '',
    isFriendly: Boolean(apiMatch.isFriendly),
    opponentName: apiMatch.opponentName ?? undefined,
    result: apiMatch.result,
    goalsFor: Number(apiMatch.goalsFor),
    goalsAgainst: Number(apiMatch.goalsAgainst),
    category: apiMatch.category,
    team1Color: apiMatch.team1Color,
    team2Color: apiMatch.team2Color,
    manOfTheMatchId: apiMatch.manOfTheMatchId,
    observations: apiMatch.observations,
    lineup: {
      starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map(p => p.playerId),
      substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map(p => p.playerId),
      goalScorers: mp.filter(p => Number(p.goals) > 0).map(p => ({ playerId: p.playerId, goals: Number(p.goals) })),
      ownGoals: mp.filter(p => Number(p.ownGoals) > 0).map(p => ({ playerId: p.playerId, goals: Number(p.ownGoals) })),
      yellowCards: mp.filter(p => p.yellowCard).map(p => p.playerId),
      redCards: mp.filter(p => p.redCard).map(p => p.playerId),
      blueCards: (apiMatch.blueCards || []).map((card: any) => card.playerId),
      team1Starters: mp.filter(p => p.team === 'team1' && p.role === 'starter').map(p => p.playerId),
      team1Substitutes: mp.filter(p => p.team === 'team1' && p.role === 'substitute').map(p => p.playerId),
      team2Starters: mp.filter(p => p.team === 'team2' && p.role === 'starter').map(p => p.playerId),
      team2Substitutes: mp.filter(p => p.team === 'team2' && p.role === 'substitute').map(p => p.playerId),
    },
    createdAt: apiMatch.createdAt,
    updatedAt: apiMatch.updatedAt,
  };
}

function matchToApiPlayers(match: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>) {
  const lineup = match.lineup;
  const team1Starters = lineup.team1Starters || lineup.starters || [];
  const team1Substitutes = lineup.team1Substitutes || lineup.substitutes || [];
  const team2Starters = lineup.team2Starters || [];
  const team2Substitutes = lineup.team2Substitutes || [];

  const build = (ids: string[], team: 'team1' | 'team2', role: 'starter' | 'substitute') =>
    ids.map(playerId => ({
      playerId,
      team,
      role,
      goals: lineup.goalScorers.find(gs => gs.playerId === playerId)?.goals ?? 0,
      ownGoals: lineup.ownGoals?.find(og => og.playerId === playerId)?.goals ?? 0,
      yellowCard: lineup.yellowCards.includes(playerId),
      redCard: lineup.redCards.includes(playerId),
    }));

  return [
    ...build(team1Starters, 'team1', 'starter'),
    ...build(team1Substitutes, 'team1', 'substitute'),
    ...build(team2Starters, 'team2', 'starter'),
    ...build(team2Substitutes, 'team2', 'substitute'),
  ];
}

function apiPaymentToPayment(p: any): MonthlyPayment {
  return {
    ...p,
    month: String(p.month).padStart(2, '0'),
    amount: Number(p.amount),
    paidAt: p.paidAt ?? undefined,
    financialTransactionId: p.financialTransactionId ?? undefined,
  };
}

function apiTransactionToTransaction(t: any): FinancialTransaction {
  return {
    ...t,
    amount: Number(t.amount),
    playerId: t.playerId ?? undefined,
    status: t.status ?? undefined,
  };
}

function apiSettingsToSettings(s: any): Settings {
  return {
    monthlyFeeAmount: Number(s.monthlyFeeAmount),
    cardValues: {
      yellow: Number(s.cardYellow),
      red: Number(s.cardRed),
      blue: Number(s.cardBlue ?? 20),
    },
    rankingPoints: {
      presence: s.pointsPresence,
      victory: s.pointsWin,
      draw: s.pointsDraw,
      goal: s.pointsGoal,
      manOfTheMatch: s.pointsManOfMatch,
      monthlyPayment: s.pointsMonthlyPayment,
      quiz: s.pointsQuiz ?? 0,
      yellowCard: s.pointsYellowCard,
      redCard: s.pointsRedCard,
      ownGoal: s.pointsOwnGoal,
      effectiveDate: s.rankingEffectiveDate ?? undefined,
    },
  };
}

function settingsToApiPayload(settings: Partial<Settings>): object {
  const payload: any = {};
  if (settings.monthlyFeeAmount !== undefined) payload.monthlyFeeAmount = settings.monthlyFeeAmount;
  if (settings.cardValues) {
    payload.cardYellow = settings.cardValues.yellow;
    payload.cardRed = settings.cardValues.red;
    payload.cardBlue = settings.cardValues.blue;
  }
  if (settings.rankingPoints) {
    const rp = settings.rankingPoints;
    if (rp.presence !== undefined) payload.pointsPresence = rp.presence;
    if (rp.victory !== undefined) payload.pointsWin = rp.victory;
    if (rp.draw !== undefined) payload.pointsDraw = rp.draw;
    if (rp.goal !== undefined) payload.pointsGoal = rp.goal;
    if (rp.manOfTheMatch !== undefined) payload.pointsManOfMatch = rp.manOfTheMatch;
    if (rp.monthlyPayment !== undefined) payload.pointsMonthlyPayment = rp.monthlyPayment;
    if (rp.quiz !== undefined) payload.pointsQuiz = rp.quiz;
    if (rp.yellowCard !== undefined) payload.pointsYellowCard = rp.yellowCard;
    if (rp.redCard !== undefined) payload.pointsRedCard = rp.redCard;
    if (rp.ownGoal !== undefined) payload.pointsOwnGoal = rp.ownGoal;
    if (rp.effectiveDate !== undefined) payload.rankingEffectiveDate = rp.effectiveDate;
  }
  return payload;
}

// ─── Context types ────────────────────────────────────────────────────────────

interface AppContextType {
  user: AuthUser | null;
  players: Player[];
  matches: Match[];
  financialTransactions: FinancialTransaction[];
  monthlyPayments: MonthlyPayment[];
  suspensions: Suspension[];
  ranking: RankingEntry[];
  trophies: Trophy[];
  playerTrophies: PlayerTrophy[];
  settings: Settings;
  loading: boolean;

  login: (cpf: string, password: string) => Promise<{ success: boolean; mustChangePassword?: boolean; error?: string }>;
  logout: () => Promise<void>;
  addPlayer: (player: CreatePlayerInput) => Promise<void>;
  updatePlayer: (id: string, updates: Partial<Player>) => Promise<void>;
  deletePlayer: (id: string) => Promise<void>;
  addMatch: (match: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateMatch: (id: string, updates: Partial<Match>) => Promise<void>;
  deleteMatch: (id: string) => Promise<void>;
  addFinancialTransaction: (transaction: Omit<FinancialTransaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateFinancialTransaction: (id: string, updates: Partial<FinancialTransaction>) => Promise<void>;
  deleteFinancialTransaction: (id: string) => Promise<void>;
  addMonthlyPayment: (payment: Omit<MonthlyPayment, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateMonthlyPayment: (id: string, updates: Partial<MonthlyPayment>) => Promise<void>;
  deleteMonthlyPayment: (id: string) => Promise<void>;
  addSuspension: (suspension: Omit<Suspension, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateSuspension: (id: string, updates: Partial<Suspension>) => Promise<void>;
  deleteSuspension: (id: string) => Promise<void>;
  addTrophy: (trophy: Omit<Trophy, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTrophy: (id: string, updates: Partial<Trophy>) => Promise<void>;
  deleteTrophy: (id: string) => Promise<void>;
  assignTrophy: (trophyId: string, playerIds: string[]) => Promise<void>;
  updatePlayerTrophyQuantity: (playerId: string, trophyId: string, quantity: number) => Promise<void>;
  removePlayerTrophy: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  sponsors: SponsorsData;
  updateSponsor: (level: keyof SponsorsData, imageUri: string | null) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider = ({ children }: AppProviderProps) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [financialTransactions, setFinancialTransactions] = useState<FinancialTransaction[]>([]);
  const [monthlyPayments, setMonthlyPayments] = useState<MonthlyPayment[]>([]);
  const [suspensions, setSuspensions] = useState<Suspension[]>([]);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [playerTrophies, setPlayerTrophies] = useState<PlayerTrophy[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [sponsors, setSponsors] = useState<SponsorsData>({
    master: null, diamante: null, platina: null, ouro: null, prata: null, bronze: null,
  });
  const logoutRef = useRef<(() => Promise<void>) | null>(null);
  const [sessionExpiredVisible, setSessionExpiredVisible] = useState(false);

  useEffect(() => {
    if (user) {
      ApiClient.setOnUnauthorized(() => {
        setSessionExpiredVisible(true);
      });
    } else {
      ApiClient.setOnUnauthorized(null);
      setSessionExpiredVisible(false);
    }
  }, [user]);

  const handleSessionExpiredConfirm = () => {
    setSessionExpiredVisible(false);
    logoutRef.current?.();
  };

  const fetchSponsors = async (): Promise<void> => {
    try {
      const [sm, sd, sp, so, spr, sb] = await Promise.all([
        ApiClient.get<any>('/content/sponsor_master'),
        ApiClient.get<any>('/content/sponsor_diamante'),
        ApiClient.get<any>('/content/sponsor_platina'),
        ApiClient.get<any>('/content/sponsor_ouro'),
        ApiClient.get<any>('/content/sponsor_prata'),
        ApiClient.get<any>('/content/sponsor_bronze'),
      ]);
      const freshSponsors: SponsorsData = {
        master: sm?.value ?? null,
        diamante: sd?.value ?? null,
        platina: sp?.value ?? null,
        ouro: so?.value ?? null,
        prata: spr?.value ?? null,
        bronze: sb?.value ?? null,
      };
      setSponsors(freshSponsors);
      AsyncStorage.setItem(SPONSORS_CACHE_KEY, JSON.stringify(freshSponsors)).catch(() => {});
    } catch (err) {
      console.warn('[AppContext] Falha ao buscar patrocínios:', err);
    }
  };

  const refreshData = async () => {
    try {
      const [
        playersData,
        matchesData,
        financialData,
        paymentsData,
        suspensionsData,
        trophiesData,
        playerTrophiesData,
        quizzesData,
        settingsData,
      ] = await Promise.all([
        ApiClient.get<any[]>('/players'),
        ApiClient.get<any[]>('/matches'),
        ApiClient.get<any[]>('/financial/transactions'),
        ApiClient.get<any[]>('/monthly-payments'),
        ApiClient.get<any[]>('/suspensions'),
        ApiClient.get<any[]>('/trophies'),
        ApiClient.get<any[]>('/player-trophies'),
        ApiClient.get<any[]>('/quizzes'),
        ApiClient.get<any>('/settings'),
      ]);

      const mappedPlayers: Player[] = playersData.map(p => ({
        ...p,
        birthDate: normalizeApiDateOnly(p.birthDate),
        admissionDate: normalizeApiDateOnly(p.admissionDate),
        password: '',
        profilePhoto: p.profilePhoto
          ? p.profilePhoto.startsWith('http') || p.profilePhoto.startsWith('data:')
            ? p.profilePhoto
            : `${BASE_URL}/${p.profilePhoto}`
          : p.profilePhoto,
      }));
      const mappedMatches: Match[] = matchesData.map(apiMatchToMatch);
      const mappedTransactions: FinancialTransaction[] = financialData.map(apiTransactionToTransaction);
      const mappedPayments: MonthlyPayment[] = paymentsData.map(apiPaymentToPayment);
      const mappedSuspensions: Suspension[] = suspensionsData;
      const mappedTrophies: Trophy[] = trophiesData;
      const mappedPlayerTrophies: PlayerTrophy[] = playerTrophiesData;
      const mappedSettings: Settings = apiSettingsToSettings(settingsData);

      const currentYear = getYear(new Date());
      const quizCorrectAnswersByPlayer: Record<string, number> = {};
      quizzesData.forEach((quiz: any) => {
        if (quiz.isDeleted) return;
        const answers = Array.isArray(quiz.answers) ? quiz.answers : [];
        answers.forEach((answer: any) => {
          if (!answer.isCorrect || answer.isInvalidated) return;
          const playerId = answer.playerId;
          if (!playerId) return;
          // Apenas respostas do ano corrente pontuam
          const answerYear = answer.createdAt ? getYear(parseISO(answer.createdAt)) : currentYear;
          if (answerYear !== currentYear) return;
          quizCorrectAnswersByPlayer[playerId] = (quizCorrectAnswersByPlayer[playerId] || 0) + 1;
        });
      });

      setPlayers(mappedPlayers);
      setMatches(mappedMatches);
      setFinancialTransactions(mappedTransactions);
      setMonthlyPayments(mappedPayments);
      setSuspensions(mappedSuspensions);
      setTrophies(mappedTrophies);
      setPlayerTrophies(mappedPlayerTrophies);
      setSettings(mappedSettings);

      // Ranking calculated locally using raw data + settings from API
      const rankingData = await calculatePlayerRanking(
        mappedPlayers,
        mappedMatches,
        mappedPayments,
        mappedPlayerTrophies,
        mappedTrophies,
        mappedSettings.rankingPoints,
        quizCorrectAnswersByPlayer,
        mappedSuspensions,
      );
      setRanking(rankingData);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setLoading(false);
    }
    // Fetch sponsors independently so a failure here doesn't block other data
    fetchSponsors();
  };

  useEffect(() => {
    const init = async () => {
      await ApiClient.initToken();

      // Load cached sponsors immediately (works from first use after first open)
      try {
        const cached = await AsyncStorage.getItem(SPONSORS_CACHE_KEY);
        if (cached) setSponsors(JSON.parse(cached));
      } catch {}

      const currentUser = await AuthService.getCurrentUser();
      if (!currentUser) {
        setLoading(false);
        return;
      }
      setUser(currentUser);

      // Fetch sponsors independently so they appear during the splash screen
      fetchSponsors();

      await refreshData();
    };
    init();
  }, []);

  const login = async (cpf: string, password: string): Promise<{ success: boolean; mustChangePassword?: boolean; error?: string }> => {
    try {
      const result = await AuthService.login(cpf, password);
      if (result.user) {
        setUser(result.user);
        refreshData().catch(err => console.error('refreshData error after login:', err));
        return { success: true, mustChangePassword: result.user.mustChangePassword };
      }
      return { success: false, error: result.error };
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 400)) {
        return { success: false, error: (error as ApiError).message };
      }
      console.error('Login error:', error);
      return { success: false };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    setUser(null);
    setPlayers([]);
    setMatches([]);
    setFinancialTransactions([]);
    setMonthlyPayments([]);
    setSuspensions([]);
    setRanking([]);
    setTrophies([]);
    setPlayerTrophies([]);
    setSettings(DEFAULT_SETTINGS);
  };

  logoutRef.current = logout;


  const addPlayer = async (playerData: CreatePlayerInput): Promise<void> => {
    const res = await ApiClient.post<any>('/players', playerData);
    const newPlayer: Player = { ...res, password: '' };
    setPlayers(prev => [...prev, newPlayer]);
    refreshData().catch(err => console.error('refreshData error after addPlayer:', err));
  };

  const updatePlayer = async (id: string, updates: Partial<Player>): Promise<void> => {
    const { password, ...safeUpdates } = updates as any;
    const updated = await ApiClient.put<any>(`/players/${id}`, safeUpdates);
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, ...safeUpdates, password: '' } : p));
    refreshData().catch(err => console.error('refreshData error after updatePlayer:', err));
  };

  const deletePlayer = async (id: string): Promise<void> => {
    await ApiClient.del(`/players/${id}`);
    setPlayers(prev => prev.filter(p => p.id !== id));
    refreshData().catch(err => console.error('refreshData error after deletePlayer:', err));
  };

  const addMatch = async (matchData: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const payload = {
      date: matchData.date,
      category: matchData.category,
      isFriendly: matchData.isFriendly,
      opponentName: matchData.opponentName,
      goalsFor: matchData.goalsFor,
      goalsAgainst: matchData.goalsAgainst,
      team1Color: matchData.team1Color,
      team2Color: matchData.team2Color,
      manOfTheMatchId: matchData.manOfTheMatchId,
      observations: matchData.observations,
      players: matchToApiPlayers(matchData),
      blueCardPlayerIds: matchData.lineup.blueCards,
    };
    const res = await ApiClient.post<any>('/matches', payload);
    setMatches(prev => [...prev, apiMatchToMatch(res)]);
    refreshData().catch(err => console.error('refreshData error after addMatch:', err));
  };

  const updateMatch = async (id: string, updates: Partial<Match>): Promise<void> => {
    const payload: any = { ...updates };
    if (updates.lineup) {
      payload.players = matchToApiPlayers(updates as any);
      payload.blueCardPlayerIds = updates.lineup.blueCards;
      delete payload.lineup;
    }
    delete payload.id;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.opponents;
    await ApiClient.put<any>(`/matches/${id}`, payload);
    refreshData().catch(err => console.error('refreshData error after updateMatch:', err));
  };

  const deleteMatch = async (id: string): Promise<void> => {
    await ApiClient.del(`/matches/${id}`);
    setMatches(prev => prev.filter(m => m.id !== id));
    refreshData().catch(err => console.error('refreshData error after deleteMatch:', err));
  };

  const addFinancialTransaction = async (
    transactionData: Omit<FinancialTransaction, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<void> => {
    const res = await ApiClient.post<any>('/financial/transactions', transactionData);
    setFinancialTransactions(prev => [...prev, apiTransactionToTransaction(res)]);
  };

  const updateFinancialTransaction = async (id: string, updates: Partial<FinancialTransaction>): Promise<void> => {
    const res = await ApiClient.put<any>(`/financial/transactions/${id}`, updates);
    setFinancialTransactions(prev =>
      prev.map(t => (t.id === id ? apiTransactionToTransaction(res) : t)),
    );
  };

  const deleteFinancialTransaction = async (id: string): Promise<void> => {
    await ApiClient.del(`/financial/transactions/${id}`);
    setFinancialTransactions(prev => prev.filter(t => t.id !== id));
  };

  const addMonthlyPayment = async (
    paymentData: Omit<MonthlyPayment, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<void> => {
    // Criar o registro no banco via API
    const created = await ApiClient.post<any>('/monthly-payments', {
      playerId: paymentData.playerId,
      month: parseInt(paymentData.month),
      year: paymentData.year,
      amount: paymentData.amount,
    });

    // Se já deve ser marcado como pago, chamar o endpoint /pay
    if (paymentData.paid) {
      const paid = await ApiClient.patch<any>(`/monthly-payments/${created.id}/pay`, {});
      setMonthlyPayments(prev => [...prev, apiPaymentToPayment(paid)]);
    } else {
      setMonthlyPayments(prev => [...prev, apiPaymentToPayment(created)]);
    }
  };

  const updateMonthlyPayment = async (id: string, updates: Partial<MonthlyPayment>): Promise<void> => {
    if (updates.paid === true) {
      const res = await ApiClient.patch<any>(`/monthly-payments/${id}/pay`, {});
      setMonthlyPayments(prev =>
        prev.map(p => (p.id === id ? apiPaymentToPayment(res) : p)),
      );
    } else if (updates.paid === false) {
      const res = await ApiClient.patch<any>(`/monthly-payments/${id}/unpay`, {});
      setMonthlyPayments(prev =>
        prev.map(p => (p.id === id ? apiPaymentToPayment(res) : p)),
      );
    }
    // Updates to amount only (e.g. from settings) are handled server-side via PUT /settings.
  };

  const deleteMonthlyPayment = async (_id: string): Promise<void> => {
    console.warn('deleteMonthlyPayment: não suportado via API.');
  };

  const addSuspension = async (
    suspensionData: Omit<Suspension, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<void> => {
    const res = await ApiClient.post<any>('/suspensions', suspensionData);
    setSuspensions(prev => [...prev, res]);
  };

  const updateSuspension = async (_id: string, _updates: Partial<Suspension>): Promise<void> => {
    // No PATCH /suspensions/:id endpoint in the API. No-op.
    console.warn('updateSuspension: não suportado via API.');
  };

  const deleteSuspension = async (id: string): Promise<void> => {
    await ApiClient.del(`/suspensions/${id}`);
    setSuspensions(prev => prev.filter(s => s.id !== id));
  };

  const addTrophy = async (trophyData: Omit<Trophy, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const res = await ApiClient.post<any>('/trophies', trophyData);
    setTrophies(prev => [...prev, res]);
  };

  const updateTrophy = async (id: string, updates: Partial<Trophy>): Promise<void> => {
    const res = await ApiClient.put<any>(`/trophies/${id}`, updates);
    setTrophies(prev => prev.map(t => (t.id === id ? res : t)));
    refreshData().catch(err => console.error('refreshData error after updateTrophy:', err));
  };

  const deleteTrophy = async (id: string): Promise<void> => {
    await ApiClient.del(`/trophies/${id}`);
    setTrophies(prev => prev.filter(t => t.id !== id));
    setPlayerTrophies(prev => prev.filter(pt => pt.trophyId !== id));
    refreshData().catch(err => console.error('refreshData error after deleteTrophy:', err));
  };

  const assignTrophy = async (trophyId: string, playerIds: string[]): Promise<void> => {
    await Promise.all(
      playerIds.map(playerId =>
        ApiClient.put<any>('/player-trophies', { playerId, trophyId, quantity: 1 }),
      ),
    );
    refreshData().catch(err => console.error('refreshData error after assignTrophy:', err));
  };

  const updatePlayerTrophyQuantity = async (
    playerId: string,
    trophyId: string,
    quantity: number,
  ): Promise<void> => {
    await ApiClient.put<any>('/player-trophies', { playerId, trophyId, quantity });
    refreshData().catch(err => console.error('refreshData error after updatePlayerTrophyQuantity:', err));
  };

  const removePlayerTrophy = async (id: string): Promise<void> => {
    const pt = playerTrophies.find(p => p.id === id);
    if (!pt) return;
    await ApiClient.put<any>('/player-trophies', { playerId: pt.playerId, trophyId: pt.trophyId, quantity: 0 });
    setPlayerTrophies(prev => prev.filter(p => p.id !== id));
    refreshData().catch(err => console.error('refreshData error after removePlayerTrophy:', err));
  };

  const updateSettings = async (updates: Partial<Settings>): Promise<void> => {
    const payload = settingsToApiPayload(updates);
    const res = await ApiClient.put<any>('/settings', payload);
    setSettings(apiSettingsToSettings(res));
    refreshData().catch(err => console.error('refreshData error after updateSettings:', err));
  };

  const updateSponsor = async (level: keyof SponsorsData, imageUri: string | null): Promise<void> => {
    const key = `sponsor_${level}`;
    await ApiClient.put<any>(`/content/${key}`, { value: imageUri ?? '' });
    setSponsors(prev => {
      const updated = { ...prev, [level]: imageUri };
      AsyncStorage.setItem(SPONSORS_CACHE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const value: AppContextType = {
    user,
    players,
    matches,
    financialTransactions,
    monthlyPayments,
    suspensions,
    ranking,
    trophies,
    playerTrophies,
    settings,
    loading,
    login,
    logout,
    addPlayer,
    updatePlayer,
    deletePlayer,
    addMatch,
    updateMatch,
    deleteMatch,
    addFinancialTransaction,
    updateFinancialTransaction,
    deleteFinancialTransaction,
    addMonthlyPayment,
    updateMonthlyPayment,
    deleteMonthlyPayment,
    addSuspension,
    updateSuspension,
    deleteSuspension,
    addTrophy,
    updateTrophy,
    deleteTrophy,
    assignTrophy,
    updatePlayerTrophyQuantity,
    removePlayerTrophy,
    updateSettings,
    sponsors,
    updateSponsor,
    refreshData,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <Dialog
        visible={sessionExpiredVisible}
        title="Sessão expirada"
        message="Sua sessão expirou. Faça login novamente."
        variant="warning"
        singleButton
        confirmText="OK"
        onConfirm={handleSessionExpiredConfirm}
        onCancel={handleSessionExpiredConfirm}
      />
    </AppContext.Provider>
  );
};
