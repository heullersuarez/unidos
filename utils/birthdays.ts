import { Player, Birthday } from '@/types';
import { format, parseISO, differenceInYears, startOfWeek, endOfWeek } from 'date-fns';

const parseBirthdayDate = (dateString: string): Date => {
  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }

  return parseISO(dateString);
};

export const getBirthdaysThisWeek = (players: Player[]): Birthday[] => {
  const today = new Date();
  
  // Obter o início e fim da semana atual (domingo a sábado)
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  
  return players
    .filter(player => {
      const birthDate = parseBirthdayDate(player.birthDate);
      // Criar a data de aniversário deste ano
      const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      
      // Verificar se o aniversário cai entre o início e fim da semana
      return thisYearBirthday >= weekStart && thisYearBirthday <= weekEnd;
    })
    .map(player => {
      const birthDate = parseBirthdayDate(player.birthDate);
      const age = differenceInYears(today, birthDate);
      
      return {
        playerId: player.id,
        player,
        birthDate: player.birthDate,
        age,
      };
    })
    .sort((a, b) => {
      const dateA = parseBirthdayDate(a.birthDate);
      const dateB = parseBirthdayDate(b.birthDate);
      const thisYearA = new Date(today.getFullYear(), dateA.getMonth(), dateA.getDate());
      const thisYearB = new Date(today.getFullYear(), dateB.getMonth(), dateB.getDate());
      return thisYearA.getTime() - thisYearB.getTime();
    });
};

export const formatBirthdayDate = (dateString: string): string => {
  const date = parseBirthdayDate(dateString);
  return format(date, 'dd/MM');
};
