import { Player, Match, MonthlyPayment, RankingEntry, PlayerTrophy, Trophy } from '@/types';
import { getYear, parseISO } from 'date-fns';
import { Suspension } from '@/types';

export interface RankingPointsConfig {
  presence: number;
  victory: number;
  draw: number;
  goal: number;
  manOfTheMatch: number;
  monthlyPayment: number;
  quiz: number;
  yellowCard: number;
  secondYellowCard: number;
  redCard: number;
  ownGoal: number;
  effectiveDate?: string;
}

const DEFAULT_RANKING_POINTS: RankingPointsConfig = {
  presence: 3,
  victory: 3,
  draw: 1,
  goal: 1,
  manOfTheMatch: 5,
  monthlyPayment: 5,
  quiz: 0,
  yellowCard: -1,
  secondYellowCard: -3,
  redCard: -2,
  ownGoal: -1,
};

export const calculatePlayerRanking = async (
  players: Player[],
  matches: Match[],
  monthlyPayments: MonthlyPayment[],
  playerTrophies: PlayerTrophy[] = [],
  trophies: Trophy[] = [],
  rankingPointsConfig: RankingPointsConfig = DEFAULT_RANKING_POINTS,
  quizCorrectAnswersByPlayer: Record<string, number> = {},
  suspensions: Suspension[] = [],
): Promise<RankingEntry[]> => {
  const currentYear = getYear(new Date());
  const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
  const activePlayers = players.filter(player => !suspendedPlayerIds.has(player.id));

  // Ranking é zerado a cada virada de ano — apenas dados do ano corrente pontuam
  const yearMatches = matches.filter(m => getYear(parseISO(m.date)) === currentYear);
  const yearPayments = monthlyPayments.filter(mp => mp.year === currentYear);
  const yearPlayerTrophies = playerTrophies.filter(pt => getYear(parseISO(pt.createdAt)) === currentYear);

  // Valores padrão (usados para partidas anteriores à effectiveDate)
  const defaultPoints = DEFAULT_RANKING_POINTS;

  const rankingEntries: RankingEntry[] = activePlayers.map(player => {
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
    let quizPoints = 0;
    let trophyPoints = 0;

    yearMatches.forEach(match => {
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
        // Jogadores de outra categoria que jogaram como convidados não pontuam nessa partida
        if (match.category && player.category !== match.category) {
          return;
        }

        // Determinar qual configuração de pontos usar
        // Se há effectiveDate e a partida é anterior, usar valores padrão
        // Caso contrário, usar valores configurados
        const matchDate = new Date(match.date);
        const effectiveDate = rankingPointsConfig.effectiveDate ? new Date(rankingPointsConfig.effectiveDate) : null;
        const useNewPoints = !effectiveDate || matchDate >= effectiveDate;
        
        const rankingPoints = useNewPoints ? rankingPointsConfig : defaultPoints;

        matchesPlayed++;
        
        // Presença: pontos configuráveis
        presencePoints += rankingPoints.presence;
        points += rankingPoints.presence;

        // Resultado da partida
        if (match.result === 'win') {
          wins++;
          // Vitória: pontos configuráveis
          victoryPoints += rankingPoints.victory;
          points += rankingPoints.victory;
        } else if (match.result === 'draw') {
          draws++;
          // Empate: pontos configuráveis
          drawPoints += rankingPoints.draw;
          points += rankingPoints.draw;
        } else {
          losses++;
          // Derrota: 0 pontos (já não faz nada)
        }

        // Gols marcados: pontos configuráveis por gol
        const playerGoals = match.lineup.goalScorers.find(gs => gs.playerId === player.id);
        if (playerGoals) {
          goals += playerGoals.goals;
          goalsPoints += playerGoals.goals * rankingPoints.goal;
          points += playerGoals.goals * rankingPoints.goal;
        }

        // Gols contra: pontos configuráveis por gol contra
        const playerOwnGoals = (match.lineup.ownGoals || []).find(og => og.playerId === player.id);
        if (playerOwnGoals && playerOwnGoals.goals > 0) {
          points += playerOwnGoals.goals * rankingPoints.ownGoal;
          goalsPoints += playerOwnGoals.goals * rankingPoints.ownGoal;
        }

        // Verificar se foi expulso por 2 amarelos
        const hasSecondYellow = ((match.lineup as any).secondYellowCards || []).includes(player.id);
        
        if (hasSecondYellow) {
          // Expulsão por 2 amarelos: pontos configuráveis
          secondYellowCards++;
          secondYellowCardsPoints += rankingPoints.secondYellowCard;
          points += rankingPoints.secondYellowCard;
        } else if (match.lineup.yellowCards.includes(player.id)) {
          // Cartão amarelo simples: pontos configuráveis
          yellowCards++;
          yellowCardsPoints += rankingPoints.yellowCard;
          points += rankingPoints.yellowCard;
        }

        // Cartão vermelho direto: pontos configuráveis (apenas vermelhos que não são por 2 amarelos)
        if (match.lineup.redCards.includes(player.id) && !hasSecondYellow) {
          redCards++;
          redCardsPoints += rankingPoints.redCard;
          points += rankingPoints.redCard;
        }

        // Craque do jogo: pontos configuráveis
        if (match.manOfTheMatchId === player.id) {
          manOfTheMatchCount++;
          manOfTheMatchPoints += rankingPoints.manOfTheMatch;
          points += rankingPoints.manOfTheMatch;
        }
      }
    });

    // Mensalidades pagas: apenas do ano corrente
    const paidMonthlyPayments = yearPayments.filter(mp => mp.playerId === player.id && mp.paid);
    const monthlyPaymentPoints = paidMonthlyPayments.length * rankingPointsConfig.monthlyPayment;
    points += monthlyPaymentPoints;

    const correctQuizAnswers = quizCorrectAnswersByPlayer[player.id] ?? 0;
    quizPoints = correctQuizAnswers * rankingPointsConfig.quiz;
    points += quizPoints;

    // Taças: apenas as atribuídas no ano corrente
    const playerTrophiesData = yearPlayerTrophies.filter(pt => pt.playerId === player.id);
    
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
        quiz: quizPoints,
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
