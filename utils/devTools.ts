import { StorageService } from './storage';
import { forceReinitializeData } from './initializeData';

export const DevTools = {
  /**
   * Limpa todos os dados do storage
   */
  async clearAllData(): Promise<void> {
    try {
      await StorageService.clearAll();
    } catch (error) {
      console.error('Error clearing data:', error);
      throw error;
    }
  },

  /**
   * Força a reinicialização dos dados de exemplo
   */
  async forceReinitializeData(): Promise<void> {
    try {
      await forceReinitializeData();
    } catch (error) {
      console.error('Error reinitializing data:', error);
      throw error;
    }
  },

  /**
   * Mostra o status atual do storage
   */
  async showStorageStatus(): Promise<void> {
    try {
      const [user, players, matches, transactions, payments] = await Promise.all([
        StorageService.getUser(),
        StorageService.getPlayers(),
        StorageService.getMatches(),
        StorageService.getFinancialTransactions(),
        StorageService.getMonthlyPayments(),
      ]);

      console.log('Storage Status:', {
        user: user ? user.fullName : 'None',
        players: players.length,
        matches: matches.length,
        transactions: transactions.length,
        payments: payments.length,
        playersList: players.map(p => ({ name: p.fullName, cpf: p.cpf, position: p.position }))
      });
    } catch (error) {
      console.error('Error showing storage status:', error);
    }
  },

  /**
   * Limpa e reinicializa todos os dados
   */
  async resetAllData(): Promise<void> {
    try {
      await this.clearAllData();
      await this.forceReinitializeData();
    } catch (error) {
      console.error('Error in complete reset:', error);
      throw error;
    }
  },

  /**
   * Testa o login com dados específicos
   */
  async testLogin(): Promise<void> {
    try {
      const { AuthService } = await import('./auth');
      
      const testCpf = '11120699681';
      const testPassword = '123456';
      
      const isValidCpf = AuthService.validateCPF(testCpf);
      
      if (isValidCpf) {
        const user = await AuthService.login(testCpf, testPassword);
        console.log('Login test result:', user ? 'SUCCESS' : 'FAILED');
        if (user) {
          console.log('User found:', user.fullName);
        }
      } else {
        console.log('Invalid CPF, not testing login');
      }
    } catch (error) {
      console.error('Error in login test:', error);
    }
  },
};
