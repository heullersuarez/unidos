import { Player } from '@/types';

/**
 * Returns the name that should be shown for a player: nickname if available, otherwise fullName.
 */
export function displayName(player: Player | null | undefined): string {
  if (!player) return '';
  return player.nickname && player.nickname.trim().length > 0 ? player.nickname : player.fullName;
}
