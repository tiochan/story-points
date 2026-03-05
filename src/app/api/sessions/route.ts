import { NextRequest, NextResponse } from 'next/server';
import { Session } from '@/types/session';
import { sessions } from '@/lib/sessionStorage';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { session }: { session: Session } = body;

  // Store the session
  sessions.set(session.id, {
    ...session,
    lastActivity: Date.now(),
  });

  return NextResponse.json({ success: true, session: sessions.get(session.id) });
}

// Get all sessions (for debugging)
export async function GET() {
  const allSessions = Array.from(sessions.entries()).map(([id, session]) => ({
    id,
    participantCount: Object.keys(session.participants).length,
    lastActivity: session.lastActivity,
  }));

  return NextResponse.json({ sessions: allSessions });
}