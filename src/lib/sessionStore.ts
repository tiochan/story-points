'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Session,
  Participant,
  VotingRound,
  Vote,
  ScoringMethod,
  TimerDuration,
  VotingPhase
} from '@/types/session';
import { getActiveParticipant, setActiveParticipant, clearActiveParticipant } from './localStorage';

interface SessionState {
  // Current session data
  currentSession: Session | null;
  currentParticipant: Participant | null;

  // UI state
  isConnected: boolean;
  connectionError: string | null;

  // Timer state
  timerRemaining: number;
  isTimerRunning: boolean;

  // Actions
  createSession: (moderatorNickname: string, scoringMethod: ScoringMethod) => Promise<string>;
  joinSession: (sessionId: string, nickname: string) => Promise<boolean>;
  leaveSession: () => void;

  // Voting actions
  startVotingRound: (timerDuration: TimerDuration) => void;
  castVote: (value: string | number) => void;
  revealVotes: () => void;

  // Session management
  changeScoringMethod: (method: ScoringMethod) => void;
  updateParticipantStatus: (participantId: string, isConnected: boolean) => void;

  // Timer actions
  setTimerRemaining: (seconds: number) => void;
  setTimerRunning: (isRunning: boolean) => void;

  // Synchronized timer actions
  updateTimerState: (timerRemaining: number, isTimerRunning: boolean) => void;

  // Sync actions (for real-time updates)
  syncSession: (session: Session) => void;
  initCrossBrowserSync: () => void;

  // Cleanup
  cleanup: () => void;
}

const generateSessionId = (): string => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

const generateParticipantId = (): string => {
  return Math.random().toString(36).substring(2, 15);
};

const generateRoundId = (): string => {
  return Math.random().toString(36).substring(2, 15);
};

// Session synchronization via WebSocket (real-time)

// WebSocket variables
let ws: WebSocket | null = null;
let broadcastChannel: BroadcastChannel | null = null;
let wsReconnectAttempts = 0;
const MAX_WS_RECONNECT_ATTEMPTS = 10;
let wsHeartbeatInterval: NodeJS.Timeout | null = null;
let wsIntentionalClose = false; // Flag to prevent reconnection on intentional close
let wsCurrentSessionId: string | null = null; // Track which session the WebSocket is connected to

// Helper function for retry delays
const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

// Helper function to handle session updates from WebSocket or BroadcastChannel
const handleSessionUpdate = (serverSession: Session, get: () => SessionState, set: (partial: Partial<SessionState>) => void, skipBroadcast = false) => {
  const currentState = get();

  // Check if session actually changed
  const sessionChanged = serverSession.lastActivity > (currentState.currentSession?.lastActivity || 0);

  if (sessionChanged) {
    // Extract timer state from the current round if it exists
    const serverTimerRemaining = serverSession.currentRound?.timerRemaining || 0;
    const serverTimerRunning = serverSession.currentRound?.isTimerRunning || false;
    const currentTimerRemaining = currentState.timerRemaining || 0;

    // CRITICAL: Don't sync timer if local timer is running
    // Timer countdown is client-side only and should not be interrupted by server broadcasts
    // Only sync timer when: timer state changes (started/stopped) OR local timer is not running
    let syncTimer = false;

    if (currentState.isTimerRunning) {
      // If local timer is running, only sync if server says timer stopped
      syncTimer = !serverTimerRunning;
    } else if (serverTimerRunning !== currentState.isTimerRunning) {
      // Timer state changed (stopped to started, or started to stopped)
      syncTimer = true;
    } else if (!serverTimerRunning) {
      // Both timers are stopped, sync if there's a difference
      const timeDiff = Math.abs(serverTimerRemaining - currentTimerRemaining);
      syncTimer = timeDiff > 1;
    }

    set({
      currentSession: serverSession,
      isConnected: true,
      connectionError: null,
      // Sync timer state conditionally for smooth UX
      ...(syncTimer && {
        timerRemaining: serverTimerRemaining,
        isTimerRunning: serverTimerRunning,
      }),
    });
  }
};

