/**
 * HistoryPanel.jsx — Displays last 5 traceroute searches
 * 
 * Shows search history stored in localStorage.
 * Users can click to re-run a trace or clear all history.
 */

import { Clock, Trash2, RotateCcw } from 'lucide-react';

export default function HistoryPanel({ history, onSelect, onClear }) {
  if (!history || history.length === 0) {
    return null;
  }

  return (
    <div
      className="glass-card-static"
      style={{ padding: '20px', marginBottom: '24px', borderRadius: '16px' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={14} style={{ color: 'var(--text-muted)' }} />
          <h3 style={{
            fontSize: '13px',
            fontWeight: '600',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}>
            Recent Traces
          </h3>
        </div>
        <button
          onClick={onClear}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: 'transparent',
            color: 'var(--text-muted)',
            fontSize: '11px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.borderColor = '#ef4444';
            e.currentTarget.style.color = '#ef4444';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          <Trash2 size={11} />
          Clear
        </button>
      </div>

      {/* History list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {history.map((entry, index) => (
          <button
            key={`${entry.domain}-${index}`}
            onClick={() => onSelect(entry.domain)}
            className="animate-fade-in"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid transparent',
              background: 'var(--bg-secondary)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              width: '100%',
              textAlign: 'left',
              animationDelay: `${index * 0.05}s`,
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = 'transparent';
              e.currentTarget.style.background = 'var(--bg-secondary)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <RotateCcw size={12} style={{ color: 'var(--text-muted)' }} />
              <div>
                <p className="font-mono" style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>
                  {entry.domain}
                </p>
                <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {formatTimestamp(entry.timestamp)}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                {entry.hopCount} hops
              </span>
              <span className="font-mono" style={{ color: '#10b981', fontWeight: '500' }}>
                {entry.avgLatency}ms
              </span>
              <span style={{
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '10px',
                fontWeight: '600',
                background: entry.stability >= 80 ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                color: entry.stability >= 80 ? '#10b981' : '#f59e0b',
              }}>
                {entry.stability}%
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function formatTimestamp(iso) {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    return date.toLocaleDateString();
  } catch {
    return '';
  }
}
