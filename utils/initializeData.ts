import { Player, Match, MonthlyPayment } from '@/types';
import { StorageService } from './storage';
import { format, subDays, addDays } from 'date-fns';

export const initializeAppData = async (): Promise<void> => {
  try {
    const existingPlayers = await StorageService.getPlayers();
    
    if (existingPlayers.length === 0) {
      await createSampleData();
      console.log('Sample data initialized successfully');
    }
  } catch (error) {
    console.error('Error initializing sample data:', error);
  }
};

export const forceReinitializeData = async (): Promise<void> => {
  try {
    console.log('🔄 Forçando reinicialização dos dados...');
    await createSampleData();
    console.log('✅ Dados reinicializados com sucesso');
  } catch (error) {
    console.error('💥 Erro ao reinicializar dados:', error);
  }
};

const createSampleData = async (): Promise<void> => {
  const samplePlayers: Player[] = [
    {
      id: 'player_1',
      cpf: '11120699681',
      fullName: 'Héuller Soares',
      birthDate: '1998-06-15',
      position: 'Meio-campo',
      phoneNumber: '(35) 99735-4331',
      password: '123456',
      isAdmin: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_2',
      cpf: '22255588846',
      fullName: 'Nival Martins',
      birthDate: '1988-03-22',
      position: 'Meio-campo',
      phoneNumber: '(11) 88888-8888',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_3',
      cpf: '333.666.999-57',
      fullName: 'Carlos Oliveira',
      birthDate: '1992-08-10',
      position: 'Defensor',
      phoneNumber: '(11) 77777-7777',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_4',
      cpf: '444.777.111-68',
      fullName: 'Roberto Lima',
      birthDate: '1985-12-03',
      position: 'Goleiro',
      phoneNumber: '(11) 66666-6666',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_5',
      cpf: '555.888.222-79',
      fullName: 'André Costa',
      birthDate: '1991-01-25',
      position: 'Atacante',
      phoneNumber: '(11) 55555-5555',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_6',
      cpf: '666.999.333-80',
      fullName: 'Fernando Alves',
      birthDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'),
      position: 'Meio-campo',
      phoneNumber: '(11) 44444-4444',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'player_7',
      cpf: '777.111.444-91',
      fullName: 'Lucas Ferreira',
      birthDate: format(subDays(new Date(), 1), 'yyyy-MM-dd'),
      position: 'Defensor',
      phoneNumber: '(11) 33333-3333',
      password: '123456',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const sampleMatches: Match[] = [
    {
      id: 'match_1',
      date: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
      opponents: 'FC Rivals',
      result: 'win',
      goalsFor: 3,
      goalsAgainst: 1,
      lineup: {
        starters: ['player_1', 'player_2', 'player_3', 'player_4', 'player_5'],
        substitutes: ['player_6', 'player_7'],
        goalScorers: [
          { playerId: 'player_1', goals: 2 },
          { playerId: 'player_5', goals: 1 },
        ],
        yellowCards: ['player_2'],
        redCards: [],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'match_2',
      date: format(subDays(new Date(), 14), 'yyyy-MM-dd'),
      opponents: 'United FC',
      result: 'draw',
      goalsFor: 2,
      goalsAgainst: 2,
      lineup: {
        starters: ['player_2', 'player_3', 'player_4', 'player_6', 'player_7'],
        substitutes: ['player_1', 'player_5'],
        goalScorers: [
          { playerId: 'player_2', goals: 1 },
          { playerId: 'player_6', goals: 1 },
        ],
        yellowCards: ['player_3', 'player_7'],
        redCards: [],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const currentMonth = format(new Date(), 'MM');
  const currentYear = new Date().getFullYear();

  const samplePayments: MonthlyPayment[] = samplePlayers.map(player => ({
    id: `payment_${player.id}_${currentMonth}_${currentYear}`,
    playerId: player.id,
    month: currentMonth,
    year: currentYear,
    amount: 50,
    paid: Math.random() > 0.3,
    paidAt: Math.random() > 0.3 ? new Date().toISOString() : undefined,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  await Promise.all([
    StorageService.setPlayers(samplePlayers),
    StorageService.setMatches(sampleMatches),
    StorageService.setMonthlyPayments(samplePayments),
    StorageService.setFinancialTransactions([]),
  ]);
};