// Initialize WebSocket connection for real-time updates
const initializeWebSocket = (sessionId: string, get: () => SessionState, set: (partial: Partial<SessionState>) => void) => {
  // Close existing WebSocket if any
  if (ws && ws.readyState !== WebSocket.CLOSED) {
    wsIntentionalClose = true; // Mark as intentional close
    ws.close();
  }
  wsIntentionalClose = false; // Reset flag for new connection

  try {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    console.log('Connecting to WebSocket:', wsUrl);
    ws = new WebSocket(wsUrl);    ws.onopen = () => {
      console.log('WebSocket connected');
      wsReconnectAttempts = 0;
      wsCurrentSessionId = sessionId; // Track which session we're connected to (set AFTER connection)
      set({ isConnected: true, connectionError: null });

      // Join session
      if (ws) {
        ws.send(JSON.stringify({
          type: 'join-session',
          sessionId
        }));
      }

      // Clear any existing heartbeat
      if (wsHeartbeatInterval) {
        clearInterval(wsHeartbeatInterval);
      }

      // Start heartbeat to keep connection alive
      wsHeartbeatInterval = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping', sessionId }));
        } else if (wsHeartbeatInterval) {
          clearInterval(wsHeartbeatInterval);
          wsHeartbeatInterval = null;
        }
      }, 30000); // Ping every 30 seconds
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'session-update' && message.session) {
          // Only process if this is actually a newer update
          const currentState = get();
          if (!currentState.currentSession ||
              message.session.lastActivity > currentState.currentSession.lastActivity) {
            handleSessionUpdate(message.session, get, set);
          }
        } else if (message.type === 'participant-joined') {
          // Someone joined, refetch session to get updated participant list
          const currentState = get();
          if (currentState.currentSession) {
            fetchSessionFromServer(currentState.currentSession.id).then((session) => {
              if (session) {
                handleSessionUpdate(session, get, set);
              }
            });
          }
        } else if (message.type === 'pong') {
          // Heartbeat acknowledged
        }
      } catch (error) {
        console.error('Error handling WebSocket message:', error);
      }
    };

    ws.onerror = (event) => {
      console.error('WebSocket error event:', event);
      console.error('WebSocket readyState:', ws?.readyState);
      console.error('WebSocket URL:', wsUrl);
      console.error('Event type:', event.type);
      console.error('Event target:', event.target);
      // Try to get more details from the error
      if (event instanceof ErrorEvent) {
        console.error('Error message:', event.message);
        console.error('Error filename:', event.filename);
        console.error('Error lineno:', event.lineno);
      }
      set({ connectionError: 'WebSocket connection error' });
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      set({ isConnected: false });

      // Only reconnect if this was not an intentional close
      if (!wsIntentionalClose && wsReconnectAttempts < MAX_WS_RECONNECT_ATTEMPTS) {
        wsReconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, wsReconnectAttempts - 1), 10000);
        console.log(`Reconnecting WebSocket in ${delay}ms (attempt ${wsReconnectAttempts}/${MAX_WS_RECONNECT_ATTEMPTS})`);

        setTimeout(() => {
          const currentState = get();
          if (currentState.currentSession) {
            initializeWebSocket(currentState.currentSession.id, get, set);
          }
        }, delay);
      } else if (!wsIntentionalClose) {
        console.error('Max WebSocket reconnection attempts reached. Real-time updates unavailable.');
        set({ connectionError: 'Cannot establish real-time connection. Please refresh the page.' });
      }
      // If it was intentional, just log it
      if (wsIntentionalClose) {
        console.log('WebSocket closed intentionally (cleanup or reconnection)');
      }
    };
  } catch (error) {
    console.error('Failed to initialize WebSocket:', error);
    set({ connectionError: 'Failed to connect to WebSocket server' });
  }
};

// Send message via WebSocket (no fallback to prevent circular calls)
const sendWebSocketMessage = (message: { type: string; sessionId: string; data?: unknown }) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
  // Don't fallback to HTTP - that's handled by syncSessionToServer
};

