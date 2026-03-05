const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { WebSocketServer } = require('ws');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// In-memory session storage for WebSocket server
const sessions = new Map();
const sessionConnections = new Map();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      // Log incoming HTTP requests (except static files)
      if (!req.url.includes('/_next/') && !req.url.includes('/favicon')) {
        console.log(`[HTTP] ${req.method} ${req.url}`);
      }
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  // Attach WebSocket server to the same HTTP server
  const wss = new WebSocketServer({
    noServer: true, // Don't attach to server automatically
    perMessageDeflate: false,
    skipUTF8Validation: true,
  });

  // Handle WebSocket upgrade requests
  server.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url);

    console.log('==========================================');
    console.log('[WEBSOCKET UPGRADE] Request received!');
    console.log('[WEBSOCKET UPGRADE] Path:', pathname);
    console.log('[WEBSOCKET UPGRADE] Headers:', request.headers);
    console.log('==========================================');

    if (pathname === '/ws') {
      // Our custom WebSocket for real-time session updates
      wss.handleUpgrade(request, socket, head, (ws) => {
        console.log('[WEBSOCKET] Handshake completed successfully!');
        wss.emit('connection', ws, request);
      });
    } else {
      console.log('[WEBSOCKET] Ignoring non-/ws WebSocket upgrade:', pathname);
    }
    // Ignore other paths (like HMR) - they'll timeout naturally
  });

  server.on('error', (error) => {
    console.error('HTTP Server error:', error);
  });

  wss.on('error', (error) => {
    console.error('WebSocket Server error:', error);
  });

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection');

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        handleWebSocketMessage(ws, message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      // Remove connection from all sessions
      for (const [sessionId, connections] of sessionConnections.entries()) {
        connections.delete(ws);
        if (connections.size === 0) {
          sessionConnections.delete(sessionId);
        }
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket connection error:', error);
    });
  });

  function handleWebSocketMessage(ws, message) {
    const { type, sessionId } = message;

    switch (type) {
      case 'join-session':
        // Add connection to session
        if (!sessionConnections.has(sessionId)) {
          sessionConnections.set(sessionId, new Set());
        }
        sessionConnections.get(sessionId)?.add(ws);
        console.log(`Session ${sessionId} now has ${sessionConnections.get(sessionId)?.size} connections`);

        // Send acknowledgment back to client
        if (ws.readyState === 1) {
          ws.send(JSON.stringify({ type: 'joined', sessionId }));
        }

        // Notify other participants that someone joined (they should refetch session)
        broadcastToSession(sessionId, {
          type: 'participant-joined',
          sessionId
        }, ws);
        break;

      case 'session-update':
        // Broadcast to all connections EXCEPT sender to prevent echo
        broadcastToSession(sessionId, {
          type: 'session-update',
          session: message.data?.session
        }, ws);
        break;

      case 'ping':
        // Respond to heartbeat
        if (ws.readyState === 1) {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
        break;
    }
  }

  function broadcastToSession(sessionId, message, excludeWs = null) {
    const connections = sessionConnections.get(sessionId);
    if (connections) {
      const messageStr = JSON.stringify(message);
      connections.forEach((ws) => {
        // Don't send back to sender
        if (ws !== excludeWs && ws.readyState === 1) { // WebSocket.OPEN
          ws.send(messageStr);
        }
      });
    }
  }

  server.once('error', (err) => {
    console.error(err);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log('==========================================');
    console.log(`> Server ready on http://${hostname}:${port}`);
    console.log(`> WebSocket server ready on ws://${hostname}:${port}/ws`);
    console.log(`> Environment: ${dev ? 'development' : 'production'}`);
    console.log(`> Logging enabled for all HTTP and WebSocket requests`);
    console.log('==========================================');
  });
});
