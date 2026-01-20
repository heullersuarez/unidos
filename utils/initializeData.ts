import { Player, Match, MonthlyPayment, FinancialTransaction } from '@/types';
import { StorageService } from './storage';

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

const createSampleData = async (): Promise<void> => {
  const samplePlayers: Player[] = [
    {
      id: 'player_2',
      cpf: '22255588846',
      fullName: 'Nival Martins',
      birthDate: '1988-03-22',
      category: 'veteranos',
      jerseyNumber: 4,
      position: 'Zagueiro',
      phoneNumber: '(11) 88888-8888',
      password: '123456',
      mustChangePassword: true,
      isAdmin: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const sampleMatches: Match[] = [];

  const currentYear = new Date().getFullYear();

  const allMonthsPayments: MonthlyPayment[] = [];
  
  for (let month = 1; month <= 12; month++) {
    const monthStr = String(month).padStart(2, '0');
    
    allMonthsPayments.push({
      id: `payment_player_2_${monthStr}_${currentYear}`,
      playerId: 'player_2',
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
};
