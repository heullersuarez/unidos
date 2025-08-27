import { Player, Birthday } from '@/types';
import { format, isThisWeek, parseISO, differenceInYears } from 'date-fns';

export const getBirthdaysThisWeek = (players: Player[]): Birthday[] => {
  const today = new Date();
  
  return players
    .filter(player => {
      const birthDate = parseISO(player.birthDate);
      const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      return isThisWeek(thisYearBirthday, { weekStartsOn: 0 });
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
