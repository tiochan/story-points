'use client';

import React from 'react';
import { TimerDuration, ScoringMethod } from '@/types/session';
import { SCORING_METHODS } from '@/types/scoring';

interface SessionControlsProps {
  sessionId: string;
  isModerator: boolean;
  scoringMethod: ScoringMethod;
  isVotingActive: boolean;
  onStartVoting: (duration: TimerDuration) => void;
  onRevealVotes: () => void;
  onChangeScoringMethod: (method: ScoringMethod) => void;
  onLeaveSession: () => void;
}

export default function SessionControls({
  isModerator,
  scoringMethod,
  isVotingActive,
  onStartVoting,
  onRevealVotes,
  onChangeScoringMethod,
}: SessionControlsProps) {
  return (
    <div className="bg-white rounded-xl shadow-md p-5">

      {/* Scoring Method */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Scoring Method
        </label>
        {isModerator ? (
          <select
            value={scoringMethod}
            onChange={(e) => onChangeScoringMethod(e.target.value as ScoringMethod)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {Object.values(SCORING_METHODS).map((method) => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="px-3 py-2 bg-gray-50 rounded-lg text-gray-900">
            {SCORING_METHODS[scoringMethod]?.name || scoringMethod}
          </div>
        )}
      </div>

      {/* Moderator Controls */}
      {isModerator && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Voting Timer
            </label>
            <div className="flex gap-2">
              {[3, 5, 10].map((duration) => (
                <button
                  key={duration}
                  onClick={() => onStartVoting(duration as TimerDuration)}
                  disabled={isVotingActive}
                  className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white font-medium rounded-lg transition-colors"
                >
                  {duration}s
                </button>
              ))}
            </div>
          </div>

          {isVotingActive && (
            <button
              onClick={onRevealVotes}
              className="w-full px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg transition-colors"
            >
              🎭 Reveal Votes
            </button>
          )}
        </div>
      )}

      {/* Participant Instructions */}
      {!isModerator && (
        <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
          Wait for the moderator to start a voting round, then select your estimate from the cards below.
        </div>
      )}
    </div>
  );
}