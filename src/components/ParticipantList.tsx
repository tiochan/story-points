'use client';

import React, { useState, useEffect } from 'react';
import { Participant } from '@/types/session';

interface ParticipantListProps {
  participants: Record<string, Participant>;
  hasVoted: Record<string, boolean>;
  showVotes: boolean;
  votes: Record<string, { value: string | number; displayValue: string }>;
}

export default function ParticipantList({
  participants,
  hasVoted,
  showVotes,
  votes
}: ParticipantListProps) {
  // Default to collapsed on mobile, expanded on desktop
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    // Check if desktop on mount
    const isDesktop = window.innerWidth >= 1024;
    setIsExpanded(isDesktop);
  }, []);

  const participantList = Object.values(participants);
  const votedCount = Object.values(hasVoted).filter(Boolean).length;
  const totalCount = participantList.length;

  if (participantList.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-3 lg:order-first">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between text-left hover:bg-gray-50 -m-3 p-3 rounded-xl transition-colors"
      >
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-900">
            👥 Participants ({totalCount})
          </h3>
          {!isExpanded && (
            <div className="flex items-center gap-2 mt-1">
              <div className="text-xs text-gray-600">
                {showVotes ? (
                  <span>{totalCount} vote{totalCount !== 1 ? 's' : ''} cast</span>
                ) : (
                  <span>
                    <span className="font-semibold text-green-600">{votedCount}</span> of {totalCount} voted
                  </span>
                )}
              </div>
              {!showVotes && (
                <div className="flex-1 max-w-[120px] h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 transition-all duration-300"
                    style={{ width: `${(votedCount / totalCount) * 100}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
        <span className="text-gray-500 text-lg ml-2 flex-shrink-0">
          {isExpanded ? '−' : '+'}
        </span>
      </button>

      {isExpanded && (
        <div className="space-y-2 mt-3">
        {participantList.map((participant) => {
          const voted = hasVoted[participant.id] || false;
          const vote = votes[participant.id];

          return (
            <div
              key={participant.id}
              className="flex items-center justify-between p-2 border border-gray-200 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-medium ${
                  participant.isConnected
                    ? 'bg-green-500'
                    : 'bg-gray-400'
                }`}>
                  {participant.nickname.charAt(0).toUpperCase()}
                </div>

                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium text-gray-900">
                      {participant.nickname}
                    </span>
                    {participant.role === 'moderator' && (
                      <span className="text-sm" title="Moderator">
                        👑
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-gray-500">
                    {participant.isConnected ? '🟢 Online' : '🔴 Offline'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Vote Status */}
                {showVotes ? (
                  // Show actual vote
                  vote ? (
                    <div className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                      {vote.displayValue}
                    </div>
                  ) : (
                    <div className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                      No vote
                    </div>
                  )
                ) : (
                  // Show vote status (voted/not voted)
                  voted ? (
                    <div className="flex items-center gap-1 text-green-600 text-xs">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Voted
                    </div>
                  ) : (
                    <div className="text-gray-400 text-xs">
                      Waiting...
                    </div>
                  )
                )}
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
}