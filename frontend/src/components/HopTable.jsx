/**
 * HopTable.jsx — Animated table displaying traceroute hops
 * 
 * Each row animates in as hops arrive in real-time.
 * Columns: Hop #, Host/IP, Latency (ms), Status
 * Timeout hops are shown with a warning indicator.
 */

import { Server, AlertTriangle, CheckCircle } from 'lucide-react';

export default function HopTable({ hops }) {
  if (!hops || hops.length === 0) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        padding: '60px 20px',
        color: 'var(--text-muted)',
      }}>
        <Server size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
        <p style={{ fontSize: '14px' }}>No hops to display yet</p>
        <p style={{ fontSize: '12px', marginTop: '4px' }}>Enter a domain and click Trace Route</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 4px' }}>
        <thead>
          <tr>
            {['Hop', 'IP Address', 'Latency', 'Status'].map((header) => (
              <th
                key={header}
                style={{
                  textAlign: 'left',
                  padding: '10px 16px',
                  fontSize: '11px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid var(--border-color)',
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hops.map((hop, index) => (
            <tr
              key={`${hop.hopNumber}-${index}`}
              className="animate-slide-in"
              style={{
                animationDelay: `${index * 0.05}s`,
                opacity: 0,
              }}
            >
              {/* Hop Number */}
              <td style={{
                padding: '12px 16px',
                borderRadius: '8px 0 0 8px',
                background: 'var(--bg-secondary)',
              }}>
                <span
                  className="font-mono"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: hop.status === 'success'
                      ? 'rgba(16,185,129,0.15)'
                      : 'rgba(245,158,11,0.15)',
                    color: hop.status === 'success' ? '#10b981' : '#f59e0b',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                >
                  {hop.hopNumber}
                </span>
              </td>

              {/* IP Address */}
              <td
                className="font-mono"
                style={{
                  padding: '12px 16px',
                  background: 'var(--bg-secondary)',
                  color: hop.status === 'timeout' ? 'var(--text-muted)' : 'var(--text-primary)',
                  fontSize: '13px',
                }}
              >
                {hop.ipAddress === '*' ? '* * *' : hop.ipAddress}
                {hop.hostname && hop.hostname !== hop.ipAddress && hop.hostname !== '*' && (
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px', marginLeft: '8px' }}>
                    ({hop.hostname})
                  </span>
                )}
              </td>

              {/* Latency */}
              <td
                className="font-mono"
                style={{
                  padding: '12px 16px',
                  background: 'var(--bg-secondary)',
                  fontSize: '13px',
                }}
              >
                {hop.latencyMs !== null ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      color: getLatencyColor(hop.latencyMs),
                      fontWeight: '600',
                    }}>
                      {hop.latencyMs} ms
                    </span>
                    {/* Mini latency bar */}
                    <span
                      style={{
                        display: 'inline-block',
                        width: `${Math.min(hop.latencyMs / 2, 80)}px`,
                        height: '4px',
                        borderRadius: '2px',
                        background: getLatencyColor(hop.latencyMs),
                        opacity: 0.6,
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>—</span>
                )}
              </td>

              {/* Status */}
              <td style={{
                padding: '12px 16px',
                borderRadius: '0 8px 8px 0',
                background: 'var(--bg-secondary)',
              }}>
                {hop.status === 'success' ? (
                  <span className="badge-success" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '600',
                  }}>
                    <CheckCircle size={12} />
                    OK
                  </span>
                ) : (
                  <span className="badge-timeout" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '600',
                  }}>
                    <AlertTriangle size={12} />
                    Timeout
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Returns a color based on latency value.
 * Green (fast) → Yellow (moderate) → Red (slow)
 */
function getLatencyColor(ms) {
  if (ms <= 10) return '#10b981';
  if (ms <= 30) return '#34d399';
  if (ms <= 50) return '#facc15';
  if (ms <= 100) return '#f59e0b';
  if (ms <= 200) return '#f97316';
  return '#ef4444';
}
