export type ScoringMethod = 'fibonacci' | 'tshirt' | 'powerOfTwo';

export type SessionRole = 'moderator' | 'participant';

export type VotingPhase = 'waiting' | 'voting' | 'revealed';

export type TimerDuration = 3 | 5 | 10;

export interface Vote {
  participantId: string;
  value: string | number;
  timestamp: number;
}

export interface Participant {
  id: string;
  nickname: string;
  role: SessionRole;
  isConnected: boolean;
  lastSeen: number;
}

export interface VotingRound {
  id: string;
  phase: VotingPhase;
  timerDuration: TimerDuration;
  startTime: number | null;
  endTime: number | null;
  votes: Record<string, Vote>;
  // Timer synchronization fields
  timerRemaining: number;
  isTimerRunning: boolean;
}

export interface Session {
  id: string;
  moderatorId: string;
  scoringMethod: ScoringMethod;
  participants: Record<string, Participant>;
  currentRound: VotingRound | null;
  rounds: VotingRound[];
  createdAt: number;
  lastActivity: number;
}

export interface SessionStats {
  average: number;
  standardDeviation: number;
  variance: number;
  min: number;
  max: number;
  median: number;
  sortedVotes: { participantId: string; nickname: string; value: number; displayValue: string }[];
}