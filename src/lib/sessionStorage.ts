import { Session } from '@/types/session';

// In-memory session storage (shared across API routes)
// Use globalThis to persist across Next.js route reloads in development
const globalForSessions = globalThis as unknown as {
  sessions: Map<string, Session> | undefined;
};

export const sessions =
  globalForSessions.sessions ?? new Map<string, Session>();

globalForSessions.sessions = sessions;