// Helper function to sync session via HTTP (reliable)
const syncSessionToServer = async (session: Session, skipBroadcast = false, preserveTimerOnServer = false) => {
  try {
    // Send via WebSocket for instant updates (if connected)
    sendWebSocketMessage({
      type: 'session-update',
      sessionId: session.id,
      data: { session }
    });

    // Also use HTTP API for reliability
    await fetch(`/api/sessions/${session.id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ session, preserveTimer: preserveTimerOnServer }),
    });

    // Only broadcast to same-browser tabs if not skipped (to prevent loops)
    if (!skipBroadcast && broadcastChannel) {
      broadcastChannel.postMessage({
        type: 'session-update',
        session
      });
    }
  } catch (error) {
    console.warn('Failed to sync session to server:', error);
  }
};

// Helper function to fetch session from server (for initial load or fallback)
const fetchSessionFromServer = async (sessionId: string): Promise<Session | null> => {
  try {
    const response = await fetch(`/api/sessions/${sessionId}`);

    if (response.ok) {
      const data = await response.json();
      return data.session;
    } else if (response.status === 404) {
      return null; // Session doesn't exist
    } else {
      console.warn('Failed to fetch session from server:', response.statusText);
      return null;
    }
  } catch (error) {
    console.warn('Failed to fetch session from server:', error);
    return null;
  }
};

// Helper function to fetch session with retry logic and exponential backoff
const fetchSessionWithRetry = async (sessionId: string, retries = 3): Promise<Session | null> => {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fetchSessionFromServer(sessionId);
    } catch (error) {
      console.warn(`Polling attempt ${attempt + 1}/${retries} failed:`, error);

      if (attempt === retries - 1) {
        // Last attempt failed, log error and return null
        console.error('All polling attempts failed, session updates may be stale');
        return null;
      }

      // Exponential backoff: 1s, 2s, 4s
      const delayMs = Math.pow(2, attempt) * 1000;
      console.log(`Retrying in ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }
  return null; // Should never reach here, but TypeScript safety
};

// Removed sendHeartbeat function - using polling timestamps for connection detection

// Helper function to send lightweight presence update (avoids full session sync)
const sendPresenceUpdate = async (sessionId: string, participantId: string): Promise<boolean> => {
  try {
    const response = await fetch(`/api/sessions/${sessionId}/presence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ participantId }),
    });

    return response.ok;
  } catch (error) {
    console.warn('Failed to send presence update:', error);
    return false;
  }
};

// Helper function to detect and mark stale participants as offline
// A participant is considered stale if they haven't polled in 45 seconds
const STALE_PARTICIPANT_TIMEOUT = 45000; // 45 seconds (increased for more stable detection)

const checkStaleParticipants = async (session: Session): Promise<Session | null> => {
  const now = Date.now();
  let hasChanges = false;
  const updatedParticipants = { ...session.participants };

  // Check each participant's lastSeen timestamp
  for (const [id, participant] of Object.entries(session.participants)) {
    const timeSinceLastSeen = now - participant.lastSeen;

    // If participant is marked as connected but hasn't been seen recently, mark as offline
    if (participant.isConnected && timeSinceLastSeen > STALE_PARTICIPANT_TIMEOUT) {
      updatedParticipants[id] = {
        ...participant,
        isConnected: false,
      };
      hasChanges = true;
    }
  }

  // Only return updated session if there were changes
  if (hasChanges) {
    return {
      ...session,
      participants: updatedParticipants,
      // DON'T update lastActivity - this is just a presence update
    };
  }

  return null;
};

// Helper function to join session on server (HTTP only)
const joinSessionOnServer = async (sessionId: string, participant: Participant) => {
  try {
    const response = await fetch(`/api/sessions/${sessionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ participant, action: 'join' }),
    });

    if (response.ok) {
      const data = await response.json();
      return data.session;
    } else {
      console.warn('Failed to join session on server:', response.statusText);
      return null;
    }
  } catch (error) {
    console.warn('Failed to join session on server:', error);
    return null;
  }
};


