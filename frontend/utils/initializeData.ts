import { Player } from '@/types';
import { StorageService } from './storage';

const DEFAULT_ADMIN_CPF = '11120699681';
const DEFAULT_ADMIN_PASSWORD = '12345678';

const createDefaultAdmin = async (): Promise<void> => {
  const now = new Date().toISOString();
  const adminUser: Player = {
    id: 'player_admin_default',
    cpf: DEFAULT_ADMIN_CPF,
    fullName: 'Administrador Unidos FC',
    birthDate: '1990-01-01',
    admissionDate: now.slice(0, 10),
    category: 'veteranos',
    jerseyNumber: 10,
    position: 'Administrador',
    password: DEFAULT_ADMIN_PASSWORD,
    mustChangePassword: false,
    isAdmin: true,
    createdAt: now,
    updatedAt: now,
  };

  await StorageService.setPlayers([adminUser]);
};

export const initializeAppData = async (): Promise<void> => {
  try {
    // Verifica e migra se necessário (limpa usuário logado em nova instalação)
    await StorageService.checkAndMigrateIfNeeded();

    const players = await StorageService.getPlayers();
    if (players.length === 0) {
      await createDefaultAdmin();
    }
  } catch (error) {
    console.error('Error initializing app data:', error);
  }
};

export const forceReinitializeData = async (): Promise<void> => {
  try {
    await StorageService.clearAll();
    await StorageService.checkAndMigrateIfNeeded();
    await createDefaultAdmin();
  } catch (error) {
    console.error('Error reinitializing data:', error);
  }
};
