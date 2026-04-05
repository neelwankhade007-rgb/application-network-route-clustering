/**
 * tracerouteHandler.js (WebSocket handler)
 * 
 * Handles real-time traceroute streaming via Socket.IO.
 * 
 * EVENTS:
 * Client → Server:
 *   trace:start  { domain: string }  — Start a new traceroute
 *   trace:abort  — Abort the current traceroute
 * 
 * Server → Client:
 *   hop:update   { hop }             — A new hop was discovered
 *   trace:complete { hops, analytics, timedOut } — Trace finished
 *   trace:error  { message }         — An error occurred
 * 
 * SECURITY:
 * - Only one concurrent trace per socket connection (prevents abuse)
 * - Input is validated before execution
 * - Traceroute has a 30-second timeout
 */

const { validateInput, executeTraceroute } = require('../services/tracerouteService');
const { calculateAnalytics } = require('../services/analyticsService');

/**
 * Registers traceroute event handlers on a Socket.IO socket.
 * 
 * @param {import('socket.io').Socket} socket - The connected socket
 */
function registerTracerouteHandler(socket) {
  // Track active trace to prevent concurrent executions
  let activeKill = null;
  let isTracing = false;

  socket.on('trace:start', (data) => {
    const { domain } = data || {};

    console.log(`[Socket ${socket.id}] trace:start for domain: ${domain}`);

    // Prevent concurrent traces on the same socket
    if (isTracing) {
      socket.emit('trace:error', {
        message: 'A traceroute is already in progress. Please wait or abort it first.'
      });
      return;
    }

    // Validate input
    const validation = validateInput(domain);
    if (!validation.valid) {
      socket.emit('trace:error', { message: validation.error });
      return;
    }

    const cleanDomain = domain.trim().toLowerCase();
    isTracing = true;

    // Execute traceroute with streaming callbacks
    activeKill = executeTraceroute(
      cleanDomain,
      // onHop — emit each hop in real-time to the client
      (hop) => {
        socket.emit('hop:update', hop);
      },
      // onComplete — send final results with analytics
      (hops, timedOut) => {
        const analytics = calculateAnalytics(hops);
        socket.emit('trace:complete', {
          domain: cleanDomain,
          hops,
          analytics,
          timedOut
        });
        isTracing = false;
        activeKill = null;
        console.log(`[Socket ${socket.id}] trace:complete — ${hops.length} hops`);
      },
      // onError
      (errorMessage) => {
        socket.emit('trace:error', { message: errorMessage });
        isTracing = false;
        activeKill = null;
        console.error(`[Socket ${socket.id}] trace:error — ${errorMessage}`);
      }
    );
  });

  // Allow client to abort an in-progress trace
  socket.on('trace:abort', () => {
    if (activeKill) {
      activeKill();
      isTracing = false;
      activeKill = null;
      socket.emit('trace:error', { message: 'Traceroute aborted by user.' });
      console.log(`[Socket ${socket.id}] trace:abort`);
    }
  });

  // Clean up on disconnect — kill any running traceroute
  socket.on('disconnect', () => {
    if (activeKill) {
      activeKill();
      isTracing = false;
      activeKill = null;
    }
    console.log(`[Socket ${socket.id}] disconnected`);
  });
}

module.exports = { registerTracerouteHandler };
