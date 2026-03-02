import { Player, Match, MonthlyPayment, FinancialTransaction } from '@/types';
import { StorageService } from './storage';
import Colors from '@/constants/Colors';

export const initializeAppData = async (): Promise<void> => {
  try {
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
  // populate both team1 and team2 starters/substitutes so list views show both teams
  const makeLineup = (ids: string[]): Match['lineup'] => {
    const team1Starters = ids.slice(0, 8);
    const team2Starters = ids.slice(8, 16);
    return {
      starters: team1Starters,
      substitutes: [],
      goalScorers: [],
      yellowCards: [],
      secondYellowCards: [],
      ownGoals: [],
      redCards: [],
      team1Starters,
      team1Substitutes: [],
      team2Starters,
      team2Substitutes: [],
    } as Match['lineup'];
  };

  const sampleMatches: Match[] = [];

  const nowIso = new Date().toISOString();
  
  // get players by category for easier lineup creation
  const novosPlayers = samplePlayers.filter(p => p.category === 'novos');
  const veteranosPlayers = samplePlayers.filter(p => p.category === 'veteranos');
  
  // match for novos
  const novosLineup = makeLineup(novosPlayers.map(p => p.id));
  // add 1 goal to first starter
  if (novosLineup.team1Starters && novosLineup.team1Starters.length > 0) {
    novosLineup.goalScorers = [{ playerId: novosLineup.team1Starters[0], goals: 1 }];
  }
  // adicionar cartões de exemplo: cartão amarelo, segundo amarelo e vermelho direto
  if (novosLineup.team1Starters && novosLineup.team1Starters.length > 3) {
    novosLineup.yellowCards = [novosLineup.team1Starters[1]]; // cartão amarelo
    novosLineup.secondYellowCards = [novosLineup.team1Starters[2]]; // segundo amarelo
    novosLineup.redCards = [novosLineup.team2Starters && novosLineup.team2Starters.length > 0 ? novosLineup.team2Starters[0] : novosLineup.team1Starters[3]]; // vermelho direto
  }
  
  sampleMatches.push({
    id: 'match_novos',
    date: nowIso,
    opponents: 'Time B',
    result: 'win',
    goalsFor: 1,
    goalsAgainst: 0,
    category: 'novos',
    team1Color: Colors.success,
    team2Color: Colors.error,
    lineup: novosLineup,
    observations: '',
    manOfTheMatchId: samplePlayers.find(p => p.category === 'novos')!.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  
  // match for veteranos
  const veteranosLineup = makeLineup(veteranosPlayers.map(p => p.id));
  // add 2 goals for Time 1 and 2 goals for Time 2 so the match is 2x2 with authors on both sides
  if (veteranosLineup.team1Starters && veteranosLineup.team1Starters.length > 1) {
    const team1Goals = [
      { playerId: veteranosLineup.team1Starters[0], goals: 1 },
      { playerId: veteranosLineup.team1Starters[1], goals: 1 }
    ];

    const team2Goals = (veteranosLineup.team2Starters && veteranosLineup.team2Starters.length > 1)
      ? [
          { playerId: veteranosLineup.team2Starters[0], goals: 1 },
          { playerId: veteranosLineup.team2Starters[1], goals: 1 }
        ]
      : [];

    veteranosLineup.goalScorers = [...team1Goals, ...team2Goals];
  }
  // adicionar cartões de exemplo nos veteranos
  if (veteranosLineup.team1Starters && veteranosLineup.team1Starters.length > 3) {
    veteranosLineup.yellowCards = [veteranosLineup.team1Starters[0]];
    veteranosLineup.secondYellowCards = [veteranosLineup.team2Starters && veteranosLineup.team2Starters.length > 1 ? veteranosLineup.team2Starters[1] : veteranosLineup.team1Starters[1]];
    veteranosLineup.redCards = [veteranosLineup.team1Starters[2]];
  }
  
  sampleMatches.push({
    id: 'match_veteranos',
    date: nowIso,
    opponents: 'Time B',
    result: 'draw',
    goalsFor: 2,
    goalsAgainst: 2,
    category: 'veteranos',
    team1Color: Colors.success,
    team2Color: Colors.error,
    lineup: veteranosLineup,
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
  // Gerar transações de cartões pendentes a partir das lineups de exemplo
  const sampleTransactions: FinancialTransaction[] = [];
  const cardValues = { yellow: 2, secondYellow: 5, red: 10 };
  const makeTxId = (idx: number) => `transaction_seed_${Date.now()}_${idx}_${Math.random().toString(36).substr(2,6)}`;
  let txIndex = 0;

  for (const match of sampleMatches) {
    const matchDate = match.date || nowIso;
    const lineup = match.lineup;
    // amarelos simples
    (lineup.yellowCards || []).forEach(playerId => {
      const player = samplePlayers.find(p => p.id === playerId);
      const playerName = player ? player.fullName : 'Jogador';
      sampleTransactions.push({
        id: makeTxId(txIndex++),
        type: 'income',
        category: 'other',
        amount: cardValues.yellow,
        description: `cartão amarelo - ${playerName}`,
        playerId,
        date: matchDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
    // segundos amarelos
    (lineup.secondYellowCards || []).forEach(playerId => {
      const player = samplePlayers.find(p => p.id === playerId);
      const playerName = player ? player.fullName : 'Jogador';
      sampleTransactions.push({
        id: makeTxId(txIndex++),
        type: 'income',
        category: 'other',
        amount: cardValues.secondYellow,
        description: `segundo cartão amarelo - ${playerName}`,
        playerId,
        date: matchDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
    // vermelhos diretos
    (lineup.redCards || []).forEach(playerId => {
      const player = samplePlayers.find(p => p.id === playerId);
      const playerName = player ? player.fullName : 'Jogador';
      sampleTransactions.push({
        id: makeTxId(txIndex++),
        type: 'income',
        category: 'other',
        amount: cardValues.red,
        description: `cartão vermelho direto - ${playerName}`,
        playerId,
        date: matchDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
  }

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
