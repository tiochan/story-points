'use client';

const STORAGE_PREFIX = 'story-points-';

export const STORAGE_KEYS = {
  NICKNAME: `${STORAGE_PREFIX}nickname`,
  SCORING_METHOD: `${STORAGE_PREFIX}scoring-method`,
  SESSION_HISTORY: `${STORAGE_PREFIX}session-history`,
  ACTIVE_PARTICIPANT: `${STORAGE_PREFIX}active-participant`,
} as const;

// Nickname management
export const getNickname = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.NICKNAME);
};

export const setNickname = (nickname: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.NICKNAME, nickname);
};

export const clearNickname = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.NICKNAME);
};

// Scoring method preference
export const getScoringMethodPreference = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.SCORING_METHOD);
};

export const setScoringMethodPreference = (method: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.SCORING_METHOD, method);
};

// Session history
export interface SessionHistoryItem {
  sessionId: string;
  nickname: string;
  role: 'moderator' | 'participant';
  timestamp: number;
  rounds: number;
}

export const getSessionHistory = (): SessionHistoryItem[] => {
  if (typeof window === 'undefined') return [];
  const history = localStorage.getItem(STORAGE_KEYS.SESSION_HISTORY);
  if (!history) return [];

  try {
    return JSON.parse(history);
  } catch {
    return [];
  }
};

export const addToSessionHistory = (item: SessionHistoryItem): void => {
  if (typeof window === 'undefined') return;

  const history = getSessionHistory();

  // Remove existing entry for the same session (if any)
  const filteredHistory = history.filter(h => h.sessionId !== item.sessionId);

  // Add new entry at the beginning
  const newHistory = [item, ...filteredHistory];

  // Keep only the last 10 sessions
  const limitedHistory = newHistory.slice(0, 10);

  localStorage.setItem(STORAGE_KEYS.SESSION_HISTORY, JSON.stringify(limitedHistory));
};

export const clearSessionHistory = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.SESSION_HISTORY);
};

// Clean up old data
export const cleanupOldData = (): void => {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

  // Clean up old session history
  const history = getSessionHistory();
  const recentHistory = history.filter(item => item.timestamp > oneWeekAgo);

  if (recentHistory.length !== history.length) {
    if (recentHistory.length > 0) {
      localStorage.setItem(STORAGE_KEYS.SESSION_HISTORY, JSON.stringify(recentHistory));
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION_HISTORY);
    }
  }
};

// Active participant management (for reconnection)
export interface ActiveParticipant {
  sessionId: string;
  participantId: string;
  nickname: string;
  role: 'moderator' | 'participant';
  timestamp: number;
}

export const getActiveParticipant = (sessionId: string): ActiveParticipant | null => {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_PARTICIPANT);
  if (!data) return null;

  try {
    const participant: ActiveParticipant = JSON.parse(data);
    // Only return if it matches the current session and is less than 24 hours old
    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
    if (participant.sessionId === sessionId && participant.timestamp > oneDayAgo) {
      return participant;
    }
    return null;
  } catch {
    return null;
  }
};

export const setActiveParticipant = (participant: ActiveParticipant): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ACTIVE_PARTICIPANT, JSON.stringify(participant));
};

export const clearActiveParticipant = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.ACTIVE_PARTICIPANT);
};