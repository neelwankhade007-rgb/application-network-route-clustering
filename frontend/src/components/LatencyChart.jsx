/**
 * LatencyChart.jsx — Recharts bar chart showing latency per hop
 * 
 * Features:
 * - Animated bars that grow as data arrives
 * - Color gradient from green (low latency) to red (high latency)
 * - Custom tooltip showing hop details
 * - Responsive container
 */

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { BarChart3 } from 'lucide-react';

/**
 * Returns bar color based on latency.
 */
function getBarColor(ms) {
  if (ms === null || ms === undefined) return '#64748b';
  if (ms <= 10) return '#10b981';
  if (ms <= 30) return '#34d399';
  if (ms <= 50) return '#facc15';
  if (ms <= 100) return '#f59e0b';
  if (ms <= 200) return '#f97316';
  return '#ef4444';
}

/**
 * Custom tooltip for the chart.
 */
function CustomTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div
        style={{
          background: 'var(--bg-card)',
          backdropFilter: 'blur(20px)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
          boxShadow: '0 8px 32px var(--shadow-color)',
        }}
      >
        <p className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
          Hop #{data.hopNumber}
        </p>
        <p className="font-mono" style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: '600' }}>
          {data.latencyMs !== null ? `${data.latencyMs} ms` : 'Timeout'}
        </p>
        <p className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
          {data.ipAddress}
        </p>
      </div>
    );
  }
  return null;
}

export default function LatencyChart({ hops }) {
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
        <BarChart3 size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
        <p style={{ fontSize: '14px' }}>Latency chart will appear here</p>
      </div>
    );
  }

  // Prepare chart data — use 0 for timeout hops so bars still show
  const chartData = hops.map((hop) => ({
    ...hop,
    displayLatency: hop.latencyMs !== null ? hop.latencyMs : 0,
    label: `#${hop.hopNumber}`,
  }));

  return (
    <div style={{ width: '100%', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border-color)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: 'var(--border-color)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: 'var(--border-color)' }}
            tickLine={false}
            label={{
              value: 'ms',
              position: 'insideTopLeft',
              offset: 10,
              style: { fill: 'var(--text-muted)', fontSize: 11 },
            }}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16,185,129,0.05)' }} />
          <Bar
            dataKey="displayLatency"
            radius={[4, 4, 0, 0]}
            animationDuration={800}
            animationBegin={0}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.status === 'timeout' ? '#64748b' : getBarColor(entry.latencyMs)}
                fillOpacity={entry.status === 'timeout' ? 0.3 : 0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
