import { StorageService } from './storage';
import { forceReinitializeData } from './initializeData';

export const DevTools = {
  /**
   * Limpa todos os dados do storage
   */
  async clearAllData(): Promise<void> {
    try {
      console.log('🧹 Limpando todos os dados do storage...');
      await StorageService.clearAll();
      console.log('✅ Todos os dados foram limpos');
    } catch (error) {
      console.error('💥 Erro ao limpar dados:', error);
      throw error;
    }
  },

  /**
   * Força a reinicialização dos dados de exemplo
   */
  async forceReinitializeData(): Promise<void> {
    try {
      console.log('🔄 Forçando reinicialização dos dados...');
      await forceReinitializeData();
      console.log('✅ Dados reinicializados com sucesso');
    } catch (error) {
      console.error('💥 Erro ao reinicializar dados:', error);
      throw error;
    }
  },

  /**
   * Mostra o status atual do storage
   */
  async showStorageStatus(): Promise<void> {
    try {
      console.log('📊 Status do Storage:');
      
      const [user, players, matches, transactions, payments] = await Promise.all([
        StorageService.getUser(),
        StorageService.getPlayers(),
        StorageService.getMatches(),
        StorageService.getFinancialTransactions(),
        StorageService.getMonthlyPayments(),
      ]);

      console.log('👤 Usuário logado:', user ? user.fullName : 'Nenhum');
      console.log('👥 Jogadores:', players.length);
      console.log('⚽ Partidas:', matches.length);
      console.log('💰 Transações:', transactions.length);
      console.log('💳 Pagamentos:', payments.length);
      
      if (players.length > 0) {
        console.log('📋 Lista de jogadores:');
        players.forEach((player, index) => {
          console.log(`  ${index + 1}. ${player.fullName} (${player.cpf}) - ${player.position}`);
        });
      }
    } catch (error) {
      console.error('💥 Erro ao mostrar status:', error);
    }
  },

  /**
   * Limpa e reinicializa todos os dados
   */
  async resetAllData(): Promise<void> {
    try {
      console.log('🔄 Reset completo dos dados...');
      await this.clearAllData();
      await this.forceReinitializeData();
      console.log('✅ Reset completo concluído');
    } catch (error) {
      console.error('💥 Erro no reset completo:', error);
      throw error;
    }
  },

  /**
   * Testa o login com dados específicos
   */
  async testLogin(): Promise<void> {
    try {
      console.log('🧪 Testando login...');
      const { AuthService } = await import('./auth');
      
      // Testar com o CPF que você alterou
      const testCpf = '11120699681';
      const testPassword = '123456';
      
      console.log('📝 Testando CPF:', testCpf);
      console.log('🔑 Testando senha:', testPassword);
      
      const isValidCpf = AuthService.validateCPF(testCpf);
      console.log('✅ CPF válido:', isValidCpf);
      
      if (isValidCpf) {
        const user = await AuthService.login(testCpf, testPassword);
        console.log('👤 Resultado do login:', user ? 'SUCESSO' : 'FALHA');
        if (user) {
          console.log('👤 Usuário encontrado:', user.fullName);
        }
      } else {
        console.log('❌ CPF inválido, não testando login');
      }
    } catch (error) {
      console.error('💥 Erro no teste de login:', error);
    }
  },
};
