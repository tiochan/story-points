'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useSessionStore } from '@/lib/sessionStore';
import { getNickname, setNickname, getActiveParticipant, setActiveParticipant } from '@/lib/localStorage';
import { SCORING_METHODS } from '@/types/scoring';
import VotingDeck from '@/components/VotingDeck';
import TimerDisplay from '@/components/TimerDisplay';
import SessionControls from '@/components/SessionControls';
import ParticipantList from '@/components/ParticipantList';
import VoteResults from '@/components/VoteResults';

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = params.id as string;

  const {
    currentSession,
    currentParticipant,
    timerRemaining,
    isTimerRunning,
    joinSession,
    startVotingRound,
    castVote,
    revealVotes,
    changeScoringMethod,
    leaveSession,
    setTimerRemaining,
    setTimerRunning,
    updateTimerState,
    initCrossBrowserSync,
  } = useSessionStore();

  const [selectedVote, setSelectedVote] = useState<string | number | null>(null);
  const [showJoinPrompt, setShowJoinPrompt] = useState(false);
  const [nickname, setNicknameState] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  // Timer effect - moderator runs authoritative timer, participants run display timer
  useEffect(() => {
    if (!isTimerRunning || timerRemaining <= 0) return;

    const interval = setInterval(() => {
      if (currentParticipant?.role === 'moderator') {
        // Moderator: Run authoritative timer that updates server
        const newTimeRemaining = timerRemaining - 1;

        if (newTimeRemaining <= 0) {
          // Timer ended - stop timer and auto-reveal votes
          updateTimerState(0, false);
          setTimeout(() => {
            revealVotes();
          }, 500);
        } else {
          // Update timer state and sync to all clients
          updateTimerState(newTimeRemaining, true);
        }
      } else {
        // Participants: Run local display timer (will sync with server updates)
        const newTimeRemaining = timerRemaining - 1;

        if (newTimeRemaining <= 0) {
          // Stop local timer (server will handle the actual end)
          setTimerRemaining(0);
          setTimerRunning(false);
        } else {
          // Update local display only
          setTimerRemaining(newTimeRemaining);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, timerRemaining, currentParticipant?.role, updateTimerState, revealVotes, setTimerRemaining, setTimerRunning]);

  const handleJoinSession = async (nicknameToUse?: string) => {
    const nameToUse = nicknameToUse || nickname.trim();
    if (!nameToUse) return;

    setIsJoining(true);
    try {
      // Save nickname for future use
      setNickname(nameToUse);

      // Join session
      const success = await joinSession(sessionId, nameToUse);

      if (success) {
        setShowJoinPrompt(false);
        // Initialize cross-browser sync after joining
        setTimeout(() => initCrossBrowserSync(), 100);
      }
    } catch (error) {
      console.error('Failed to join session:', error);
    } finally {
      setIsJoining(false);
    }
  };

  // Check if user has a session or needs to join
  useEffect(() => {
    if (!currentSession || currentSession.id !== sessionId) {
      // If there's a different session loaded, clear it first
      if (currentSession && currentSession.id !== sessionId) {
        console.log(`Clearing old session ${currentSession.id} to join new session ${sessionId}`);
        leaveSession();
      }

      // Check if user was previously in this session (reconnection)
      const savedParticipant = getActiveParticipant(sessionId);
      if (savedParticipant) {
        console.log('Reconnecting with saved participant:', savedParticipant);
        // Auto-reconnect with saved credentials
        setNicknameState(savedParticipant.nickname);
        handleJoinSession(savedParticipant.nickname);
        return;
      }

      // Check if user has a saved nickname, if so show join prompt
      const savedNickname = getNickname();
      if (savedNickname) {
        setNicknameState(savedNickname);
      }
      setShowJoinPrompt(true);
    }
  }, [currentSession, sessionId, leaveSession]);

  // Handle auto-join from URL parameters
  useEffect(() => {
    const autoJoin = searchParams.get('join');
    const urlNickname = searchParams.get('nickname');

    if (autoJoin === 'true' && urlNickname && !currentParticipant) {
      setNicknameState(urlNickname);
      handleJoinSession(urlNickname);
    }
  }, [searchParams, currentParticipant, handleJoinSession]);

  // Initialize cross-browser sync when session exists
  useEffect(() => {
    if (currentSession && currentParticipant) {
      initCrossBrowserSync();
    }
  }, [currentSession, currentParticipant, initCrossBrowserSync]);

  // Clear selected vote when a new round starts
  useEffect(() => {
    const roundId = currentSession?.currentRound?.id;
    const phase = currentSession?.currentRound?.phase;

    if (phase === 'voting' && roundId) {
      // New voting round started, clear any previous selection
      setSelectedVote(null);
    }
  }, [currentSession?.currentRound?.id]); // Watch round ID changes

  // Cleanup intervals when component unmounts (user navigates away from session page)
  // Note: We don't clear the session state itself, only the intervals
  useEffect(() => {
    return () => {
      // Clear intervals manually without calling cleanup() which would clear session state
      // This is handled at the module level in sessionStore.ts
      console.log('Session page unmounting - intervals will be cleared on next initCrossBrowserSync');
    };
  }, []);

  // Handle graceful disconnect when user closes browser/tab
  useEffect(() => {
    if (!currentSession || !currentParticipant) return;

    const handleBeforeUnload = () => {
      // Mark participant as offline
      const updatedParticipant = {
        ...currentParticipant,
        isConnected: false,
        lastSeen: Date.now(),
      };

      const updatedSession = {
        ...currentSession,
        participants: {
          ...currentSession.participants,
          [currentParticipant.id]: updatedParticipant,
        },
      };

      // Send beacon to update participant status (more reliable than fetch on unload)
      navigator.sendBeacon(
        `/api/sessions/${currentSession.id}`,
        JSON.stringify({ session: updatedSession })
      );
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [currentSession, currentParticipant]);

  // Note: Real-time sync is now handled by WebSocket in sessionStore
  // Backup polling is handled internally by initCrossBrowserSync

  if (!currentSession || !currentParticipant) {
    if (showJoinPrompt) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full mx-4">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">🃏 Join Session</h1>
              <p className="text-gray-600">
                Session ID: <span className="font-mono font-semibold text-blue-600">{sessionId}</span>
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="nickname" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Nickname
                </label>
                <input
                  id="nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNicknameState(e.target.value)}
                  placeholder="Enter your nickname"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  maxLength={20}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinSession()}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleJoinSession()}
                  disabled={!nickname.trim() || isJoining}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white font-medium py-3 px-6 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  {isJoining ? 'Joining...' : 'Join Session'}
                </button>
                <button
                  onClick={() => router.push('/')}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  const isModerator = currentParticipant.role === 'moderator';
  const currentRound = currentSession.currentRound;
  const isVotingActive = currentRound?.phase === 'voting';
  const votesRevealed = currentRound?.phase === 'revealed';

  // Prepare voting data for components
  const hasVoted = Object.keys(currentRound?.votes || {}).reduce((acc, participantId) => {
    acc[participantId] = true;
    return acc;
  }, {} as Record<string, boolean>);

  const votesWithDisplay = Object.entries(currentRound?.votes || {}).reduce((acc, [participantId, vote]) => {
    const scoringConfig = SCORING_METHODS[currentSession.scoringMethod];
    const scoringValue = scoringConfig?.values.find(v => v.value === vote.value);
    acc[participantId] = {
      value: vote.value,
      displayValue: scoringValue?.displayValue || String(vote.value),
    };
    return acc;
  }, {} as Record<string, { value: string | number; displayValue: string }>);

  const handleVote = (value: string | number) => {
    if (!isVotingActive) return;
    setSelectedVote(value);
    castVote(value);
  };

  const handleStartVoting = (duration: 3 | 5 | 10) => {
    setSelectedVote(null);
    startVotingRound(duration);
  };

  const handleLeaveSession = () => {
    const confirmed = window.confirm('Are you sure you want to leave the session?');
    if (confirmed) {
      leaveSession();
      router.push('/');
    }
  };

  const copySessionLink = () => {
    const url = `${window.location.origin}/session/${sessionId}`;
    navigator.clipboard.writeText(url).then(() => {
      const button = document.getElementById('copy-button');
      if (button) {
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        setTimeout(() => {
          button.textContent = originalText;
        }, 2000);
      }
    });
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header with Session Info */}
        <div className="mb-8 bg-white rounded-xl shadow-md p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                🃏 Story Points Voting
              </h1>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="font-mono font-semibold text-blue-600">{sessionId}</span>
                <span>•</span>
                <span>{isModerator ? '👑 Moderator' : '👤 Participant'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="copy-button"
                onClick={copySessionLink}
                className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
              >
                📋 Copy Link
              </button>

              <button
                onClick={handleLeaveSession}
                className="px-4 py-2 text-sm bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
              >
                🚪 Leave
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Column - Session Controls, Timer, and Participants */}
          <div className="space-y-6">
            <SessionControls
              isModerator={isModerator}
              scoringMethod={currentSession.scoringMethod}
              isVotingActive={isVotingActive || false}
              onStartVoting={handleStartVoting}
              onRevealVotes={revealVotes}
              onChangeScoringMethod={changeScoringMethod}
              onLeaveSession={leaveSession}
              sessionId={sessionId}
            />

            {isTimerRunning && (
              <TimerDisplay
                remainingTime={timerRemaining}
                totalTime={currentRound?.timerDuration || 0}
                isRunning={isTimerRunning}
              />
            )}

            <ParticipantList
              participants={currentSession.participants}
              hasVoted={hasVoted}
              showVotes={votesRevealed}
              votes={votesWithDisplay}
            />
          </div>

          {/* Center/Right Column - Voting Deck or Results (spans 3 columns) */}
          <div className="lg:col-span-3 space-y-6">
            {votesRevealed ? (
              <VoteResults
                votes={currentRound?.votes || {}}
                participants={currentSession.participants}
                scoringMethod={currentSession.scoringMethod}
              />
            ) : (
              <VotingDeck
                scoringMethod={currentSession.scoringMethod}
                selectedValue={selectedVote}
                onSelectValue={handleVote}
                isDisabled={!isVotingActive}
              />
            )}

            {/* Active voting instruction */}
            {isVotingActive && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-xl p-4 text-center shadow-md">
                <p className="text-blue-900 font-medium">
                  🗳️ Select your estimate from the cards above
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}