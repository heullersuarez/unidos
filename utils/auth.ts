import { Player, AuthUser } from '@/types';
import { StorageService } from './storage';

export const AuthService = {
  async login(cpf: string, password: string): Promise<AuthUser | null> {
    try {
      const players = await StorageService.getPlayers();
      const player = players.find(p => p.cpf === cpf && p.password === password);
      
      if (player) {
        const authUser: AuthUser = {
          id: player.id,
          cpf: player.cpf,
          fullName: player.fullName,
          isAdmin: player.isAdmin,
          token: `token_${player.id}_${Date.now()}`,
        };
        
        await StorageService.setUser(authUser);
        return authUser;
      }
      
      return null;
    } catch (error) {
      console.error('Login error:', error);
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await StorageService.setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      return await StorageService.getUser();
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },

  async changePassword(playerId: string, newPassword: string): Promise<boolean> {
    try {
      const players = await StorageService.getPlayers();
      const playerIndex = players.findIndex(p => p.id === playerId);
      
      if (playerIndex !== -1) {
        players[playerIndex].password = newPassword;
        players[playerIndex].updatedAt = new Date().toISOString();
        await StorageService.setPlayers(players);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Change password error:', error);
      return false;
    }
  },

  validateCPF(cpf: string): boolean {
    cpf = cpf.replace(/[^\d]/g, '');
    
    if (cpf.length !== 11) return false;
    
    if (/^(\d)\1{10}$/.test(cpf)) return false;
    
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cpf[i]) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf[9])) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cpf[i]) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf[10])) return false;
    
    return true;
  },

  formatCPF(cpf: string): string {
    const digits = cpf.replace(/[^\d]/g, '').slice(0, 11);
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 6);
    const p3 = digits.slice(6, 9);
    const p4 = digits.slice(9, 11);
    let out = p1;
    if (p2) out += `.${p2}`;
    if (p3) out += `.${p3}`;
    if (p4) out += `-${p4}`;
    return out;
  },
};
