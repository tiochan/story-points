import { NextRequest, NextResponse } from 'next/server';
import { Session } from '@/types/session';
import { sessions } from '@/lib/sessionStorage';

// Helper function to generate ETag from session data
function generateETag(session: Session): string {
  // Create a hash based on lastActivity and participant count for change detection
  const changeIndicator = `${session.lastActivity}-${Object.keys(session.participants).length}-${session.currentRound?.phase || 'none'}`;
  return `"${Buffer.from(changeIndicator).toString('base64')}"`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const session = sessions.get(sessionId);

  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  // Generate ETag for the current session state
  const etag = generateETag(session);

  // Check if client has the same version (If-None-Match header)
  const clientETag = request.headers.get('if-none-match');
  if (clientETag === etag) {
    // Session hasn't changed, return 304 Not Modified
    return new NextResponse(null, {
      status: 304,
      headers: {
        'ETag': etag,
        'Cache-Control': 'no-cache'
      }
    });
  }

  // Session has changed, return full data with ETag
  return NextResponse.json({ session }, {
    headers: {
      'ETag': etag,
      'Cache-Control': 'no-cache'
    }
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const body = await request.json();
  const { session, preserveTimer }: { session: Session; preserveTimer?: boolean } = body;

  // Get existing session from server
  const existingSession = sessions.get(sessionId);

  if (existingSession) {
    // Detect if this is just a presence update (only lastSeen changed)
    const isPresenceOnlyUpdate =
      session.lastActivity === existingSession.lastActivity &&
      JSON.stringify(session.currentRound) === JSON.stringify(existingSession.currentRound) &&
      Object.keys(session.participants).length === Object.keys(existingSession.participants).length;

    // Merge updates intelligently to prevent race conditions
    const mergedSession: Session = {
      ...existingSession,
      ...session,
      // Only update lastActivity if this is a meaningful change, not just presence
      lastActivity: isPresenceOnlyUpdate
        ? existingSession.lastActivity
        : Math.max(existingSession.lastActivity || 0, session.lastActivity || 0),
      // Merge participants (don't lose any)
      participants: {
        ...existingSession.participants,
        ...session.participants,
      },
      // Merge currentRound carefully
      currentRound: session.currentRound ? {
        ...existingSession.currentRound,
        ...session.currentRound,
        // CRITICAL: Conditionally preserve timer state based on preserveTimer flag
        // When preserveTimer=true (participant voting), use server's timer values
        // When preserveTimer=false/undefined (moderator actions), use client's timer values
        timerRemaining: preserveTimer
          ? (existingSession.currentRound?.timerRemaining ?? 0)
          : session.currentRound.timerRemaining,
        isTimerRunning: preserveTimer
          ? (existingSession.currentRound?.isTimerRunning ?? false)
          : session.currentRound.isTimerRunning,
        // Merge votes (critical - don't lose any votes!)
        votes: {
          ...(existingSession.currentRound?.votes || {}),
          ...(session.currentRound?.votes || {}),
        },
      } : existingSession.currentRound,
    };

    sessions.set(sessionId, mergedSession);
    return NextResponse.json({ success: true, session: mergedSession });
  } else {
    // New session, just set it
    sessions.set(sessionId, {
      ...session,
      lastActivity: Date.now(),
    });
    return NextResponse.json({ success: true, session: sessions.get(sessionId) });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const body = await request.json();
  const { participant, action } = body;

  const session = sessions.get(sessionId);
  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const updatedSession = { ...session };

  if (action === 'join' && participant) {
    // Add participant to session
    updatedSession.participants = {
      ...updatedSession.participants,
      [participant.id]: participant,
    };
    updatedSession.lastActivity = Date.now();
  } else if (action === 'leave' && participant) {
    // Remove participant from session
    const { [participant.id]: _removed, ...remainingParticipants } = updatedSession.participants;
    updatedSession.participants = remainingParticipants;
    updatedSession.lastActivity = Date.now();
  }

  sessions.set(sessionId, updatedSession);
  return NextResponse.json({ success: true, session: updatedSession });
}