import { Player, Birthday } from '@/types';
import { format, parseISO, differenceInYears, startOfWeek, endOfWeek } from 'date-fns';

const parseBirthdayDate = (dateInput: unknown): Date | null => {
  if (typeof dateInput !== 'string') return null;
  const dateString = dateInput.trim();
  if (!dateString) return null;

  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }

  const parsed = parseISO(dateString);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const getBirthdaysThisWeek = (players: Player[]): Birthday[] => {
  const today = new Date();
  
  // Obter o início e fim da semana atual (domingo a sábado)
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  
  return players
    .filter(player => {
      const birthDate = parseBirthdayDate(player.birthDate);
      if (!birthDate) return false;
      // Criar a data de aniversário deste ano
      const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      
      // Verificar se o aniversário cai entre o início e fim da semana
      return thisYearBirthday >= weekStart && thisYearBirthday <= weekEnd;
    })
    .map(player => {
      const birthDate = parseBirthdayDate(player.birthDate);
      if (!birthDate) return null;
      const age = differenceInYears(today, birthDate);
      
      return {
        playerId: player.id,
        player,
        birthDate: player.birthDate,
        age,
      };
    })
    .filter((birthday): birthday is Birthday => birthday !== null)
    .sort((a, b) => {
      const dateA = parseBirthdayDate(a.birthDate);
      const dateB = parseBirthdayDate(b.birthDate);
      if (!dateA || !dateB) return 0;
      const thisYearA = new Date(today.getFullYear(), dateA.getMonth(), dateA.getDate());
      const thisYearB = new Date(today.getFullYear(), dateB.getMonth(), dateB.getDate());
      return thisYearA.getTime() - thisYearB.getTime();
    });
};

export const formatBirthdayDate = (dateString: string): string => {
  const date = parseBirthdayDate(dateString);
  if (!date) return '--/--';
  return format(date, 'dd/MM');
};
