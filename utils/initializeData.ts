import { Player, Match, MonthlyPayment, FinancialTransaction } from '@/types';
import { StorageService } from './storage';

export const initializeAppData = async (): Promise<void> => {
  try {
    // during development always reset to fresh sample data
    if (process.env.NODE_ENV !== 'production') {
      await StorageService.clearAll();
      await createSampleData();
      return;
    }
    // Verifica e migra se necessário (limpa usuário logado em nova instalação)
    await StorageService.checkAndMigrateIfNeeded();
    
    const existingPlayers = await StorageService.getPlayers();
    
    if (existingPlayers.length === 0) {
      await createSampleData();
    }
  } catch (error) {
    console.error('Error initializing sample data:', error);
  }
};

export const forceReinitializeData = async (): Promise<void> => {
  try {
    await createSampleData();
  } catch (error) {
    console.error('Error reinitializing data:', error);
  }
};

// positions to cycle through when generating sample players
const POSITIONS = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];


const createSampleData = async (): Promise<void> => {
  // helper to calculate CPF digits
  const computeCpf = (base: string) => {
    const calc = (digits: string, factor: number) => {
      let total = 0;
      for (const d of digits) {
        total += parseInt(d, 10) * factor--;
      }
      const remainder = total % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };
    const digit1 = calc(base, 10);
    const digit2 = calc(base + digit1, 11);
    return `${base}${digit1}${digit2}`;
  };

  // generate 50 players, first 25 'novos', next 25 'veteranos'
  const samplePlayers: Player[] = [];
  for (let i = 1; i <= 50; i++) {
    let cpf: string;
    // make the first player have the special CPF used for the auth user
    if (i === 1) {
      cpf = '11120699681';
    } else {
      const num = String(100000000 + i).slice(-9); // ensure 9 digits
      cpf = computeCpf(num);
    }
    samplePlayers.push({
      id: `player_${i}`,
      cpf,
      fullName: `Jogador ${i}`,
      // assign a default nickname so starters always display an apelido
      nickname: `Apelido ${i}`,
      birthDate: '2000-01-01',
      category: i <= 25 ? 'novos' : 'veteranos',
      jerseyNumber: i,
      position: POSITIONS[(i - 1) % POSITIONS.length],
      phoneNumber: '',
      password: '123456',
      mustChangePassword: false,
      isAdmin: i === 1, // first player admin
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  // helper to build a minimal lineup from category
  const makeLineup = (ids: string[]): Match['lineup'] => ({
    starters: ids.slice(0, 8),
    substitutes: [],
    goalScorers: [],
    yellowCards: [],
    secondYellowCards: [],
    ownGoals: [],
    redCards: [],
  });

  const sampleMatches: Match[] = [];

  const nowIso = new Date().toISOString();
  // match for novos
  sampleMatches.push({
    id: 'match_novos',
    date: nowIso,
    opponents: 'Time B',
    result: 'win',
    goalsFor: 1,
    goalsAgainst: 0,
    category: 'novos',
    lineup: makeLineup(samplePlayers.filter(p => p.category === 'novos').map(p => p.id)),
    observations: '',
    manOfTheMatchId: samplePlayers.find(p => p.category === 'novos')!.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  // match for veteranos
  sampleMatches.push({
    id: 'match_veteranos',
    date: nowIso,
    opponents: 'Time B',
    result: 'draw',
    goalsFor: 2,
    goalsAgainst: 2,
    category: 'veteranos',
    lineup: makeLineup(samplePlayers.filter(p => p.category === 'veteranos').map(p => p.id)),
    observations: '',
    manOfTheMatchId: samplePlayers.find(p => p.category === 'veteranos')!.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const currentYear = new Date().getFullYear();
  const allMonthsPayments: MonthlyPayment[] = [];
  for (let month = 1; month <= 12; month++) {
    const monthStr = String(month).padStart(2, '0');
    allMonthsPayments.push({
      id: `payment_player_1_${monthStr}_${currentYear}`,
      playerId: 'player_1',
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
  const samplePayments: MonthlyPayment[] = allMonthsPayments;
  const sampleTransactions: FinancialTransaction[] = [];

  await Promise.all([
    StorageService.setPlayers(samplePlayers),
    StorageService.setMatches(sampleMatches),
    StorageService.setMonthlyPayments(samplePayments),
    StorageService.setFinancialTransactions(sampleTransactions),
  ]);

  // also seed an auth user with given CPF
  // seed auth user linked to the first player record
  await StorageService.setUser({
    id: 'player_1',
    cpf: '11120699681',
    fullName: 'Administrador',
    isAdmin: true,
    token: '',
  });
};
