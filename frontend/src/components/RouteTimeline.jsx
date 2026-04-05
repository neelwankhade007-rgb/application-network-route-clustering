/**
 * RouteTimeline.jsx — Horizontal timeline of traceroute hops
 * 
 * Displays hops as connected dots on a horizontal path.
 * An animated "packet" dot travels from source to destination.
 * Hovering over a node shows hop details.
 */

import { useState, useEffect } from 'react';

export default function RouteTimeline({ hops, isTracing }) {
  const [packetPos, setPacketPos] = useState(0);

  // Animate packet along the timeline
  useEffect(() => {
    if (!hops || hops.length === 0) {
      setPacketPos(0);
      return;
    }

    if (isTracing) {
      // During trace, packet follows the latest hop
      setPacketPos(hops.length);
      return;
    }

    // After trace complete, animate packet traveling through all hops
    let frame = 0;
    const totalFrames = (hops.length + 1) * 30; // 30 frames per hop
    const interval = setInterval(() => {
      frame++;
      setPacketPos((frame / 30) % (hops.length + 2));
      if (frame >= totalFrames) frame = 0;
    }, 33);

    return () => clearInterval(interval);
  }, [hops, isTracing]);

  if (!hops || hops.length === 0) return null;

  const totalNodes = hops.length + 2; // source + hops + destination
  const nodeSpacing = 100 / (totalNodes - 1);

  return (
    <div
      className="glass-card-static"
      style={{
        padding: '20px 24px',
        marginBottom: '24px',
        borderRadius: '16px',
        overflowX: 'auto',
      }}
    >
      <h3 style={{
        fontSize: '13px',
        fontWeight: '600',
        color: 'var(--text-muted)',
        marginBottom: '16px',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
      }}>
        Route Timeline
      </h3>

      <div style={{ position: 'relative', minWidth: `${Math.max(totalNodes * 60, 400)}px`, height: '80px' }}>
        {/* Connection line */}
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          right: '20px',
          height: '2px',
          background: 'linear-gradient(90deg, #10b981, #06b6d4)',
          opacity: 0.3,
          borderRadius: '1px',
        }} />

        {/* Animated packet */}
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: `calc(${(packetPos / (totalNodes - 1)) * 100}% * 0.92 + 14px)`,
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            background: '#06b6d4',
            boxShadow: '0 0 12px rgba(6,182,212,0.6), 0 0 24px rgba(6,182,212,0.3)',
            transition: isTracing ? 'left 0.3s ease' : 'left 0.1s linear',
            zIndex: 5,
          }}
        />

        {/* Source node */}
        <TimelineNode
          position={0}
          spacing={nodeSpacing}
          label="You"
          sublabel="Source"
          color="#10b981"
          isEndpoint
        />

        {/* Hop nodes */}
        {hops.map((hop, i) => (
          <TimelineNode
            key={hop.hopNumber}
            position={i + 1}
            spacing={nodeSpacing}
            label={hop.ipAddress === '*' ? '* * *' : hop.ipAddress}
            sublabel={hop.latencyMs !== null ? `${hop.latencyMs}ms` : 'Timeout'}
            color={hop.status === 'timeout' ? '#64748b' : getNodeColor(hop.latencyMs)}
            isTimeout={hop.status === 'timeout'}
          />
        ))}

        {/* Destination node */}
        <TimelineNode
          position={totalNodes - 1}
          spacing={nodeSpacing}
          label="Target"
          sublabel="Dest"
          color="#06b6d4"
          isEndpoint
        />
      </div>
    </div>
  );
}

function TimelineNode({ position, spacing, label, sublabel, color, isEndpoint, isTimeout }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      style={{
        position: 'absolute',
        left: `${position * spacing}%`,
        top: 0,
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Node dot */}
      <div style={{
        width: isEndpoint ? '16px' : '10px',
        height: isEndpoint ? '16px' : '10px',
        borderRadius: '50%',
        background: color,
        border: `2px solid ${isEndpoint ? color : 'var(--bg-primary)'}`,
        opacity: isTimeout ? 0.4 : 1,
        marginTop: isEndpoint ? '13px' : '16px',
        transition: 'all 0.2s ease',
        transform: hovered ? 'scale(1.5)' : 'scale(1)',
        boxShadow: hovered ? `0 0 12px ${color}` : 'none',
        zIndex: 2,
        position: 'relative',
      }} />

      {/* Label */}
      <div style={{
        marginTop: '8px',
        textAlign: 'center',
        maxWidth: '70px',
        overflow: 'hidden',
      }}>
        <p className="font-mono" style={{
          fontSize: '9px',
          color: hovered ? 'var(--text-primary)' : 'var(--text-muted)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          transition: 'color 0.2s ease',
        }}>
          {label}
        </p>
        <p style={{
          fontSize: '8px',
          color: color,
          fontWeight: '600',
          marginTop: '2px',
        }}>
          {sublabel}
        </p>
      </div>
    </div>
  );
}

function getNodeColor(ms) {
  if (ms === null) return '#64748b';
  if (ms <= 10) return '#10b981';
  if (ms <= 50) return '#34d399';
  if (ms <= 100) return '#facc15';
  return '#f59e0b';
}
