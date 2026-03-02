import AsyncStorage from '@react-native-async-storage/async-storage';
import { Player, Match, FinancialTransaction, MonthlyPayment, AuthUser, Suspension, Trophy, PlayerTrophy, Quiz } from '@/types';

const STORAGE_KEYS = {
  USER: '@unidos_app:user',
  PLAYERS: '@unidos_app:players',
  MATCHES: '@unidos_app:matches',
  FINANCIAL_TRANSACTIONS: '@unidos_app:financial_transactions',
  MONTHLY_PAYMENTS: '@unidos_app:monthly_payments',
  SUSPENSIONS: '@unidos_app:suspensions',
  TROPHIES: '@unidos_app:trophies',
  PLAYER_TROPHIES: '@unidos_app:player_trophies',
  QUIZZES: '@unidos_app:quizzes',
  ANSWERED_QUIZZES: '@unidos_app:answered_quizzes',
  MONTHLY_FEE_AMOUNT: '@unidos_app:monthly_fee_amount',
  CARD_VALUES: '@unidos_app:card_values',
  RANKING_POINTS: '@unidos_app:ranking_points',
  APP_VERSION: '@unidos_app:app_version',
};

const CURRENT_APP_VERSION = '1.0.0';

export const StorageService = {
  async getUser(): Promise<AuthUser | null> {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  },

  async setUser(user: AuthUser | null): Promise<void> {
    try {
      if (user) {
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch (error) {
      console.error('Error setting user:', error);
    }
  },

  async getPlayers(): Promise<Player[]> {
    try {
      const playersData = await AsyncStorage.getItem(STORAGE_KEYS.PLAYERS);
      return playersData ? JSON.parse(playersData) : [];
    } catch (error) {
      console.error('Error getting players:', error);
      return [];
    }
  },

  async setPlayers(players: Player[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players));
    } catch (error) {
      console.error('Error setting players:', error);
    }
  },

  async getMatches(): Promise<Match[]> {
    try {
      const matchesData = await AsyncStorage.getItem(STORAGE_KEYS.MATCHES);
      return matchesData ? JSON.parse(matchesData) : [];
    } catch (error) {
      console.error('Error getting matches:', error);
      return [];
    }
  },

  async setMatches(matches: Match[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
    } catch (error) {
      console.error('Error setting matches:', error);
    }
  },

  async getFinancialTransactions(): Promise<FinancialTransaction[]> {
    try {
      const transactionsData = await AsyncStorage.getItem(STORAGE_KEYS.FINANCIAL_TRANSACTIONS);
      return transactionsData ? JSON.parse(transactionsData) : [];
    } catch (error) {
      console.error('Error getting financial transactions:', error);
      return [];
    }
  },

  async setFinancialTransactions(transactions: FinancialTransaction[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FINANCIAL_TRANSACTIONS, JSON.stringify(transactions));
    } catch (error) {
      console.error('Error setting financial transactions:', error);
    }
  },

  async getMonthlyPayments(): Promise<MonthlyPayment[]> {
    try {
      const paymentsData = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_PAYMENTS);
      return paymentsData ? JSON.parse(paymentsData) : [];
    } catch (error) {
      console.error('Error getting monthly payments:', error);
      return [];
    }
  },

  async setMonthlyPayments(payments: MonthlyPayment[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MONTHLY_PAYMENTS, JSON.stringify(payments));
    } catch (error) {
      console.error('Error setting monthly payments:', error);
    }
  },

  async getSuspensions(): Promise<Suspension[]> {
    try {
      const suspensionsData = await AsyncStorage.getItem(STORAGE_KEYS.SUSPENSIONS);
      return suspensionsData ? JSON.parse(suspensionsData) : [];
    } catch (error) {
      console.error('Error getting suspensions:', error);
      return [];
    }
  },

  async setSuspensions(suspensions: Suspension[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SUSPENSIONS, JSON.stringify(suspensions));
    } catch (error) {
      console.error('Error setting suspensions:', error);
    }
  },

  async getTrophies(): Promise<Trophy[]> {
    try {
      const trophiesData = await AsyncStorage.getItem(STORAGE_KEYS.TROPHIES);
      return trophiesData ? JSON.parse(trophiesData) : [];
    } catch (error) {
      console.error('Error getting trophies:', error);
      return [];
    }
  },

  async setTrophies(trophies: Trophy[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TROPHIES, JSON.stringify(trophies));
    } catch (error) {
      console.error('Error setting trophies:', error);
    }
  },

  async getPlayerTrophies(): Promise<PlayerTrophy[]> {
    try {
      const playerTrophiesData = await AsyncStorage.getItem(STORAGE_KEYS.PLAYER_TROPHIES);
      return playerTrophiesData ? JSON.parse(playerTrophiesData) : [];
    } catch (error) {
      console.error('Error getting player trophies:', error);
      return [];
    }
  },

  async setPlayerTrophies(playerTrophies: PlayerTrophy[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PLAYER_TROPHIES, JSON.stringify(playerTrophies));
    } catch (error) {
      console.error('Error setting player trophies:', error);
    }
  },

  async getQuizzes(): Promise<Quiz[]> {
    try {
      const quizzesData = await AsyncStorage.getItem(STORAGE_KEYS.QUIZZES);
      return quizzesData ? JSON.parse(quizzesData) : [];
    } catch (error) {
      console.error('Error getting quizzes:', error);
      return [];
    }
  },

  async setQuizzes(quizzes: Quiz[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.QUIZZES, JSON.stringify(quizzes));
    } catch (error) {
      console.error('Error setting quizzes:', error);
    }
  },

  async getActiveQuiz(): Promise<Quiz | null> {
    try {
      const quizzes = await this.getQuizzes();
      return quizzes.find(q => q.isActive) ?? null;
    } catch (error) {
      console.error('Error getting active quiz:', error);
      return null;
    }
  },

  async setActiveQuiz(quizId: string): Promise<void> {
    try {
      const quizzes = await this.getQuizzes();
      const updatedQuizzes = quizzes.map(q => ({
        ...q,
        isActive: q.id === quizId,
      }));
      await this.setQuizzes(updatedQuizzes);
    } catch (error) {
      console.error('Error setting active quiz:', error);
    }
  },

  async getAnsweredQuizzes(): Promise<string[]> {
    try {
      const answeredQuizzes = await AsyncStorage.getItem(STORAGE_KEYS.ANSWERED_QUIZZES);
      return answeredQuizzes ? JSON.parse(answeredQuizzes) : [];
    } catch (error) {
      console.error('Error getting answered quizzes:', error);
      return [];
    }
  },

  async markQuizAsAnswered(quizId: string): Promise<void> {
    try {
      const answeredQuizzes = await this.getAnsweredQuizzes();
      if (!answeredQuizzes.includes(quizId)) {
        answeredQuizzes.push(quizId);
        await AsyncStorage.setItem(STORAGE_KEYS.ANSWERED_QUIZZES, JSON.stringify(answeredQuizzes));
      }
    } catch (error) {
      console.error('Error marking quiz as answered:', error);
    }
  },

  async isQuizAnswered(quizId: string): Promise<boolean> {
    try {
      const answeredQuizzes = await this.getAnsweredQuizzes();
      return answeredQuizzes.includes(quizId);
    } catch (error) {
      console.error('Error checking if quiz is answered:', error);
      return false;
    }
  },

  async getMonthlyFeeAmount(): Promise<number> {
    try {
      const amount = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_FEE_AMOUNT);
      return amount ? parseFloat(amount) : 30; // Default 30
    } catch (error) {
      console.error('Error getting monthly fee amount:', error);
      return 30;
    }
  },

  async setMonthlyFeeAmount(amount: number): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MONTHLY_FEE_AMOUNT, amount.toString());
    } catch (error) {
      console.error('Error setting monthly fee amount:', error);
    }
  },

  async getCardValues(): Promise<{ yellow: number; secondYellow: number; red: number }> {
    try {
      const values = await AsyncStorage.getItem(STORAGE_KEYS.CARD_VALUES);
      return values ? JSON.parse(values) : { yellow: 2, secondYellow: 5, red: 10 };
    } catch (error) {
      console.error('Error getting card values:', error);
      return { yellow: 2, secondYellow: 5, red: 10 };
    }
  },

  async setCardValues(values: { yellow: number; secondYellow: number; red: number }): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CARD_VALUES, JSON.stringify(values));
    } catch (error) {
      console.error('Error setting card values:', error);
    }
  },

  async getRankingPoints(): Promise<{
    presence: number;
    victory: number;
    draw: number;
    goal: number;
    manOfTheMatch: number;
    monthlyPayment: number;
    yellowCard: number;
    secondYellowCard: number;
    redCard: number;
    ownGoal: number;
    effectiveDate?: string;
  }> {
    try {
      const values = await AsyncStorage.getItem(STORAGE_KEYS.RANKING_POINTS);
      return values ? JSON.parse(values) : {
        presence: 3,
        victory: 3,
        draw: 1,
        goal: 1,
        manOfTheMatch: 5,
        monthlyPayment: 5,
        yellowCard: -1,
        secondYellowCard: -3,
        redCard: -2,
        ownGoal: -1,
      };
    } catch (error) {
      console.error('Error getting ranking points:', error);
      return {
        presence: 3,
        victory: 3,
        draw: 1,
        goal: 1,
        manOfTheMatch: 5,
        monthlyPayment: 5,
        yellowCard: -1,
        secondYellowCard: -3,
        redCard: -2,
        ownGoal: -1,
      };
    }
  },

  async setRankingPoints(values: {
    presence: number;
    victory: number;
    draw: number;
    goal: number;
    manOfTheMatch: number;
    monthlyPayment: number;
    yellowCard: number;
    secondYellowCard: number;
    redCard: number;
    ownGoal: number;
    effectiveDate?: string;
  }): Promise<void> {
    try {
      // Adicionar data de vigência quando não fornecida
      const dataToSave = {
        ...values,
        effectiveDate: values.effectiveDate || new Date().toISOString(),
      };
      await AsyncStorage.setItem(STORAGE_KEYS.RANKING_POINTS, JSON.stringify(dataToSave));
    } catch (error) {
      console.error('Error setting ranking points:', error);
    }
  },

  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  async getAppVersion(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.APP_VERSION);
    } catch (error) {
      console.error('Error getting app version:', error);
      return null;
    }
  },

  async setAppVersion(version: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.APP_VERSION, version);
    } catch (error) {
      console.error('Error setting app version:', error);
    }
  },

  async checkAndMigrateIfNeeded(): Promise<boolean> {
    try {
      const storedVersion = await this.getAppVersion();
      
      // Se não há versão armazenada, é primeira instalação ou precisa migrar
      if (!storedVersion || storedVersion !== CURRENT_APP_VERSION) {
        // Limpar usuário logado para garantir que inicia no login
        await this.setUser(null);
        await this.setAppVersion(CURRENT_APP_VERSION);
        return true; // Retorna true se houve migração
      }
      
      return false;
    } catch (error) {
      console.error('Error checking/migrating version:', error);
      return false;
    }
  },
};
