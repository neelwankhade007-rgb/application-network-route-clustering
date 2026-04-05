/**
 * App.jsx — Main application layout for Internet Route Visualizer
 * 
 * Composes all components into the full application:
 * - Header with branding and theme toggle
 * - Search bar with domain input
 * - Route timeline
 * - Analytics dashboard
 * - Tabbed view: Hop Table | Latency Chart | Network Map
 * - Export controls
 * - History panel
 * 
 * Manages global state: dark mode, traceroute data, history.
 */

import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import HopTable from './components/HopTable';
import LatencyChart from './components/LatencyChart';
import NetworkMap from './components/NetworkMap';
import RouteTimeline from './components/RouteTimeline';
import AnalyticsPanel from './components/AnalyticsPanel';
import HistoryPanel from './components/HistoryPanel';
import ExportControls from './components/ExportControls';
import useTraceroute from './hooks/useTraceroute';
import useHistory from './hooks/useHistory';
import { Table, BarChart3, Network, Loader2 } from 'lucide-react';

const TABS = [
  { id: 'table', label: 'Hop Table', icon: Table },
  { id: 'chart', label: 'Latency Chart', icon: BarChart3 },
  { id: 'map', label: 'Network Map', icon: Network },
];

export default function App() {
  // --- Dark mode ---
  const [isDark, setIsDark] = useState(() => {
    try {
      const stored = localStorage.getItem('route-viz-theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('route-viz-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // --- Active tab ---
  const [activeTab, setActiveTab] = useState('table');

  // --- Traceroute hook ---
  const {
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
  } = useTraceroute();

  // --- History hook ---
  const { history, addEntry, clearHistory } = useHistory();

  // Add to history when trace completes
  useEffect(() => {
    if (analytics && currentDomain && !isTracing) {
      addEntry(currentDomain, hops, analytics);
    }
  }, [analytics, currentDomain, isTracing]);

  // --- Handlers ---
  const handleTrace = useCallback((domain) => {
    startTrace(domain);
  }, [startTrace]);

  const handleHistorySelect = useCallback((domain) => {
    handleTrace(domain);
  }, [handleTrace]);

  const handleCompare = useCallback((domain) => {
    handleTrace(domain);
  }, [handleTrace]);

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
      minHeight: '100vh',
    }}>
      {/* Header */}
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        isConnected={isConnected}
      />

      {/* Search Bar */}
      <SearchBar
        onTrace={handleTrace}
        onAbort={abortTrace}
        isTracing={isTracing}
      />

      {/* Error display */}
      {error && (
        <div
          className="animate-fade-in"
          style={{
            padding: '14px 20px',
            marginBottom: '24px',
            borderRadius: '12px',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#ef4444',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Timed out warning */}
      {timedOut && !error && (
        <div
          className="animate-fade-in"
          style={{
            padding: '14px 20px',
            marginBottom: '24px',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#f59e0b',
            fontSize: '13px',
          }}
        >
          ⏱️ Traceroute timed out after 30 seconds. Partial results are shown below.
        </div>
      )}

      {/* Loading indicator */}
      {isTracing && hops.length === 0 && (
        <div
          className="animate-fade-in"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            padding: '40px',
            color: 'var(--text-muted)',
            fontSize: '14px',
          }}
        >
          <Loader2 size={20} className="animate-spin-slow" style={{ color: '#10b981' }} />
          Tracing route to {currentDomain}...
        </div>
      )}

      {/* Route Timeline */}
      <RouteTimeline hops={hops} isTracing={isTracing} />

      {/* Analytics Cards */}
      <AnalyticsPanel analytics={analytics} hops={hops} />

      {/* Export Controls */}
      <ExportControls
        hops={hops}
        analytics={analytics}
        currentDomain={currentDomain}
        onCompare={handleCompare}
      />

      {/* Tabbed Visualization Area */}
      {(hops.length > 0 || isTracing) && (
        <div
          className="glass-card-static animate-fade-in"
          style={{ borderRadius: '16px', overflow: 'hidden', marginBottom: '24px' }}
        >
          {/* Tab bar */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-color)',
          }}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id ? 'tab-active' : 'tab-inactive'}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '14px 20px',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: `2px solid ${activeTab === tab.id ? '#10b981' : 'transparent'}`,
                  transition: 'all 0.2s ease',
                }}
              >
                <tab.icon size={15} />
                {tab.label}
                {tab.id === 'table' && isTracing && (
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '11px',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: 'rgba(16,185,129,0.15)',
                      color: '#10b981',
                    }}
                  >
                    {hops.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ padding: '20px' }}>
            {activeTab === 'table' && <HopTable hops={hops} />}
            {activeTab === 'chart' && <LatencyChart hops={hops} />}
            {activeTab === 'map' && <NetworkMap hops={hops} currentDomain={currentDomain} />}
          </div>
        </div>
      )}

      {/* History Panel */}
      <HistoryPanel
        history={history}
        onSelect={handleHistorySelect}
        onClear={clearHistory}
      />

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '24px 0',
        fontSize: '12px',
        color: 'var(--text-muted)',
      }}>
        <p>Internet Route Visualizer — Built with React, D3.js, Socket.IO & Express</p>
        <p style={{ marginTop: '4px', opacity: 0.6 }}>
          Uses ICMP traceroute to discover network hops between your machine and any server
        </p>
      </footer>
    </div>
  );
}
