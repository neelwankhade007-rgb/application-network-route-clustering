/**
 * server.js — Entry point for the Internet Route Visualizer backend
 * 
 * Sets up:
 * 1. Express HTTP server with CORS and JSON body parsing
 * 2. REST API endpoint (POST /api/traceroute) as a fallback
 * 3. Socket.IO WebSocket server for real-time hop streaming
 * 
 * The server listens on port 3001 by default.
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const tracerouteRoute = require('./routes/traceroute');
const { registerTracerouteHandler } = require('./socket/tracerouteHandler');

const PORT = process.env.PORT || 3001;

// --- Express Setup ---
const app = express();
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST']
}));
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// REST traceroute endpoint (non-streaming fallback)
app.use('/api/traceroute', tracerouteRoute);

// --- HTTP + Socket.IO Setup ---
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST']
  }
});

// Handle new WebSocket connections
io.on('connection', (socket) => {
  console.log(`[Server] Client connected: ${socket.id}`);
  registerTracerouteHandler(socket);
});

// --- Start Server ---
server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║   Internet Route Visualizer — Backend Server      ║
║   Running on http://localhost:${PORT}               ║
║   WebSocket ready for connections                 ║
╚═══════════════════════════════════════════════════╝
  `);
});
