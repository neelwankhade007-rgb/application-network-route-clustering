/**
 * traceroute.js (REST route)
 * 
 * POST /api/traceroute — REST fallback for clients that can't use WebSocket.
 * Runs the full traceroute and returns all hops + analytics as JSON.
 * 
 * NOTE: This is a non-streaming endpoint. For real-time updates,
 * use the WebSocket connection which emits hop:update events.
 */

const express = require('express');
const router = express.Router();
const { validateInput, executeTraceroute } = require('../services/tracerouteService');
const { calculateAnalytics } = require('../services/analyticsService');

router.post('/', (req, res) => {
  const { domain } = req.body;

  // Validate input
  const validation = validateInput(domain);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: validation.error
    });
  }

  const cleanDomain = domain.trim().toLowerCase();

  // Execute traceroute and collect all hops
  executeTraceroute(
    cleanDomain,
    // onHop — no-op for REST (we collect everything at the end)
    () => {},
    // onComplete
    (hops, timedOut) => {
      const analytics = calculateAnalytics(hops);
      res.json({
        success: true,
        domain: cleanDomain,
        hops,
        analytics,
        timedOut
      });
    },
    // onError
    (errorMessage) => {
      res.status(500).json({
        success: false,
        error: errorMessage
      });
    }
  );
});

module.exports = router;
