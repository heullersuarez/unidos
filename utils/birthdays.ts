import { Player, Birthday } from '@/types';
import { format, parseISO, differenceInYears, startOfWeek, endOfWeek } from 'date-fns';

export const getBirthdaysThisWeek = (players: Player[]): Birthday[] => {
  const today = new Date();
  
  // Obter o início e fim da semana atual (domingo a sábado)
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  
  return players
    .filter(player => {
      const birthDate = parseISO(player.birthDate);
      // Criar a data de aniversário deste ano
      const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      
      // Verificar se o aniversário cai entre o início e fim da semana
      return thisYearBirthday >= weekStart && thisYearBirthday <= weekEnd;
    })
    .map(player => {
      const birthDate = parseISO(player.birthDate);
      const age = differenceInYears(today, birthDate);
      
      return {
        playerId: player.id,
        player,
        birthDate: player.birthDate,
        age,
      };
    })
    .sort((a, b) => {
      const dateA = parseISO(a.birthDate);
      const dateB = parseISO(b.birthDate);
      const thisYearA = new Date(today.getFullYear(), dateA.getMonth(), dateA.getDate());
      const thisYearB = new Date(today.getFullYear(), dateB.getMonth(), dateB.getDate());
      return thisYearA.getTime() - thisYearB.getTime();
    });
};

export const formatBirthdayDate = (dateString: string): string => {
  const date = parseISO(dateString);
  return format(date, 'dd/MM');
};
