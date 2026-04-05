/**
 * ExportControls.jsx — Export, copy, and compare route actions
 * 
 * Features:
 * - Export results as JSON file download
 * - Copy route summary to clipboard
 * - Compare routes (trigger a re-trace)
 */

import { useState } from 'react';
import { Download, Copy, Check, GitCompare } from 'lucide-react';

export default function ExportControls({ hops, analytics, currentDomain, onCompare }) {
  const [copied, setCopied] = useState(false);

  if (!hops || hops.length === 0) return null;

  /**
   * Export full traceroute results as a downloadable JSON file.
   */
  function handleExportJSON() {
    const data = {
      domain: currentDomain,
      timestamp: new Date().toISOString(),
      hops,
      analytics,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `traceroute-${currentDomain}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Copy a human-readable route summary to clipboard.
   */
  async function handleCopySummary() {
    const lines = [
      `Traceroute to ${currentDomain}`,
      `Date: ${new Date().toLocaleString()}`,
      `Total Hops: ${hops.length}`,
      `Avg Latency: ${analytics?.averageLatency || 0}ms`,
      `Route Stability: ${analytics?.stabilityScore || 0}%`,
      '',
      'Hops:',
      ...hops.map((h) =>
        `  ${h.hopNumber}. ${h.ipAddress.padEnd(18)} ${h.latencyMs !== null ? h.latencyMs + 'ms' : 'timeout'}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for HTTP contexts where clipboard API isn't available
      const textArea = document.createElement('textarea');
      textArea.value = lines.join('\n');
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const buttonStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    borderRadius: '10px',
    border: '1px solid var(--border-color)',
    background: 'var(--bg-secondary)',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '10px',
      marginBottom: '24px',
    }}>
      {/* Export JSON */}
      <button
        id="export-json"
        onClick={handleExportJSON}
        style={buttonStyle}
        onMouseOver={(e) => {
          e.currentTarget.style.borderColor = '#10b981';
          e.currentTarget.style.color = '#10b981';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.borderColor = 'var(--border-color)';
          e.currentTarget.style.color = 'var(--text-secondary)';
        }}
      >
        <Download size={14} />
        Export JSON
      </button>

      {/* Copy Summary */}
      <button
        id="copy-summary"
        onClick={handleCopySummary}
        style={{
          ...buttonStyle,
          borderColor: copied ? '#10b981' : 'var(--border-color)',
          color: copied ? '#10b981' : 'var(--text-secondary)',
        }}
        onMouseOver={(e) => {
          if (!copied) {
            e.currentTarget.style.borderColor = '#06b6d4';
            e.currentTarget.style.color = '#06b6d4';
          }
        }}
        onMouseOut={(e) => {
          if (!copied) {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }
        }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? 'Copied!' : 'Copy Summary'}
      </button>

      {/* Compare Routes */}
      <button
        id="compare-routes"
        onClick={() => onCompare && onCompare(currentDomain)}
        style={buttonStyle}
        onMouseOver={(e) => {
          e.currentTarget.style.borderColor = '#8b5cf6';
          e.currentTarget.style.color = '#8b5cf6';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.borderColor = 'var(--border-color)';
          e.currentTarget.style.color = 'var(--text-secondary)';
        }}
      >
        <GitCompare size={14} />
        Re-trace & Compare
      </button>
    </div>
  );
}
