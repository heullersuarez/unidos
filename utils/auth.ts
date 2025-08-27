import { Player, AuthUser } from '@/types';
import { StorageService } from './storage';

export const AuthService = {
  async login(cpf: string, password: string): Promise<AuthUser | null> {
    console.log('🔐 Tentativa de login iniciada');
    console.log('📝 CPF recebido:', cpf);
    console.log('🔑 Senha recebida:', password ? '***' : 'vazia');
    
    try {
      console.log('📂 Buscando jogadores no storage...');
      const players = await StorageService.getPlayers();
      console.log('👥 Jogadores encontrados:', players.length);
      console.log('📋 Lista de jogadores:', players.map(p => ({ id: p.id, cpf: p.cpf, name: p.fullName })));
      
      const player = players.find(p => p.cpf === cpf && p.password === password);
      console.log('🔍 Jogador encontrado:', player ? 'SIM' : 'NÃO');
      
      if (player) {
        console.log('✅ Login bem-sucedido para:', player.fullName);
        const authUser: AuthUser = {
          id: player.id,
          cpf: player.cpf,
          fullName: player.fullName,
          isAdmin: player.isAdmin,
          token: `token_${player.id}_${Date.now()}`,
        };
        
        console.log('💾 Salvando usuário autenticado...');
        await StorageService.setUser(authUser);
        console.log('✅ Usuário salvo com sucesso');
        return authUser;
      }
      
      console.log('❌ Login falhou - CPF ou senha incorretos');
      return null;
    } catch (error) {
      console.error('💥 Erro durante login:', error);
      return null;
    }
  },

  async logout(): Promise<void> {
    console.log('🚪 Iniciando logout...');
    try {
      await StorageService.setUser(null);
      console.log('✅ Logout realizado com sucesso');
    } catch (error) {
      console.error('💥 Erro durante logout:', error);
    }
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    console.log('👤 Buscando usuário atual...');
    try {
      const user = await StorageService.getUser();
      console.log('👤 Usuário atual:', user ? user.fullName : 'Nenhum usuário logado');
      return user;
    } catch (error) {
      console.error('💥 Erro ao buscar usuário atual:', error);
      return null;
    }
  },

  async changePassword(playerId: string, newPassword: string): Promise<boolean> {
    console.log('🔐 Alterando senha para jogador:', playerId);
    try {
      const players = await StorageService.getPlayers();
      const playerIndex = players.findIndex(p => p.id === playerId);
      
      if (playerIndex !== -1) {
        console.log('✅ Jogador encontrado, alterando senha...');
        players[playerIndex].password = newPassword;
        players[playerIndex].updatedAt = new Date().toISOString();
        await StorageService.setPlayers(players);
        console.log('✅ Senha alterada com sucesso');
        return true;
      }
      
      console.log('❌ Jogador não encontrado');
      return false;
    } catch (error) {
      console.error('💥 Erro ao alterar senha:', error);
      return false;
    }
  },

  validateCPF(cpf: string): boolean {
    console.log('🔍 Validando CPF:', cpf);
    cpf = cpf.replace(/[^\d]/g, '');
    
    if (cpf.length !== 11) {
      console.log('❌ CPF inválido: tamanho incorreto');
      return false;
    }
    
    if (/^(\d)\1{10}$/.test(cpf)) {
      console.log('❌ CPF inválido: todos os dígitos iguais');
      return false;
    }
    
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cpf[i]) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf[9])) {
      console.log('❌ CPF inválido: primeiro dígito verificador incorreto');
      return false;
    }
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cpf[i]) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf[10])) {
      console.log('❌ CPF inválido: segundo dígito verificador incorreto');
      return false;
    }
    
    console.log('✅ CPF válido');
    return true;
  },

  formatCPF(cpf: string): string {
    console.log('📝 Formatando CPF:', cpf);
    cpf = cpf.replace(/[^\d]/g, '');
    const formatted = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    console.log('✅ CPF formatado:', formatted);
    return formatted;
  },
};
