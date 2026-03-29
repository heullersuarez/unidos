import { StorageService } from './storage';
import { forceReinitializeData } from './initializeData';
import { migratePlayerData } from './migratePlayerData';

export const DevTools = {
  /**
   * Limpa todos os dados do storage
   */
  async clearAllData(): Promise<void> {
    try {
      await StorageService.clearAll();
    } catch (error) {
      throw error;
    }
  },

  /**
   * Força a reinicialização para os dados mínimos (apenas admin padrão)
   */
  async forceReinitializeData(): Promise<void> {
    try {
      await forceReinitializeData();
    } catch (error) {
      throw error;
    }
  },

  /**
   * Migra todos os jogadores existentes adicionando categoria e número de camisa
   */
  async migratePlayerData(): Promise<void> {
    try {
      await migratePlayerData();
    } catch (error) {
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
    } catch (error) {
      // Silent error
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
      const testPassword = '12345678';
      
      const isValidCpf = AuthService.validateCPF(testCpf);
      
      if (isValidCpf) {
        await AuthService.login(testCpf, testPassword);
      }
    } catch (error) {
      // Silent error
    }
  },
};
