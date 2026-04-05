/**
 * AnalyticsPanel.jsx — Network analytics dashboard cards
 * 
 * Displays four key metrics calculated from traceroute data:
 * 1. Average Latency — mean round-trip time across all hops
 * 2. Highest Latency — the bottleneck hop in the route
 * 3. Jitter — latency variance (high = unstable connection)
 * 4. Route Stability — percentage of hops that responded
 * 
 * Each card features an animated counter and color-coded indicator.
 */

import { TrendingUp, AlertTriangle, Activity, Shield } from 'lucide-react';

export default function AnalyticsPanel({ analytics, hops }) {
  if (!analytics || !hops || hops.length === 0) {
    return null;
  }

  const cards = [
    {
      id: 'avg-latency',
      label: 'Average Latency',
      value: `${analytics.averageLatency}`,
      unit: 'ms',
      icon: TrendingUp,
      color: getLatencyGrade(analytics.averageLatency).color,
      grade: getLatencyGrade(analytics.averageLatency).label,
      detail: `${analytics.successfulHops} of ${analytics.totalHops} hops responded`,
    },
    {
      id: 'max-latency',
      label: 'Highest Latency',
      value: `${analytics.maxLatency.latencyMs}`,
      unit: 'ms',
      icon: AlertTriangle,
      color: getLatencyGrade(analytics.maxLatency.latencyMs).color,
      grade: `Hop #${analytics.maxLatency.hopNumber}`,
      detail: 'Potential bottleneck in the route',
    },
    {
      id: 'jitter',
      label: 'Jitter',
      value: `${analytics.jitter}`,
      unit: 'ms',
      icon: Activity,
      color: analytics.jitter < 5 ? '#10b981' : analytics.jitter < 15 ? '#facc15' : '#ef4444',
      grade: analytics.jitter < 5 ? 'Stable' : analytics.jitter < 15 ? 'Moderate' : 'Unstable',
      detail: 'Latency variance between consecutive hops',
    },
    {
      id: 'stability',
      label: 'Route Stability',
      value: `${analytics.stabilityScore}`,
      unit: '%',
      icon: Shield,
      color: analytics.stabilityScore >= 80 ? '#10b981' : analytics.stabilityScore >= 50 ? '#facc15' : '#ef4444',
      grade: analytics.stabilityScore >= 80 ? 'Excellent' : analytics.stabilityScore >= 50 ? 'Fair' : 'Poor',
      detail: `${analytics.timeoutHops} hop${analytics.timeoutHops !== 1 ? 's' : ''} timed out`,
    },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '16px',
      marginBottom: '24px',
    }}>
      {cards.map((card, index) => (
        <div
          key={card.id}
          id={card.id}
          className="glass-card animate-fade-in-up"
          style={{
            padding: '20px',
            animationDelay: `${index * 0.1}s`,
            opacity: 0,
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{
              fontSize: '12px',
              fontWeight: '500',
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              {card.label}
            </span>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              background: `${card.color}15`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <card.icon size={16} style={{ color: card.color }} />
            </div>
          </div>

          {/* Value */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '8px' }}>
            <span
              className="font-mono animate-count-up"
              style={{
                fontSize: '28px',
                fontWeight: '700',
                color: card.color,
                lineHeight: 1,
              }}
            >
              {card.value}
            </span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: '500' }}>
              {card.unit}
            </span>
          </div>

          {/* Grade badge */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{
              fontSize: '11px',
              fontWeight: '600',
              padding: '3px 8px',
              borderRadius: '6px',
              background: `${card.color}15`,
              color: card.color,
            }}>
              {card.grade}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              {card.detail}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function getLatencyGrade(ms) {
  if (ms <= 20) return { label: 'Excellent', color: '#10b981' };
  if (ms <= 50) return { label: 'Good', color: '#34d399' };
  if (ms <= 100) return { label: 'Fair', color: '#facc15' };
  if (ms <= 200) return { label: 'Poor', color: '#f59e0b' };
  return { label: 'Bad', color: '#ef4444' };
}
