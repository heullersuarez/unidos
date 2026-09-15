export interface Player {
  id: string;
  cpf: string;
  fullName: string;
  /** opcional apelido/fan name */
  nickname?: string;
  birthDate: string;
  admissionDate: string;
  category: 'novos' | 'veteranos';
  jerseyNumber: number;
  position?: string;
  phoneNumber?: string;
  favoriteTeamName?: string;
  favoriteTeamBadgeUrl?: string;
  favoriteTeamLeague?: 'serie_a' | 'serie_b';
  profilePhoto?: string;
  password: string;
  mustChangePassword?: boolean;
  isAdmin: boolean;
  adminType?: 'principal' | 'auxiliar';
  createdAt: string;
  updatedAt: string;
}

export type CreatePlayerInput = Omit<Player, 'id' | 'createdAt' | 'updatedAt'>;

export interface Match {
  id: string;
  date: string;
  opponents: string;
  isFriendly?: boolean;
  opponentName?: string;
  result: 'win' | 'draw' | 'loss';
  goalsFor: number;
  goalsAgainst: number;
  /**
   * Categoria da súmula: define quais jogadores podem ser relacionados
   * Required for new matches; may be undefined in legacy data
   */
  category?: 'novos' | 'veteranos';
  /**
   * Optional team colors used when rendering lists or summaries
   * Example: hex strings like '#ff0000'
   */
  team1Color?: string;
  team2Color?: string;
  lineup: MatchLineup;
  observations?: string;
  /**
   * Craque do jogo (MVP) - id do jogador destacado na súmula
   */
  manOfTheMatchId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchLineup {
  starters: string[];
  substitutes: string[];
  goalScorers: PlayerGoal[];
  yellowCards: string[];
  redCards: string[];
  blueCards: string[];
  ownGoals?: PlayerGoal[];
  team1Starters?: string[];
  team1Substitutes?: string[];
  team2Starters?: string[];
  team2Substitutes?: string[];
}

export interface PlayerGoal {
  playerId: string;
  goals: number;
}

export interface FinancialTransaction {
  id: string;
  type: 'income' | 'expense';
  category: 'monthly_fee' | 'sponsorship' | 'raffle' | 'simple' | 'materials' | 'referee' | 'other';
  amount: number;
  description: string;
  playerId?: string;
  date: string;
  status?: 'pending' | 'finished';
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyPayment {
  id: string;
  playerId: string;
  month: string;
  year: number;
  amount: number;
  paid: boolean;
  paidAt?: string;
  /** Id da transação financeira gerada quando o pagamento é confirmado */
  financialTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Suspension {
  id: string;
  playerId: string;
  reason: 'permanente' | 'saida_sem_debitos' | 'saida_com_debitos' | 'machucado';
  reasonDetails?: string;
  debtAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Trophy {
  id: string;
  name: string;
  imageUrl: string;
  hasPoints: boolean;
  points: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerTrophy {
  id: string;
  playerId: string;
  trophyId: string;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface PointsBreakdown {
  presence: number;
  victories: number;
  draws: number;
  goals: number;
  ownGoals: number;
  yellowCards: number;
  redCards: number;
  monthlyPayment: number;
  quiz: number;
  manOfTheMatch: number;
  trophies: number;
}

export interface RankingEntry {
  playerId: string;
  player: Player;
  points: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  ownGoals: number;
  yellowCards: number;
  redCards: number;
  monthlyPayments: number;
  manOfTheMatchCount: number;
  trophiesCount: number;
  position: number;
  pointsBreakdown: PointsBreakdown;
}

export interface AuthUser {
  id: string;
  cpf: string;
  fullName: string;
  isAdmin: boolean;
  token: string;
}

export interface Birthday {
  playerId: string;
  player: Player;
  birthDate: string;
  age: number;
}

export interface Quiz {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  isActive: boolean;
  hasBeenActivated: boolean;
  isDeleted: boolean;
  deletedAt?: string;
  totalInteractions?: number;
  correctInteractions?: number;
  wrongInteractions?: number;
  correctPlayers?: { id: string; name: string }[];
  wrongPlayers?: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  user: AuthUser | null;
  players: Player[];
  matches: Match[];
  financialTransactions: FinancialTransaction[];
  monthlyPayments: MonthlyPayment[];
  suspensions: Suspension[];
  ranking: RankingEntry[];
  trophies: Trophy[];
  playerTrophies: PlayerTrophy[];
}
