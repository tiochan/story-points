import { Vote, SessionStats, Participant } from '@/types/session';
import { SCORING_METHODS } from '@/types/scoring';

export const calculateSessionStats = (
  votes: Record<string, Vote>,
  participants: Record<string, Participant>,
  scoringMethod: string
): SessionStats => {
  const scoringConfig = SCORING_METHODS[scoringMethod];
  if (!scoringConfig) {
    throw new Error(`Unknown scoring method: ${scoringMethod}`);
  }

  const validVotes = Object.values(votes).filter(vote => {
    const scoringValue = scoringConfig.values.find(v => v.value === vote.value);
    return scoringValue && scoringValue.numericValue >= 0; // Exclude "?" votes
  });

  if (validVotes.length === 0) {
    return {
      average: 0,
      standardDeviation: 0,
      variance: 0,
      min: 0,
      max: 0,
      median: 0,
      sortedVotes: [],
    };
  }

  // Convert votes to numeric values
  const numericValues = validVotes.map(vote => {
    const scoringValue = scoringConfig.values.find(v => v.value === vote.value);
    return scoringValue!.numericValue;
  });

  // Calculate basic statistics
  const sum = numericValues.reduce((acc, val) => acc + val, 0);
  const average = sum / numericValues.length;

  const variance = numericValues.reduce((acc, val) => acc + Math.pow(val - average, 2), 0) / numericValues.length;
  const standardDeviation = Math.sqrt(variance);

  const sortedNumeric = [...numericValues].sort((a, b) => a - b);
  const min = sortedNumeric[0];
  const max = sortedNumeric[sortedNumeric.length - 1];

  // Calculate median
  const median = sortedNumeric.length % 2 === 0
    ? (sortedNumeric[sortedNumeric.length / 2 - 1] + sortedNumeric[sortedNumeric.length / 2]) / 2
    : sortedNumeric[Math.floor(sortedNumeric.length / 2)];

  // Create sorted votes with participant info
  const sortedVotes = validVotes
    .map(vote => {
      const participant = participants[vote.participantId];
      const scoringValue = scoringConfig.values.find(v => v.value === vote.value);
      return {
        participantId: vote.participantId,
        nickname: participant?.nickname || 'Unknown',
        value: scoringValue!.numericValue,
        displayValue: scoringValue!.displayValue,
      };
    })
    .sort((a, b) => a.value - b.value);

  return {
    average: Math.round(average * 100) / 100, // Round to 2 decimal places
    standardDeviation: Math.round(standardDeviation * 100) / 100,
    variance: Math.round(variance * 100) / 100,
    min,
    max,
    median,
    sortedVotes,
  };
};

export const formatStatistic = (value: number, precision: number = 2): string => {
  return value.toFixed(precision);
};

export const getConsensusLevel = (standardDeviation: number, max: number): {
  level: 'high' | 'medium' | 'low';
  description: string;
  color: string;
} => {
  const coefficientOfVariation = max > 0 ? standardDeviation / max : 0;

  if (coefficientOfVariation <= 0.2) {
    return {
      level: 'high',
      description: 'High consensus - estimates are very close',
      color: 'text-green-600',
    };
  } else if (coefficientOfVariation <= 0.5) {
    return {
      level: 'medium',
      description: 'Medium consensus - some variation in estimates',
      color: 'text-yellow-600',
    };
  } else {
    return {
      level: 'low',
      description: 'Low consensus - estimates vary significantly',
      color: 'text-red-600',
    };
  }
};

/**
 * Determines if a vote is an outlier based on standard deviations from the mean
 * @param voteValue - The numeric value of the vote
 * @param average - The average of all votes
 * @param standardDeviation - The standard deviation of all votes
 * @returns 'extreme' if >2 std devs, 'moderate' if 1-2 std devs, null if within normal range
 */
export const getOutlierLevel = (
  voteValue: number,
  average: number,
  standardDeviation: number
): 'extreme' | 'moderate' | null => {
  const deviationFromMean = Math.abs(voteValue - average);
  const stdDevs = standardDeviation > 0 ? deviationFromMean / standardDeviation : 0;

  if (stdDevs > 2) {
    return 'extreme';
  } else if (stdDevs > 1) {
    return 'moderate';
  }
  return null;
};