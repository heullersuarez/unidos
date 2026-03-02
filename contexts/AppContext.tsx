import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AuthUser, Player, Match, FinancialTransaction, MonthlyPayment, RankingEntry, Suspension, Trophy, PlayerTrophy } from '@/types';
import { StorageService } from '@/utils/storage';
import { AuthService } from '@/utils/auth';
import { calculatePlayerRanking } from '@/utils/ranking';
import { initializeAppData, forceReinitializeData as forceReinitializeDataUtil } from '@/utils/initializeData';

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
  loading: boolean;
  
  login: (cpf: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  addPlayer: (player: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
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
  refreshData: () => Promise<void>;
  forceReinitializeData: () => Promise<void>;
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
  const [loading, setLoading] = useState(true);

  const refreshData = async () => {
    try {
      await initializeAppData();
      
      const [
        userData,
        playersData,
        matchesData,
        financialData,
        paymentsData,
        suspensionsData,
        trophiesData,
        playerTrophiesData,
      ] = await Promise.all([
        StorageService.getUser(),
        StorageService.getPlayers(),
        StorageService.getMatches(),
        StorageService.getFinancialTransactions(),
        StorageService.getMonthlyPayments(),
        StorageService.getSuspensions(),
        StorageService.getTrophies(),
        StorageService.getPlayerTrophies(),
      ]);

      // Ensure that every paid monthly payment has a corresponding transaction
      const transactionsById = new Map(financialData.map(t => [t.id, t] as const));
      const paymentsFixed: MonthlyPayment[] = [];
      const newTransactions: FinancialTransaction[] = [];
      for (const p of paymentsData) {
        if (p.paid && !p.financialTransactionId) {
          const t: FinancialTransaction = {
            id: `transaction_${p.id}`,
            type: 'income',
            category: 'monthly_fee',
            amount: p.amount,
            description: `Mensalidade ${p.month}/${p.year}`,
            playerId: p.playerId,
            date: p.paidAt || new Date().toISOString(),
            status: 'finished',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          newTransactions.push(t);
          paymentsFixed.push({ ...p, financialTransactionId: t.id, updatedAt: new Date().toISOString() });
        } else if (p.paid && p.financialTransactionId && !transactionsById.has(p.financialTransactionId)) {
          // Create missing transaction if id set but transaction absent
          const t: FinancialTransaction = {
            id: p.financialTransactionId,
            type: 'income',
            category: 'monthly_fee',
            amount: p.amount,
            description: `Mensalidade ${p.month}/${p.year}`,
            playerId: p.playerId,
            date: p.paidAt || new Date().toISOString(),
            status: 'finished',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          newTransactions.push(t);
          paymentsFixed.push(p);
        } else {
          paymentsFixed.push(p);
        }
      }
      const updatedFinancial = newTransactions.length > 0 ? [...financialData, ...newTransactions] : financialData;
      if (newTransactions.length > 0) {
        await Promise.all([
          StorageService.setFinancialTransactions(updatedFinancial),
          StorageService.setMonthlyPayments(paymentsFixed),
        ]);
      }

      setUser(userData);
      setPlayers(playersData);
      setMatches(matchesData);
      setFinancialTransactions(updatedFinancial);
      setMonthlyPayments(paymentsFixed);
      setSuspensions(suspensionsData);
      setTrophies(trophiesData);
      setPlayerTrophies(playerTrophiesData);

      const rankingData = calculatePlayerRanking(playersData, matchesData, paymentsFixed, playerTrophiesData, trophiesData);
      setRanking(rankingData);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const login = async (cpf: string, password: string): Promise<boolean> => {
    try {
      const authUser = await AuthService.login(cpf, password);
      if (authUser) {
        setUser(authUser);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthService.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const addPlayer = async (playerData: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    // CPF uniqueness guard (includes suspended players since they remain in players base)
    if (players.some((p) => p.cpf === playerData.cpf)) {
      throw new Error('CPF_EXISTS');
    }
    const newPlayer: Player = {
      ...playerData,
      mustChangePassword: true,
      id: `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedPlayers = [...players, newPlayer];
    setPlayers(updatedPlayers);
    await StorageService.setPlayers(updatedPlayers);
    
    // Criar mensalidades do mês atual até dezembro do ano corrente
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1; // 1-12
    const currentYear = currentDate.getFullYear();
    
    const newPayments: MonthlyPayment[] = [];
    for (let month = currentMonth; month <= 12; month++) {
      const monthStr = String(month).padStart(2, '0');
      newPayments.push({
        id: `payment_${newPlayer.id}_${monthStr}_${currentYear}`,
        playerId: newPlayer.id,
        month: monthStr,
        year: currentYear,
        amount: 50,
        paid: false,
        paidAt: undefined,
        financialTransactionId: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    
    const updatedPayments = [...monthlyPayments, ...newPayments];
    setMonthlyPayments(updatedPayments);
    await StorageService.setMonthlyPayments(updatedPayments);
    
    const rankingData = calculatePlayerRanking(updatedPlayers, matches, updatedPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const updatePlayer = async (id: string, updates: Partial<Player>): Promise<void> => {
    // If CPF is being updated, enforce uniqueness excluding current player
    if (updates.cpf) {
      const current = players.find((p) => p.id === id);
      const newCpf = updates.cpf;
      if (newCpf && current?.cpf !== newCpf) {
        if (players.some((p) => p.id !== id && p.cpf === newCpf)) {
          throw new Error('CPF_EXISTS');
        }
      }
    }
    const updatedPlayers = players.map(player =>
      player.id === id
        ? { ...player, ...updates, updatedAt: new Date().toISOString() }
        : player
    );
    
    setPlayers(updatedPlayers);
    await StorageService.setPlayers(updatedPlayers);
    
    const rankingData = calculatePlayerRanking(updatedPlayers, matches, monthlyPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const deletePlayer = async (id: string): Promise<void> => {
    const updatedPlayers = players.filter(player => player.id !== id);
    setPlayers(updatedPlayers);
    await StorageService.setPlayers(updatedPlayers);
    
    const rankingData = calculatePlayerRanking(updatedPlayers, matches, monthlyPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const addMatch = async (matchData: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    // Enforce craque do jogo obrigatório e válido
    if (!matchData.manOfTheMatchId || !players.some(p => p.id === matchData.manOfTheMatchId)) {
      throw new Error('MAN_OF_THE_MATCH_REQUIRED');
    }
    // Categoria obrigatória nas novas súmulas
    if (!matchData.category) {
      throw new Error('CATEGORY_REQUIRED');
    }
    const newMatch: Match = {
      ...matchData,
      id: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedMatches = [...matches, newMatch];
    setMatches(updatedMatches);
    await StorageService.setMatches(updatedMatches);
    
    const rankingData = calculatePlayerRanking(players, updatedMatches, monthlyPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const updateMatch = async (id: string, updates: Partial<Match>): Promise<void> => {
    const updatedMatches = matches.map(match =>
      match.id === id
        ? { ...match, ...updates, updatedAt: new Date().toISOString() }
        : match
    );
    
    setMatches(updatedMatches);
    await StorageService.setMatches(updatedMatches);
    
    const rankingData = calculatePlayerRanking(players, updatedMatches, monthlyPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const deleteMatch = async (id: string): Promise<void> => {
    const updatedMatches = matches.filter(match => match.id !== id);
    setMatches(updatedMatches);
    await StorageService.setMatches(updatedMatches);
    
    const rankingData = calculatePlayerRanking(players, updatedMatches, monthlyPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const addFinancialTransaction = async (transactionData: Omit<FinancialTransaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const newTransaction: FinancialTransaction = {
      ...transactionData,
      id: `transaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedTransactions = [...financialTransactions, newTransaction];
    setFinancialTransactions(updatedTransactions);
    await StorageService.setFinancialTransactions(updatedTransactions);
  };

  const updateFinancialTransaction = async (id: string, updates: Partial<FinancialTransaction>): Promise<void> => {
    const updatedTransactions = financialTransactions.map(transaction =>
      transaction.id === id
        ? { ...transaction, ...updates, updatedAt: new Date().toISOString() }
        : transaction
    );
    
    setFinancialTransactions(updatedTransactions);
    await StorageService.setFinancialTransactions(updatedTransactions);
  };

  const deleteFinancialTransaction = async (id: string): Promise<void> => {
    const updatedTransactions = financialTransactions.filter(transaction => transaction.id !== id);
    setFinancialTransactions(updatedTransactions);
    await StorageService.setFinancialTransactions(updatedTransactions);
  };

  const addMonthlyPayment = async (paymentData: Omit<MonthlyPayment, 'id' | 'createdAt' | 'updatedAt' | 'financialTransactionId'>): Promise<void> => {
    const now = new Date();
    const newPaymentId = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    let financialTransaction: FinancialTransaction | undefined; 

    if (paymentData.paid) {
      financialTransaction = {
        id: `transaction_${Date.now()}_${Math.random().toString(36).substr(2,9)}`,
        type: 'income',
        category: 'monthly_fee',
        amount: paymentData.amount,
        description: `Mensalidade ${paymentData.month}/${paymentData.year}`,
        playerId: paymentData.playerId,
        date: paymentData.paidAt || now.toISOString(),
        status: 'finished',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
    }

    const newPayment: MonthlyPayment = {
      ...paymentData,
      id: newPaymentId,
      financialTransactionId: financialTransaction?.id,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const updatedPayments = [...monthlyPayments, newPayment];
    const updatedTransactions = financialTransaction ? [...financialTransactions, financialTransaction] : financialTransactions;
    setMonthlyPayments(updatedPayments);
    setFinancialTransactions(updatedTransactions);
    await Promise.all([
      StorageService.setMonthlyPayments(updatedPayments),
      financialTransaction ? StorageService.setFinancialTransactions(updatedTransactions) : Promise.resolve(),
    ]);
    const rankingData = calculatePlayerRanking(players, matches, updatedPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const updateMonthlyPayment = async (id: string, updates: Partial<MonthlyPayment>): Promise<void> => {
    const now = new Date();
    let createdTransaction: FinancialTransaction | undefined;
    const updatedPayments = monthlyPayments.map(payment => {
      if (payment.id !== id) return payment;
      const wasPaid = payment.paid;
      const willBePaid = updates.paid ?? payment.paid;
      let financialTransactionId = payment.financialTransactionId;
      if (!wasPaid && willBePaid) {
        // create new income transaction
        createdTransaction = {
          id: `transaction_${Date.now()}_${Math.random().toString(36).substr(2,9)}`,
          type: 'income',
            category: 'monthly_fee',
          amount: updates.amount ?? payment.amount,
          description: `Mensalidade ${payment.month}/${payment.year}`,
          playerId: payment.playerId,
          date: updates.paidAt || new Date().toISOString(),
            status: 'finished',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        };
        financialTransactionId = createdTransaction.id;
      }
      return { ...payment, ...updates, financialTransactionId, updatedAt: now.toISOString() };
    });
    let updatedTransactions = createdTransaction ? [...financialTransactions, createdTransaction] : financialTransactions;
    // If we didn't create a new transaction but the payment had an existing financialTransactionId,
    // update that transaction to mark it as finished when the payment transitions from unpaid->paid.
    if (!createdTransaction) {
      const originalPayment = monthlyPayments.find(p => p.id === id);
      const willBePaid = (updates.paid ?? originalPayment?.paid) as boolean;
      const wasPaid = originalPayment?.paid;
      if (originalPayment && !wasPaid && willBePaid && originalPayment.financialTransactionId) {
        updatedTransactions = financialTransactions.map(t =>
          t.id === originalPayment.financialTransactionId
            ? { ...t, status: 'finished', amount: updates.amount ?? originalPayment.amount, date: updates.paidAt || new Date().toISOString(), updatedAt: now.toISOString() }
            : t
        );
      }
    }
    setMonthlyPayments(updatedPayments);
    if (createdTransaction) setFinancialTransactions(updatedTransactions);
    await Promise.all([
      StorageService.setMonthlyPayments(updatedPayments),
      // persist updated transactions if we created one or updated an existing one
      (createdTransaction || updatedTransactions !== financialTransactions) ? StorageService.setFinancialTransactions(updatedTransactions) : Promise.resolve(),
    ]);
    const rankingData = calculatePlayerRanking(players, matches, updatedPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const deleteMonthlyPayment = async (id: string): Promise<void> => {
    const updatedPayments = monthlyPayments.filter(payment => payment.id !== id);
    setMonthlyPayments(updatedPayments);
    await StorageService.setMonthlyPayments(updatedPayments);
    
    const rankingData = calculatePlayerRanking(players, matches, updatedPayments, playerTrophies, trophies);
    setRanking(rankingData);
  };

  const addSuspension = async (suspensionData: Omit<Suspension, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const newSuspension: Suspension = {
      ...suspensionData,
      id: `suspension_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedSuspensions = [...suspensions, newSuspension];
    setSuspensions(updatedSuspensions);
    await StorageService.setSuspensions(updatedSuspensions);
  };

  const updateSuspension = async (id: string, updates: Partial<Suspension>): Promise<void> => {
    const updatedSuspensions = suspensions.map(suspension =>
      suspension.id === id
        ? { ...suspension, ...updates, updatedAt: new Date().toISOString() }
        : suspension
    );
    
    setSuspensions(updatedSuspensions);
    await StorageService.setSuspensions(updatedSuspensions);
  };

  const deleteSuspension = async (id: string): Promise<void> => {
    const updatedSuspensions = suspensions.filter(suspension => suspension.id !== id);
    setSuspensions(updatedSuspensions);
    await StorageService.setSuspensions(updatedSuspensions);
  };

  const addTrophy = async (trophyData: Omit<Trophy, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const newTrophy: Trophy = {
      ...trophyData,
      id: `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedTrophies = [...trophies, newTrophy];
    setTrophies(updatedTrophies);
    await StorageService.setTrophies(updatedTrophies);
  };

  const updateTrophy = async (id: string, updates: Partial<Trophy>): Promise<void> => {
    const updatedTrophies = trophies.map(trophy =>
      trophy.id === id
        ? { ...trophy, ...updates, updatedAt: new Date().toISOString() }
        : trophy
    );
    
    setTrophies(updatedTrophies);
    await StorageService.setTrophies(updatedTrophies);
    
    // Recalcular ranking se os pontos das taças mudaram
    const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, playerTrophies, updatedTrophies);
    setRanking(rankingData);
  };

  const deleteTrophy = async (id: string): Promise<void> => {
    const updatedTrophies = trophies.filter(trophy => trophy.id !== id);
    // Remover também todas as associações dessa taça com jogadores
    const updatedPlayerTrophies = playerTrophies.filter(pt => pt.trophyId !== id);
    
    setTrophies(updatedTrophies);
    setPlayerTrophies(updatedPlayerTrophies);
    await Promise.all([
      StorageService.setTrophies(updatedTrophies),
      StorageService.setPlayerTrophies(updatedPlayerTrophies),
    ]);
    
    // Recalcular ranking
    const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, updatedTrophies);
    setRanking(rankingData);
  };

  const assignTrophy = async (trophyId: string, playerIds: string[]): Promise<void> => {
    const now = new Date().toISOString();
    const newPlayerTrophies: PlayerTrophy[] = playerIds.map(playerId => ({
      id: `player_trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      playerId,
      trophyId,
      quantity: 1,
      createdAt: now,
      updatedAt: now,
    }));

    const updatedPlayerTrophies = [...playerTrophies, ...newPlayerTrophies];
    setPlayerTrophies(updatedPlayerTrophies);
    await StorageService.setPlayerTrophies(updatedPlayerTrophies);
    
    // Recalcular ranking
    const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, trophies);
    setRanking(rankingData);
  };

  const updatePlayerTrophyQuantity = async (playerId: string, trophyId: string, quantity: number): Promise<void> => {
    const existingTrophy = playerTrophies.find(pt => pt.playerId === playerId && pt.trophyId === trophyId);
    
    if (!existingTrophy) {
      // Se não existir, criar nova associação
      if (quantity > 0) {
        const now = new Date().toISOString();
        const newPlayerTrophy: PlayerTrophy = {
          id: `player_trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          playerId,
          trophyId,
          quantity,
          createdAt: now,
          updatedAt: now,
        };
        const updatedPlayerTrophies = [...playerTrophies, newPlayerTrophy];
        setPlayerTrophies(updatedPlayerTrophies);
        await StorageService.setPlayerTrophies(updatedPlayerTrophies);
        
        const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, trophies);
        setRanking(rankingData);
      }
    } else {
      // Se existir, atualizar quantidade ou remover se quantidade for 0
      if (quantity === 0) {
        const updatedPlayerTrophies = playerTrophies.filter(pt => pt.id !== existingTrophy.id);
        setPlayerTrophies(updatedPlayerTrophies);
        await StorageService.setPlayerTrophies(updatedPlayerTrophies);
        
        const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, trophies);
        setRanking(rankingData);
      } else {
        const updatedPlayerTrophies = playerTrophies.map(pt =>
          pt.id === existingTrophy.id
            ? { ...pt, quantity, updatedAt: new Date().toISOString() }
            : pt
        );
        setPlayerTrophies(updatedPlayerTrophies);
        await StorageService.setPlayerTrophies(updatedPlayerTrophies);
        
        const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, trophies);
        setRanking(rankingData);
      }
    }
  };

  const removePlayerTrophy = async (id: string): Promise<void> => {
    const updatedPlayerTrophies = playerTrophies.filter(pt => pt.id !== id);
    setPlayerTrophies(updatedPlayerTrophies);
    await StorageService.setPlayerTrophies(updatedPlayerTrophies);
    
    // Recalcular ranking
    const rankingData = calculatePlayerRanking(players, matches, monthlyPayments, updatedPlayerTrophies, trophies);
    setRanking(rankingData);
  };

  const handleForceReinitializeData = async (): Promise<void> => {
    try {
      await forceReinitializeDataUtil();
      await refreshData();
    } catch (error) {
      console.error('Error in forced reinitialization:', error);
    }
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
    refreshData,
    forceReinitializeData: handleForceReinitializeData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
