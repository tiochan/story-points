import { WebSocketServer, WebSocket } from 'ws';
import { sessions } from '@/lib/sessionStorage';
import { Session, Participant } from '@/types/session';

// Use globalThis to persist WebSocket server and connections across Next.js route reloads
const globalForWebSocket = globalThis as unknown as {
  wss: WebSocketServer | undefined;
  sessionConnections: Map<string, Set<WebSocket>> | undefined;
};

// Initialize sessionConnections first
if (!globalForWebSocket.sessionConnections) {
  globalForWebSocket.sessionConnections = new Map<string, Set<WebSocket>>();
}

// WebSocket server instance
let wss: WebSocketServer | null = globalForWebSocket.wss ?? null;

// Client connections by session ID
const sessionConnections = globalForWebSocket.sessionConnections;

export async function GET() {
  // Initialize WebSocket server if not already done
  if (!wss) {
    try {
      console.log('Creating new WebSocket server on port 3034...');
      wss = new WebSocketServer({
        port: 3034,
        perMessageDeflate: false,
        // Disable native extensions to avoid bufferUtil issues
        skipUTF8Validation: true,
      });

      wss.on('connection', (ws) => {
        console.log('New WebSocket connection');

        ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            console.log('WebSocket message received:', message.type, message.sessionId);
            handleWebSocketMessage(ws, message);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        });

        ws.on('close', () => {
          // Remove connection from all sessions
          for (const [sessionId, connections] of sessionConnections.entries()) {
            connections.delete(ws);
            if (connections.size === 0) {
              sessionConnections.delete(sessionId);
            }
          }
        });

        ws.on('error', (error) => {
          console.error('WebSocket error:', error);
        });
      });

      wss.on('error', (error) => {
        console.error('WebSocket server error:', error);
        // Reset wss to null so it can be recreated on next request
        wss = null;
        globalForWebSocket.wss = undefined;
      });

      // Update global reference
      globalForWebSocket.wss = wss;
      console.log('WebSocket server started on port 3034');
    } catch (error) {
      console.error('Failed to start WebSocket server:', error);
      // Reset wss to null so it can be recreated on next request
      wss = null;
      globalForWebSocket.wss = undefined;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return new Response(`Failed to start WebSocket server: ${errorMessage}`, { status: 500 });
    }
  } else {
    console.log('WebSocket server already running on port 3034');
  }

  return new Response('WebSocket server is running on port 3034', { status: 200 });
}

interface WebSocketMessage {
  type: string;
  sessionId: string;
  data?: {
    session?: Session;
    participant?: Participant;
  };
}

function handleWebSocketMessage(ws: WebSocket, message: WebSocketMessage) {
  const { type, sessionId, data } = message;
  console.log('Handling WebSocket message:', type, 'for session:', sessionId);

  switch (type) {
    case 'join-session':
      console.log(`Adding WebSocket connection to session: ${sessionId}`);
      // Add connection to session
      if (!sessionConnections.has(sessionId)) {
        sessionConnections.set(sessionId, new Set());
      }
      sessionConnections.get(sessionId)?.add(ws);
      console.log(`Session ${sessionId} now has ${sessionConnections.get(sessionId)?.size} connections`);

      // Send current session state
      const session = sessions.get(sessionId);
      if (session) {
        console.log(`Sending session state to new connection for session ${sessionId}`);
        ws.send(JSON.stringify({
          type: 'session-update',
          session
        }));
      } else {
        console.log(`No session found for ${sessionId}`);
      }
      break;

    case 'session-update':
      // Update session and broadcast to all connections in this session
      if (data?.session) {
        sessions.set(sessionId, { ...data.session, lastActivity: Date.now() });
        broadcastToSession(sessionId, {
          type: 'session-update',
          session: sessions.get(sessionId)
        });
      }
      break;

    case 'participant-join':
      // Handle participant joining
      const currentSession = sessions.get(sessionId);
      if (currentSession && data?.participant) {
        currentSession.participants[data.participant.id] = data.participant;
        currentSession.lastActivity = Date.now();
        sessions.set(sessionId, currentSession);

        broadcastToSession(sessionId, {
          type: 'session-update',
          session: currentSession
        });
      }
      break;

    default:
      console.log('Unknown message type:', type);
  }
}

function broadcastToSession(sessionId: string, message: Record<string, unknown>) {
  const connections = sessionConnections.get(sessionId);
  console.log(`Broadcasting to session ${sessionId}: ${connections?.size || 0} connections`);
  if (connections) {
    const messageStr = JSON.stringify(message);
    let sentCount = 0;
    connections.forEach((ws) => {
      if (ws.readyState === 1) { // WebSocket.OPEN
        ws.send(messageStr);
        sentCount++;
      }
    });
    console.log(`Message sent to ${sentCount} connections in session ${sessionId}`);
  } else {
    console.log(`No connections found for session ${sessionId}`);
  }
}