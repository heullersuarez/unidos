import { Player, Match, MonthlyPayment, RankingEntry, PlayerTrophy, Trophy } from '@/types';
import { format, getMonth, getYear } from 'date-fns';

export const calculatePlayerRanking = (
  players: Player[],
  matches: Match[],
  monthlyPayments: MonthlyPayment[],
  playerTrophies: PlayerTrophy[] = [],
  trophies: Trophy[] = []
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
    let secondYellowCards = 0;
    let redCards = 0;
    let manOfTheMatchCount = 0;

    let presencePoints = 0;
    let victoryPoints = 0;
    let drawPoints = 0;
    let goalsPoints = 0;
    let yellowCardsPoints = 0;
    let secondYellowCardsPoints = 0;
    let redCardsPoints = 0;
    let manOfTheMatchPoints = 0;
    let trophyPoints = 0;

    matches.forEach(match => {
      // Consider both legacy fields (starters/substitutes) and new team1/team2 fields
      const starters = match.lineup.starters || [];
      const substitutes = match.lineup.substitutes || [];
      const team1Starters = (match.lineup as any).team1Starters || starters;
      const team1Substitutes = (match.lineup as any).team1Substitutes || substitutes;
      const team2Starters = (match.lineup as any).team2Starters || [];
      const team2Substitutes = (match.lineup as any).team2Substitutes || [];

      const isInLineup = team1Starters.includes(player.id)
        || team1Substitutes.includes(player.id)
        || team2Starters.includes(player.id)
        || team2Substitutes.includes(player.id);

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

        // Gols contra: -1 ponto por gol contra
        const playerOwnGoals = (match.lineup.ownGoals || []).find(og => og.playerId === player.id);
        if (playerOwnGoals && playerOwnGoals.goals > 0) {
          points -= playerOwnGoals.goals;
          goalsPoints -= playerOwnGoals.goals; // contabiliza no breakdown de gols como negativo
        }

        // Verificar se foi expulso por 2 amarelos
        const hasSecondYellow = ((match.lineup as any).secondYellowCards || []).includes(player.id);
        
        if (hasSecondYellow) {
          // Expulsão por 2 amarelos: -3 pontos (conta como expulsão, não como amarelo)
          secondYellowCards++;
          secondYellowCardsPoints -= 3;
          points -= 3;
        } else if (match.lineup.yellowCards.includes(player.id)) {
          // Cartão amarelo simples: -1 ponto
          yellowCards++;
          yellowCardsPoints -= 1;
          points -= 1;
        }

        // Cartão vermelho direto: -2 pontos (apenas vermelhos que não são por 2 amarelos)
        if (match.lineup.redCards.includes(player.id) && !hasSecondYellow) {
          redCards++;
          redCardsPoints -= 2;
          points -= 2;
        }

        // Craque do jogo: +5 pontos
        if (match.manOfTheMatchId === player.id) {
          manOfTheMatchCount++;
          manOfTheMatchPoints += 5;
          points += 5;
        }
      }
    });

    // Mensalidades pagas: +5 pontos cada
    const paidMonthlyPayments = monthlyPayments.filter(mp => mp.playerId === player.id && mp.paid);
    const monthlyPaymentPoints = paidMonthlyPayments.length * 5;
    points += monthlyPaymentPoints;

    // Taças: pontos conforme configurado em cada taça, multiplicado pela quantidade
    const playerTrophiesData = playerTrophies.filter(pt => pt.playerId === player.id);
    
    let totalTrophiesCount = 0;
    playerTrophiesData.forEach(playerTrophy => {
      totalTrophiesCount += playerTrophy.quantity;
      const trophy = trophies.find(t => t.id === playerTrophy.trophyId);
      if (trophy && trophy.hasPoints) {
        const trophyPointsTotal = trophy.points * playerTrophy.quantity;
        trophyPoints += trophyPointsTotal;
        points += trophyPointsTotal;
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
      secondYellowCards,
      redCards,
      monthlyPayments: paidMonthlyPayments.length,
      manOfTheMatchCount: manOfTheMatchCount,
      trophiesCount: totalTrophiesCount,
      position: 0,
      pointsBreakdown: {
        presence: presencePoints,
        victories: victoryPoints,
        draws: drawPoints,
        goals: goalsPoints,
        yellowCards: yellowCardsPoints,
        secondYellowCards: secondYellowCardsPoints,
        redCards: redCardsPoints,
        monthlyPayment: monthlyPaymentPoints,
        manOfTheMatch: manOfTheMatchPoints,
        trophies: trophyPoints,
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