export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      currentSession: null,
      currentParticipant: null,
      isConnected: false,
      connectionError: null,
      timerRemaining: 0,
      isTimerRunning: false,

      createSession: async (moderatorNickname: string, scoringMethod: ScoringMethod) => {
        const sessionId = generateSessionId();
        const moderatorId = generateParticipantId();
        const now = Date.now();

        const moderator: Participant = {
          id: moderatorId,
          nickname: moderatorNickname,
          role: 'moderator',
          isConnected: true,
          lastSeen: now,
        };

        const session: Session = {
          id: sessionId,
          moderatorId,
          scoringMethod,
          participants: {
            [moderatorId]: moderator,
          },
          currentRound: null,
          rounds: [],
          createdAt: now,
          lastActivity: now,
        };

        // Sync session to server and WAIT for it to complete
        await syncSessionToServer(session);

        // Save moderator info for future reconnection
        setActiveParticipant({
          sessionId,
          participantId: moderatorId,
          nickname: moderatorNickname,
          role: 'moderator',
          timestamp: now,
        });

        set({
          currentSession: session,
          currentParticipant: moderator,
          isConnected: true,
          connectionError: null,
        });

        return sessionId;
      },

      joinSession: async (sessionId: string, nickname: string) => {
        // First, cleanup any existing session state
        const state = get();
        if (state.currentSession) {
          // Clear broadcast channel from old session
          if (broadcastChannel) {
            broadcastChannel.close();
            broadcastChannel = null;
          }
        }

        // Check if this is a reconnection
        const savedParticipant = getActiveParticipant(sessionId);
        let participantId: string;
        let isReconnection = false;

        if (savedParticipant && savedParticipant.nickname === nickname) {
          // Reconnecting with saved participant ID
          participantId = savedParticipant.participantId;
          isReconnection = true;
          console.log('Reconnecting as existing participant:', participantId);
        } else {
          // New participant
          participantId = generateParticipantId();
          console.log('Joining as new participant:', participantId);
        }

        const now = Date.now();

        const participant: Participant = {
          id: participantId,
          nickname,
          role: savedParticipant?.role || 'participant',
          isConnected: true,
          lastSeen: now,
        };

        try {
          // First, try to fetch existing session from server
          const existingSession = await fetchSessionFromServer(sessionId);

          if (existingSession) {
            // Check if participant already exists in session (reconnection case)
            const existingParticipant = existingSession.participants[participantId];

            // Session exists, add or update participant
            const updatedSession = {
              ...existingSession,
              participants: {
                ...existingSession.participants,
                [participantId]: existingParticipant ? {
                  ...existingParticipant,
                  isConnected: true,
                  lastSeen: now,
                } : participant,
              },
              lastActivity: now,
            };

            // Sync the updated session to server
            await syncSessionToServer(updatedSession);

            // Save participant info for future reconnection
            setActiveParticipant({
              sessionId,
              participantId,
              nickname,
              role: updatedSession.participants[participantId].role,
              timestamp: now,
            });

            set({
              currentSession: updatedSession,
              currentParticipant: updatedSession.participants[participantId],
              isConnected: true,
              connectionError: null,
              timerRemaining: updatedSession.currentRound?.timerRemaining || 0,
              isTimerRunning: updatedSession.currentRound?.isTimerRunning || false,
            });

            // Initialize WebSocket immediately after joining
            // This ensures the WebSocket is connected before any updates are broadcast
            initializeWebSocket(sessionId, get, set);

            return true;
          } else {
            // Try to join using the join API as fallback
            const updatedSession = await joinSessionOnServer(sessionId, participant);

            if (updatedSession) {
              // Successfully joined existing session via API
              // Save participant info for future reconnection
              setActiveParticipant({
                sessionId,
                participantId,
                nickname,
                role: participant.role,
                timestamp: now,
              });

              set({
                currentSession: updatedSession,
                currentParticipant: participant,
                isConnected: true,
                connectionError: null,
                timerRemaining: updatedSession.currentRound?.timerRemaining || 0,
                isTimerRunning: updatedSession.currentRound?.isTimerRunning || false,
              });

              // Initialize WebSocket immediately after joining
              initializeWebSocket(sessionId, get, set);

              return true;
            } else {
              // Session doesn't exist, create a new one (participant becomes moderator)
              const session: Session = {
                id: sessionId,
                moderatorId: participantId,
                scoringMethod: 'fibonacci',
                participants: {
                  [participantId]: {
                    ...participant,
                    role: 'moderator',
                  },
                },
                currentRound: null,
                rounds: [],
                createdAt: now,
                lastActivity: now,
              };

              // Sync new session to server
              await syncSessionToServer(session);

              // Save participant info for future reconnection
              setActiveParticipant({
                sessionId,
                participantId,
                nickname,
                role: 'moderator',
                timestamp: now,
              });

              set({
                currentSession: session,
                currentParticipant: {
                  ...participant,
                  role: 'moderator',
                },
                isConnected: true,
                connectionError: null,
                timerRemaining: 0,
                isTimerRunning: false,
              });

              // Initialize WebSocket immediately after creating session
              initializeWebSocket(sessionId, get, set);

              return true;
            }
          }
        } catch (error) {
          console.error('Failed to join session:', error);
          set({
            connectionError: 'Failed to join session',
          });
          return false;
        }
      },

      leaveSession: async () => {
        const state = get();

        // Mark participant as offline before leaving
        if (state.currentSession && state.currentParticipant) {
          const updatedParticipant = {
            ...state.currentParticipant,
            isConnected: false,
            lastSeen: Date.now(),
          };

          const updatedSession = {
            ...state.currentSession,
            participants: {
              ...state.currentSession.participants,
              [state.currentParticipant.id]: updatedParticipant,
            },
          };

          // Sync to server
          await syncSessionToServer(updatedSession);

          // Keep participant info in localStorage for potential reconnection
          // Don't clear it here - let it expire naturally after 24 hours
        }

        set({
          currentSession: null,
          currentParticipant: null,
          isConnected: false,
          connectionError: null,
          timerRemaining: 0,
          isTimerRunning: false,
        });
      },

      startVotingRound: async (timerDuration: TimerDuration) => {
        const state = get();
        if (!state.currentSession || !state.currentParticipant) return;
        if (state.currentParticipant.role !== 'moderator') return;

        const roundId = generateRoundId();
        const now = Date.now();

        const newRound: VotingRound = {
          id: roundId,
          phase: 'voting',
          timerDuration,
          startTime: now,
          endTime: null,
          votes: {},
          // Initialize timer state
          timerRemaining: timerDuration,
          isTimerRunning: true,
        };

        const updatedSession = {
          ...state.currentSession,
          currentRound: newRound,
          lastActivity: now,
        };

        // Sync to server and WAIT for it to complete
        await syncSessionToServer(updatedSession);

        set({
          currentSession: updatedSession,
          timerRemaining: timerDuration,
          isTimerRunning: true,
        });
      },

      castVote: (value: string | number) => {
        const state = get();
        if (!state.currentSession || !state.currentParticipant || !state.currentSession.currentRound) return;
        if (state.currentSession.currentRound.phase !== 'voting') return;

        const vote: Vote = {
          participantId: state.currentParticipant.id,
          value,
          timestamp: Date.now(),
        };

        const updatedRound = {
          ...state.currentSession.currentRound,
          votes: {
            ...state.currentSession.currentRound.votes,
            [state.currentParticipant.id]: vote,
          },
        };

        const updatedSession = {
          ...state.currentSession,
          currentRound: updatedRound,
          lastActivity: Date.now(),
        };

        // Sync to server - preserve timer state (participant shouldn't affect timer)
        syncSessionToServer(updatedSession, false, true);

        set({
          currentSession: updatedSession,
        });
      },

      revealVotes: async () => {
        const state = get();
        if (!state.currentSession || !state.currentParticipant || !state.currentSession.currentRound) return;
        if (state.currentParticipant.role !== 'moderator') return;

        // CRITICAL: Fetch latest session from server to ensure we have ALL votes
        const latestSession = await fetchSessionWithRetry(state.currentSession.id);
        if (!latestSession || !latestSession.currentRound) return;

        const now = Date.now();
        const updatedRound = {
          ...latestSession.currentRound,  // Use server's round data (has all votes!)
          phase: 'revealed' as VotingPhase,
          endTime: now,
          // Stop the timer when votes are revealed
          timerRemaining: 0,
          isTimerRunning: false,
        };

        const updatedSession = {
          ...latestSession,  // Use server's session data
          currentRound: updatedRound,
          rounds: [...latestSession.rounds, updatedRound],
          lastActivity: now,
        };

        // Sync to server
        await syncSessionToServer(updatedSession);

        set({
          currentSession: updatedSession,
          isTimerRunning: false,
          timerRemaining: 0,
        });
      },

      changeScoringMethod: (method: ScoringMethod) => {
        const state = get();
        if (!state.currentSession || !state.currentParticipant) return;
        if (state.currentParticipant.role !== 'moderator') return;

        const updatedSession = {
          ...state.currentSession,
          scoringMethod: method,
          lastActivity: Date.now(),
        };

        // Sync to server
        syncSessionToServer(updatedSession);

        set({
          currentSession: updatedSession,
        });
      },

      updateParticipantStatus: (participantId: string, isConnected: boolean) => {
        const state = get();
        if (!state.currentSession) return;

        const participant = state.currentSession.participants[participantId];
        if (!participant) return;

        const updatedParticipant = {
          ...participant,
          isConnected,
          lastSeen: Date.now(),
        };

        const updatedSession = {
          ...state.currentSession,
          participants: {
            ...state.currentSession.participants,
            [participantId]: updatedParticipant,
          },
          lastActivity: Date.now(),
        };

        set({
          currentSession: updatedSession,
        });
      },

      setTimerRemaining: (seconds: number) => {
        set({ timerRemaining: seconds });
      },

      setTimerRunning: (isRunning: boolean) => {
        set({ isTimerRunning: isRunning });
      },

      updateTimerState: async (timerRemaining: number, isTimerRunning: boolean) => {
        const state = get();
        if (!state.currentSession || !state.currentSession.currentRound) return;

        // Only sync to server when timer stops (not every tick)
        // Timer countdown is client-side display only for smooth UX
        const shouldSyncToServer = !isTimerRunning || timerRemaining === 0;

        if (shouldSyncToServer) {
          try {
            // Fetch latest session to ensure we have all votes before stopping timer
            const latestSession = await fetchSessionWithRetry(state.currentSession.id);
            if (!latestSession || !latestSession.currentRound) return;

            // Update timer state to stopped
            const updatedRound = {
              ...latestSession.currentRound,
              timerRemaining: 0,
              isTimerRunning: false,
            };

            const updatedSession = {
              ...latestSession,
              currentRound: updatedRound,
              lastActivity: Date.now(), // Update lastActivity when timer stops
            };

            // Sync to server only when stopping
            await syncSessionToServer(updatedSession);

            set({
              currentSession: updatedSession,
              timerRemaining: 0,
              isTimerRunning: false,
            });
          } catch (error) {
            console.warn('Failed to update timer state:', error);
          }
        } else {
          // Just update local display - no server sync needed for countdown ticks
          set({
            timerRemaining,
            isTimerRunning,
          });
        }
      },

      syncSession: (session: Session) => {
        // Extract timer state from the current round if it exists
        const timerRemaining = session.currentRound?.timerRemaining || 0;
        const isTimerRunning = session.currentRound?.isTimerRunning || false;

        set({
          currentSession: session,
          isConnected: true,
          connectionError: null,
          // Sync timer state from session data
          timerRemaining,
          isTimerRunning,
        });
      },

      initCrossBrowserSync: () => {
        const state = get();
        if (!state.currentSession) return;

        // If WebSocket is OPEN and connected to this session, don't reinitialize
        if (ws &&
            ws.readyState === WebSocket.OPEN &&
            wsCurrentSessionId === state.currentSession.id) {
          console.log('WebSocket already connected to this session, skipping reinitialization');
          return;
        }

        // If WebSocket is CONNECTING to this session, let it finish
        // (Don't check wsCurrentSessionId here since it's only set after connection)
        if (ws && ws.readyState === WebSocket.CONNECTING) {
          console.log('WebSocket is connecting, waiting for connection to complete');
          return;
        }

        // Close existing WebSocket only if switching sessions or if it's in a bad state
        if (ws && ws.readyState !== WebSocket.CLOSED) {
          wsIntentionalClose = true; // Mark as intentional close to prevent reconnection
          ws.close();
          ws = null;
        }

        // Close old BroadcastChannel if it exists (to avoid listening to old sessions)
        if (broadcastChannel) {
          broadcastChannel.close();
          broadcastChannel = null;
        }

        // Initialize NEW BroadcastChannel for instant same-browser tab updates
        if (typeof window !== 'undefined') {
          try {
            broadcastChannel = new BroadcastChannel(`session-${state.currentSession.id}`);
            broadcastChannel.onmessage = (event) => {
              if (event.data.type === 'session-update' && event.data.session) {
                handleSessionUpdate(event.data.session, get, set);
              }
            };
          } catch (error) {
            console.warn('BroadcastChannel not supported:', error);
          }
        }

        // Initialize WebSocket for real-time updates (only if not already connected to this session)
        if (!ws || ws.readyState === WebSocket.CLOSED || wsCurrentSessionId !== state.currentSession.id) {
          initializeWebSocket(state.currentSession.id, get, set);
        }
      },

      cleanup: () => {
        // Close WebSocket
        if (ws && ws.readyState !== WebSocket.CLOSED) {
          wsIntentionalClose = true; // Mark as intentional close
          ws.close();
          ws = null;
        }
        wsCurrentSessionId = null; // Clear session tracking

        // Clear heartbeat
        if (wsHeartbeatInterval) {
          clearInterval(wsHeartbeatInterval);
          wsHeartbeatInterval = null;
        }

        // Close BroadcastChannel
        if (broadcastChannel) {
          broadcastChannel.close();
          broadcastChannel = null;
        }

        set({
          currentSession: null,
          currentParticipant: null,
          isConnected: false,
          connectionError: null,
          timerRemaining: 0,
          isTimerRunning: false,
        });
      },
    }),
    {
      name: 'story-points-session',
      partialize: (state) => ({
        // Only persist participant for nickname memory
        // DON'T persist currentSession to avoid stale data issues
        currentParticipant: state.currentParticipant,
      }),
    }
  )
);