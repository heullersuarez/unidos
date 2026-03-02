import { StorageService } from './storage';

export const initializeAppData = async (): Promise<void> => {
  try {
    // Verifica e migra se necessário (limpa usuário logado em nova instalação)
    await StorageService.checkAndMigrateIfNeeded();
  } catch (error) {
    console.error('Error initializing app data:', error);
  }
};

export const forceReinitializeData = async (): Promise<void> => {
  try {
    // Função mantida por compatibilidade, mas sem ação
    console.log('Force reinitialize is deprecated');
  } catch (error) {
    console.error('Error reinitializing data:', error);
  }
};
