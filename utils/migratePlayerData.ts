import { Player } from '@/types';
import { StorageService } from './storage';

/**
 * Migra todos os jogadores existentes adicionando categoria e número de camisa
 * de forma aleatória caso esses campos não existam
 */
export const migratePlayerData = async (): Promise<void> => {
  try {
    const players = await StorageService.getPlayers();
    
    // Números de camisa já utilizados para evitar duplicatas
    const usedJerseyNumbers = new Set<number>();
    
    const migratedPlayers = players.map((player: any) => {
      // Se o jogador já tem categoria e jerseyNumber, não precisa migrar
      if (player.category && player.jerseyNumber !== undefined) {
        usedJerseyNumbers.add(player.jerseyNumber);
        return player as Player;
      }
      
      // Atribui categoria aleatória se não existir
      const category = player.category || (Math.random() > 0.5 ? 'novos' : 'veteranos') as 'novos' | 'veteranos';
      
      // Atribui número de camisa aleatório único se não existir
      let jerseyNumber = player.jerseyNumber;
      if (jerseyNumber === undefined) {
        // Tenta encontrar um número disponível
        do {
          jerseyNumber = Math.floor(Math.random() * 99) + 1; // 1 a 99
        } while (usedJerseyNumbers.has(jerseyNumber));
        
        usedJerseyNumbers.add(jerseyNumber);
      }
      
      return {
        ...player,
        category,
        jerseyNumber,
      } as Player;
    });
    
    // Salva os jogadores migrados
    await StorageService.setPlayers(migratedPlayers);
    
    console.log(`✅ Migração concluída: ${migratedPlayers.length} jogadores atualizados`);
  } catch (error) {
    console.error('❌ Erro ao migrar dados dos jogadores:', error);
    throw error;
  }
};
