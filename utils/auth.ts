import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser } from '@/types';
import { ApiClient, ApiError } from './api';

const USER_KEY = '@unidos_app:user';

export const AuthService = {
  async login(
    cpf: string,
    password: string,
  ): Promise<{ user?: AuthUser & { mustChangePassword: boolean }; error?: string }> {
    try {
      const data = await ApiClient.post<{
        token: string;
        player: {
          id: string;
          fullName: string;
          nickname?: string;
          isAdmin: boolean;
          mustChangePassword: boolean;
        };
      }>('/auth/login', { cpf, password });

      ApiClient.setToken(data.token);

      const authUser = {
        id: data.player.id,
        cpf,
        fullName: data.player.fullName,
        isAdmin: data.player.isAdmin,
        token: data.token,
        mustChangePassword: data.player.mustChangePassword,
      };

      await AsyncStorage.setItem(USER_KEY, JSON.stringify(authUser));
      return { user: authUser };
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 400)) {
        return { error: error.message };
      }
      throw error;
    }
  },

  async logout(): Promise<void> {
    try {
      await ApiClient.post('/auth/logout', {});
    } catch {}
    ApiClient.setToken(null);
    await AsyncStorage.removeItem(USER_KEY);
  },

  async getCurrentUser(): Promise<(AuthUser & { mustChangePassword?: boolean }) | null> {
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      if (!data) return null;
      const user = JSON.parse(data);
      ApiClient.setToken(user.token);
      return user;
    } catch {
      return null;
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await ApiClient.post('/auth/change-password', { currentPassword, newPassword });
  },

  async changePlayerPasswordAsAdmin(playerId: string, newPassword: string): Promise<void> {
    await ApiClient.post('/auth/admin/change-password', { playerId, newPassword });
  },

  async recoverPasswordVerifyIdentity(cpf: string, phoneNumber: string): Promise<void> {
    await ApiClient.post('/auth/recover-password/verify-identity', { cpf, phoneNumber });
  },

  async recoverPasswordVerifyCode(cpf: string, code: string): Promise<string> {
    const data = await ApiClient.post<{ resetToken: string }>(
      '/auth/recover-password/verify-code',
      { cpf, code },
    );
    return data.resetToken;
  },

  async recoverPasswordReset(resetToken: string, newPassword: string): Promise<void> {
    await ApiClient.post('/auth/recover-password/reset', { resetToken, newPassword });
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
