/**
 * socket.js — Socket.IO client singleton
 * 
 * Creates a single Socket.IO connection to the backend server.
 * Using a singleton prevents multiple connections when components re-render.
 * 
 * The connection is configured with:
 * - autoConnect: false — we connect manually when needed
 * - reconnection: true — auto-reconnect on disconnect
 * - reconnectionAttempts: 5 — give up after 5 failed attempts
 */

import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:3001';

const socket = io(BACKEND_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  timeout: 10000,
});

export default socket;
