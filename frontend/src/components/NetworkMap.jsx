/**
 * NetworkMap.jsx — D3 force-directed graph visualization
 * 
 * Displays traceroute hops as connected nodes in a network diagram:
 *   You → Hop 1 → Hop 2 → ... → Destination
 * 
 * Features:
 * - D3 force simulation for node positioning
 * - Animated packet dot traveling along links
 * - Zoom and pan support
 * - Color-coded nodes based on latency
 * - Hover tooltips with hop details
 */

import { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import { Network } from 'lucide-react';

export default function NetworkMap({ hops, currentDomain }) {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    if (!hops || hops.length === 0 || !svgRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 380;

    // Clear previous render
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // Create a group for zoom/pan
    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });
    svg.call(zoom);

    // Build nodes and links
    const nodes = [
      { id: 'source', label: 'You', type: 'source', latency: 0 },
      ...hops.map((hop) => ({
        id: `hop-${hop.hopNumber}`,
        label: hop.ipAddress === '*' ? `Hop ${hop.hopNumber}` : hop.ipAddress,
        type: hop.status === 'timeout' ? 'timeout' : 'hop',
        latency: hop.latencyMs || 0,
        hopNumber: hop.hopNumber,
      })),
      { id: 'dest', label: currentDomain || 'Destination', type: 'destination', latency: 0 },
    ];

    const links = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      links.push({
        source: nodes[i].id,
        target: nodes[i + 1].id,
        latency: nodes[i + 1].latency,
      });
    }

    // Force simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('x', d3.forceX(width / 2).strength(0.05))
      .force('y', d3.forceY(height / 2).strength(0.1))
      .force('collision', d3.forceCollide().radius(30));

    // Arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 25)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#10b981')
      .attr('opacity', 0.6);

    // Draw links
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', (d) => d.latency > 100 ? '#f59e0b' : '#10b981')
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.4)
      .attr('marker-end', 'url(#arrowhead)');

    // Draw animated packet dots on links
    const packetDots = g.append('g')
      .selectAll('circle')
      .data(links)
      .enter()
      .append('circle')
      .attr('r', 3)
      .attr('fill', '#06b6d4')
      .attr('opacity', 0.8);

    // Draw nodes
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .style('cursor', 'pointer');

    // Node circles
    node.append('circle')
      .attr('r', (d) => {
        if (d.type === 'source' || d.type === 'destination') return 18;
        return 12;
      })
      .attr('fill', (d) => {
        if (d.type === 'source') return '#10b981';
        if (d.type === 'destination') return '#06b6d4';
        if (d.type === 'timeout') return '#64748b';
        if (d.latency > 100) return '#f59e0b';
        if (d.latency > 50) return '#facc15';
        return '#34d399';
      })
      .attr('stroke', (d) => {
        if (d.type === 'source') return '#059669';
        if (d.type === 'destination') return '#0891b2';
        return 'var(--border-color)';
      })
      .attr('stroke-width', 2)
      .attr('opacity', (d) => d.type === 'timeout' ? 0.4 : 0.9);

    // Outer glow ring for source and destination
    node.filter((d) => d.type === 'source' || d.type === 'destination')
      .append('circle')
      .attr('r', 24)
      .attr('fill', 'none')
      .attr('stroke', (d) => d.type === 'source' ? '#10b981' : '#06b6d4')
      .attr('stroke-width', 1)
      .attr('opacity', 0.3);

    // Node labels
    node.append('text')
      .text((d) => {
        if (d.type === 'source') return '🖥️';
        if (d.type === 'destination') return '🌐';
        if (d.type === 'timeout') return '?';
        return d.hopNumber;
      })
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('font-size', (d) => (d.type === 'source' || d.type === 'destination') ? '14px' : '9px')
      .attr('font-family', 'JetBrains Mono')
      .attr('font-weight', '600')
      .attr('fill', 'white')
      .attr('pointer-events', 'none');

    // Label underneath nodes
    node.append('text')
      .text((d) => {
        if (d.label.length > 15) return d.label.substring(0, 13) + '…';
        return d.label;
      })
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => (d.type === 'source' || d.type === 'destination') ? 34 : 26)
      .attr('font-size', '9px')
      .attr('font-family', 'JetBrains Mono')
      .attr('fill', 'var(--text-muted)')
      .attr('pointer-events', 'none');

    // Hover events
    node.on('mouseenter', (event, d) => {
      const rect = container.getBoundingClientRect();
      setTooltip({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top - 10,
        data: d,
      });
    }).on('mouseleave', () => {
      setTooltip(null);
    });

    // Simulation tick
    let packetProgress = 0;
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);

      node.attr('transform', (d) => `translate(${d.x}, ${d.y})`);

      // Animate packets along links
      packetProgress = (packetProgress + 0.008) % 1;
      packetDots
        .attr('cx', (d) => d.source.x + (d.target.x - d.source.x) * packetProgress)
        .attr('cy', (d) => d.source.y + (d.target.y - d.source.y) * packetProgress);
    });

    // Drag behavior
    const drag = d3.drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    node.call(drag);

    return () => {
      simulation.stop();
    };
  }, [hops, currentDomain]);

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
        <Network size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
        <p style={{ fontSize: '14px' }}>Network map will appear here</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', overflow: 'hidden', borderRadius: '12px' }}>
      <svg
        ref={svgRef}
        style={{
          width: '100%',
          height: '380px',
          background: 'var(--bg-secondary)',
          borderRadius: '12px',
        }}
      />
      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: 'absolute',
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: 'translate(-50%, -100%)',
            background: 'var(--bg-card)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '10px 14px',
            boxShadow: '0 8px 24px var(--shadow-color)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <p className="font-mono" style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>
            {tooltip.data.label}
          </p>
          {tooltip.data.latency > 0 && (
            <p className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
              {tooltip.data.latency} ms
            </p>
          )}
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {tooltip.data.type === 'source' ? 'Your machine' :
              tooltip.data.type === 'destination' ? 'Target server' :
              tooltip.data.type === 'timeout' ? 'ICMP blocked' : 'Router hop'}
          </p>
        </div>
      )}
      {/* Legend */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        right: '12px',
        display: 'flex',
        gap: '12px',
        fontSize: '10px',
        color: 'var(--text-muted)',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} /> Source
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34d399' }} /> Hop
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#64748b' }} /> Timeout
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#06b6d4' }} /> Dest
        </span>
      </div>
    </div>
  );
}
