/**
 * useHistory.js — Custom hook for managing traceroute search history
 * 
 * Stores the last 5 searches in localStorage with timestamps.
 * Persists across page reloads and browser sessions.
 */

import { useState, useCallback } from 'react';

const HISTORY_KEY = 'route-visualizer-history';
const MAX_HISTORY = 5;

export default function useHistory() {
  const [history, setHistory] = useState(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  /**
   * Add a new entry to the history.
   * Removes duplicates and keeps only the last MAX_HISTORY entries.
   */
  const addEntry = useCallback((domain, hops, analytics) => {
    setHistory(prev => {
      // Remove existing entry for the same domain
      const filtered = prev.filter(entry => entry.domain !== domain);
      
      const newEntry = {
        domain,
        timestamp: new Date().toISOString(),
        hopCount: hops?.length || 0,
        avgLatency: analytics?.averageLatency || 0,
        stability: analytics?.stabilityScore || 0,
      };

      const updated = [newEntry, ...filtered].slice(0, MAX_HISTORY);
      
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      } catch {
        // localStorage might be full or disabled
      }
      
      return updated;
    });
  }, []);

  /**
   * Clear all history.
   */
  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { history, addEntry, clearHistory };
}
