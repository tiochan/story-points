import { NextRequest, NextResponse } from 'next/server';
import { sessions } from '@/lib/sessionStorage';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const body = await request.json();
  const { participantId }: { participantId: string } = body;

  const session = sessions.get(sessionId);
  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const participant = session.participants[participantId];
  if (!participant) {
    return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
  }

  // Update only presence information (lightweight)
  const updatedParticipant = {
    ...participant,
    lastSeen: Date.now(),
    isConnected: true,
  };

  const updatedSession = {
    ...session,
    participants: {
      ...session.participants,
      [participantId]: updatedParticipant,
    },
    // DON'T update lastActivity for presence updates - they're not meaningful changes
  };

  sessions.set(sessionId, updatedSession);

  return NextResponse.json({
    success: true,
    participant: updatedParticipant
  });
}