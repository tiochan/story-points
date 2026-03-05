'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/lib/sessionStore';
import { getNickname, setNickname, getScoringMethodPreference, getSessionHistory } from '@/lib/localStorage';
import { SCORING_METHODS } from '@/types/scoring';
import { ScoringMethod } from '@/types/session';

export default function HomePage() {
  const router = useRouter();
  const { createSession, joinSession } = useSessionStore();

  // Create session state
  const [createNickname, setCreateNickname] = useState('');
  const [scoringMethod, setScoringMethod] = useState<ScoringMethod>('fibonacci');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Join session state
  const [joinNickname, setJoinNickname] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    // Load saved nickname and preferences
    const savedNickname = getNickname();
    if (savedNickname) {
      setCreateNickname(savedNickname);
      setJoinNickname(savedNickname);
    }

    const savedScoringMethod = getScoringMethodPreference();
    if (savedScoringMethod && savedScoringMethod in SCORING_METHODS) {
      setScoringMethod(savedScoringMethod as ScoringMethod);
    }
  }, []);

  const handleCreateSession = async () => {
    if (!createNickname.trim()) {
      setCreateError('Please enter your nickname');
      return;
    }

    setIsCreating(true);
    setCreateError(null);

    try {
      // Save nickname for future use
      setNickname(createNickname.trim());

      // Create session (wait for server sync to complete)
      const newSessionId = await createSession(createNickname.trim(), scoringMethod);

      // Redirect to session
      router.push(`/session/${newSessionId}`);
    } catch (err) {
      setCreateError('Failed to create session. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinSession = async () => {
    if (!joinNickname.trim()) {
      setJoinError('Please enter your nickname');
      return;
    }

    if (!sessionId.trim()) {
      setJoinError('Please enter a session ID');
      return;
    }

    setIsJoining(true);
    setJoinError(null);

    try {
      // Save nickname for future use
      setNickname(joinNickname.trim());

      // Join session
      const success = await joinSession(sessionId.trim().toUpperCase(), joinNickname.trim());

      if (success) {
        // Redirect to session
        router.push(`/session/${sessionId.trim().toUpperCase()}`);
      } else {
        setJoinError('Failed to join session. Please check the session ID.');
      }
    } catch (err) {
      setJoinError('Failed to join session. Please try again.');
    } finally {
      setIsJoining(false);
    }
  };

  const sessionHistory = getSessionHistory();

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-400 via-purple-500 to-pink-500 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🃏 Story Points
          </h1>
          <p className="text-xl text-white opacity-90">
            Collaborative story points estimation with planning poker for agile teams
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Create Session Card */}
          <div className="bg-white rounded-3xl shadow-2xl border-4 border-slate-400 p-10 hover:shadow-3xl hover:border-indigo-400 transition-all duration-300 hover:scale-[1.02] relative overflow-hidden">
            {/* Decorative corner accent */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-indigo-500 to-indigo-600 rounded-bl-3xl opacity-10"></div>

            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center relative z-10">
              <span className="mr-3 text-3xl">🚀</span>
              Create New Session
            </h2>

            {createError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {createError}
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); handleCreateSession(); }} className="space-y-6 relative z-10">
              <div>
                <label htmlFor="createNickname" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Nickname
                </label>
                <input
                  id="createNickname"
                  type="text"
                  value={createNickname}
                  onChange={(e) => setCreateNickname(e.target.value)}
                  placeholder="Enter your nickname"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-gray-900"
                  maxLength={20}
                  required
                />
              </div>

              <div>
                <label htmlFor="scoringMethod" className="block text-sm font-medium text-gray-700 mb-2">
                  Scoring Method
                </label>
                <select
                  id="scoringMethod"
                  value={scoringMethod}
                  onChange={(e) => setScoringMethod(e.target.value as ScoringMethod)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-gray-900"
                >
                  {Object.values(SCORING_METHODS).map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name} - {method.description}
                    </option>
                  ))}
                </select>
              </div>

              {/* Scoring Method Preview */}
              {SCORING_METHODS[scoringMethod] && (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-5 border-l-4 border-indigo-500">
                  <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <span className="mr-2">🎴</span>
                    {SCORING_METHODS[scoringMethod].name}
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    {SCORING_METHODS[scoringMethod].description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SCORING_METHODS[scoringMethod].values.map((value) => (
                      <div
                        key={value.value}
                        className="bg-white px-3 py-1 rounded-lg border-2 border-indigo-200 text-sm font-medium text-indigo-700"
                      >
                        {value.displayValue}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]"
              >
                {isCreating ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </span>
                ) : 'Create Session'}
              </button>
            </form>
          </div>

          {/* Join Session Card */}
          <div className="bg-white rounded-3xl shadow-2xl border-4 border-gray-300 p-10 hover:shadow-3xl hover:border-purple-400 transition-all duration-300 hover:scale-[1.02] relative overflow-hidden">
            {/* Decorative corner accent */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-purple-500 to-purple-600 rounded-bl-3xl opacity-10"></div>

            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center relative z-10">
              <span className="mr-3 text-3xl">🎯</span>
              Join Existing Session
            </h2>

            {joinError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {joinError}
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); handleJoinSession(); }} className="space-y-6 relative z-10">
              <div>
                <label htmlFor="sessionId" className="block text-sm font-medium text-gray-700 mb-2">
                  Session Code
                </label>
                <input
                  id="sessionId"
                  type="text"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 uppercase tracking-wider text-center text-lg font-mono transition-all duration-200 text-gray-900"
                  maxLength={8}
                  required
                />
              </div>

              <div>
                <label htmlFor="joinNickname" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Nickname
                </label>
                <input
                  id="joinNickname"
                  type="text"
                  value={joinNickname}
                  onChange={(e) => setJoinNickname(e.target.value)}
                  placeholder="Enter your nickname"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200 text-gray-900"
                  maxLength={20}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isJoining}
                className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]"
              >
                {isJoining ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Joining...
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    <span className="mr-2">🚀</span>
                    Join Session
                  </span>
                )}
              </button>
            </form>

            {/* Instructions */}
            <div className="mt-8 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-5 border-l-4 border-purple-500 shadow-sm">
              <h4 className="font-semibold text-purple-800 mb-3 flex items-center">
                <span className="mr-2">💡</span>
                How it works:
              </h4>
              <ol className="text-sm text-purple-700 space-y-2">
                <li className="flex items-center">
                  <span className="w-6 h-6 bg-purple-500 text-white rounded-full text-xs flex items-center justify-center mr-3 font-bold">1</span>
                  Get the session code from your moderator
                </li>
                <li className="flex items-center">
                  <span className="w-6 h-6 bg-purple-500 text-white rounded-full text-xs flex items-center justify-center mr-3 font-bold">2</span>
                  Enter your nickname to join
                </li>
                <li className="flex items-center">
                  <span className="w-6 h-6 bg-purple-500 text-white rounded-full text-xs flex items-center justify-center mr-3 font-bold">3</span>
                  Vote on story points in real-time
                </li>
                <li className="flex items-center">
                  <span className="w-6 h-6 bg-purple-500 text-white rounded-full text-xs flex items-center justify-center mr-3 font-bold">4</span>
                  See results and team consensus
                </li>
              </ol>
            </div>
          </div>
        </div>

        {/* Session History */}
        {sessionHistory.length > 0 && (
          <div className="mt-12 bg-white bg-opacity-20 backdrop-blur-md rounded-2xl p-8 border border-white border-opacity-20 shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <span className="mr-3">🕐</span>
              Recent Sessions
            </h3>
            <div className="space-y-3">
              {sessionHistory.slice(0, 5).map((session) => (
                <div key={session.sessionId} className="flex items-center justify-between p-4 bg-white bg-opacity-90 rounded-xl hover:bg-opacity-100 transition-all duration-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <span className="text-indigo-600 font-mono text-sm font-bold">{session.sessionId}</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {session.nickname} • {session.role === 'moderator' ? '👑 Moderator' : '👤 Participant'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {session.rounds} rounds • {new Date(session.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSessionId(session.sessionId);
                      setJoinNickname(session.nickname);
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Rejoin
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}