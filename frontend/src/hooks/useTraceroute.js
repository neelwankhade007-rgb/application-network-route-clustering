/**
 * useTraceroute.js — Custom React hook for traceroute operations
 * 
 * Manages the entire traceroute lifecycle:
 * 1. Connects to the backend via Socket.IO
 * 2. Sends trace:start with the target domain
 * 3. Collects hop:update events in real-time
 * 4. Stores final analytics from trace:complete
 * 5. Handles errors and connection issues
 * 
 * Returns state and control functions to the consuming component.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import socket from '../services/socket';

export default function useTraceroute() {
  const [hops, setHops] = useState([]);
  const [isTracing, setIsTracing] = useState(false);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [currentDomain, setCurrentDomain] = useState('');
  const traceStartTime = useRef(null);

  // Connect socket on mount, disconnect on unmount
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    function onConnect() {
      setIsConnected(true);
      console.log('[Socket] Connected');
    }

    function onDisconnect() {
      setIsConnected(false);
      console.log('[Socket] Disconnected');
    }

    function onHopUpdate(hop) {
      setHops(prev => [...prev, hop]);
    }

    function onTraceComplete(data) {
      setAnalytics(data.analytics);
      setTimedOut(data.timedOut || false);
      setIsTracing(false);
      // Ensure we have all hops from the final payload
      if (data.hops && data.hops.length > 0) {
        setHops(data.hops);
      }
      console.log('[Socket] Trace complete:', data.analytics);
    }

    function onTraceError(data) {
      setError(data.message);
      setIsTracing(false);
      console.error('[Socket] Trace error:', data.message);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('hop:update', onHopUpdate);
    socket.on('trace:complete', onTraceComplete);
    socket.on('trace:error', onTraceError);

    // If already connected
    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('hop:update', onHopUpdate);
      socket.off('trace:complete', onTraceComplete);
      socket.off('trace:error', onTraceError);
    };
  }, []);

  /**
   * Start a traceroute to the given domain.
   * Resets previous state and emits trace:start.
   */
  const startTrace = useCallback((domain) => {
    if (!domain || isTracing) return;

    // Reset state
    setHops([]);
    setError(null);
    setAnalytics(null);
    setTimedOut(false);
    setIsTracing(true);
    setCurrentDomain(domain);
    traceStartTime.current = Date.now();

    // Ensure connected before emitting
    if (!socket.connected) {
      socket.connect();
    }

    socket.emit('trace:start', { domain: domain.trim().toLowerCase() });
    console.log(`[Socket] trace:start → ${domain}`);
  }, [isTracing]);

  /**
   * Abort the current traceroute.
   */
  const abortTrace = useCallback(() => {
    socket.emit('trace:abort');
    setIsTracing(false);
  }, []);

  /**
   * Clear all results.
   */
  const clearResults = useCallback(() => {
    setHops([]);
    setError(null);
    setAnalytics(null);
    setTimedOut(false);
    setCurrentDomain('');
  }, []);

  return {
    hops,
    isTracing,
    error,
    analytics,
    isConnected,
    timedOut,
    currentDomain,
    startTrace,
    abortTrace,
    clearResults,
  };
}
