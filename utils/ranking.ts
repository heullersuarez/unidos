import { Player, Match, MonthlyPayment, RankingEntry } from '@/types';
import { format, getMonth, getYear } from 'date-fns';

export const calculatePlayerRanking = (
  players: Player[],
  matches: Match[],
  monthlyPayments: MonthlyPayment[]
): RankingEntry[] => {
  const currentMonth = format(new Date(), 'MM');
  const currentYear = getYear(new Date());

  const rankingEntries: RankingEntry[] = players.map(player => {
    let points = 0;
    let matchesPlayed = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goals = 0;
    let yellowCards = 0;
    let redCards = 0;

    matches.forEach(match => {
      const isInLineup = match.lineup.starters.includes(player.id) || 
                        match.lineup.substitutes.includes(player.id);

      if (isInLineup) {
        matchesPlayed++;
        points += 3;

        if (match.result === 'win') {
          wins++;
          points += 3;
        } else if (match.result === 'draw') {
          draws++;
          points += 1;
        } else {
          losses++;
        }

        const playerGoals = match.lineup.goalScorers.find(gs => gs.playerId === player.id);
        if (playerGoals) {
          goals += playerGoals.goals;
          points += playerGoals.goals;
        }

        if (match.lineup.yellowCards.includes(player.id)) {
          yellowCards++;
          points -= 1;
        }

        if (match.lineup.redCards.includes(player.id)) {
          redCards++;
          points -= 2;
        }
      }
    });

    const currentMonthPayment = monthlyPayments.find(
      payment => payment.playerId === player.id && 
                 payment.month === currentMonth && 
                 payment.year === currentYear
    );

    const monthlyPaymentsCount = currentMonthPayment?.paid ? 1 : 0;
    if (currentMonthPayment?.paid) {
      points += 5;
    }

    return {
      playerId: player.id,
      player,
      points,
      matches: matchesPlayed,
      wins,
      draws,
      losses,
      goals,
      yellowCards,
      redCards,
      monthlyPayments: monthlyPaymentsCount,
      position: 0,
    };
  });

  rankingEntries.sort((a, b) => b.points - a.points);

  rankingEntries.forEach((entry, index) => {
    entry.position = index + 1;
  });

  return rankingEntries;
};

export const getTopThreePlayers = (ranking: RankingEntry[]): RankingEntry[] => {
  return ranking.slice(0, 3);
};

export const getRemainingPlayers = (ranking: RankingEntry[]): RankingEntry[] => {
  return ranking.slice(3);
};
