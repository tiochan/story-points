'use client';

import { useEffect } from 'react';
import { initializeWebSocketServer } from '@/lib/initWebSocket';

export default function WebSocketInitializer() {
  useEffect(() => {
    initializeWebSocketServer();
  }, []);

  return null;
}
