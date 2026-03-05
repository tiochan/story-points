'use client';

import React, { useState } from 'react';
import { Vote, Participant } from '@/types/session';
import { calculateSessionStats, formatStatistic, getConsensusLevel, getOutlierLevel } from '@/lib/statistics';

interface VoteResultsProps {
  votes: Record<string, Vote>;
  participants: Record<string, Participant>;
  scoringMethod: string;
}

export default function VoteResults({
  votes,
  participants,
  scoringMethod
}: VoteResultsProps) {
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  if (Object.keys(votes).length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 text-center">
        <p className="text-gray-600">No votes to display</p>
      </div>
    );
  }

  const stats = calculateSessionStats(votes, participants, scoringMethod);
  const consensus = getConsensusLevel(stats.standardDeviation, stats.max);

  const sortedVotes = [...stats.sortedVotes].sort((a, b) => {
    return sortOrder === 'asc' ? a.value - b.value : b.value - a.value;
  });

  // Determine suggested score based on consensus
  const getSuggestedScore = () => {
    if (consensus.level === 'high') {
      // Find vote closest to average
      const votesWithDistance = stats.sortedVotes.map(v => ({
        value: v.value,
        displayValue: v.displayValue,
        distance: Math.abs(v.value - stats.average)
      }));
      const closestDistance = Math.min(...votesWithDistance.map(v => v.distance));
      const closestVote = votesWithDistance.find(v => v.distance === closestDistance);
      return {
        value: closestVote?.displayValue || stats.median,
        numericValue: closestVote?.value || stats.median,
        reason: 'Based on team average with high consensus',
        icon: '🏆',
        color: 'green'
      };
    } else if (consensus.level === 'medium') {
      return {
        value: stats.median,
        numericValue: stats.median,
        reason: 'Consider median value - some variation in estimates',
        icon: '💡',
        color: 'indigo'
      };
    } else {
      return {
        value: stats.median,
        numericValue: stats.median,
        reason: 'Discussion recommended - estimates vary significantly',
        icon: '💬',
        color: 'red'
      };
    }
  };

  const suggestedScore = getSuggestedScore();

  // Count how many participants voted for the suggested score
  const participantsWithSuggestedScore = stats.sortedVotes.filter(
    v => v.value === suggestedScore.numericValue
  ).length;
  const totalParticipants = Object.keys(votes).length;

  return (
    <div className="space-y-6">
      {/* Suggested Final Score Card */}
      <div className={`max-w-2xl mx-auto bg-gradient-to-br ${
        suggestedScore.color === 'green'
          ? 'from-green-50 via-emerald-50 to-green-100 border-green-400'
          : suggestedScore.color === 'indigo'
          ? 'from-indigo-50 via-purple-50 to-indigo-100 border-indigo-400'
          : 'from-red-50 via-orange-50 to-red-100 border-red-400'
      } border-2 rounded-xl shadow-2xl p-3 ${suggestedScore.color === 'green' ? 'animate-pulse-winner' : ''}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-2xl flex-shrink-0">{suggestedScore.icon}</span>
            <div className="flex-1 min-w-0">
              <h3 className={`text-sm font-bold leading-tight ${
                suggestedScore.color === 'green'
                  ? 'text-green-900'
                  : suggestedScore.color === 'indigo'
                  ? 'text-indigo-900'
                  : 'text-red-900'
              }`}>
                {suggestedScore.color === 'green' ? 'Suggested Final Score' : suggestedScore.color === 'indigo' ? 'Recommended Score' : 'Needs Discussion'}
              </h3>
              <p className={`text-xs leading-tight ${
                suggestedScore.color === 'green'
                  ? 'text-green-700'
                  : suggestedScore.color === 'indigo'
                  ? 'text-indigo-700'
                  : 'text-red-700'
              }`}>
                {suggestedScore.reason}
              </p>
            </div>
          </div>
          <div className={`w-14 h-16 bg-white rounded-lg flex items-center justify-center shadow-lg border-2 flex-shrink-0 ${
            suggestedScore.color === 'green'
              ? 'border-green-500'
              : suggestedScore.color === 'indigo'
              ? 'border-indigo-500'
              : 'border-red-500'
          } transform hover:scale-105 transition-transform`}>
            <span className={`text-3xl font-bold ${
              suggestedScore.color === 'green'
                ? 'text-green-600'
                : suggestedScore.color === 'indigo'
                ? 'text-indigo-600'
                : 'text-red-600'
            }`}>
              {suggestedScore.value}
            </span>
          </div>
        </div>
        {/* Consensus indicator */}
        <div className={`mt-2 pt-2 border-t ${
          suggestedScore.color === 'green'
            ? 'border-green-200'
            : suggestedScore.color === 'indigo'
            ? 'border-indigo-200'
            : 'border-red-200'
        }`}>
          <p className={`text-xs ${
            suggestedScore.color === 'green'
              ? 'text-green-600'
              : suggestedScore.color === 'indigo'
              ? 'text-indigo-600'
              : 'text-red-600'
          }`}>
            {participantsWithSuggestedScore === totalParticipants ? (
              <span className="font-semibold">✓ Unanimous agreement ({totalParticipants} of {totalParticipants} participants)</span>
            ) : (
              <span>Selected by <span className="font-semibold">{participantsWithSuggestedScore} of {totalParticipants}</span> participants</span>
            )}
          </p>
        </div>

        {/* Recommendation based on consensus */}
        {consensus.level !== 'high' && (
          <div className={`mt-2 pt-2 border-t ${
            suggestedScore.color === 'green'
              ? 'border-green-200'
              : suggestedScore.color === 'indigo'
              ? 'border-indigo-200'
              : 'border-red-200'
          }`}>
            <div className="flex items-start gap-2 text-xs">
              <span className="mt-0.5">💡</span>
              <div className="flex-1">
                <span className={`font-medium ${
                  suggestedScore.color === 'green'
                    ? 'text-green-800'
                    : suggestedScore.color === 'indigo'
                    ? 'text-indigo-800'
                    : 'text-red-800'
                }`}>Recommendation: </span>
                {consensus.level === 'medium' ? (
                  <span className={`${
                    suggestedScore.color === 'green'
                      ? 'text-green-700'
                      : suggestedScore.color === 'indigo'
                      ? 'text-indigo-700'
                      : 'text-red-700'
                  }`}>
                    Consider the <span className="font-semibold">median value ({stats.median})</span> or discuss outliers before deciding.
                  </span>
                ) : (
                  <span className={`${
                    suggestedScore.color === 'green'
                      ? 'text-green-700'
                      : suggestedScore.color === 'indigo'
                      ? 'text-indigo-700'
                      : 'text-red-700'
                  }`}>
                    Estimates vary significantly. <span className="font-semibold">Discussion recommended</span> before finalizing. Consider re-voting after alignment.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Statistics - compact display */}
        <div className={`mt-2 pt-2 border-t ${
          suggestedScore.color === 'green'
            ? 'border-green-200'
            : suggestedScore.color === 'indigo'
            ? 'border-indigo-200'
            : 'border-red-200'
        }`}>
          <div className="flex items-center justify-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <span className="text-gray-500">Avg:</span>
              <span className="font-semibold text-blue-600">{formatStatistic(stats.average)}</span>
            </div>
            <div className="w-px h-3 bg-gray-300" />
            <div className="flex items-center gap-1">
              <span className="text-gray-500">Median:</span>
              <span className="font-semibold text-green-600">{formatStatistic(stats.median)}</span>
            </div>
            <div className="w-px h-3 bg-gray-300" />
            <div className="flex items-center gap-1">
              <span className="text-gray-500">Std Dev:</span>
              <span className="font-semibold text-orange-600">{formatStatistic(stats.standardDeviation)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Vote Cards */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Vote Results</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setSortOrder('asc')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortOrder === 'asc'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              ↑ Low to High
            </button>
            <button
              onClick={() => setSortOrder('desc')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortOrder === 'desc'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              ↓ High to Low
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {sortedVotes.map((vote, index) => {
            const outlierLevel = getOutlierLevel(vote.value, stats.average, stats.standardDeviation);

            // Check if this vote matches the suggested score
            const matchesSuggestedScore = vote.value === suggestedScore.numericValue;

            // Determine card styling based on whether vote matches suggested score or is an outlier
            const getCardStyles = () => {
              // First priority: matches suggested score
              if (matchesSuggestedScore) {
                return {
                  container: 'border-2 border-green-500 bg-green-50 shadow-lg shadow-green-500/30',
                  card: 'border-2 border-green-600 text-green-700',
                };
              }
              // Second priority: extreme outliers
              if (outlierLevel === 'extreme') {
                return {
                  container: 'border-2 border-red-500 bg-red-50 shadow-lg shadow-red-500/30 animate-pulse-outlier',
                  card: 'border-2 border-red-600 text-red-700',
                };
              }
              // Third priority: moderate outliers
              if (outlierLevel === 'moderate') {
                return {
                  container: 'border-2 border-amber-400 bg-amber-50 shadow-lg shadow-amber-400/30 animate-pulse-outlier',
                  card: 'border-2 border-amber-500 text-amber-700',
                };
              }
              // Default: normal votes
              return {
                container: 'border-2 border-gray-200 bg-gray-50',
                card: 'border-2 border-blue-500 text-blue-700',
              };
            };

            const styles = getCardStyles();

            return (
              <div
                key={`${vote.participantId}-${index}`}
                className={`flex flex-col items-center justify-center p-4 rounded-lg transition-all duration-300 ${styles.container}`}
              >
                <div className={`w-12 h-16 bg-white rounded-lg flex items-center justify-center font-bold text-lg mb-2 ${styles.card}`}>
                  {vote.displayValue}
                </div>
                <div className="text-sm font-medium text-gray-900 text-center">
                  {vote.nickname}
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}