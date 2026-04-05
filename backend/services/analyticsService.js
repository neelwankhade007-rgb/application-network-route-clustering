/**
 * analyticsService.js
 * 
 * Calculates network performance analytics from traceroute hop data.
 * 
 * NETWORKING CONCEPTS:
 * - Latency: Round-trip time for a packet to reach a hop and return
 * - Jitter: Variation in latency between consecutive hops (high jitter = unstable connection)
 * - Route Stability: Percentage of hops that responded (high % = reliable path)
 * - These metrics help diagnose network issues:
 *   • High average latency → distant or congested route
 *   • High jitter → unstable links or routing changes
 *   • Low stability → firewalls blocking ICMP or dead routers
 */

/**
 * Calculates comprehensive analytics from an array of hop objects.
 * 
 * @param {Array} hops - Array of hop objects with { hopNumber, latencyMs, status }
 * @returns {object} Analytics summary
 */
function calculateAnalytics(hops) {
  if (!hops || hops.length === 0) {
    return {
      totalHops: 0,
      averageLatency: 0,
      maxLatency: { hopNumber: 0, latencyMs: 0 },
      minLatency: { hopNumber: 0, latencyMs: 0 },
      jitter: 0,
      stabilityScore: 0,
      successfulHops: 0,
      timeoutHops: 0,
      totalLatency: 0
    };
  }

  // Filter to only successful hops (those with latency data)
  const successfulHops = hops.filter(h => h.status === 'success' && h.latencyMs !== null);
  const timeoutHops = hops.filter(h => h.status === 'timeout');

  // --- Average Latency ---
  // Sum of all successful hop latencies divided by count
  const totalLatency = successfulHops.reduce((sum, h) => sum + h.latencyMs, 0);
  const averageLatency = successfulHops.length > 0
    ? Math.round((totalLatency / successfulHops.length) * 100) / 100
    : 0;

  // --- Max Latency Hop ---
  // The hop with the highest round-trip time (potential bottleneck)
  let maxLatency = { hopNumber: 0, latencyMs: 0 };
  for (const hop of successfulHops) {
    if (hop.latencyMs > maxLatency.latencyMs) {
      maxLatency = { hopNumber: hop.hopNumber, latencyMs: hop.latencyMs };
    }
  }

  // --- Min Latency Hop ---
  let minLatency = { hopNumber: 0, latencyMs: Infinity };
  for (const hop of successfulHops) {
    if (hop.latencyMs < minLatency.latencyMs) {
      minLatency = { hopNumber: hop.hopNumber, latencyMs: hop.latencyMs };
    }
  }
  if (minLatency.latencyMs === Infinity) {
    minLatency = { hopNumber: 0, latencyMs: 0 };
  }

  // --- Jitter Estimation ---
  // Jitter = standard deviation of latency differences between consecutive hops
  // High jitter indicates an unstable or congested network path
  let jitter = 0;
  if (successfulHops.length >= 2) {
    const deltas = [];
    for (let i = 1; i < successfulHops.length; i++) {
      deltas.push(Math.abs(successfulHops[i].latencyMs - successfulHops[i - 1].latencyMs));
    }
    const avgDelta = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const variance = deltas.reduce((sum, d) => sum + Math.pow(d - avgDelta, 2), 0) / deltas.length;
    jitter = Math.round(Math.sqrt(variance) * 100) / 100;
  }

  // --- Route Stability Score ---
  // Percentage of hops that responded successfully
  // 100% = all hops responded, 0% = all timed out
  const stabilityScore = hops.length > 0
    ? Math.round((successfulHops.length / hops.length) * 100)
    : 0;

  return {
    totalHops: hops.length,
    averageLatency,
    maxLatency,
    minLatency,
    jitter,
    stabilityScore,
    successfulHops: successfulHops.length,
    timeoutHops: timeoutHops.length,
    totalLatency: Math.round(totalLatency * 100) / 100
  };
}

module.exports = { calculateAnalytics };
