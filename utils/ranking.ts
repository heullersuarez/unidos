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

    let presencePoints = 0;
    let victoryPoints = 0;
    let drawPoints = 0;
    let goalsPoints = 0;
    let yellowCardsPoints = 0;
    let redCardsPoints = 0;

    matches.forEach(match => {
      const isInLineup = match.lineup.starters.includes(player.id) || 
                        match.lineup.substitutes.includes(player.id);

      if (isInLineup) {
        matchesPlayed++;
        
        // Presença: +3 pontos
        presencePoints += 3;
        points += 3;

        // Resultado da partida
        if (match.result === 'win') {
          wins++;
          // Vitória: +3 pontos
          victoryPoints += 3;
          points += 3;
        } else if (match.result === 'draw') {
          draws++;
          // Empate: +1 ponto
          drawPoints += 1;
          points += 1;
        } else {
          losses++;
          // Derrota: 0 pontos (já não faz nada)
        }

        // Gols marcados: +1 ponto por gol
        const playerGoals = match.lineup.goalScorers.find(gs => gs.playerId === player.id);
        if (playerGoals) {
          goals += playerGoals.goals;
          goalsPoints += playerGoals.goals;
          points += playerGoals.goals;
        }

        // Cartão amarelo: -1 ponto
        if (match.lineup.yellowCards.includes(player.id)) {
          yellowCards++;
          yellowCardsPoints -= 1;
          points -= 1;
        }

        // Cartão vermelho: -2 pontos
        if (match.lineup.redCards.includes(player.id)) {
          redCards++;
          redCardsPoints -= 2;
          points -= 2;
        }
      }
    });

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
      monthlyPayments: 0,
      position: 0,
      pointsBreakdown: {
        presence: presencePoints,
        victories: victoryPoints,
        draws: drawPoints,
        goals: goalsPoints,
        yellowCards: yellowCardsPoints,
        redCards: redCardsPoints,
        monthlyPayment: 0,
      },
    };
  });

  rankingEntries.sort((a, b) => b.points - a.points);

  let currentPosition = 1;
  let previousPoints = rankingEntries[0]?.points;

  rankingEntries.forEach((entry, index) => {
    if (entry.points < previousPoints) {
      currentPosition = index + 1;
      previousPoints = entry.points;
    }
    entry.position = currentPosition;
  });

  return rankingEntries;
};

export const getTopThreePlayers = (ranking: RankingEntry[]): RankingEntry[] => {
  return ranking.slice(0, 3);
};

export const getRemainingPlayers = (ranking: RankingEntry[]): RankingEntry[] => {
  return ranking.slice(3);
};
