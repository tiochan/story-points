// Initialize WebSocket server by making a request to the websocket route
export const initializeWebSocketServer = async () => {
  if (typeof window === 'undefined') return; // Only run on client

  try {
    const response = await fetch('/api/websocket');
    if (response.ok) {
      console.log('WebSocket server initialized');
    } else {
      console.warn('Failed to initialize WebSocket server:', await response.text());
    }
  } catch (error) {
    console.warn('Could not initialize WebSocket server:', error);
  }
};
