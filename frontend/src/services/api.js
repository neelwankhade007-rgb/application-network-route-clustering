/**
 * api.js — Axios HTTP client for REST API fallback
 * 
 * Used as a fallback when WebSocket connection fails.
 * The primary communication channel is Socket.IO (see socket.js).
 */

import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001',
  timeout: 35000, // 35s to account for 30s traceroute timeout + overhead
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Run a traceroute via REST API (non-streaming fallback).
 * @param {string} domain - Domain or IP to trace
 * @returns {Promise} - Resolves with { hops, analytics, timedOut }
 */
export async function postTraceroute(domain) {
  const response = await api.post('/api/traceroute', { domain });
  return response.data;
}

export default api;
