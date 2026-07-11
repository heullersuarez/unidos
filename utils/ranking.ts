import { Player, Match, MonthlyPayment, RankingEntry, PlayerTrophy, Trophy } from '@/types';
import { getYear, parseISO } from 'date-fns';
import { Suspension } from '@/types';
import { parseIsoDateOnlyAsLocalDate } from '@/utils/mask';

export interface RankingPointsConfig {
  presence: number;
  victory: number;
  draw: number;
  goal: number;
  manOfTheMatch: number;
  monthlyPayment: number;
  quiz: number;
  yellowCard: number;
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
  options: { startDate?: string; endDate?: string; resetYearly?: boolean } = {},
): Promise<RankingEntry[]> => {
  const currentYear = getYear(new Date());
  const { startDate, endDate, resetYearly = true } = options;
  const hasCustomRange = Boolean(startDate || endDate);
  const parseDateOnly = (value: string) => parseIsoDateOnlyAsLocalDate(value) || parseISO(value);
  const start = startDate ? parseDateOnly(startDate) : null;
  const end = endDate ? parseDateOnly(endDate) : null;

  const inRange = (dateValue: string) => {
    const d = parseDateOnly(dateValue);
    if (Number.isNaN(d.getTime())) return false;
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  };

  const shouldIncludeYearlyDefault = resetYearly && !hasCustomRange;
  const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
  const activePlayers = players.filter(player => !suspendedPlayerIds.has(player.id));

  const filteredMatches = matches.filter((m) => {
    if (hasCustomRange) return inRange(m.date);
    if (shouldIncludeYearlyDefault) return getYear(parseISO(m.date)) === currentYear;
    return true;
  });

  const filteredPayments = monthlyPayments.filter((mp) => {
    if (!mp.paid) return false;
    if (hasCustomRange) {
      const fallbackMonth = String(mp.month).padStart(2, '0');
      const paymentDate = mp.paidAt ? String(mp.paidAt) : `${mp.year}-${fallbackMonth}-01`;
      return inRange(paymentDate);
    }
    if (shouldIncludeYearlyDefault) return mp.year === currentYear;
    return true;
  });

  const filteredPlayerTrophies = playerTrophies.filter((pt) => {
    if (hasCustomRange) return inRange(pt.createdAt);
    if (shouldIncludeYearlyDefault) return getYear(parseISO(pt.createdAt)) === currentYear;
    return true;
  });

  // Valores padrão (usados para partidas anteriores à effectiveDate)
  const defaultPoints = DEFAULT_RANKING_POINTS;

  const rankingEntries: RankingEntry[] = activePlayers.map(player => {
    let points = 0;
    let matchesPlayed = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goals = 0;
    let ownGoals = 0;
    let yellowCards = 0;
    let redCards = 0;
    let manOfTheMatchCount = 0;

    let presencePoints = 0;
    let victoryPoints = 0;
    let drawPoints = 0;
    let goalsPoints = 0;
    let ownGoalsPoints = 0;
    let yellowCardsPoints = 0;
    let redCardsPoints = 0;
    let manOfTheMatchPoints = 0;
    let quizPoints = 0;
    let trophyPoints = 0;

    filteredMatches.forEach(match => {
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
        // Mantem historico do ranking apos troca de categoria do jogador.
        // A pontuacao da partida permanece valida para quem efetivamente participou.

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
          ownGoals += playerOwnGoals.goals;
          ownGoalsPoints += playerOwnGoals.goals * rankingPoints.ownGoal;
          points += playerOwnGoals.goals * rankingPoints.ownGoal;
        }

        if (match.lineup.yellowCards.includes(player.id)) {
          // Cartão amarelo: pontos configuráveis
          yellowCards++;
          yellowCardsPoints += rankingPoints.yellowCard;
          points += rankingPoints.yellowCard;
        }

        // Cartão vermelho: pontos configuráveis
        if (match.lineup.redCards.includes(player.id)) {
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

    const paidMonthlyPayments = filteredPayments.filter(mp => mp.playerId === player.id);
    const monthlyPaymentPoints = paidMonthlyPayments.length * rankingPointsConfig.monthlyPayment;
    points += monthlyPaymentPoints;

    const correctQuizAnswers = quizCorrectAnswersByPlayer[player.id] ?? 0;
    quizPoints = correctQuizAnswers * rankingPointsConfig.quiz;
    points += quizPoints;

    const playerTrophiesData = filteredPlayerTrophies.filter(pt => pt.playerId === player.id);
    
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
      ownGoals,
      yellowCards,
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
        ownGoals: ownGoalsPoints,
        yellowCards: yellowCardsPoints,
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
